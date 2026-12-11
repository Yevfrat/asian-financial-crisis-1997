/* Великан «Кризис»: анатомическая фигура со скелетом (js/giant-mesh.js, модель MakeHuman, CC0).
   Руки управляются обратной кинематикой, каждый палец сгибается, пока не коснётся шара. */
(function () {
  var SIDES = ["L", "R"];   // L — левая рука великана (на экране справа)
  /* как великан выглядит в каждом настроении: от спящего бронзового гиганта до треснувшей лавой глыбы */
  var LOOK = {
    calm: { skin: [.22, .128, .09], rim: [.18, .42, 1], rimK: .55, crack: 0, crackC: [1, .3, .06], sym: [.25, .6, 1], symK: .0, eye: "#0b1a33", angry: 0, closed: 1, smile: .45, jaw: 0, pitch: .05 },
    alarm: { skin: [.078, .05, .045], rim: [1, .12, .2], rimK: .72, crack: .42, crackC: [1, .27, .05], sym: [1, .015, .02], symK: 1.7, eye: "#ff7a1a", angry: .9, closed: 0, smile: 0, jaw: .05, pitch: .03 },
    deep: { skin: [.03, .021, .022], rim: [1, .05, .07], rimK: 1.05, crack: 1, crackC: [1, .22, .02], sym: [1, .01, .015], symK: 2.3, eye: "#ffd23a", angry: 1, closed: 0, smile: 0, jaw: .3, pitch: -.04 },
    hope: { skin: [.21, .13, .095], rim: [.12, .95, .62], rimK: .6, crack: .12, crackC: [.1, 1, .55], sym: [.2, 1, .65], symK: .8, eye: "#7dffd0", angry: 0, closed: .28, smile: 1, jaw: 0, pitch: .02 }
  };

  function V(x, y, z) { return new THREE.Vector3(x, y, z); }
  function arr(a) { return V(a[0], a[1], a[2]); }
  function bytes(s) { var b = atob(s), u = new Uint8Array(b.length), i; for (i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
  function damp(a, b, rate, dt) { return a + (b - a) * Math.min(1, dt * rate); }
  var mBasis = null;
  function basis(x, n) {   // поворот, у которого ось X смотрит вдоль x, а Y — вдоль n
    var X = x.clone().normalize(), Y = n.clone().addScaledVector(X, -n.dot(X)).normalize(), Z = X.clone().cross(Y);
    mBasis = mBasis || new THREE.Matrix4();
    return new THREE.Quaternion().setFromRotationMatrix(mBasis.makeBasis(X, Y, Z));
  }

  /* ---------- кожа ---------- */
  var HEAD = "varying vec3 vRest; varying vec3 vData;\n" +
    "uniform vec3 uSkin, uRim, uCrackColor, uSymColor; uniform float uRimK, uCrack, uSymK, uTime, uWaist, uFaceZ; uniform sampler2D uSym; uniform vec4 uFace;\n" +
    "uniform sampler2D uNoise;\n" +
    "float gNoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); vec2 rg = texture2D(uNoise, (i.xy + vec2(37.0,17.0)*i.z + f.xy + 0.5)/256.0).yx; return mix(rg.x, rg.y, f.z); }\n";   // объёмный шум из текстуры — в разы быстрее формул
  var COLOR = "#include <color_fragment>\n" +
    "float arm = smoothstep(2.7, 3.4, abs(vRest.x)); float body = max(smoothstep(uWaist+0.15, uWaist+2.7, vRest.y), arm);\n" +
    "float diss = body*3.2 - (gNoise(vRest*3.0 + vec3(0.0,-uTime*0.3,0.0))*0.55 + gNoise(vRest*9.0 + vec3(0.0,-uTime*0.7,0.0))*0.42); if (diss < 0.0) discard;\n" +   // низ растворяется в угли
    "float gN1 = gNoise(vRest*1.7), gN2 = gNoise(vRest*5.5+11.0), gN3 = gNoise(vRest*21.0);\n" +
    "float ao = clamp(vData.x, 0.0, 1.0), nail = vData.y, tooth = vData.z;\n" +
    "vec3 skin = uSkin*(0.8+0.4*gN1)*(0.9+0.2*gN3);\n" +
    "skin = mix(skin, skin*vec3(1.18,0.86,0.8), smoothstep(0.45,0.82,gN2)*0.35);\n" +
    "diffuseColor.rgb = mix(skin, skin*1.55+vec3(0.045,0.018,0.018), nail);\n" +
    "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42,0.36,0.27), tooth);\n" +
    "diffuseColor.rgb *= 0.18 + 0.82*ao*ao;\n" +
    "float c1 = gNoise(vRest*1.7+4.0) + 0.42*gNoise(vRest*4.3) + 0.14*gNoise(vRest*11.0);\n" +   // трещины ползут от кистей к груди
    "float gMask = smoothstep(0.0, 0.28, uCrack*1.75 - 1.0*clamp(1.0-abs(vRest.x)/5.0,0.0,1.0) - 0.6*gNoise(vRest*0.8+9.0));\n" +
    "float crack = (1.0-smoothstep(0.0, 0.03, abs(c1-0.78)))*gMask*(1.0-nail)*(1.0-tooth);\n" +
    "float scorch = (1.0-smoothstep(0.0, 0.17, abs(c1-0.78)))*gMask;\n" +
    "diffuseColor.rgb *= 1.0 - 0.65*scorch;\n";
  var ROUGH = "#include <roughnessmap_fragment>\n roughnessFactor = clamp(mix(0.5, 0.2, nail) + (gN3-0.5)*0.22 + (gN2-0.5)*0.14, 0.08, 1.0);\n";
  var BUMP = "#include <normal_fragment_maps>\n" +
    "{ float gH = gNoise(vRest*36.0)*0.55 + gNoise(vRest*12.0)*0.9 - scorch*1.9; vec3 gSx = dFdx(-vViewPosition), gSy = dFdy(-vViewPosition); vec3 gRa = cross(gSy, normal), gRb = cross(normal, gSx); float gDet = dot(gSx, gRa); vec3 gGrad = sign(gDet)*(dFdx(gH)*gRa + dFdy(gH)*gRb); normal = normalize(abs(gDet)*normal - 0.0072*gGrad); }\n";
  var EMIS = "#include <emissivemap_fragment>\n" +
    "totalEmissiveRadiance += uCrackColor*crack*2.6*(0.75+0.35*sin(uTime*2.6+c1*23.0));\n" +
    "totalEmissiveRadiance += uCrackColor*scorch*scorch*0.09;\n" +
    "totalEmissiveRadiance += uRim*(1.0-smoothstep(0.0,0.12,diss))*0.5*(1.0-arm);\n" +
    "{ vec2 fuv = (vRest.xy - uFace.xy)/uFace.zw + 0.5; if (vRest.z > uFaceZ && fuv.x > 0.0 && fuv.x < 1.0 && fuv.y > 0.0 && fuv.y < 1.0) { float sym = texture2D(uSym, fuv).a*(1.0-tooth); totalEmissiveRadiance += uSymColor*sym*uSymK; diffuseColor.rgb *= 1.0-0.55*sym*min(uSymK,1.0); } }\n";
  var OUT = "{ float fr = pow(1.0-clamp(dot(normal, normalize(vViewPosition)),0.0,1.0), 3.2); gl_FragColor.rgb += uRim*fr*uRimK*(0.25+0.75*ao); gl_FragColor.rgb *= 0.05 + 0.95*smoothstep(0.02, 0.92, body);\n" +
    "vec3 c = gl_FragColor.rgb; c = (c*(2.51*c+0.03))/(c*(2.43*c+0.59)+0.14); gl_FragColor.rgb = pow(clamp(c,0.0,1.0), vec3(1.0/2.2)); }\n";

  function noiseTexture() {   // зелёный канал — это красный со сдвигом (37, 17): так из плоской картинки получается объёмный шум
    var d = new Uint8Array(256 * 256 * 4), x, y, seed = 1234567, tex;
    for (x = 0; x < 256 * 256; x++) { seed = (seed * 16807) % 2147483647; d[x * 4] = (seed >> 7) & 255; }
    for (y = 0; y < 256; y++) for (x = 0; x < 256; x++) d[(y * 256 + x) * 4 + 1] = d[(((y - 17) & 255) * 256 + ((x - 37) & 255)) * 4];
    tex = new THREE.DataTexture(d, 256, 256, THREE.RGBAFormat);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    return tex;
  }

  function skinMaterial(U, env) {
    var m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .45, metalness: .18, skinning: true, morphTargets: true, envMap: env, envMapIntensity: .55 });
    m.onBeforeCompile = function (sh) {
      Object.keys(U).forEach(function (k) { sh.uniforms[k] = U[k]; });
      sh.vertexShader = "attribute vec3 aData; varying vec3 vRest; varying vec3 vData;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vRest = position; vData = aData;");
      sh.fragmentShader = HEAD + sh.fragmentShader.replace("#include <color_fragment>", COLOR).replace("#include <roughnessmap_fragment>", ROUGH)
        .replace("#include <normal_fragment_maps>", BUMP).replace("#include <emissivemap_fragment>", EMIS).replace("#include <encodings_fragment>", OUT);
    };
    return m;
  }

  /* символ кризиса на лице: падающий график; в разгар кризиса — ещё и «$» на лбу */
  function drawSymbol(cv, mood) {
    var x = cv.getContext("2d"); x.clearRect(0, 0, 512, 640); x.strokeStyle = x.fillStyle = "#fff"; x.lineCap = "round"; x.lineJoin = "round"; x.shadowColor = "#fff"; x.shadowBlur = 14;
    function line(p, w) { x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); }
    function head(px, py, ang, s) { x.save(); x.translate(px, py); x.rotate(ang); x.beginPath(); x.moveTo(s, 0); x.lineTo(-s * .6, -s * .7); x.lineTo(-s * .6, s * .7); x.closePath(); x.fill(); x.restore(); }
    if (mood === "hope") { line([112, 520, 190, 436, 246, 466, 262, 330, 300, 240, 398, 118], 17); head(412, 100, -.93, 40); }
    else if (mood !== "calm") {
      line([86, 112, 196, 218, 246, 186, 262, 336, 300, 420, 332, 398, 398, 500], 25); head(416, 524, .93, 52);
      if (mood === "deep") { x.font = "900 118px system-ui,sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("$", 328, 112); line([120, 410, 160, 468, 150, 520], 8); line([410, 340, 430, 396], 8); }
    }
  }
  function eyeTexture(color) {
    var c = document.createElement("canvas"); c.width = 256; c.height = 128; var x = c.getContext("2d");
    x.fillStyle = "#090405"; x.fillRect(0, 0, 256, 128);
    var g = x.createRadialGradient(64, 64, 2, 64, 64, 27); g.addColorStop(0, "#fff7d6"); g.addColorStop(.35, color); g.addColorStop(.8, color); g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g; x.beginPath(); x.arc(64, 64, 27, 0, 7); x.fill(); x.fillStyle = "rgba(0,0,0,.85)"; x.beginPath(); x.ellipse(64, 64, 3.5, 15, 0, 0, 7); x.fill();
    return new THREE.CanvasTexture(c);
  }

  function create(opts) {
    var M = window.GIANT_MESH, S = opts.scale, n = M.count, i, k;

    /* ---------- геометрия ---------- */
    var p16 = new Int16Array(bytes(M.pos)), pos = new Float32Array(n * 3);
    for (i = 0; i < n * 3; i++) pos[i] = p16[i] * M.scale;
    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(M.idx)), 1));
    geo.setAttribute("skinIndex", new THREE.BufferAttribute(Uint16Array.from(new Uint8Array(bytes(M.si))), 4));
    geo.setAttribute("skinWeight", new THREE.BufferAttribute(new Uint8Array(bytes(M.sw)), 4, true));
    geo.setAttribute("aData", new THREE.BufferAttribute(new Uint8Array(bytes(M.data)), 3, true));
    geo.computeVertexNormals();
    var names = ["angry", "closed", "smile"];
    geo.morphTargetsRelative = true;
    geo.morphAttributes.position = names.map(function (name) {
      var m = M.morphs[name], id = new Uint16Array(bytes(m.i)), d = new Int16Array(bytes(m.d)), a = new Float32Array(n * 3), j, c;
      for (j = 0; j < id.length; j++) for (c = 0; c < 3; c++) a[id[j] * 3 + c] = d[j * 3 + c] * m.s;
      return new THREE.BufferAttribute(a, 3);
    });

    /* ---------- скелет ---------- */
    var info = M.bones, bones = [], BI = {}, rest = [], localT = [];
    info.forEach(function (b, j) {
      var bone = new THREE.Bone(); bone.name = b.n; bones.push(bone); BI[b.n] = j; rest.push(arr(b.h));
      localT.push(b.p < 0 ? arr(b.h) : arr(b.h).sub(rest[b.p])); bone.position.copy(localT[j]);
      if (b.p >= 0) bones[b.p].add(bone);
    });
    var wq = info.map(function () { return new THREE.Quaternion(); }), wp = info.map(function () { return V(0, 0, 0); });
    function fk(j) {   // положение кости в координатах модели
      var b = info[j];
      if (b.p < 0) { wq[j].copy(bones[j].quaternion); wp[j].copy(localT[j]); return; }
      wp[j].copy(localT[j]).applyQuaternion(wq[b.p]).add(wp[b.p]); wq[j].copy(wq[b.p]).multiply(bones[j].quaternion);
    }
    function chainTo(name) { var list = [], j = BI[name]; while (j >= 0) { list.unshift(j); j = info[j].p; } return list; }
    function B(name) { return bones[BI[name]]; }

    var face = M.face, symCv = document.createElement("canvas"); symCv.width = 512; symCv.height = 640;
    var symTex = new THREE.CanvasTexture(symCv);
    var U = {
      uSkin: { value: new THREE.Color().fromArray(LOOK.calm.skin) }, uRim: { value: new THREE.Color().fromArray(LOOK.calm.rim) }, uRimK: { value: LOOK.calm.rimK },
      uCrack: { value: 0 }, uCrackColor: { value: new THREE.Color().fromArray(LOOK.calm.crackC) }, uSym: { value: symTex },
      uSymColor: { value: new THREE.Color().fromArray(LOOK.calm.sym) }, uSymK: { value: 0 }, uTime: { value: 0 }, uWaist: { value: M.waist },
      uFace: { value: new THREE.Vector4(0, (face.chin + face.top) / 2, face.half * 2.05, face.top - face.chin) }, uFaceZ: { value: face.ez - .5 }, uNoise: { value: noiseTexture() }
    };
    var mat = skinMaterial(U, opts.env), mesh = new THREE.SkinnedMesh(geo, mat), group = new THREE.Group();
    mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones)); mesh.updateMorphTargets();
    mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh); group.scale.setScalar(S);

    /* ---------- глаза ---------- */
    var eyeMats = [], eyes = M.eyes.map(function (e) {
      var m = new THREE.MeshBasicMaterial({ color: 0xffffff }), s = new THREE.Mesh(new THREE.SphereGeometry(e[3] * .97, 28, 20), m);
      s.position.set(e[0], e[1], e[2] - .012).sub(rest[BI.head]); B("head").add(s); eyeMats.push(m); return s;
    });
    var eyeTex = {};
    function setEyes(mood) { eyeTex[mood] = eyeTex[mood] || eyeTexture(LOOK[mood].eye); eyeMats.forEach(function (m) { m.map = eyeTex[mood]; m.needsUpdate = true; }); }

    /* ---------- кисти ---------- */
    var CURL = [1.02, 1.5, 1.05], THUMB = [.42, .62, .95], RAD = [.135, .115, .095];
    var hands = {};
    SIDES.forEach(function (side) {
      function bi(name) { return BI[name + "." + side]; }
      function head(name) { return rest[bi(name)]; }
      function dirOf(name) { var b = info[bi(name)]; return arr(b.t).sub(arr(b.h)).normalize(); }
      var h = M.hands[side], pn = arr(h.palm).normalize(), wrist = head("wrist");
      var fdir = head("finger3-1").clone().sub(wrist).normalize();
      var H = {
        side: side, sign: side === "L" ? 1 : -1, pn: pn, fdir: fdir,
        restH: basis(fdir, pn).invert(),
        off: arr(h.centre).sub(wrist).addScaledVector(pn, h.thick),
        fingers: [], q: new THREE.Quaternion(), p: V(0, 0, 0), st: null,
        pole: V(side === "L" ? .8 : -.8, -.55, -.55).normalize()
      };
      var S0 = head("upperarm01"), E0 = head("lowerarm01"), W0 = wrist;
      var n0 = E0.clone().sub(S0).cross(W0.clone().sub(E0)).normalize();
      H.L1 = S0.distanceTo(E0); H.L2 = E0.distanceTo(W0);
      H.restU = basis(E0.clone().sub(S0), n0).invert(); H.restF = basis(W0.clone().sub(E0), n0).invert();
      H.foreAxis = W0.clone().sub(E0).normalize();
      H.spineChain = chainTo("shoulder01." + side);
      var middle = head("finger3-1");
      for (var f = 1; f <= 5; f++) {
        var names3 = [1, 2, 3].map(function (j) { return "finger" + f + "-" + j; });
        var F = { thumb: f === 1, meta: f === 1 ? -1 : bi("metacarpal" + (f - 1)), ids: names3.map(bi), c: .3, offs: [], axes: [], rad: RAD.slice() };
        var toward = head("finger5-1").clone().sub(head("finger1-1")).normalize();
        names3.forEach(function (name, j) {
          var d = dirOf(name), to = f === 1 ? toward.clone().multiplyScalar(.6).addScaledVector(pn, .8) : pn;
          F.axes.push(d.clone().cross(to).normalize());
        });
        var d0 = dirOf(names3[0]), away = head(names3[0]).clone().sub(f === 1 ? head("finger2-1") : middle);
        F.spreadAxis = pn.clone().multiplyScalar(pn.clone().cross(d0).dot(away) < 0 ? -1 : 1);
        F.spreadK = [.3, .16, 0, .13, .27][f - 1];
        if (F.meta >= 0) { F.metaAxis = dirOf("metacarpal" + (f - 1)).cross(pn).normalize(); F.metaOff = head("metacarpal" + (f - 1)).clone().sub(wrist); F.baseOff = head(names3[0]).clone().sub(head("metacarpal" + (f - 1))); }
        else F.baseOff = head(names3[0]).clone().sub(wrist);
        F.offs = [head(names3[1]).clone().sub(head(names3[0])), head(names3[2]).clone().sub(head(names3[1])), arr(info[bi(names3[2])].t).sub(head(names3[2]))];
        F.pts = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
        H.fingers.push(F);
      }
      hands[side] = H;
    });

    var qT = new THREE.Quaternion(), qS = new THREE.Quaternion(), qC = new THREE.Quaternion();
    function pointFinger(H, F, curl, spread, cup) {   // повороты суставов и положение пальца
      var q = qT.copy(H.q), p = F.pts[0].copy(H.p), j;
      if (F.meta >= 0) {
        bones[F.meta].quaternion.setFromAxisAngle(F.metaAxis, cup);
        p.add(F.metaOff.clone().applyQuaternion(q)); q.multiply(bones[F.meta].quaternion);
      }
      p.add(F.baseOff.clone().applyQuaternion(q));
      for (j = 0; j < 3; j++) {
        qC.setFromAxisAngle(F.axes[j], curl * (F.thumb ? THUMB[j] : CURL[j]));
        if (!j) qC.premultiply(qS.setFromAxisAngle(F.spreadAxis, spread * F.spreadK));
        bones[F.ids[j]].quaternion.copy(qC); q.multiply(qC);
        F.pts[j + 1].copy(F.offs[j]).applyQuaternion(q).add(F.pts[j]);
      }
    }
    var cm = V(0, 0, 0), sq = V(1, 1, 1), rm = 1, tmp = V(0, 0, 0), tmp2 = V(0, 0, 0);
    function inside(pt, r) { return tmp.copy(pt).sub(cm).divide(sq).length() < rm + r; }
    function touches(F) {
      for (var j = 1; j < 4; j++) {
        var r = F.rad[j - 1] * (F.thumb ? 1.2 : 1);
        if (inside(F.pts[j], r) || inside(tmp2.copy(F.pts[j]).add(F.pts[j - 1]).multiplyScalar(.5), r)) return true;
      }
      return false;
    }

    /* ---------- настроение и поза тела ---------- */
    var mood = "", cur = { jaw: 0, pitch: .12, angry: 0, closed: 1, smile: .4 }, look = { x: 0, y: 0 }, lean = { x: 0, y: 0 }, blink = 3, T = 0, symFade = 0, nextMood = null;
    function setMood(m, instant) {
      if (m === mood) return;
      mood = m;
      if (instant || !nextMood) { drawSymbol(symCv, m); symTex.needsUpdate = true; setEyes(m); symFade = 1; nextMood = m; }
      else { nextMood = m; symFade = -1; }
    }

    /* пружина: быстро, но мягко — как живая мышца */
    function spring(o, key, target, dt, stiff, drag) {
      var v = key + "V", h = Math.min(dt, .1), steps = Math.ceil(h / .008), s;
      o[v] = o[v] || 0; h /= steps || 1;
      for (s = 0; s < steps; s++) { o[v] += ((target - o[key]) * stiff - o[v] * drag) * h; o[key] += o[v] * h; }
    }
    function smoothHand(H, t, dt, snap) {
      var s = H.st;
      if (!s || snap) { s = H.st = { u: t.u.clone().normalize(), f: t.f.clone().normalize(), lift: t.lift, spread: t.spread, press: t.press, cup: t.cup, c: t.curl.slice() }; s.cv = [{ v: s.c[0] }, { v: s.c[1] }, { v: s.c[2] }, { v: s.c[3] }, { v: s.c[4] }]; return s; }
      var k = 1 - Math.exp(-dt * 13), i;
      s.u.lerp(t.u, k).normalize(); s.f.lerp(t.f, k).normalize();
      spring(s, "lift", t.lift, dt, 260, 27); spring(s, "spread", t.spread, dt, 150, 20);
      s.press = damp(s.press, t.press, 10, dt); s.cup = damp(s.cup, t.cup, 8, dt);
      for (i = 0; i < 5; i++) { spring(s.cv[i], "v", t.curl[i], dt, 300 - i * 34, 27 - i * 1.5); s.c[i] = s.cv[i].v; }   // указательный быстрее мизинца
      return s;
    }

    var segs = [];
    for (k = 0; k < 32; k++) segs.push({ a: V(0, -99, 0), b: V(0, -99, 0), r: .1, press: 0 });

    function solveHand(H, t, st, dt, snap, seg) {
      var side = H.side;
      var s = smoothHand(H, t, dt, snap), u = s.u;
      var f = s.f.clone().addScaledVector(u, -s.f.dot(u)).normalize();
      var qH = basis(f, u.clone().negate()).multiply(H.restH);
      var reff = rm / Math.sqrt(Math.pow(u.x / sq.x, 2) + Math.pow(u.y / sq.y, 2) + Math.pow(u.z / sq.z, 2));
      var palm = u.clone().multiplyScalar(reff + s.lift / S).add(cm);
      var tremble = st.strain * .035;
      if (tremble) palm.add(V((Math.random() - .5) * tremble, (Math.random() - .5) * tremble, (Math.random() - .5) * tremble));
      var W = palm.sub(H.off.clone().applyQuaternion(qH));
      var sh = BI["upperarm01." + side], parent = info[sh].p, Sp = localT[sh].clone().applyQuaternion(wq[parent]).add(wp[parent]);
      var dir = W.clone().sub(Sp), D = Math.max(Math.abs(H.L1 - H.L2) + .08, Math.min(dir.length(), H.L1 + H.L2 - .015)); dir.normalize();
      var cosA = Math.max(-1, Math.min(1, (H.L1 * H.L1 + D * D - H.L2 * H.L2) / (2 * H.L1 * D))), sinA = Math.sqrt(1 - cosA * cosA);
      var perp = H.pole.clone().addScaledVector(dir, -H.pole.dot(dir)).normalize();
      var E = dir.clone().multiplyScalar(H.L1 * cosA).addScaledVector(perp, H.L1 * sinA).add(Sp), Wr = dir.clone().multiplyScalar(D).add(Sp);
      var n1 = perp.clone().cross(dir).normalize();
      var qU = basis(E.clone().sub(Sp), n1).multiply(H.restU), qF = basis(Wr.sub(E), n1).multiply(H.restF);
      B("upperarm01." + side).quaternion.copy(wq[parent]).invert().multiply(qU);
      B("lowerarm01." + side).quaternion.copy(qU).invert().multiply(qF);
      // поворот кисти частично берёт на себя предплечье — так кожа не скручивается
      var rel = qF.clone().invert().multiply(qH); if (rel.w < 0) rel.set(-rel.x, -rel.y, -rel.z, -rel.w);
      var ax = H.foreAxis, d = rel.x * ax.x + rel.y * ax.y + rel.z * ax.z;
      var twist = new THREE.Quaternion(ax.x * d, ax.y * d, ax.z * d, rel.w).normalize();
      var la2 = B("lowerarm02." + side); la2.quaternion.set(0, 0, 0, 1).slerp(twist, .65);
      var qL2 = qF.clone().multiply(la2.quaternion);
      B("wrist." + side).quaternion.copy(qL2).invert().multiply(qH);
      var i2 = BI["lowerarm02." + side], iw = BI["wrist." + side];
      H.p.copy(E).add(localT[i2].clone().applyQuaternion(qF)).add(localT[iw].clone().applyQuaternion(qL2));
      H.q.copy(qH);

      H.fingers.forEach(function (F, n) {
        var idle = snap ? 0 : Math.sin(T * 2.1 + n * 1.35 + H.sign) * .035 * (1 - Math.min(1, st.strain * 2));
        var want = s.c[n] + idle, c = want, lo, hi, it;
        pointFinger(H, F, c, s.spread, F.meta >= 0 && n > 2 ? s.cup * (n - 2) * .09 : 0);
        var cup = F.meta >= 0 && n > 2 ? s.cup * (n - 2) * .09 : 0;
        if (touches(F)) {
          lo = -.5; hi = want;
          for (it = 0; it < 8; it++) { c = (lo + hi) / 2; pointFinger(H, F, c, s.spread, cup); if (touches(F)) hi = c; else lo = c; }
          c = lo;
        }
        c += s.press * (1 - n * .08);
        F.c = snap ? c : damp(F.c, c, 28, dt);
        pointFinger(H, F, F.c, s.spread, cup);
      });

      // капсулы пальцев в мировых координатах — для тени и свечения на шаре
      var g = group.position, m = H.fingers[2].pts[0];
      function put(a, b, r) { var o = segs[seg++]; o.a.copy(a).multiplyScalar(S).add(g); o.b.copy(b).multiplyScalar(S).add(g); o.r = r * S; o.press = s.press; }
      put(H.p, m, .42);
      H.fingers.forEach(function (F) { for (var j = 0; j < 3; j++) put(F.pts[j], F.pts[j + 1], F.rad[j] * 1.15); });
      return seg;
    }

    var spine = ["spine05", "spine04", "spine03", "spine02", "spine01"];
    function update(dt, st) {
      /* st: { center, radius, squash, hands: {L, R}, lookAt, strain, roar, effort, snap, T } */
      T = st.T;
      var L = LOOK[mood], k = st.snap ? 1 : Math.min(1, dt * 2.2), c = new THREE.Color();
      U.uTime.value = T;
      U.uSkin.value.lerp(c.fromArray(L.skin), k); U.uRim.value.lerp(c.fromArray(L.rim), k); U.uCrackColor.value.lerp(c.fromArray(L.crackC), k);
      U.uRimK.value = damp(U.uRimK.value, L.rimK, 2.2, st.snap ? 1 : dt);
      U.uCrack.value = st.snap ? L.crack : U.uCrack.value + Math.max(-dt * .5, Math.min(dt * .32, L.crack - U.uCrack.value));   // трещины растут на глазах
      if (symFade < 0) { symFade += dt * 3; if (symFade >= 0) { drawSymbol(symCv, nextMood); symTex.needsUpdate = true; setEyes(nextMood); symFade = .01; } }
      else symFade = Math.min(1, symFade + dt * 2);
      U.uSymColor.value.fromArray(LOOK[nextMood].sym);
      U.uSymK.value = LOOK[nextMood].symK * Math.abs(symFade) * (mood === "deep" ? 1 + .22 * Math.sin(T * 7) : 1);

      /* дыхание, наклон к жертве, взгляд, рёв */
      var br = st.snap ? 0 : Math.sin(T * (mood === "deep" ? 3.4 : mood === "alarm" ? 2.3 : 1.5)), bk = mood === "deep" ? 1.8 : 1;
      lean.x = damp(lean.x, st.effort * .17, 3.5, st.snap ? 1 : dt); lean.y = damp(lean.y, st.lookAt ? Math.max(-.22, Math.min(.22, st.lookAt.x * .12)) : 0, 2.5, st.snap ? 1 : dt);
      spine.forEach(function (name, j) { B(name).rotation.set(lean.x * [.5, .5, 0, 0, 0][j] + (j > 1 ? br * .011 * bk : 0), lean.y * .2, 0); });
      var tx = 0, ty = 0;
      cm.copy(st.center).sub(group.position).divideScalar(S); rm = st.radius / S; sq.copy(st.squash);
      if (st.lookAt) {
        var to = st.lookAt.clone().sub(group.position).divideScalar(S).sub(rest[BI.head]);
        ty = Math.max(-.45, Math.min(.45, Math.atan2(to.x, Math.max(to.z, 1.5)) * 1.1)); tx = Math.max(-.05, Math.min(.07, -Math.atan2(to.y, Math.max(to.z, 1.5)) * .12));
      }
      look.y = damp(look.y, ty, 4, st.snap ? 1 : dt); look.x = damp(look.x, L.pitch + tx, 3, st.snap ? 1 : dt);
      B("neck01").rotation.set(-lean.x * .45 + br * .008, look.y * .2, 0);
      B("neck03").rotation.set(look.x * .4, look.y * .35, 0);
      B("head").rotation.set(look.x * .6 - lean.x * .25, look.y * .45, st.snap ? 0 : Math.sin(T * .8) * (mood === "deep" ? .06 : .018));
      cur.jaw = damp(cur.jaw, L.jaw + st.roar * .12, 6, st.snap ? 1 : dt);
      B("jaw").rotation.x = cur.jaw + (mood === "deep" && !st.snap ? Math.sin(T * 11) * .018 : 0);
      SIDES.forEach(function (side) { var sg = side === "L" ? 1 : -1; B("clavicle." + side).rotation.set(0, 0, sg * (st.effort * .09 + br * .012 * bk)); });
      var done = {};
      SIDES.forEach(function (side) { hands[side].spineChain.forEach(function (j) { if (!done[j]) { fk(j); done[j] = 1; } }); });

      var seg = 0;
      SIDES.forEach(function (side) { seg = solveHand(hands[side], st.hands[side], st, dt, st.snap, seg); });

      /* веки и мимика */
      ["angry", "closed", "smile"].forEach(function (name) { cur[name] = damp(cur[name], L[name], name === "closed" ? 5 : 3, st.snap ? 1 : dt); });
      var wink = 0;
      if (mood === "alarm" || mood === "hope") { blink -= dt; if (blink < 0) blink = 2.2 + Math.random() * 3; if (blink < .16) wink = Math.sin(blink / .16 * Math.PI); }
      mesh.morphTargetInfluences[0] = cur.angry; mesh.morphTargetInfluences[1] = Math.min(1, cur.closed + wink); mesh.morphTargetInfluences[2] = cur.smile;
      var shut = mesh.morphTargetInfluences[1];
      eyes.forEach(function (e) { e.rotation.set(Math.max(-.2, Math.min(.3, look.x * .5)), look.y * .5, 0); });
      eyeMats.forEach(function (m) { m.color.setScalar(1 - Math.min(.97, shut * 1.05)); });
    }

    return {
      group: group, mesh: mesh, segments: segs, setMood: setMood, update: update,
      dispose: function () { geo.dispose(); mat.dispose(); symTex.dispose(); U.uNoise.value.dispose(); Object.keys(eyeTex).forEach(function (k) { eyeTex[k].dispose(); }); eyes.forEach(function (e) { e.geometry.dispose(); e.material.dispose(); }); }
    };
  }

  window.Titan = { create: create };
})();
