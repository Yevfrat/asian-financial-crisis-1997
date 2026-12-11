/* Глобус (Three.js r128) + общий помощник Sim3D для симуляторов. */
(function () {
  var REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MOBILE = Math.min(window.innerWidth, 900) < 700;
  var PR = Math.min(window.devicePixelRatio || 1, 2);
  window.REDUCED = REDUCED;

  function ll(lat, lon, r) {
    var p = (90 - lat) * Math.PI / 180, t = (lon + 180) * Math.PI / 180;
    return new THREE.Vector3(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t));
  }
  function ease(x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }

  var G = { cities: {}, picks: [], bars: [], labels: [], arcLines: [], extraM: [], onPick: null, fly: null, cur: null, off: { x: .5, y: .5 }, offT: { x: .5, y: .5 }, sunK: 0, sunT: 0, markScale: 1, sunAz: 2.62, sunAzT: 2.62, barLabels: [] };
  window.Globe = G;

  G.init = function (canvas, wrap) {
    var D = window.DATA;
    var scene = new THREE.Scene();
    var cam = new THREE.PerspectiveCamera(45, 1, .1, 100);
    cam.position.copy(ll(18, 112, 3.4));
    var rn = new THREE.WebGLRenderer({ canvas: canvas, antialias: !MOBILE, alpha: true });
    rn.setPixelRatio(PR);
    G.scene = scene; G.cam = cam; G.rn = rn; G.wrap = wrap;

    scene.add(new THREE.AmbientLight(0x8899cc, .9));
    var dl = new THREE.DirectionalLight(0xffffff, .9); dl.position.set(3, 2, 4); scene.add(dl);

    var globe = new THREE.Group(); scene.add(globe); G.globe = globe;
    // карта на сфере: холст (equirectangular) с неоновыми контурами
    var MW = MOBILE ? 1024 : 2048, MH = MW / 2, mc = document.createElement("canvas"); mc.width = MW; mc.height = MH;
    var mx = mc.getContext("2d"), mtex = new THREE.CanvasTexture(mc); mtex.anisotropy = 4;
    function X(lon) { return (lon + 180) / 360 * MW; } function Y(lat) { return (90 - lat) / 180 * MH; }
    function path(r) { mx.beginPath(); for (var q = 0; q < r.length; q += 2) { if (q) mx.lineTo(X(r[q]), Y(r[q + 1])); else mx.moveTo(X(r[q]), Y(r[q + 1])); } mx.closePath(); }
    G.paint = function (active, solo) {
      var GEO = window.GEO; if (!GEO) return;
      mx.shadowBlur = 0; mx.globalAlpha = 1; mx.fillStyle = "#050816"; mx.fillRect(0, 0, MW, MH);
      mx.strokeStyle = "rgba(0,229,255,.10)"; mx.lineWidth = 1;
      for (var a = -150; a <= 150; a += 30) { mx.beginPath(); mx.moveTo(X(a), 0); mx.lineTo(X(a), MH); mx.stroke(); }
      for (var b = -60; b <= 60; b += 30) { mx.beginPath(); mx.moveTo(0, Y(b)); mx.lineTo(MW, Y(b)); mx.stroke(); }
      mx.lineJoin = "round";
      GEO.world.forEach(function (r) { path(r); mx.fillStyle = "#0a1230"; mx.fill(); mx.strokeStyle = "rgba(110,150,255,.40)"; mx.lineWidth = 1.2; mx.stroke(); });
      for (var e = 0; e < 7; e++) (GEO.detail["x" + e] || []).forEach(function (r) { path(r); mx.fillStyle = "#18244f"; mx.fill(); mx.strokeStyle = "rgba(160,175,220,.7)"; mx.lineWidth = 1.5; mx.stroke(); });
      window.DATA.order.forEach(function (k) {
        var col = window.DATA.countries[k].color, on = active === k;
        if (solo && !on) { (GEO.detail[k] || []).forEach(function (r) { path(r); mx.shadowBlur = 0; mx.globalAlpha = 1; mx.fillStyle = "#121c40"; mx.fill(); mx.strokeStyle = "rgba(140,160,220,.55)"; mx.lineWidth = 1.4; mx.stroke(); }); return; }
        (GEO.detail[k] || []).forEach(function (r) {
          path(r); mx.shadowColor = col; mx.shadowBlur = on ? 34 : 16;
          mx.globalAlpha = on ? .6 : .32; mx.fillStyle = col; mx.fill();
          mx.globalAlpha = 1; mx.strokeStyle = col; mx.lineWidth = on ? 4 : 2.5; mx.stroke();
        });
      });
      mx.shadowBlur = 0; mx.globalAlpha = 1; mtex.needsUpdate = true;
    };
    var earth = new THREE.Mesh(new THREE.SphereGeometry(1, MOBILE ? 48 : 64, MOBILE ? 48 : 64), new THREE.MeshBasicMaterial({ map: mtex }));
    globe.add(earth); G.earth = earth; G.paint(null);
    // сетка широт/долгот (границ стран нет — geodata не подключена)
    var pts = [], i, j;
    for (i = -60; i <= 60; i += 30) for (j = 0; j < 72; j++) { pts.push(ll(i, j * 5 - 180, 1.003), ll(i, (j + 1) * 5 - 180, 1.003)); }
    for (i = -180; i < 180; i += 30) for (j = -17; j < 17; j++) { pts.push(ll(j * 5, i, 1.003), ll((j + 1) * 5, i, 1.003)); }
    var gridMat = new THREE.LineBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: .06, depthWrite: false });
    globe.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
    var real = null;
    if (window.EarthReal) setTimeout(function () { real = EarthReal.create(MOBILE); globe.add(real.mesh); }, 80);
    // атмосфера (свечение по краю), ночная сторона и восход солнца из-за края планеты
    scene.add(cam);
    var uni = { uSun: { value: new THREE.Vector2(.82, .57) }, uK: { value: 0 } };
    var VS = "varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }";
    function shader(fs, side, blend) { return new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VS, fragmentShader: "uniform vec2 uSun; uniform float uK; varying vec3 vN; varying vec3 vP;" + fs, side: side, blending: blend, transparent: true, depthWrite: false }); }
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.16, 64, 64), shader(
      "void main(){ vec3 V = normalize(-vP); float d = -dot(vN,V); float i = pow(clamp(d/0.5,0.0,1.0),2.4); float s = max(0.0, dot(normalize(vN.xy + vec2(1e-5)), uSun)); float w = pow(s,6.0)*uK; vec3 col = mix(vec3(0.12,0.62,1.0), vec3(1.0,0.64,0.26), clamp(w*1.3,0.0,1.0)); gl_FragColor = vec4(col, clamp(i*(0.62 + w*1.05),0.0,1.0)); }",
      THREE.BackSide, THREE.AdditiveBlending)));
    var rim = new THREE.Mesh(new THREE.SphereGeometry(1.004, 64, 64), shader(
      "void main(){ vec3 V = normalize(-vP); float f = 1.0 - max(dot(vN,V),0.0); float s = max(0.0, dot(normalize(vN.xy + vec2(1e-5)), uSun)); float r = pow(f,2.6)*pow(s,3.0); float dark = 0.0; vec3 col = mix(vec3(0.0,0.0,0.02), vec3(1.0,0.58,0.2), clamp(r*1.7,0.0,1.0)); gl_FragColor = vec4(col, uK*clamp(max(dark, r*1.05),0.0,1.0)); }",
      THREE.FrontSide, THREE.NormalBlending));
    rim.renderOrder = 2; scene.add(rim);
    function tex(draw) { var c = document.createElement("canvas"); c.width = c.height = 512; draw(c.getContext("2d")); return new THREE.CanvasTexture(c); }
    function radial(stops) { return tex(function (x) { var gr = x.createRadialGradient(256, 256, 0, 256, 256, 256); stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); }); x.fillStyle = gr; x.fillRect(0, 0, 512, 512); }); }
    var tCore = radial([[0, "rgba(255,255,255,1)"], [.09, "rgba(255,253,240,1)"], [.15, "rgba(255,224,150,.85)"], [.3, "rgba(255,160,60,.35)"], [.6, "rgba(255,110,30,.09)"], [1, "rgba(255,100,0,0)"]]);
    var tRays = tex(function (x) { x.translate(256, 256); for (var n = 0; n < 22; n++) { var len = 130 + ((n * 73) % 125), wid = 3 + (n % 4) * 2; x.save(); x.rotate(n / 22 * Math.PI * 2 + (n % 3) * .07); var gr = x.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, "rgba(255,240,200,.75)"); gr.addColorStop(1, "rgba(255,180,80,0)"); x.fillStyle = gr; x.beginPath(); x.moveTo(0, -wid); x.lineTo(len, 0); x.lineTo(0, wid); x.fill(); x.restore(); } });
    var tStreak = tex(function (x) { x.translate(256, 256); x.scale(1, .025); var gr = x.createRadialGradient(0, 0, 0, 0, 0, 256); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.35, "rgba(150,200,255,.45)"); gr.addColorStop(1, "rgba(80,140,255,0)"); x.fillStyle = gr; x.beginPath(); x.arc(0, 0, 256, 0, 7); x.fill(); });
    var tDot = radial([[0, "rgba(120,200,255,.35)"], [.7, "rgba(120,200,255,.22)"], [.78, "rgba(255,190,120,.3)"], [.9, "rgba(255,190,120,0)"]]);
    // m — размер в радиусах планеты; at — положение на линии «солнце → центр» (1 = само солнце)
    G.sun = [[tRays, 2.5, true, .8, 1], [tCore, 1.5, true, 1, 1], [tCore, .5, false, .75, 1], [tStreak, 4.2, false, .8, 1], [tDot, .22, false, .5, .55], [tDot, .12, false, .6, .3], [tDot, .34, false, .28, -.35]].map(function (d, i) {
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: d[0], blending: THREE.AdditiveBlending, transparent: true, depthTest: d[2], depthWrite: false, opacity: 0 }));
      sp.renderOrder = 20 + i; sp.visible = false; cam.add(sp); return { s: sp, m: d[1], o: d[3], at: d[4], rays: i === 0 };
    });
    G.placeSun = function (t) {
      var k = G.sunK, az = G.sunAz; uni.uK.value = k; rim.visible = k > .01;
      uni.uSun.value.set(Math.cos(az), Math.sin(az));
      gridMat.opacity = .06 * (1 - k); gridMat.visible = k < .9;
      if (real) { real.mesh.visible = k > .005; real.uniforms.uK.value = Math.min(1, k * 1.05); real.uniforms.uT.value = REDUCED ? 0 : t; real.uniforms.uSunDir.value.set(Math.cos(az) * .9, Math.sin(az) * .9, .1); }
      var dist = cam.position.length(), th = Math.asin(Math.min(.99, 1 / dist)), L = dist + 1.3;
      var rPx = (G.H || 800) / 2 * Math.tan(th) / Math.tan(Math.PI / 8), f = Math.min(1, (G.H || 800) * .34 / rPx);
      G.sun.forEach(function (o) {
        o.s.visible = k > .01; if (!o.s.visible) return;
        var a = th * 1.006 * o.at;
        o.s.position.set(Math.sin(a) * Math.cos(az) * L, Math.sin(a) * Math.sin(az) * L, -Math.cos(a) * L);
        var sc = o.m * f * Math.tan(th) * L * Math.cos(th) * (REDUCED ? 1 : 1 + .05 * Math.sin(t * 1.6 + o.m));
        o.s.scale.set(sc, sc, 1); o.s.material.opacity = o.o * k * (REDUCED ? 1 : .92 + .08 * Math.sin(t * 2.3 + o.m * 3));
        if (o.rays && !REDUCED) o.s.material.rotation = t * .05;
      });
    };
    // звёзды
    var sp = [], n = MOBILE ? 350 : 1100;
    for (i = 0; i < n; i++) { var v = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(14 + Math.random() * 6); sp.push(v); }
    scene.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(sp), new THREE.PointsMaterial({ color: 0xffffff, size: .05, transparent: true, opacity: .6 })));

    // города
    D.order.forEach(function (k) {
      var c = D.countries[k], p = ll(c.lat, c.lon, 1.015);
      var m = new THREE.Mesh(new THREE.SphereGeometry(.028, 16, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(c.color) }));
      m.position.copy(p); globe.add(m);
      var ring = new THREE.Mesh(new THREE.RingGeometry(.035, .042, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(c.color), transparent: true, opacity: .8, side: THREE.DoubleSide }));
      ring.position.copy(p); ring.lookAt(p.clone().multiplyScalar(2)); globe.add(ring);
      var hit = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.copy(p); hit.userData = { key: k, main: true }; globe.add(hit); G.picks.push(hit);
      G.cities[k] = { pos: p, mesh: m, ring: ring, color: c.color };
      var lc = document.createElement("canvas"); lc.width = 384; lc.height = 96; var lx = lc.getContext("2d");
      lx.font = "bold 44px system-ui,sans-serif"; lx.textAlign = "center"; lx.textBaseline = "middle"; lx.shadowColor = c.color; lx.shadowBlur = 14; lx.fillStyle = "#fff"; lx.fillText(c.name, 192, 48);
      var sprL = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(lc), transparent: true, depthWrite: false }));
      sprL.scale.set(.62, .155, 1); sprL.position.copy(ll(c.lat, c.lon, 1.13)); sprL.userData = { key: k }; globe.add(sprL); G.labels.push(sprL);
    });
    D.extras.forEach(function (e, idx) {
      var p = ll(e.lat, e.lon, 1.012);
      var m = new THREE.Mesh(new THREE.SphereGeometry(.018, 12, 12), new THREE.MeshBasicMaterial({ color: 0x8a93aa }));
      m.position.copy(p); globe.add(m); G.extraM.push(m);
      var hit = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.copy(p); hit.userData = { extra: idx }; globe.add(hit); G.picks.push(hit);
    });

    // дуги (иллюстрация)
    G.arcs = [];
    [["thailand", "hongkong"], ["thailand", "indonesia"], ["indonesia", "malaysia"], ["korea", "hongkong"], ["philippines", "hongkong"], ["malaysia", "thailand"], ["korea", "philippines"], ["hongkong", "malaysia"]].forEach(function (pr) {
      var a = G.cities[pr[0]].pos, b = G.cities[pr[1]].pos;
      var mid = a.clone().add(b).multiplyScalar(.5).normalize().multiplyScalar(1.0 + a.distanceTo(b) * .55);
      var curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      var aln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)), new THREE.LineBasicMaterial({ color: 0xffd166, transparent: true, opacity: .55 })); globe.add(aln); G.arcLines.push(aln);
      var dot = new THREE.Mesh(new THREE.SphereGeometry(.012, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      globe.add(dot); G.arcs.push({ curve: curve, dot: dot, t: Math.random() });
    });

    // ОрбитКонтролс
    var oc = new THREE.OrbitControls(cam, canvas);
    oc.enablePan = false; oc.enableZoom = false; oc.enableDamping = true;
    G.oc = oc;

    // выбор: по маркеру или по самой стране (контур на карте)
    function inRing(r, lon, lat) { var c = false, a, b; for (a = 0, b = r.length - 2; a < r.length; b = a, a += 2) { var xi = r[a], yi = r[a + 1], xj = r[b], yj = r[b + 1]; if (((yi > lat) !== (yj > lat)) && (lon < (xj - xi) * (lat - yi) / (yj - yi) + xi)) c = !c; } return c; }
    function which(lat, lon) {
      var GEO = window.GEO, k, e, best = null, bd = 1e9;
      if (GEO) {
        for (k = 0; k < D.order.length; k++) if ((GEO.detail[D.order[k]] || []).some(function (r) { return inRing(r, lon, lat); })) return { key: D.order[k], main: true };
        for (e = 0; e < 7; e++) if ((GEO.detail["x" + e] || []).some(function (r) { return inRing(r, lon, lat); })) return { extra: e };
      }
      D.order.forEach(function (k) { var c = D.countries[k], d = Math.hypot(c.lat - lat, (c.lon - lon) * Math.cos(lat * Math.PI / 180)); if (d < 1.6 && d < bd) { bd = d; best = { key: k, main: true }; } });
      return best;
    }
    function hitAt(e) {
      var r = canvas.getBoundingClientRect();
      mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(mouse, cam);
      var hit = ray.intersectObjects(G.picks)[0];
      if (hit) { var wp = hit.object.getWorldPosition(new THREE.Vector3()); if (wp.dot(cam.position) > 0.2) return hit.object.userData; }
      var eh = ray.intersectObject(earth)[0];
      if (!eh) return null;
      var q = eh.point.clone().normalize(), lat = Math.asin(q.y) * 180 / Math.PI, lon = Math.atan2(q.z, -q.x) * 180 / Math.PI - 180;
      if (lon < -180) lon += 360;
      return which(lat, lon);
    }
    var ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), down = null, lastMove = 0;
    canvas.addEventListener("pointerdown", function (e) { down = [e.clientX, e.clientY]; });
    canvas.addEventListener("pointerup", function (e) {
      if (!down || Math.abs(e.clientX - down[0]) + Math.abs(e.clientY - down[1]) > 6) return;
      var u = hitAt(e); if (u && G.onPick) G.onPick(u);
    });
    canvas.addEventListener("pointermove", function (e) {
      var n = performance.now(); if (n - lastMove < 60 || e.buttons) return; lastMove = n;
      if (G.regGroup && G.onRegionHover) {
        var r = canvas.getBoundingClientRect();
        mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(mouse, cam);
        var rh = ray.intersectObject(G.regGroup, true).filter(function (h) { return h.object.isMesh; })[0];
        if (rh && rh.point.dot(cam.position) > .2) { G.onRegionHover(rh.object.userData.i, e); canvas.style.cursor = "pointer"; return; }
        G.onRegionHover(-1, e);
      }
      canvas.style.cursor = hitAt(e) ? "pointer" : "grab";
    });
    canvas.addEventListener("pointerleave", function () { if (G.onRegionHover) G.onRegionHover(-1); });

    function resize() {
      var w = wrap.clientWidth, h = wrap.clientHeight;
      if (!w || !h) return;
      rn.setSize(w, h, false); G.W = w; G.H = h; cam.aspect = w / h; cam.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(wrap); resize();

    var clock = new THREE.Clock(), vis = true, UP = new THREE.Vector3(0, 1, 0);
    oc.addEventListener("start", function () { G.dragging = true; }); oc.addEventListener("end", function () { G.dragging = false; });
    document.addEventListener("visibilitychange", function () { vis = !document.hidden; });
    function loop() {
      requestAnimationFrame(loop);
      if (!vis || G.paused) return;
      var dt = Math.min(clock.getDelta(), .1), t = clock.elapsedTime;
      if (G.spin && !G.fly && !G.dragging && !REDUCED) { cam.position.applyAxisAngle(UP, -G.spin * dt); cam.lookAt(0, 0, 0); }
      if (G.fly) {
        var f = G.fly; f.t += dt / f.d; var k = ease(Math.min(f.t, 1));
        var dir = f.from.clone().lerp(f.to, k).normalize();
        cam.position.copy(dir.multiplyScalar(f.r0 + (f.r1 - f.r0) * k));
        cam.lookAt(0, 0, 0);
        if (f.t >= 1) { G.fly = null; if (f.done) f.done(); }
      } else oc.update();
      if (!REDUCED) {
        G.arcs.forEach(function (a) { a.t = (a.t + dt * .15) % 1; a.dot.position.copy(a.curve.getPoint(a.t)); });
        (G.waves || []).forEach(function (w) { var q = (t * .55 + w.off) % 1, s = .02 + w.big * q; w.m.scale.set(s, s, s); w.m.material.opacity = (1 - q) * .95; });
        D.order.forEach(function (k, i) { var r = G.cities[k].ring; var s = (1 + .25 * Math.sin(t * 2 + i)) * (k === G.cur && k === "hongkong" ? 1.4 : G.markScale); r.scale.set(s, s, s); });
      }
      var q = REDUCED ? 1 : Math.min(1, dt * 2.6);
      G.off.x += (G.offT.x - G.off.x) * q; G.off.y += (G.offT.y - G.off.y) * q; G.sunK += (G.sunT - G.sunK) * (REDUCED ? 1 : Math.min(1, dt * 1.6));
      if (G.W) {
        if (Math.abs(G.off.x - .5) < .001 && Math.abs(G.off.y - .5) < .001) { if (cam.view && cam.view.enabled) { cam.clearViewOffset(); } }
        else cam.setViewOffset(G.W, G.H, (.5 - G.off.x) * G.W, (.5 - G.off.y) * G.H, G.W, G.H);
      }
      G.sunAz += (G.sunAzT - G.sunAz) * q;
      G.placeSun(t);
      rn.render(scene, cam);
    }
    if (REDUCED) { G.arcs.forEach(function (a) { a.dot.position.copy(a.curve.getPoint(.5)); }); }
    loop();
  };

  /* границы и центр страны по регионам */
  G.bounds = function (k) {
    var R = (window.REGIONS || {})[k] || [], x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, c = window.DATA.countries[k];
    R.forEach(function (g) { g.r.forEach(function (r) { for (var i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); } }); });
    return x1 > x0 ? { x0: x0, x1: x1, y0: y0, y1: y1 } : { x0: c.lon, x1: c.lon, y0: c.lat, y1: c.lat };
  };
  G.center = function (k) { var b = G.bounds(k); return { lat: (b.y0 + b.y1) / 2, lon: (b.x0 + b.x1) / 2 }; };
  /* какие метки видны: all — все; plan — подпись только у выбранной; one — только выбранная страна; none — чистая планета */
  G.marks = function (mode) {
    var one = mode === "one", none = mode === "none", plan = mode === "plan";
    G.markScale = one ? .4 : (plan ? .6 : 1);
    G.labels.forEach(function (l) {
      var k = l.userData.key, me = k === G.cur, c = window.DATA.countries[k];
      l.visible = !none && (mode === "all" || me);
      var s = one ? .46 : (plan ? .6 : .52); l.scale.set(s, s / 4, 1);
      if (me && (one || plan)) { var b = G.bounds(k), top = k === "hongkong" ? b.y1 + 3.2 : b.y1 + (one ? 1.6 : 2.4); l.position.copy(ll(top, (b.x0 + b.x1) / 2, one ? 1.05 : 1.08)); }
      else l.position.copy(ll(c.lat, c.lon, 1.11));
    });
    window.DATA.order.forEach(function (k) {
      var c = G.cities[k], vis = mode === "all" || (k === G.cur && k === "hongkong" && !none);
      c.mesh.visible = vis; c.ring.visible = vis; c.mesh.scale.setScalar(G.markScale);
    });
    var net = mode === "all" || plan;
    G.arcLines.forEach(function (l) { l.visible = net; }); G.arcs.forEach(function (a) { a.dot.visible = net; });
    G.extraM.forEach(function (m) { m.visible = net; });
  };
  /* расстояние камеры, при котором радиус планеты на экране равен rPx */
  G.distFor = function (rPx) { var H = G.H || window.innerHeight; return 1 / Math.sin(Math.atan(rPx / (H / 2) * Math.tan(Math.PI / 8))); };
  /* кадр для слайдов: планета сбоку (на телефоне — сверху) */
  G.sideFrame = function () {
    var W = window.innerWidth, H = window.innerHeight - 60;
    var narrow = W < 900, r = narrow ? Math.min(H * .19, W * .38) : Math.min(H * .40, W * .24);
    var d = 1 / Math.sin(Math.atan(r / (H / 2) * Math.tan(Math.PI / 8)));
    return narrow ? { ox: .5, oy: .25, dist: d } : { ox: .72, oy: .52, dist: d };
  };
  G.introFrame = function () {
    var W = window.innerWidth, H = window.innerHeight - 60, narrow = W < 900;
    var r = narrow ? Math.min(H * .31, W * .66) : Math.min(H * .62, W * .35);
    var d = 1 / Math.sin(Math.atan(r / (H / 2) * Math.tan(Math.PI / 8)));
    return narrow ? { ox: .5, oy: .01, dist: d, az: 3.93 } : { ox: .985, oy: .52, dist: d, az: 2.6 };
  };
  G.stage = function (o) {
    if (o.az !== undefined) G.sunAzT = o.az;
    G.cur = o.key || null;
    G.paint(G.cur, !!(o.solo && o.key)); G.marks(o.marks || "all");
    G.offT.x = o.ox === undefined ? .5 : o.ox; G.offT.y = o.oy === undefined ? .5 : o.oy; G.sunT = o.sun ? 1 : 0;
    var oc = G.oc; G.spin = 0; G.dragging = false; oc.autoRotate = false; oc.enabled = false; oc.enableZoom = false; oc.minDistance = 0; oc.maxDistance = Infinity;
    var p = o.lat !== undefined ? o : (o.key ? G.center(o.key) : null);
    var to = p ? ll(p.lat, p.lon, 1).normalize() : G.cam.position.clone().normalize();
    var r1 = o.dist || 3.4;
    function after() {
      if (o.drag) oc.enabled = true;
      if (o.zoom) { oc.enableZoom = true; oc.minDistance = 1.5; oc.maxDistance = 3.4; }
      if (o.spin) G.spin = o.spin;
      if (o.done) o.done();
    }
    if (REDUCED) { G.fly = null; G.cam.position.copy(to.clone().multiplyScalar(r1)); G.cam.lookAt(0, 0, 0); after(); return; }
    G.fly = { from: G.cam.position.clone().normalize(), to: to, r0: G.cam.position.length(), r1: r1, d: o.dur || 1.5, t: 0, done: after };
  };
  G.flyTo = function (key, done) { G.stage({ key: key, solo: true, marks: "one", dist: G.cam.aspect > 1.5 ? 1.9 : 2.6, done: done }); };
  /* дашборд: планета целиком, выбранная страна к зрителю; колесо приближает */
  G.focusOn = function (k, done) { G.stage({ key: k, solo: true, marks: "one", dist: 2.78, drag: true, zoom: true, done: done }); };
  /* регионы (admin-1) на самом глобусе */
  G.clearRegions = function () {
    if (G.regGroup) { G.globe.remove(G.regGroup); G.regGroup.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
    G.regGroup = null; G.regMats = [];
  };
  G.showRegions = function (regs, cap) {
    G.clearRegions();
    var grp = new THREE.Group(); G.regGroup = grp; G.regMats = []; G.globe.add(grp);
    regs.forEach(function (g, i) {
      var mat = new THREE.MeshBasicMaterial({ color: 0x20c060, transparent: true, opacity: REDUCED ? .86 : 0, side: THREE.DoubleSide, depthWrite: false });
      G.regMats.push(mat);
      var lmat = new THREE.LineBasicMaterial({ color: i === cap ? 0xffffff : 0x04050f, transparent: true, opacity: i === cap ? 1 : .55 });
      var rg = new THREE.Group(); rg.userData = { i: i }; grp.add(rg);
      g.r.forEach(function (ring) {
        var pts = [], q; for (q = 0; q < ring.length; q += 2) pts.push(new THREE.Vector2(ring[q], ring[q + 1]));
        if (pts.length > 2 && pts[0].equals(pts[pts.length - 1])) pts.pop();
        if (pts.length < 3) return;
        var geo = new THREE.ShapeGeometry(new THREE.Shape(pts)), pos = geo.attributes.position, v;
        for (v = 0; v < pos.count; v++) { var p = ll(pos.getY(v), pos.getX(v), 1.006); pos.setXYZ(v, p.x, p.y, p.z); }
        pos.needsUpdate = true; geo.computeBoundingSphere();
        var m = new THREE.Mesh(geo, mat); m.userData = { i: i }; rg.add(m);
        rg.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts.map(function (p) { return ll(p.y, p.x, 1.0075); })), lmat));
      });
    });
    if (!REDUCED) { var t0 = performance.now(); (function f(t) { var k = Math.min((t - t0) / 700, 1); G.regMats.forEach(function (m) { m.opacity = .86 * k; }); if (k < 1 && G.regGroup === grp) requestAnimationFrame(f); })(t0); }
  };
  G.setRegionHues = function (hues) {
    (G.regMats || []).forEach(function (m, i) { if (hues[i] !== undefined) m.color.setHSL(hues[i] / 360, .95, .52); });
  };
  G.flyHome = function (asia) {
    G.stage({ marks: asia ? "none" : "all", dist: asia ? 3.8 : 3.4, lat: asia ? 12 : 18, lon: asia ? 124 : 112, drag: true, spin: asia ? 0 : .08, dur: 1.4 });
  };
  /* тревога: расходящиеся красные кольца над страной */
  G.alarm = function (k) {
    (G.waves || []).forEach(function (w) { G.globe.remove(w.m); w.m.geometry.dispose(); w.m.material.dispose(); });
    G.waves = [];
    if (!k || REDUCED) return;
    var p = G.center(k), at = ll(p.lat, p.lon, 1.02), big = k === "hongkong" ? .07 : .17;
    for (var i = 0; i < 3; i++) {
      var m = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 64), new THREE.MeshBasicMaterial({ color: 0xff2f4f, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
      m.position.copy(at); m.lookAt(at.clone().multiplyScalar(2)); G.globe.add(m); G.waves.push({ m: m, off: i / 3, big: big });
    }
  };
  /* «камера к дате»: короткое приближение и возврат */
  G.nudge = function () {
    if (REDUCED || !G.cur || G.fly) return;
    var p = G.center(G.cur), c = ll(p.lat, p.lon, 1).normalize(), r = G.cam.position.length();
    var side = new THREE.Vector3(0, 1, 0).cross(c).multiplyScalar(.2);
    G.fly = { from: G.cam.position.clone().normalize(), to: c.clone().add(side).normalize(), r0: r, r1: r * .9, d: .5, t: 0,
      done: function () { G.fly = { from: G.cam.position.clone().normalize(), to: c, r0: G.cam.position.length(), r1: r, d: .6, t: 0 }; } };
  };
  G.setBars = function (on) {
    G.bars.forEach(function (b) { G.globe.remove(b); }); G.bars = [];
    G.barLabels.forEach(function (b) { G.globe.remove(b); }); G.barLabels = [];
    if (!on) return;
    var D = window.DATA;
    D.order.forEach(function (k) {
      var c = D.countries[k], h = Math.abs(c.gdp1998.value) * .03;
      var p = G.cities[k].pos.clone().normalize();
      var m = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, h, 12), new THREE.MeshBasicMaterial({ color: 0xff5d6c }));
      m.position.copy(p.clone().multiplyScalar(1 + h / 2)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p);
      G.globe.add(m); G.bars.push(m);
      var cv = document.createElement("canvas"); cv.width = 512; cv.height = 96; var x = cv.getContext("2d");
      x.font = "bold 46px system-ui,sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.shadowColor = "#000"; x.shadowBlur = 10; x.lineWidth = 8; x.strokeStyle = "#04050f";
      var txt = c.name + " " + String(c.gdp1998.value).replace("-", "−").replace(".", ",") + "%"; x.strokeText(txt, 256, 48); x.fillStyle = "#fff"; x.fillText(txt, 256, 48);
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, depthTest: false }));
      var shift = { hongkong: [3.5, 4], thailand: [1, -9], malaysia: [-3, -8], philippines: [-1, 9], indonesia: [-5, 4], korea: [3, 2] }[k] || [0, 0];
      sp.scale.set(.52, .098, 1); sp.position.copy(ll(c.lat + shift[0], c.lon + shift[1], 1.04 + h)); G.globe.add(sp); G.barLabels.push(sp);
      if (!REDUCED) { m.scale.y = .01; (function (mm) { var s = 0, id = setInterval(function () { s += .06; mm.scale.y = Math.min(1, s); if (s >= 1) clearInterval(id); }, 30); })(m); }
    });
  };
  G.light = function (all) {
    window.DATA.order.forEach(function (k) { if (all) { G.cities[k].mesh.visible = false; G.cities[k].ring.visible = false; } });
  };

  /* ---------- Sim3D: мини-сцена для симуляторов ---------- */
  window.Sim3D = {
    create: function (el, opts) {
      opts = opts || {};
      var sc = new THREE.Scene();
      var cm = new THREE.PerspectiveCamera(45, 1, .1, 100);
      cm.position.set(0, 2.2, 6.2);
      var rn = new THREE.WebGLRenderer({ antialias: !MOBILE, alpha: true });
      rn.setPixelRatio(PR); el.appendChild(rn.domElement);
      sc.add(new THREE.AmbientLight(0xffffff, .75));
      var l = new THREE.DirectionalLight(0xffffff, .8); l.position.set(3, 5, 4); sc.add(l);
      var oc = new THREE.OrbitControls(cm, rn.domElement); oc.enablePan = false; oc.enableZoom = false; oc.enableDamping = true;
      oc.target.set(0, opts.ty || .8, 0);
      var fns = [], alive = true, clock = new THREE.Clock();
      function size() { var w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; rn.setSize(w, h, false); cm.aspect = w / h; cm.updateProjectionMatrix(); render(); }
      var ro = new ResizeObserver(size); ro.observe(el);
      function render() { rn.render(sc, cm); }
      oc.addEventListener("change", function () { if (REDUCED) render(); });
      function loop() {
        if (!alive) return; requestAnimationFrame(loop);
        var dt = clock.getDelta(), t = clock.elapsedTime;
        if (!REDUCED) { fns.forEach(function (f) { f(dt, t); }); oc.update(); render(); }
      }
      loop(); size();
      return {
        THREE: THREE, scene: sc, camera: cm, renderer: rn, render: render,
        onFrame: function (f) { fns.push(f); },
        dispose: function () { if (!alive) return; alive = false; ro.disconnect(); oc.dispose(); sc.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); rn.dispose(); rn.forceContextLoss(); if (rn.domElement.parentNode) rn.domElement.parentNode.removeChild(rn.domElement); }
      };
    },
    label: function (text, color) {
      var c = document.createElement("canvas"); c.width = 256; c.height = 64;
      var x = c.getContext("2d"); x.fillStyle = color || "#e8ecf8"; x.font = "bold 26px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, 128, 32);
      var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }));
      s.scale.set(1.6, .4, 1); return s;
    }
  };
})();
