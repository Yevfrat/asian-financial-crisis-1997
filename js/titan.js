/* Великан «Кризис»: демон в худи с капюшоном — видно только горящие глаза.
   Тело и скелет — модель MakeHuman (CC0), одежда и когти построены по ней (js/giant-mesh.js).
   Руки управляются обратной кинематикой, каждый палец сгибается, пока не коснётся шара. */
(function () {
  var SIDES = ["L", "R"];   // L — левая рука великана (на экране справа)
  /* как демон выглядит в каждом настроении: от дремлющей тени до разъярённого пламени в глазах */
  var LOOK = {
    calm:  { cloth: [.008, .011, .022], skin: [.075, .055, .055], rim: [.2, .45, 1],    rimK: .75, eye: [.18, .55, 1],  eyeK: .55, open: .26, slant: .04, flame: 0,   pitch: .09 },
    alarm: { cloth: [.008, .004, .006], skin: [.05, .03, .03],    rim: [1, .08, .13],   rimK: .6,  eye: [1, .2, .03],   eyeK: 1,   open: .9,  slant: .17, flame: .35, pitch: .09 },
    deep:  { cloth: [.004, .002, .003], skin: [.032, .017, .017], rim: [1, .045, .035], rimK: .85, eye: [1, .09, .005], eyeK: 1.35, open: 1.15, slant: .26, flame: 1,  pitch: .06 },
    hope:  { cloth: [.006, .016, .014], skin: [.085, .068, .058], rim: [.12, .95, .62], rimK: .65, eye: [.2, 1, .65],   eyeK: .8,  open: .6,  slant: -.03, flame: 0,  pitch: .07 }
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

  /* ---------- общее для кожи и ткани ---------- */
  var NOISE = "uniform sampler2D uNoise;\n" +
    "float gNoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); vec2 rg = texture2D(uNoise, (i.xy + vec2(37.0,17.0)*i.z + f.xy + 0.5)/256.0).yx; return mix(rg.x, rg.y, f.z); }\n";   // объёмный шум из текстуры — в разы быстрее формул
  var FADE = "float arm = smoothstep(2.7, 3.4, abs(vRest.x)); float body = max(smoothstep(uWaist+0.15, uWaist+2.7, vRest.y), arm);\n" +
    "float diss = body*3.2 - (gNoise(vRest*3.0 + vec3(0.0,-uTime*0.3,0.0))*0.55 + gNoise(vRest*9.0 + vec3(0.0,-uTime*0.7,0.0))*0.42); if (diss < 0.0) discard;\n";   // низ растворяется в угли
  var TONE = "gl_FragColor.rgb *= 0.05 + 0.95*smoothstep(0.02, 0.92, body); vec3 c = gl_FragColor.rgb; c = (c*(2.51*c+0.03))/(c*(2.43*c+0.59)+0.14); gl_FragColor.rgb = pow(clamp(c,0.0,1.0), vec3(1.0/2.2));";
  function bump(height, depth) {
    return "#include <normal_fragment_maps>\n{ float gH = " + height + "; vec3 gSx = dFdx(-vViewPosition), gSy = dFdy(-vViewPosition); vec3 gRa = cross(gSy, normal), gRb = cross(normal, gSx); float gDet = dot(gSx, gRa); vec3 gGrad = sign(gDet)*(dFdx(gH)*gRa + dFdy(gH)*gRb); normal = normalize(abs(gDet)*normal - " + depth + "*gGrad); }\n";
  }

  /* ---------- кожа: только кисти (лица нет — под капюшоном сплошная тьма) ---------- */
  var SKIN = {
    head: "varying vec3 vRest; varying vec3 vData;\nuniform vec3 uSkin, uRim; uniform float uRimK, uTime, uWaist;\n" + NOISE,
    color: "#include <color_fragment>\n" + FADE +
      "float gN1 = gNoise(vRest*1.7), gN2 = gNoise(vRest*5.5+11.0), gN3 = gNoise(vRest*21.0);\n" +
      "float ao = clamp(vData.x, 0.0, 1.0), nail = vData.y;\n" +
      "vec3 skin = uSkin*(0.7+0.6*gN1)*(0.85+0.3*gN3);\n" +
      "skin = mix(skin, skin*vec3(1.25,0.8,0.75), smoothstep(0.45,0.82,gN2)*0.45);\n" +
      "diffuseColor.rgb = mix(skin, vec3(0.008,0.005,0.005), nail);\n" +
      "diffuseColor.rgb *= 0.18 + 0.82*ao*ao;\n",
    rough: "#include <roughnessmap_fragment>\n roughnessFactor = clamp(mix(0.52, 0.18, nail) + (gN3-0.5)*0.24 + (gN2-0.5)*0.16, 0.08, 1.0);\n",
    bump: bump("gNoise(vRest*36.0)*0.55 + gNoise(vRest*12.0)*0.9", "0.0085"),
    out: "{ float fr = pow(1.0-clamp(dot(normal, normalize(vViewPosition)),0.0,1.0), 3.4); gl_FragColor.rgb = gl_FragColor.rgb*0.85 + uRim*fr*uRimK*0.7*(0.25+0.75*ao);\n" +
      TONE + " }\n"
  };

  /* ---------- ткань худи и когти (одна сетка: различаются по vData.y) ---------- */
  var CLOTH = {
    head: "varying vec3 vRest; varying vec3 vData; varying vec3 vPos;\nuniform vec3 uCloth, uRim, uEye, uEyeColor; uniform float uRimK, uEyeK, uTime, uWaist;\n" + NOISE,
    color: "#include <color_fragment>\n" + FADE +
      "float ao = clamp(vData.x, 0.0, 1.0), claw = step(0.75, vData.y), hem = step(0.25, vData.y)*(1.0 - claw);\n" +
      "float gW = gNoise(vRest*34.0), gB = gNoise(vRest*2.4), gF = gNoise(vRest*8.0+5.0);\n" +
      "vec3 cloth = uCloth*(0.65+0.7*gB)*(0.75+0.5*gW)*(0.85+0.3*gF)*(1.0 + 0.8*hem);\n" +
      "diffuseColor.rgb = mix(cloth*(0.2+0.8*ao*ao), vec3(0.006,0.004,0.004), claw);\n",
    rough: "#include <roughnessmap_fragment>\n roughnessFactor = mix(0.92, 0.16, claw);\n",
    metal: "#include <metalnessmap_fragment>\n metalnessFactor = mix(0.0, 0.5, claw);\n",
    bump: bump("(gNoise(vRest*46.0)*0.3 + gNoise(vRest*13.0)*0.4 + gNoise(vRest*4.0)*0.8)*(1.0 - claw)", "0.011"),
    emis: "#include <emissivemap_fragment>\n" +
      "totalEmissiveRadiance += uRim*(1.0-smoothstep(0.0,0.12,diss))*0.45*(1.0-arm);\n" +
      "if (!gl_FrontFacing) totalEmissiveRadiance += uEyeColor*uEyeK*0.05*smoothstep(1.5, 0.35, length(vPos - uEye));\n",   // отсвет глаз внутри капюшона
    out: "{ float fr = pow(1.0-clamp(dot(normal, normalize(vViewPosition)),0.0,1.0), 4.2);\n" +   // тонкая кромка света по силуэту
      "if (gl_FrontFacing) gl_FragColor.rgb = gl_FragColor.rgb*0.75 + uRim*fr*uRimK*0.45*(0.2+0.8*ao); else gl_FragColor.rgb = gl_FragColor.rgb*0.04 + totalEmissiveRadiance;\n" +
      TONE + " }\n"
  };

  function noiseTexture() {   // зелёный канал — это красный со сдвигом (37, 17): так из плоской картинки получается объёмный шум
    var d = new Uint8Array(256 * 256 * 4), x, y, seed = 1234567, tex;
    for (x = 0; x < 256 * 256; x++) { seed = (seed * 16807) % 2147483647; d[x * 4] = (seed >> 7) & 255; }
    for (y = 0; y < 256; y++) for (x = 0; x < 256; x++) d[(y * 256 + x) * 4 + 1] = d[(((y - 17) & 255) * 256 + ((x - 37) & 255)) * 4];
    tex = new THREE.DataTexture(d, 256, 256, THREE.RGBAFormat);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    return tex;
  }

  function patch(m, U, parts) {
    m.onBeforeCompile = function (sh) {
      Object.keys(U).forEach(function (k) { sh.uniforms[k] = U[k]; });
      sh.vertexShader = "attribute vec3 aData; varying vec3 vRest; varying vec3 vData; varying vec3 vPos;\n" +
        sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vRest = position; vData = aData;")
          .replace("#include <skinning_vertex>", "#include <skinning_vertex>\n vPos = transformed;");
      var f = parts.head + sh.fragmentShader.replace("#include <color_fragment>", parts.color).replace("#include <roughnessmap_fragment>", parts.rough)
        .replace("#include <normal_fragment_maps>", parts.bump).replace("#include <encodings_fragment>", parts.out);
      if (parts.metal) f = f.replace("#include <metalnessmap_fragment>", parts.metal);
      if (parts.emis) f = f.replace("#include <emissivemap_fragment>", parts.emis);
      sh.fragmentShader = f;
    };
    m.customProgramCacheKey = function () { return parts.head; };
    return m;
  }

  /* ---------- горящие глаза: узкий миндаль, ядро и ореол ---------- */
  function almondTexture() {
    var c = document.createElement("canvas"); c.width = 256; c.height = 128; var x = c.getContext("2d");
    x.fillStyle = x.shadowColor = "#fff"; x.shadowBlur = 20;
    x.beginPath(); x.moveTo(30, 76); x.quadraticCurveTo(100, 20, 228, 40); x.quadraticCurveTo(168, 108, 30, 76); x.fill(); x.fill();
    return new THREE.CanvasTexture(c);
  }
  function glowTexture() {
    var c = document.createElement("canvas"); c.width = c.height = 128; var x = c.getContext("2d");
    var g = x.createRadialGradient(64, 64, 0, 64, 64, 63); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.25, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function decode(d) {
    var n = d.count, p16 = new Int16Array(bytes(d.pos)), pos = new Float32Array(n * 3), i;
    for (i = 0; i < n * 3; i++) pos[i] = p16[i] * d.scale;
    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(d.idx)), 1));
    geo.setAttribute("skinIndex", new THREE.BufferAttribute(Uint16Array.from(new Uint8Array(bytes(d.si))), 4));
    geo.setAttribute("skinWeight", new THREE.BufferAttribute(new Uint8Array(bytes(d.sw)), 4, true));
    geo.setAttribute("aData", new THREE.BufferAttribute(new Uint8Array(bytes(d.data)), 3, true));
    geo.computeVertexNormals();
    return geo;
  }

  function create(opts) {
    var M = window.GIANT_MESH, S = opts.scale, k;
    var geo = decode(M), robeGeo = decode(M.robe);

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

    var noise = noiseTexture(), L0 = LOOK.calm;
    function col(a) { return new THREE.Color().fromArray(a); }
    var shared = { uRim: { value: col(L0.rim) }, uRimK: { value: L0.rimK }, uTime: { value: 0 }, uWaist: { value: M.waist }, uNoise: { value: noise } };
    var uSkin = { value: col(L0.skin) }, uCloth = { value: col(L0.cloth) }, uEye = { value: V(0, 8.2, 1.6) }, uEyeColor = { value: col(L0.eye) }, uEyeK = { value: L0.eyeK };
    var mat = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5, metalness: .12, skinning: true, envMap: opts.env, envMapIntensity: .45 }),
      Object.assign({ uSkin: uSkin }, shared), SKIN);
    var robeMat = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .92, metalness: 0, skinning: true, side: THREE.DoubleSide, envMap: opts.env, envMapIntensity: .22 }),
      Object.assign({ uCloth: uCloth, uEye: uEye, uEyeColor: uEyeColor, uEyeK: uEyeK }, shared), CLOTH);

    var mesh = new THREE.SkinnedMesh(geo, mat), robe = new THREE.SkinnedMesh(robeGeo, robeMat), group = new THREE.Group();
    mesh.add(bones[0]); mesh.updateMatrixWorld(true);
    var skeleton = new THREE.Skeleton(bones);
    mesh.bind(skeleton); robe.bind(skeleton, mesh.bindMatrix);
    mesh.frustumCulled = robe.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = robe.castShadow = robe.receiveShadow = true;
    group.add(mesh, robe); group.scale.setScalar(S);

    /* ---------- глаза ---------- */
    var almond = almondTexture(), glow = glowTexture(), plane = new THREE.PlaneGeometry(1, 1);
    function lamp(map, w, h) {
      var m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      m.scale.set(w, h, 1); m.renderOrder = 3; return m;
    }
    var eyes = M.eyes.map(function (e) {
      var sx = e[0] > 0 ? 1 : -1, at = V(sx * .31, e[1] - .02, 1.68).sub(rest[BI.head]);
      var g = new THREE.Group(); g.position.copy(at); B("head").add(g);
      var halo = lamp(glow, 1.15, .78), body = lamp(almond, .62, .31), core = lamp(almond, .36, .17);
      halo.position.z = -.02; core.position.set(.02, 0, .01);
      g.add(halo, body, core);
      var flames = [], i;
      for (i = 0; i < 7; i++) {
        var f = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        f.renderOrder = 3; B("head").add(f); flames.push(f);
      }
      return { sx: sx, at: at, g: g, halo: halo, body: body, core: core, flames: flames };
    });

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
    var mood = "", cur = { pitch: L0.pitch, open: L0.open, slant: L0.slant, flame: 0 }, look = { x: 0, y: 0 }, lean = { x: 0, y: 0 }, blink = 3, T = 0;
    function setMood(m) { mood = m; }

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
        var cup = F.meta >= 0 && n > 2 ? s.cup * (n - 2) * .09 : 0;
        pointFinger(H, F, c, s.spread, cup);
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

    var spine = ["spine05", "spine04", "spine03", "spine02", "spine01"], headChain = chainTo("head"), tint = new THREE.Color(), white = new THREE.Color(1, 1, 1);
    function updateEyes(dt, st, L) {
      var snap = st.snap ? 1 : dt, wink = 0;
      cur.open = damp(cur.open, L.open, 5, snap); cur.slant = damp(cur.slant, L.slant, 4, snap); cur.flame = damp(cur.flame, st.snap ? 0 : L.flame, 2, snap);
      uEyeColor.value.lerp(tint.fromArray(L.eye), st.snap ? 1 : Math.min(1, dt * 3));
      uEyeK.value = damp(uEyeK.value, L.eyeK, 3, snap);
      if (!st.snap && (mood === "alarm" || mood === "hope")) { blink -= dt; if (blink < 0) blink = 2.2 + Math.random() * 3; if (blink < .16) wink = Math.sin(blink / .16 * Math.PI); }
      var fire = mood === "deep" && !st.snap ? 1 + .13 * Math.sin(T * 17) + .09 * Math.sin(T * 29) : 1;
      var power = uEyeK.value * fire + st.roar * .5, big = 1 + st.roar * .22, open = Math.max(.04, cur.open * (1 - wink * .92));
      eyes.forEach(function (e) {
        e.g.rotation.z = e.sx * cur.slant;
        e.body.scale.set(e.sx * .62 * big, .31 * open * big, 1); e.core.scale.set(e.sx * .36 * big, .17 * open * big, 1);
        e.core.position.x = e.sx * .02;
        e.halo.scale.set(1.15 * big, .78 * Math.min(1, .35 + open) * big, 1);
        e.body.material.color.copy(uEyeColor.value); e.body.material.opacity = Math.min(1, power);
        e.core.material.color.copy(uEyeColor.value).lerp(white, .62); e.core.material.opacity = Math.min(1, power);
        e.halo.material.color.copy(uEyeColor.value); e.halo.material.opacity = Math.min(1, .5 * power);
        // язычки пламени из глаз
        e.flames.forEach(function (f, i) {
          var p = (T * .85 + i / 7 + (e.sx > 0 ? .07 : 0)) % 1;
          f.visible = cur.flame > .03;
          f.position.set(e.at.x + e.sx * (.12 + p * .42) + Math.sin(p * 7 + i) * .045, e.at.y + .03 + p * p * .62 + p * .2, e.at.z - .01);
          var s = .38 * (1 - p) + .06; f.scale.set(s, s * 1.4, 1);
          f.material.color.copy(uEyeColor.value); f.material.opacity = cur.flame * Math.min(1, (1 - p) * 1.15);
        });
      });
    }

    function update(dt, st) {
      /* st: { center, radius, squash, hands: {L, R}, lookAt, strain, roar, effort, snap, T } */
      T = st.T;
      var L = LOOK[mood], k = st.snap ? 1 : Math.min(1, dt * 2.2), c = new THREE.Color();
      shared.uTime.value = T;
      uSkin.value.lerp(c.fromArray(L.skin), k); uCloth.value.lerp(c.fromArray(L.cloth), k); shared.uRim.value.lerp(c.fromArray(L.rim), k);
      shared.uRimK.value = damp(shared.uRimK.value, L.rimK, 2.2, st.snap ? 1 : dt);

      /* дыхание, наклон к жертве, взгляд, рёв */
      var br = st.snap ? 0 : Math.sin(T * (mood === "deep" ? 3.4 : mood === "alarm" ? 2.3 : 1.5)), bk = mood === "deep" ? 1.8 : 1;
      lean.x = damp(lean.x, st.effort * .17, 3.5, st.snap ? 1 : dt); lean.y = damp(lean.y, st.lookAt ? Math.max(-.22, Math.min(.22, st.lookAt.x * .12)) : 0, 2.5, st.snap ? 1 : dt);
      spine.forEach(function (name, j) { B(name).rotation.set(lean.x * [.5, .5, 0, 0, 0][j] + (j > 1 ? br * .011 * bk : 0), lean.y * .2, 0); });
      var tx = 0, ty = 0;
      cm.copy(st.center).sub(group.position).divideScalar(S); rm = st.radius / S; sq.copy(st.squash);
      if (st.lookAt) {
        var to = st.lookAt.clone().sub(group.position).divideScalar(S).sub(rest[BI.head]);
        ty = Math.max(-.4, Math.min(.4, Math.atan2(to.x, Math.max(to.z, 1.5)))); tx = Math.max(-.05, Math.min(.07, -Math.atan2(to.y, Math.max(to.z, 1.5)) * .12));
      }
      look.y = damp(look.y, ty, 4, st.snap ? 1 : dt); look.x = damp(look.x, L.pitch + tx - st.roar * .09, 3, st.snap ? 1 : dt);
      B("neck01").rotation.set(-lean.x * .45 + br * .008, look.y * .2, 0);
      B("neck03").rotation.set(look.x * .4, look.y * .35, 0);
      B("head").rotation.set(look.x * .6 - lean.x * .25, look.y * .45, st.snap ? 0 : Math.sin(T * .8) * (mood === "deep" ? .06 : .018));
      SIDES.forEach(function (side) { var sg = side === "L" ? 1 : -1; B("clavicle." + side).rotation.set(0, 0, sg * (st.effort * .09 + br * .012 * bk)); });
      var done = {};
      SIDES.forEach(function (side) { hands[side].spineChain.forEach(function (j) { if (!done[j]) { fk(j); done[j] = 1; } }); });
      headChain.forEach(function (j) { fk(j); });
      uEye.value.set(0, 8.2, 1.68).sub(rest[BI.head]).applyQuaternion(wq[BI.head]).add(wp[BI.head]);

      var seg = 0;
      SIDES.forEach(function (side) { seg = solveHand(hands[side], st.hands[side], st, dt, st.snap, seg); });
      updateEyes(dt, st, L);
    }

    return {
      group: group, mesh: mesh, segments: segs, setMood: setMood, update: update,
      dispose: function () {
        geo.dispose(); robeGeo.dispose(); mat.dispose(); robeMat.dispose(); noise.dispose(); almond.dispose(); glow.dispose(); plane.dispose();
        eyes.forEach(function (e) { [e.halo, e.body, e.core].concat(e.flames).forEach(function (o) { o.material.dispose(); }); });
      }
    };
  }

  window.Titan = { create: create };
})();
