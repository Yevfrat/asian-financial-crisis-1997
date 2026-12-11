"""Готовит модель великана для сайта: js/giant-mesh.js.

Источник — открытая базовая модель человека MakeHuman (CC0 1.0, лицензия на ассеты),
https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data
Нужны (в одной папке, без подпапок):
  3dobjs/base.obj
  rigs/default.mhskel, rigs/default_weights.mhw
  targets/macrodetails/caucasian-male-young.target
  targets/macrodetails/universal-male-young-maxmuscle-averageweight.target
  targets/expression/units/caucasian/{eyebrows-left-down, eyebrows-right-down, eye-left-slit,
      eye-right-slit, eye-left-closure, eye-right-closure, mouth-depression, mouth-compression,
      mouth-corner-puller, nose-left-elevation, nose-right-elevation}.target

Запуск:  py -I -X utf8 tools/build_giant_mesh.py <папка с файлами> js/giant-mesh.js
Только стандартная библиотека.
"""
import base64
import json
import math
import os
import struct
import sys

SRC, OUT = sys.argv[1], sys.argv[2]


def path(name):
    return os.path.join(SRC, name)


# ---------- векторы ----------
def add(a, b): return (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def mul(a, k): return (a[0] * k, a[1] * k, a[2] * k)
def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def length(a): return math.sqrt(dot(a, a))
def norm(a):
    n = length(a)
    return mul(a, 1 / n) if n > 1e-12 else (0.0, 0.0, 0.0)
def mean(ps):
    s = (0.0, 0.0, 0.0)
    for p in ps:
        s = add(s, p)
    return mul(s, 1 / len(ps))


# ---------- сетка ----------
verts, groups, group = [], {}, None
with open(path('base.obj'), encoding='utf-8') as f:
    for line in f:
        p = line.split()
        if not p:
            continue
        if p[0] == 'v':
            verts.append((float(p[1]), float(p[2]), float(p[3])))
        elif p[0] == 'g':
            group = p[1]
            groups.setdefault(group, [])
        elif p[0] == 'f':
            groups[group].append([int(t.split('/')[0]) - 1 for t in p[1:]])


def read_target(name):
    out = {}
    with open(path(name + '.target'), encoding='utf-8') as f:
        for line in f:
            p = line.split()
            if len(p) == 4 and not line.startswith('#'):
                out[int(p[0])] = (float(p[1]), float(p[2]), float(p[3]))
    return out


for name, w in (('caucasian-male-young', 1.0), ('universal-male-young-maxmuscle-averageweight', 0.9)):
    for i, d in read_target(name).items():
        verts[i] = add(verts[i], mul(d, w))

EXPRESSIONS = {
    'angry': {'eyebrows-left-down': 1, 'eyebrows-right-down': 1, 'eye-left-slit': .55, 'eye-right-slit': .55,
              'mouth-depression': .9, 'mouth-compression': .3, 'nose-left-elevation': .8, 'nose-right-elevation': .8},
    'closed': {'eye-left-closure': 1, 'eye-right-closure': 1},
    'smile': {'mouth-corner-puller': .7},
}
morph_src = {}
for ex, parts in EXPRESSIONS.items():
    acc = {}
    for name, w in parts.items():
        for i, d in read_target(name).items():
            acc[i] = add(acc.get(i, (0, 0, 0)), mul(d, w))
    morph_src[ex] = acc

# ---------- скелет и веса ----------
skel = json.load(open(path('default.mhskel'), encoding='utf-8'))
raw_w = json.load(open(path('default_weights.mhw'), encoding='utf-8'))['weights']

KEEP = ['root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'neck02', 'neck03', 'head', 'jaw']
for side in ('L', 'R'):
    arm = ['clavicle', 'shoulder01', 'upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist',
           'metacarpal1', 'metacarpal2', 'metacarpal3', 'metacarpal4']
    arm += ['finger%d-%d' % (f, j) for f in range(1, 6) for j in range(1, 4)]
    KEEP += ['%s.%s' % (n, side) for n in arm]
BI = {n: i for i, n in enumerate(KEEP)}


def kept(name):
    while name not in BI:
        name = skel['bones'][name]['parent']
    return name


def joint(key):
    return mean([verts[i] for i in skel['joints'][key]])


BONES = []
for n in KEEP:
    b = skel['bones'][n]
    parent = b.get('parent')
    BONES.append({'n': n, 'p': BI[kept(parent)] if parent else -1, 'h': joint(b['head']), 't': joint(b['tail']), 'r': 0})

weights = {}
for bone, pairs in raw_w.items():
    k = BI[kept(bone)]
    for i, w in pairs:
        d = weights.setdefault(i, {})
        d[k] = d.get(k, 0) + w

# зубы идут за головой и челюстью
teeth = set()
for g, bone in (('helper-upper-teeth', 'head'), ('helper-lower-teeth', 'jaw')):
    for f in groups[g]:
        for i in f:
            weights[i] = {BI[bone]: 1.0}
            teeth.add(i)

# ---------- отрезаем всё ниже пояса (руки в позе «А» опущены, их сохраняем) ----------
ARM = {i for i, n in enumerate(KEEP) if n.split('.')[0].startswith(('upperarm', 'lowerarm', 'wrist', 'metacarpal', 'finger'))}
WAIST = BONES[BI['spine05']]['h'][1] + 0.9   # только торс выше живота: ниже всё тонет в дыму


def arm_weight(i):
    return sum(w for k, w in weights.get(i, {}).items() if k in ARM)


faces = [f for f in groups['body'] if any(arm_weight(i) > .3 for i in f) or all(verts[i][1] > WAIST for i in f)]
faces += groups['helper-upper-teeth'] + groups['helper-lower-teeth']

used = sorted({i for f in faces for i in f})
remap = {o: n for n, o in enumerate(used)}
faces = [[remap[i] for i in f] for f in faces]


def attrs(i):
    """Все значения вершины одним словарём — так их проще сглаживать вместе."""
    d = {'x': verts[i][0], 'y': verts[i][1], 'z': verts[i][2], 't': 1.0 if i in teeth else 0.0}
    for ex, m in morph_src.items():
        if i in m:
            d[ex + 'x'], d[ex + 'y'], d[ex + 'z'] = m[i]
    w = weights.get(i) or {BI['root']: 1.0}
    total = sum(w.values())
    for k, v in w.items():
        d[k] = v / total
    return d


A = [attrs(i) for i in used]


# ---------- сглаживание Кэтмулла — Кларка ----------
def combine(parts):
    out = {}
    for src, k in parts:
        for key, v in src.items():
            out[key] = out.get(key, 0.0) + v * k
    return out


def subdivide(A, faces):
    n = len(A)
    fp = [combine([(A[i], 1 / len(f)) for i in f]) for f in faces]
    edges, vf, ve = {}, [[] for _ in range(n)], [set() for _ in range(n)]
    for fi, f in enumerate(faces):
        for k, a in enumerate(f):
            b = f[(k + 1) % len(f)]
            e = (a, b) if a < b else (b, a)
            edges.setdefault(e, []).append(fi)
            vf[a].append(fi)
            ve[a].add(e)
            ve[b].add(e)
    ep, eindex = [], {}
    for e, fs in edges.items():
        a, b = e
        if len(fs) == 2:
            ep.append(combine([(A[a], .25), (A[b], .25), (fp[fs[0]], .25), (fp[fs[1]], .25)]))
        else:
            ep.append(combine([(A[a], .5), (A[b], .5)]))
        eindex[e] = len(eindex)
    vp = []
    for i in range(n):
        border = [e for e in ve[i] if len(edges[e]) != 2]
        if border:
            others = [e[0] if e[1] == i else e[1] for e in border][:2]
            vp.append(combine([(A[i], .75)] + [(A[o], .25 / len(others)) for o in others]))
        elif vf[i]:
            m = len(ve[i])
            parts = [(fp[f], 1 / (len(vf[i]) * m)) for f in vf[i]]
            for a, b in ve[i]:
                parts += [(A[a], 1 / (m * m)), (A[b], 1 / (m * m))]  # 2 * середина ребра / n
            parts.append((A[i], (m - 3) / m))
            vp.append(combine(parts))
        else:
            vp.append(A[i])
    out = vp + fp + ep
    quads = []
    for fi, f in enumerate(faces):
        m = len(f)
        for k, a in enumerate(f):
            nxt, prv = f[(k + 1) % m], f[(k - 1) % m]
            e1 = eindex[(a, nxt) if a < nxt else (nxt, a)]
            e0 = eindex[(prv, a) if prv < a else (a, prv)]
            quads.append([a, n + len(fp) + e1, n + fi, n + len(fp) + e0])
    return out, quads


A, faces = subdivide(A, faces)
P = [(a['x'], a['y'], a['z']) for a in A]
tris = []
for f in faces:
    tris.append((f[0], f[1], f[2]))
    tris.append((f[0], f[2], f[3]))
nverts = len(P)
assert nverts < 65536, nverts

# ---------- нормали, «мышечные» тени, ногти ----------
N = [(0.0, 0.0, 0.0)] * nverts
nb = [set() for _ in range(nverts)]
for a, b, c in tris:
    fn = cross(sub(P[b], P[a]), sub(P[c], P[a]))
    for i in (a, b, c):
        N[i] = add(N[i], fn)
    nb[a].update((b, c))
    nb[b].update((a, c))
    nb[c].update((a, b))
N = [norm(v) for v in N]

curv = []
for i in range(nverts):
    if not nb[i]:
        curv.append(0.0)
        continue
    m = mean([P[j] for j in nb[i]])
    e = sum(length(sub(P[j], P[i])) for j in nb[i]) / len(nb[i])
    curv.append(dot(N[i], sub(m, P[i])) / max(e, 1e-6))


def smooth(vals, times):
    for _ in range(times):
        vals = [(vals[i] + sum(vals[j] for j in nb[i])) / (1 + len(nb[i])) for i in range(nverts)]
    return vals


small, broad = smooth(curv, 1), smooth(curv, 18)
ao = [1 - min(max(small[i], 0) * 1.5, .45) - min(max(broad[i], 0) * 3.4, .42) for i in range(nverts)]

dominant = [max(((v, k) for k, v in a.items() if isinstance(k, int)), default=(0, 0))[1] for a in A]
nail = [0.0] * nverts
HANDS = {}
for side in ('L', 'R'):
    def B(name):
        return BONES[BI['%s.%s' % (name, side)]]
    wrist = B('wrist')['h']
    idx, pk = B('finger2-1')['h'], B('finger5-1')['h']
    pn = norm(cross(sub(idx, wrist), sub(pk, wrist)))
    if dot(pn, sub(B('finger1-3')['t'], wrist)) < 0:
        pn = mul(pn, -1)
    centre = mean([wrist, idx, pk])
    depth = [dot(sub(P[i], centre), pn) for i in range(nverts)
             if dominant[i] in (BI['wrist.' + side], BI['metacarpal2.' + side], BI['metacarpal3.' + side])
             and length(sub(P[i], centre)) < .55]
    HANDS[side] = {'palm': pn, 'centre': centre, 'thick': max(depth)}
    for f in range(1, 6):
        bone = B('finger%d-3' % f)
        bi = BI['finger%d-3.%s' % (f, side)]
        d = norm(sub(bone['t'], bone['h']))
        ln = length(sub(bone['t'], bone['h']))
        back = mul(pn, -1)
        if f == 1:
            back = add(back, norm(sub(bone['h'], centre)))
        back = norm(sub(back, mul(d, dot(back, d))))
        for i in range(nverts):
            if A[i].get(bi, 0) > .5:
                t = dot(sub(P[i], bone['h']), d) / ln
                facing = dot(N[i], back)
                if t > .28 and facing > .62:
                    nail[i] = min(1, (facing - .62) / .14) * min(1, (t - .28) / .1)

# радиусы пальцев (для того, чтобы они касались шара, а не входили в него)
for k, bone in enumerate(BONES):
    if bone['n'].startswith(('finger', 'metacarpal', 'wrist')):
        d = norm(sub(bone['t'], bone['h']))
        rs = []
        for i in range(nverts):
            if dominant[i] == k:
                v = sub(P[i], bone['h'])
                rs.append(length(sub(v, mul(d, dot(v, d)))))
        rs.sort()
        bone['r'] = rs[len(rs) // 2] if rs else .12


# ---------- глаза и лицо ----------
def ball(group):
    ids = sorted({i for f in groups[group] for i in f})
    c = mean([verts[i] for i in ids])
    return [c[0], c[1], c[2], sum(length(sub(verts[i], c)) for i in ids) / len(ids)]


eyes = [ball('helper-l-eye'), ball('helper-r-eye')]
head_ids = {BI['head'], BI['jaw']}
front = [P[i] for i in range(nverts) if dominant[i] in head_ids and A[i]['t'] < .5]
face = {'cx': 0, 'ey': (eyes[0][1] + eyes[1][1]) / 2, 'ez': (eyes[0][2] + eyes[1][2]) / 2,
        'chin': min(p[1] for p in front if p[2] > eyes[0][2] - .2), 'top': max(p[1] for p in front),
        'half': max(abs(p[0]) for p in front if abs(p[1] - eyes[0][1]) < .15)}


# ---------- упаковка ----------
def b64(fmt, values):
    return base64.b64encode(struct.pack('<%d%s' % (len(values), fmt), *values)).decode('ascii')


def u8(v):
    return max(0, min(255, int(round(v * 255))))


ps = max(abs(c) for p in P for c in p) / 32000
pos = [int(round(c / ps)) for p in P for c in p]
si, sw = [], []
for a in A:
    top = sorted(((v, k) for k, v in a.items() if isinstance(k, int)), reverse=True)[:4]
    total = sum(v for v, _ in top)
    q = [int(round(v / total * 255)) for v, _ in top]
    q[0] += 255 - sum(q)
    si += [k for _, k in top] + [0] * (4 - len(top))
    sw += q + [0] * (4 - len(top))
data = []
for i in range(nverts):
    data += [u8(ao[i]), u8(nail[i]), u8(A[i]['t'])]
morphs = {}
for ex in EXPRESSIONS:
    ids, ds = [], []
    for i, a in enumerate(A):
        d = (a.get(ex + 'x', 0), a.get(ex + 'y', 0), a.get(ex + 'z', 0))
        if length(d) > 2e-4:
            ids.append(i)
            ds.append(d)
    ms = max((abs(c) for d in ds for c in d), default=1) / 32000
    morphs[ex] = {'s': ms, 'i': b64('H', ids), 'd': b64('h', [int(round(c / ms)) for d in ds for c in d])}


def r4(v):
    return [round(c, 4) for c in v]


mesh = {
    'count': nverts, 'scale': ps,
    'pos': b64('h', pos), 'idx': b64('H', [i for t in tris for i in t]),
    'si': b64('B', si), 'sw': b64('B', sw), 'data': b64('B', data), 'morphs': morphs,
    'bones': [{'n': b['n'], 'p': b['p'], 'h': r4(b['h']), 't': r4(b['t']), 'r': round(b['r'], 4)} for b in BONES],
    'hands': {s: {'palm': r4(h['palm']), 'centre': r4(h['centre']), 'thick': round(h['thick'], 4)} for s, h in HANDS.items()},
    'eyes': [r4(e) for e in eyes], 'face': {k: round(v, 4) for k, v in face.items()}, 'waist': round(WAIST, 4),
}
with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    f.write('/* Модель великана из MakeHuman (CC0). Собрана tools/build_giant_mesh.py, руками не править. */\n')
    f.write('window.GIANT_MESH=' + json.dumps(mesh, separators=(',', ':')) + ';\n')

print('вершин', nverts, 'треугольников', len(tris), 'размер', os.path.getsize(OUT) // 1024, 'КБ')
for k in ('upperarm01.L', 'lowerarm01.L', 'wrist.L', 'finger3-1.L', 'finger3-3.L', 'head', 'spine05'):
    print(k, 'h', r4(BONES[BI[k]]['h']), 't', r4(BONES[BI[k]]['t']), 'r', round(BONES[BI[k]]['r'], 3))
print('hands', mesh['hands']['L'], 'eyes', mesh['eyes'], 'face', mesh['face'], 'waist', mesh['waist'])
print('nail verts', sum(1 for v in nail if v > .5), 'morph sizes', {k: len(base64.b64decode(v['i'])) // 2 for k, v in morphs.items()})
