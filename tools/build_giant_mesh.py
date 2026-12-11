"""Готовит модель великана для сайта: js/giant-mesh.js.

Источник тела — открытая базовая модель человека MakeHuman (CC0 1.0, лицензия на ассеты),
https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data
Нужны (в одной папке, без подпапок):
  3dobjs/base.obj
  rigs/default.mhskel, rigs/default_weights.mhw
  targets/macrodetails/caucasian-male-young.target
  targets/macrodetails/universal-male-young-maxmuscle-averageweight.target

Худи с капюшоном и когти демона строятся здесь же из формы тела и кривых.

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
def clamp(v, a=0.0, b=1.0): return a if v < a else b if v > b else v
def step(a, b, v):
    t = clamp((v - a) / (b - a))
    return t * t * (3 - 2 * t)


def _hash(i, j, k):
    n = (i * 374761393 + j * 668265263 + k * 1103515245) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535.0


def noise(p, f):
    """Объёмный шум 0…1 — для складок ткани."""
    x, y, z = p[0] * f, p[1] * f, p[2] * f
    i, j, k = math.floor(x), math.floor(y), math.floor(z)
    u, v, w = [t * t * (3 - 2 * t) for t in (x - i, y - j, z - k)]
    c = [[[_hash(i + a, j + b, k + d) for d in (0, 1)] for b in (0, 1)] for a in (0, 1)]
    q = [[c[a][b][0] + (c[a][b][1] - c[a][b][0]) * w for b in (0, 1)] for a in (0, 1)]
    r = [q[a][0] + (q[a][1] - q[a][0]) * v for a in (0, 1)]
    return r[0] + (r[1] - r[0]) * u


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

# ---------- отрезаем всё ниже пояса (руки в позе «А» опущены, их сохраняем) ----------
ARM = {i for i, n in enumerate(KEEP) if n.split('.')[0].startswith(('upperarm', 'lowerarm', 'wrist', 'metacarpal', 'finger'))}
WAIST = BONES[BI['spine05']]['h'][1] + 0.9   # только торс выше живота: ниже всё тонет в дыму


def arm_weight(i):
    return sum(w for k, w in weights.get(i, {}).items() if k in ARM)


faces = [f for f in groups['body'] if any(arm_weight(i) > .3 for i in f) or all(verts[i][1] > WAIST for i in f)]

used = sorted({i for f in faces for i in f})
remap = {o: n for n, o in enumerate(used)}
faces = [[remap[i] for i in f] for f in faces]


def attrs(i):
    """Все значения вершины одним словарём — так их проще сглаживать вместе."""
    d = {'x': verts[i][0], 'y': verts[i][1], 'z': verts[i][2]}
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
nbody = len(P)


def triangles(quads):
    out = []
    for f in quads:
        out.append((f[0], f[1], f[2]))
        out.append((f[0], f[2], f[3]))
    return out


# ---------- нормали, «мышечные» тени, ногти ----------
def surface(P, tris):
    """Нормали и соседи каждой вершины."""
    N = [(0.0, 0.0, 0.0)] * len(P)
    nb = [set() for _ in range(len(P))]
    for a, b, c in tris:
        fn = cross(sub(P[b], P[a]), sub(P[c], P[a]))
        for i in (a, b, c):
            N[i] = add(N[i], fn)
        nb[a].update((b, c))
        nb[b].update((a, c))
        nb[c].update((a, b))
    return [norm(v) for v in N], nb


def occlusion(P, N, nb, k_small, k_broad, times):
    """Впадины темнее выпуклостей — дешёвая замена настоящим теням."""
    curv = []
    for i in range(len(P)):
        if not nb[i]:
            curv.append(0.0)
            continue
        m = mean([P[j] for j in nb[i]])
        e = sum(length(sub(P[j], P[i])) for j in nb[i]) / len(nb[i])
        curv.append(dot(N[i], sub(m, P[i])) / max(e, 1e-6))

    def blur(vals, n):
        for _ in range(n):
            vals = [(vals[i] + sum(vals[j] for j in nb[i])) / (1 + len(nb[i])) for i in range(len(vals))]
        return vals

    small, broad = blur(curv, 1), blur(curv, times)
    return [1 - min(max(small[i], 0) * k_small, .45) - min(max(broad[i], 0) * k_broad, .42) for i in range(len(P))]


tris = triangles(faces)
N, nb = surface(P, tris)
ao = occlusion(P, N, nb, 1.5, 3.4, 18)

dominant = [max(((v, k) for k, v in a.items() if isinstance(k, int)), default=(0, 0))[1] for a in A]
nail = [0.0] * nbody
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
    depth = [dot(sub(P[i], centre), pn) for i in range(nbody)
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
        for i in range(nbody):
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
        for i in range(nbody):
            if dominant[i] == k:
                v = sub(P[i], bone['h'])
                rs.append(length(sub(v, mul(d, dot(v, d)))))
        rs.sort()
        bone['r'] = rs[len(rs) // 2] if rs else .12


# ---------- глаза ----------
def ball(group):
    ids = sorted({i for f in groups[group] for i in f})
    c = mean([verts[i] for i in ids])
    return [c[0], c[1], c[2], sum(length(sub(verts[i], c)) for i in ids) / len(ids)]


eyes = [ball('helper-l-eye'), ball('helper-r-eye')]


# ---------- что закрывает худи, а что остаётся голым ----------
def share(i, names):
    return sum(v for k, v in A[i].items() if isinstance(k, int) and KEEP[k].startswith(names))


def forearm_t(i):
    side = 'L' if P[i][0] > 0 else 'R'
    a, b = BONES[BI['lowerarm01.' + side]]['h'], BONES[BI['wrist.' + side]]['h']
    d = sub(b, a)
    return dot(sub(P[i], a), d) / dot(d, d)


head_neck = [share(i, ('head', 'jaw', 'neck')) for i in range(nbody)]
hand_fore = [share(i, ('lowerarm', 'wrist', 'metacarpal', 'finger')) for i in range(nbody)]
arm_share = [share(i, ('upperarm', 'lowerarm', 'wrist', 'metacarpal', 'finger')) for i in range(nbody)]
covered = [head_neck[i] < .55 and not (hand_fore[i] > .5 and forearm_t(i) > .9) for i in range(nbody)]
bare = [hand_fore[i] > .5 and forearm_t(i) > .74 for i in range(nbody)]   # головы нет: внутри капюшона только тьма


# ---------- худи: берём форму тела, стираем мышцы, даём ткани свободу и складки ----------
def cloth_shirt():
    quads = [f for f in faces if all(covered[i] for i in f)]
    used = sorted({i for f in quads for i in f})
    back = {o: n for n, o in enumerate(used)}
    quads = [[back[i] for i in f] for f in quads]
    ct = triangles(quads)
    Q = [P[i] for i in used]
    _, cnb = surface(Q, ct)
    edge_use = {}
    for a, b, c in ct:
        for e in ((a, b), (b, c), (c, a)):
            e = tuple(sorted(e))
            edge_use[e] = edge_use.get(e, 0) + 1
    border = set()
    for e, n in edge_use.items():
        if n == 1:
            border.update(e)
    # сглаживание Таубина: убирает рельеф мышц и почти не усаживает форму
    for _ in range(26):
        for lam in (.55, -.57):
            Q = [Q[i] if i in border or not cnb[i] else add(Q[i], mul(sub(mean([Q[j] for j in cnb[i]]), Q[i]), lam))
                 for i in range(len(Q))]
    CN, _ = surface(Q, ct)
    Q = [add(Q[i], mul(CN[i], .13)) for i in range(len(Q))]

    L1 = length(sub(BONES[BI['lowerarm01.L']]['h'], BONES[BI['upperarm01.L']]['h']))
    L2 = length(sub(BONES[BI['wrist.L']]['h'], BONES[BI['lowerarm01.L']]['h']))
    sleeve = ((0, .8), (1.0, .72), (L1, .69), (L1 + .9, .64), (L1 + 1.85, .55), (L1 + 2.05, .37), (L1 + L2, .33))

    def radius_at(s):
        for (a, ra), (b, rb) in zip(sleeve, sleeve[1:]):
            if s <= b:
                return ra + (rb - ra) * clamp((s - a) / (b - a))
        return sleeve[-1][1]

    def axis(p):
        side = 'L' if p[0] > 0 else 'R'
        S, E, W = [BONES[BI[n + '.' + side]]['h'] for n in ('upperarm01', 'lowerarm01', 'wrist')]
        best = None
        for a, b, s0 in ((S, E, 0.0), (E, W, L1)):
            d = sub(b, a)
            t = clamp(dot(sub(p, a), d) / dot(d, d))
            c = add(a, mul(d, t))
            dist = length(sub(p, c))
            if best is None or dist < best[0]:
                best = (dist, c, s0 + t * length(d))
        return best

    blend = [step(.35, .85, arm_share[i]) for i in used]
    along = [0.0] * len(Q)
    for n, i in enumerate(used):
        if blend[n] > 0:
            dist, c, s = axis(Q[n])
            along[n] = s
            grow = radius_at(s) - dist
            if s < L1 + 2.0:
                grow = max(grow, 0)          # рукав свободный
            else:
                grow = grow * .8             # манжета обхватывает запястье
            Q[n] = add(Q[n], mul(norm(sub(Q[n], c)), grow * blend[n]))

    # ткань на торсе свисает от самой широкой части вниз
    ZC, BINS, DY = .24, 48, .22
    prof = {}
    for n in range(len(Q)):
        if blend[n] < .5 and Q[n][1] < 6.1:
            key = (int(Q[n][1] / DY), int((math.atan2(Q[n][0], Q[n][2] - ZC) / math.tau + .5) * BINS) % BINS)
            prof[key] = max(prof.get(key, 0), math.hypot(Q[n][0], Q[n][2] - ZC))
    drape, prev = {}, [0.0] * BINS
    for yi in range(int(6.1 / DY), int(1.0 / DY) - 1, -1):
        row = [max(prof.get((yi, t), 0), prev[t] * .972) for t in range(BINS)]
        row = [max(row[t], (row[t - 1] + row[(t + 1) % BINS]) / 2) for t in range(BINS)]
        row = [(row[t - 1] + 2 * row[t] + row[(t + 1) % BINS]) / 4 for t in range(BINS)]
        drape[yi], prev = row, row

    def hang(y, t):
        yf, tf = y / DY - .5, t - .5
        y0, t0 = math.floor(yf), math.floor(tf)
        fy, ft = yf - y0, tf - t0

        def at(a, b):
            row = drape.get(a) or drape.get(min(drape, key=lambda k: abs(k - a)))
            return row[b % BINS]

        return (at(y0, t0) * (1 - ft) + at(y0, t0 + 1) * ft) * (1 - fy) + (at(y0 + 1, t0) * (1 - ft) + at(y0 + 1, t0 + 1) * ft) * fy

    for n in range(len(Q)):
        x, y, z = Q[n]
        if blend[n] < 1 and y < 5.6:
            rho = math.hypot(x, z - ZC)
            want = hang(y, (math.atan2(x, z - ZC) / math.tau + .5) * BINS)
            if want > rho > 1e-3:
                k = (rho + (want - rho) * .85 * (1 - blend[n]) * step(5.6, 4.8, y)) / rho
                Q[n] = (x * k, y, ZC + (z - ZC) * k)

    # складки
    CN, _ = surface(Q, ct)
    fold = []
    for n, p in enumerate(Q):
        d = (noise(p, 2.1) - .5) * .11 + (noise(p, 5.0) - .5) * .035
        s, arm = along[n], blend[n]
        if arm > 0:
            d += arm * .085 * math.sin(s * 12.5 + noise(p, 1.6) * 7) * math.exp(-((s - L1) / .75) ** 2)       # локоть
            d += arm * .06 * math.sin(s * 17 + noise(p, 2.0) * 6) * step(L1 + .9, L1 + 1.5, s) * step(L1 + 2.0, L1 + 1.85, s)   # сборки у манжеты
            if s > L1 + 2.02:
                a = axis(p)
                v = sub(p, a[1])
                d += .014 * math.sin(math.atan2(v[1], v[2]) * 30)                                              # резинка
        body = 1 - arm
        d += body * .07 * math.sin(p[1] * 6.2 + noise(p, 1.2) * 8) * step(4.7, 3.0, p[1])                       # живот
        d += body * .05 * math.sin((p[1] * .9 + abs(p[0])) * 7 + noise(p, 1.4) * 5) * math.exp(-((p[1] - 4.9) / .8) ** 2) * step(.7, 1.4, abs(p[0]))
        fold.append(d)
        Q[n] = add(p, mul(CN[n], d))
    CN, cnb = surface(Q, ct)
    cao = occlusion(Q, CN, cnb, 1.2, 2.4, 6)
    cao = [clamp(cao[n] + min(fold[n], 0) * 2.2, .3, 1) for n in range(len(Q))]
    skins = [{k: v for k, v in A[i].items() if isinstance(k, int)} for i in used]
    return Q, ct, skins, [(cao[n], 0.0) for n in range(len(Q))]


# ---------- капюшон: сетка по кривым от края выреза к затылку ----------
HOOD = [   # правая половина: от нижней кромки на груди до макушки; в каждой кривой — от края выреза назад
    [(.05, 6.0, 1.68), (1.2, 6.28, 1.32), (2.02, 6.52, .12), (1.3, 6.62, -.92), (0, 6.55, -1.12)],
    [(.86, 6.98, 1.76), (1.36, 6.98, .98), (1.55, 7.0, .04), (1.12, 7.08, -.82), (0, 7.35, -1.16)],
    [(1.1, 8.2, 1.82), (1.36, 8.3, .96), (1.4, 8.22, .0), (1.05, 8.05, -.82), (0, 8.05, -1.2)],
    [(.84, 9.28, 1.9), (1.08, 9.55, 1.02), (1.12, 9.45, .08), (.84, 8.98, -.8), (0, 8.45, -1.2)],
    [(0, 9.7, 2.02), (0, 10.06, 1.1), (0, 10.02, .12), (0, 9.52, -.78), (0, 8.62, -1.18)],
]


def spline(pts, t):
    i = min(int(t), len(pts) - 2)
    f = t - i
    p0, p1, p2, p3 = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
    return tuple(.5 * (2 * p1[c] + (p2[c] - p0[c]) * f + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * f * f
                       + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * f ** 3) for c in range(3))


def hood_skin(p):
    h = step(6.7, 8.15, p[1])
    d = {BI['head']: h, BI['neck01']: (1 - h) * .3, BI['spine01']: (1 - h) * .7}
    return {k: v for k, v in d.items() if v > 0}


def cloth_hood():
    keys = HOOD + [[(-x, y, z) for x, y, z in c] for c in reversed(HOOD[:-1])]
    NU, NV = 88, 34
    centre = (0.0, 8.0, .25)

    def at(u, v):
        return spline([spline(c, v * (len(c) - 1)) for c in keys], u * (len(keys) - 1))

    grid = [[at(i / NU, j / NV) for j in range(NV + 1)] for i in range(NU + 1)]
    Q, fold, skins = [], [], []
    for i in range(NU + 1):
        for j in range(NV + 1):
            p = grid[i][j]
            du = sub(grid[min(i + 1, NU)][j], grid[max(i - 1, 0)][j])
            dv = sub(grid[i][min(j + 1, NV)], grid[i][max(j - 1, 0)])
            n = norm(cross(du, dv))
            if dot(n, sub(p, centre)) < 0:
                n = mul(n, -1)
            v, u = j / NV, i / NU
            free = step(.04, .2, v)
            d = ((noise(p, 2.3) - .5) * .12 + (noise(p, 5.5) - .5) * .035) * free
            d += .045 * math.sin(v * 21 + noise(p, 1.5) * 6) * step(.34, .08, min(u, 1 - u)) * free          # складки на плечах
            d += .04 * math.sin(u * 46 + noise(p, 1.1) * 7) * step(.45, .95, v)                               # сборки к затылку
            skins.append(hood_skin(p))
            fold.append(d)
            Q.append(add(p, mul(n, d)))
    ht = []
    flip = None
    for i in range(NU):
        for j in range(NV):
            a, b, c, d = i * (NV + 1) + j, (i + 1) * (NV + 1) + j, (i + 1) * (NV + 1) + j + 1, i * (NV + 1) + j + 1
            if flip is None:
                fn = cross(sub(Q[b], Q[a]), sub(Q[d], Q[a]))
                flip = dot(fn, sub(Q[a], centre)) < 0
            for t in ((a, b, c), (a, c, d)):
                ht.append((t[0], t[2], t[1]) if flip else t)
    data = [(clamp(.9 + fold[n] * 3.5, .45, 1), 0.0) for n in range(len(Q))]

    # валик по краю выреза — даёт ткани толщину
    rim = [grid[i][0] for i in range(NU + 1)]
    base, SIDES = len(Q), 10
    for i, p in enumerate(rim):
        t = norm(sub(rim[min(i + 1, NU)], rim[max(i - 1, 0)]))
        u1 = norm(cross(t, sub(p, centre)))
        u2 = norm(cross(t, u1))
        for s in range(SIDES):
            a = s / SIDES * math.tau
            Q.append(add(p, add(mul(u1, math.cos(a) * .085), mul(u2, math.sin(a) * .085))))
            skins.append(hood_skin(p))
            data.append((.95, .5))
    for i in range(NU):
        for s in range(SIDES):
            a, b = base + i * SIDES + s, base + (i + 1) * SIDES + s
            c, d = base + (i + 1) * SIDES + (s + 1) % SIDES, base + i * SIDES + (s + 1) % SIDES
            mid = rim[i]
            fn = cross(sub(Q[b], Q[a]), sub(Q[d], Q[a]))
            out = dot(fn, sub(Q[a], mid)) >= 0
            for tr in ((a, b, c), (a, c, d)):
                ht.append(tr if out else (tr[0], tr[2], tr[1]))
    return Q, ht, skins, data


# ---------- когти: загнутые конусы на кончиках пальцев ----------
def claws():
    Q, ct, skins, data = [], [], [], []
    RINGS, SIDES = 9, 8
    for side in ('L', 'R'):
        pn, centre = HANDS[side]['palm'], HANDS[side]['centre']
        for f in range(1, 6):
            bi = BI['finger%d-3.%s' % (f, side)]
            h, t = BONES[bi]['h'], BONES[bi]['t']
            d = norm(sub(t, h))
            ln = length(sub(t, h))
            back = mul(pn, -1)
            if f == 1:
                back = add(back, norm(sub(h, centre)))
            back = norm(sub(back, mul(d, dot(back, d))))
            side_v = norm(cross(d, back))
            size = .44 if f == 1 else .5 if f in (2, 3, 4) else .4
            start = add(add(h, mul(d, ln * .5)), mul(back, .05))

            def point(s):
                return add(add(start, mul(d, size * s)), mul(back, -size * .46 * s * s + size * .06 * s))

            base = len(Q)
            for r in range(RINGS):
                s = r / (RINGS - 1)
                p = point(s)
                tang = norm(sub(point(min(s + .05, 1)), point(max(s - .05, 0))))
                u1 = norm(sub(back, mul(tang, dot(back, tang))))
                u2 = norm(cross(tang, u1))
                rad = .082 * (1 - s) ** .8 + .003
                for k in range(SIDES):
                    a = k / SIDES * math.tau
                    Q.append(add(p, add(mul(u1, math.cos(a) * rad), mul(u2, math.sin(a) * rad * .8))))
                    skins.append({bi: 1.0})
                    data.append((.55 + .45 * step(0, .4, s), 1.0))
            for r in range(RINGS - 1):
                for k in range(SIDES):
                    a, b = base + r * SIDES + k, base + r * SIDES + (k + 1) % SIDES
                    c, e = base + (r + 1) * SIDES + (k + 1) % SIDES, base + (r + 1) * SIDES + k
                    mid = point(r / (RINGS - 1))
                    out = dot(cross(sub(Q[b], Q[a]), sub(Q[e], Q[a])), sub(Q[a], mid)) >= 0
                    for tr in ((a, b, c), (a, c, e)):
                        ct.append(tr if out else (tr[0], tr[2], tr[1]))
    return Q, ct, skins, data


# ---------- упаковка ----------
def b64(fmt, values):
    return base64.b64encode(struct.pack('<%d%s' % (len(values), fmt), *values)).decode('ascii')


def u8(v):
    return max(0, min(255, int(round(v * 255))))


def pack(Q, tl, skins, data):
    assert len(Q) < 65536, len(Q)
    ps = max(abs(c) for p in Q for c in p) / 32000
    si, sw, dd = [], [], []
    for a in skins:
        top = sorted(((v, k) for k, v in a.items()), reverse=True)[:4]
        total = sum(v for v, _ in top)
        q = [int(round(v / total * 255)) for v, _ in top]
        q[0] += 255 - sum(q)
        si += [k for _, k in top] + [0] * (4 - len(top))
        sw += q + [0] * (4 - len(top))
    for d in data:
        dd += [u8(d[0]), u8(d[1]), 0]
    return {'count': len(Q), 'scale': ps, 'pos': b64('h', [int(round(c / ps)) for p in Q for c in p]),
            'idx': b64('H', [i for t in tl for i in t]), 'si': b64('B', si), 'sw': b64('B', sw), 'data': b64('B', dd)}


# голая часть тела: только кисти
skin_tris = triangles([f for f in faces if any(bare[i] for i in f)])
used = sorted({i for t in skin_tris for i in t})
back = {o: n for n, o in enumerate(used)}
skin = pack([P[i] for i in used], [tuple(back[i] for i in t) for t in skin_tris],
            [{k: v for k, v in A[i].items() if isinstance(k, int)} for i in used],
            [(ao[i], nail[i]) for i in used])

robe_parts = [cloth_shirt(), cloth_hood(), claws()]
Q, tl, skins, data = [], [], [], []
for q, t, s, d in robe_parts:
    n = len(Q)
    Q += q
    tl += [tuple(i + n for i in tri) for tri in t]
    skins += s
    data += d
robe = pack(Q, tl, skins, data)


def r4(v):
    return [round(c, 4) for c in v]


mesh = dict(skin)
mesh.update({
    'robe': robe,
    'bones': [{'n': b['n'], 'p': b['p'], 'h': r4(b['h']), 't': r4(b['t']), 'r': round(b['r'], 4)} for b in BONES],
    'hands': {s: {'palm': r4(h['palm']), 'centre': r4(h['centre']), 'thick': round(h['thick'], 4)} for s, h in HANDS.items()},
    'eyes': [r4(e) for e in eyes], 'waist': round(WAIST, 4),
})
with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    f.write('/* Великан в капюшоне: тело из MakeHuman (CC0). Собрана tools/build_giant_mesh.py, руками не править. */\n')
    f.write('window.GIANT_MESH=' + json.dumps(mesh, separators=(',', ':')) + ';\n')

print('кожа', skin['count'], 'одежда', robe['count'], 'части', [len(p[0]) for p in robe_parts],
      'треугольников', len(skin_tris) + len(tl), 'размер', os.path.getsize(OUT) // 1024, 'КБ')
