/* «Кризис в одной руке» — 3D-хроника 1996–1999: великан (кризис) держит мир и по очереди сжимает страны.
   Управление: «Далее» / «Назад», ← →, точки на шкале, пробел — пауза.
   Числа и даты — из data.js (src — номера источников). Великан, руки и монеты — образ для объяснения, а не данные. */
(function () {
  var D = window.DATA;
  var REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var R = 1.3, LAT0 = 11, LON0 = 113, HS = 1.35;   // радиус мира, вид на Азию, размер ладоней
  var ORDER = ["thailand", "philippines", "malaysia", "indonesia", "hongkong", "korea"];   // в этом порядке приходил кризис
  var SPOT = { thailand: [15, 101], philippines: [13, 122], malaysia: [4, 102.5], indonesia: [-3, 114], hongkong: [22.3, 114.2], korea: [36.5, 127.8] };
  /* куда вокруг мира ставить итоги года (в радиусах шара) */
  var RING = { korea: [.98, -.92], hongkong: [1.36, -.2], philippines: [1.28, .52], indonesia: [0, 1.12], malaysia: [-1.28, .52], thailand: [-1.36, -.28] };
  var PIN = { thailand: [-52, -6], philippines: [52, 6], malaysia: [-56, 18], indonesia: [8, 30], hongkong: [44, -16], korea: [34, -22] };

  /* ---------- что происходит на каждом шаге ---------- */
  var STEPS = [
    { year: "1996", date: "до кризиса", mood: "calm", pos: 4, dur: 7, title: "Азия на подъёме",
      text: "Деньги со всего мира текут в регион. Экономики Таиланда, Индонезии и Кореи растут на 5,5–8% в год.",
      simple: "все берут в долг и строят. Кажется, так будет всегда.",
      set: { thailand: [100, "ВВП +5,5%"], philippines: [100, "ВВП +5,7%"], malaysia: [100, ""], indonesia: [100, "ВВП +8,0%"], hongkong: [100, ""], korea: [100, "ВВП +7,1%"] }, src: ["S-020"] },
    { year: "1997", date: "2 июля 1997", mood: "alarm", pos: 22, dur: 9, title: "Рука хватает Таиланд",
      text: "Долларовые резервы сгорели: с 39 до ≈1 млрд $. Банк Таиланда отпускает бат — за июль он дешевеет на 20%.",
      simple: "доллары кончились, защищать свою валюту нечем.",
      grab: ["thailand"], pop: { thailand: "−20%" }, set: { thailand: [80, "бат −20% за июль"] }, src: ["S-001", "S-002", "S-003"] },
    { year: "1997", date: "12–14 июля 1997", mood: "alarm", pos: 33, dur: 9, title: "Волна идёт к соседям",
      text: "Филиппины и Малайзия тоже перестают держать курс. Песо и ринггит дешевеют.",
      simple: "инвесторы испугались и бегут из всех «похожих» стран. Это эффект домино.",
      grab: ["philippines", "malaysia"], pop: { philippines: "−19%", malaysia: "курс отпущен" }, set: { philippines: [81, "песо −19% за июль"], malaysia: [null, "курс отпущен 14.07", true] }, src: ["S-007", "S-052", "S-058"] },
    { year: "1997", date: "14 августа 1997", mood: "alarm", pos: 43, dur: 8, title: "Индонезия: рупия тонет",
      text: "Рупию отпускают в свободное плавание. К январю 1998 она потеряет 81% стоимости.",
      simple: "долг в долларах вдруг стал в несколько раз тяжелее.",
      grab: ["indonesia"], pop: { indonesia: "рупия ↓" }, set: { indonesia: [null, "курс отпущен 14.08", true] }, src: ["S-007", "S-004"] },
    { year: "1997", date: "20–23 октября 1997", mood: "alarm", pos: 52, dur: 8, title: "Удар по Гонконгу",
      text: "Спекулянты атакуют гонконгский доллар. Курс удержали, но ставки взлетели, а биржа упала на 23% за 4 дня.",
      simple: "валюту отстояли — а заплатили за это биржей и дорогими кредитами.",
      grab: ["hongkong"], pop: { hongkong: "биржа −23%" }, set: { hongkong: [100, "курс держится · биржа −23%"] }, src: ["S-018"] },
    { year: "1997", date: "ноябрь–декабрь 1997", mood: "alarm", pos: 63, dur: 10, title: "Волна доходит до Кореи",
      text: "Корея просит помощи у МВФ, вона падает на 55%. За полгода рупия потеряла около 80%, ринггит — 45%, бат — больше половины.",
      simple: "не устояла даже большая промышленная страна.",
      grab: ["korea"], pop: { korea: "−55%" }, set: { korea: [45, "вона −55%"], indonesia: [20, "рупия ≈ −80%"], malaysia: [55, "ринггит −45%"], thailand: [49, "бат больше −50%"] }, src: ["S-008", "S-009", "S-016"] },
    { year: "1998", date: "весь 1998 год", mood: "deep", pos: 80, dur: 11, title: "Мир в тисках",
      text: "Спад по всему региону: банки закрываются, цены растут. 21 мая в Индонезии уходит в отставку президент Сухарто.",
      simple: "люди теряют сбережения, бизнес — деньги, власть — доверие.",
      pop: { indonesia: "−13,2%", thailand: "−10,4%", malaysia: "−7,5%", korea: "−5,8%", hongkong: "−5,1%", philippines: "−0,5%" },
      set: { thailand: [44, "ВВП 1998: −10,4%"], philippines: [59, "ВВП 1998: −0,5%"], malaysia: [55, "ВВП 1998: −7,5%"], indonesia: [19, "ВВП 1998: −13,2%"], hongkong: [100, "ВВП 1998: −5,1%"], korea: [45, "ВВП 1998: −5,8%"] }, src: ["S-004", "S-005", "S-015", "S-023", "S-025", "S-039", "S-045"] },
    { year: "1999", date: "1999 год", mood: "hope", pos: 96, dur: 12, title: "Хватка слабеет",
      text: "Регион снова растёт: Корея ≈ +10%, Малайзия +5,4%, Таиланд +4%, Филиппины +3,2%, Индонезия — пока лишь +0,2%.",
      simple: "из тисков выбрались, но шрамы остались. Урок: опасно копить долги в чужой валюте и держать курс без резервов.",
      pop: { korea: "+10%", malaysia: "+5,4%", thailand: "+4%", philippines: "+3,2%", indonesia: "+0,2%" },
      set: { thailand: [null, "рост 1999: +4,0%"], philippines: [null, "рост 1999: +3,2%"], malaysia: [null, "рост 1999: +5,4%"], indonesia: [null, "рост 1999: +0,2%"], hongkong: [null, "привязка устояла"], korea: [null, "рост 1999: ≈ +10%"] }, src: ["S-017", "S-045"] }
  ];
  var MOOD = {
    calm: { rim: 0x3d8bff, k: .55, gy: -.7, tint: [1, 1, 1], sc: "#5ab8ff" },
    alarm: { rim: 0xff2f4f, k: 1.15, gy: 0, tint: [.86, .78, .8], sc: "#ff5d6c" },
    deep: { rim: 0xff1020, k: 1.6, gy: .16, tint: [.78, .5, .5], sc: "#ff3347" },
    hope: { rim: 0x2fe6a0, k: .65, gy: -.7, tint: [1.02, 1.05, 1.05], sc: "#39ffb0" }
  };

  var box, canvas, rn, scene, cam, raf = 0, alive = false, step = 0, playing = true, timer = 0, lastT = 0, T = 0;
  var globeG, earthG, earth, giant, head, face, faceMat, faceCv, aura, bodyMat, handMat, handL, handR, armL, armR;
  var countries = {}, coins = [], bursts = [], tweens = [], script = [], seg = null, shown = {}, onChange = null, baseQ, UP, C;
  var squash, impulse = 0, mood = "calm", yawT = 0, yaw = 0, lookX = 0, token = 0;

  function V(x, y, z) { return new THREE.Vector3(x, y, z); }
  function ll(lat, lon, r) { var p = (90 - lat) * Math.PI / 180, t = (lon + 180) * Math.PI / 180; return V(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t)); }
  function ease(k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function damp(a, b, rate, dt) { return a + (b - a) * Math.min(1, dt * rate); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function tween(d, fn, done) { tweens.push({ d: d, t: 0, fn: fn, done: done }); }
  function sfx(n, delay) { if (window.Ovoz) Ovoz.sfx(n, delay); }

  /* ---------- материалы и картинки на холсте ---------- */
  function titan(base) {   // тёмный силуэт со светящимся краем
    return new THREE.ShaderMaterial({
      uniforms: { uRim: { value: new THREE.Color(0x3d8bff) }, uBase: { value: new THREE.Color(base) }, uK: { value: .5 } },
      vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = -mv.xyz; gl_Position = projectionMatrix*mv; }",
      fragmentShader: "uniform vec3 uRim; uniform vec3 uBase; uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ vec3 N = normalize(vN); float f = 1.0 - abs(dot(N, normalize(vV))); float l = max(dot(N, normalize(vec3(-0.35,0.65,0.7))), 0.0); vec3 c = uBase*(0.5+1.0*l) + uRim*(pow(f,2.4)*1.15*uK + l*0.05*uK); gl_FragColor = vec4(c,1.0); }"
    });
  }
  function canvasTex(w, h, draw) { var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return new THREE.CanvasTexture(c); }
  function glowTex() {
    return canvasTex(128, 128, function (x) { var g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(.4, "rgba(255,255,255,.32)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  }
  /* лицо великана — символ кризиса: злые глаза и падающий график вместо рта */
  function drawFace(m) {
    var x = faceCv.getContext("2d"), col = { calm: "#6fb4ff", alarm: "#ff3d4f", deep: "#ff2335", hope: "#ffd166" }[m];
    x.clearRect(0, 0, 512, 512); x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = col; x.fillStyle = col; x.shadowColor = col; x.shadowBlur = 36;
    function line(p, w) { x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); }
    function poly(p) { x.beginPath(); x.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); x.fill(); }
    if (m === "calm" || m === "hope") {
      [160, 352].forEach(function (ex) { x.lineWidth = 17; x.beginPath(); x.arc(ex, 168, 42, .18 * Math.PI, .82 * Math.PI); x.stroke(); });
      if (m === "calm") line([130, 356, 200, 340, 268, 352, 382, 322], 18);
      else { line([116, 400, 196, 346, 248, 370, 372, 270], 22); poly([404, 246, 394, 308, 342, 262]); }
    } else {
      poly([86, 118, 224, 184, 208, 226, 104, 200]); poly([426, 118, 288, 184, 304, 226, 408, 200]);
      line([88, 262, 178, 338, 236, 296, 318, 390, 362, 362, 410, 428], 30); poly([452, 470, 366, 456, 434, 388]);
      if (m === "deep") { x.font = "900 96px system-ui,sans-serif"; x.textAlign = "center"; x.fillText("$", 256, 112); line([212, 40, 262, 76, 244, 90, 300, 130], 9); }
    }
    face.material.map.needsUpdate = true;
  }

  /* ---------- великан: торс, голова, руки ---------- */
  function makeGiant() {
    bodyMat = titan(0x0a0d1f); handMat = titan(0x1b2140);
    giant = new THREE.Group(); scene.add(giant);
    var pts = [[.05, -4.2], [1.05, -4.0], [1.15, -2.6], [1.4, -1.2], [1.95, .15], [2.02, .62], [1.6, .98], [.75, 1.28], [.46, 1.5], [.44, 1.9]].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    var torso = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), bodyMat); torso.scale.z = .5; torso.position.z = -2.9; giant.add(torso);
    head = new THREE.Group(); head.position.set(0, 2.38, -2.55); giant.add(head);
    var skull = new THREE.Mesh(new THREE.SphereGeometry(.88, 48, 36), bodyMat); skull.scale.set(1, 1.08, .92); head.add(skull);
    faceCv = document.createElement("canvas"); faceCv.width = faceCv.height = 512;
    faceMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(faceCv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    face = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.42), faceMat); face.position.set(0, -.02, .9); head.add(face);
    aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0x3d8bff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5 }));
    aura.position.set(0, 2.3, -3.8); aura.scale.set(7.5, 6.5, 1); giant.add(aura);
    drawFace("calm");
  }
  function makeHand(s) {
    var g = new THREE.Group(), fingers = [], palm = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), handMat);
    palm.scale.set(.37, .4, .17); palm.position.y = .2; g.add(palm);
    var wr = new THREE.Mesh(new THREE.SphereGeometry(.23, 20, 14), handMat); wr.position.y = -.1; g.add(wr);
    function chain(parent, lens, rad) {
      var list = [], p = parent;
      lens.forEach(function (len, i) {
        var j = new THREE.Group(); if (i) j.position.y = lens[i - 1]; p.add(j);
        var r0 = rad * (1 - i * .13), r1 = rad * (1 - (i + 1) * .13);
        var bone = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 12), handMat); bone.position.y = len / 2; j.add(bone);
        j.add(new THREE.Mesh(new THREE.SphereGeometry(r0 * 1.09, 12, 10), handMat));
        if (i === lens.length - 1) { var tip = new THREE.Mesh(new THREE.SphereGeometry(r1, 12, 10), handMat); tip.position.y = len; j.add(tip); }
        list.push(j); p = j;
      });
      return list;
    }
    [.95, 1.06, 1, .83].forEach(function (k, i) {
      var root = new THREE.Group(); root.position.set(s * (.265 - i * .177), i === 3 ? .42 : .47, 0); root.rotation.z = -s * (.1 - i * .075); g.add(root);
      fingers.push(chain(root, [.29 * k, .23 * k, .19 * k], .094));
    });
    var tr = new THREE.Group(); tr.position.set(s * .29, .04, .05); tr.rotation.z = -s * .85; g.add(tr);
    var thumb = chain(tr, [.3, .24], .122);
    g.scale.setScalar(HS); scene.add(g);
    return {
      g: g, c: -1,
      curl: function (c) {
        if (Math.abs(c - this.c) < .002) return; this.c = c;
        fingers.forEach(function (j, i) { j[0].rotation.x = c * .92 + i * .015; j[1].rotation.x = c * 1.2; j[2].rotation.x = c * .85; });
        thumb[0].rotation.x = c * .5; thumb[0].rotation.z = s * c * .42; thumb[1].rotation.x = c * .62; thumb[1].rotation.z = s * c * .34;
      }
    };
  }
  function makeArm(side) {
    function cyl(top, bot) { var m = new THREE.Mesh(new THREE.CylinderGeometry(top, bot, 1, 22), bodyMat); scene.add(m); return m; }
    function ball(r) { var m = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), bodyMat); scene.add(m); return m; }
    return { side: side, upper: cyl(.34, .47), fore: cyl(.22, .34), elbow: ball(.35), shoulder: ball(.64) };
  }
  function between(m, a, b) { var d = b.clone().sub(a), L = d.length(); m.position.copy(a).addScaledVector(d, .5); m.scale.set(1, L || .001, 1); m.quaternion.setFromUnitVectors(UP, d.normalize()); }
  function updateArm(arm, hand) {   // плечо → локоть → запястье
    var S = V(arm.side * 1.9, .55 + giant.position.y, -2.75);
    var W = hand.g.position.clone().add(V(0, -.14 * HS, 0).applyQuaternion(hand.g.quaternion));
    var a = 2.55, b = 2.6, d = W.clone().sub(S), L = d.length(), s = L > (a + b) * .998 ? L / ((a + b) * .998) : 1; a *= s; b *= s;
    var x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(a * a - x * x, 0)), dir = d.normalize();
    var pole = V(arm.side, -.55, .1), perp = pole.sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
    var E = S.clone().addScaledVector(dir, x).addScaledVector(perp, h);
    between(arm.upper, S, E); between(arm.fore, E, W); arm.elbow.position.copy(E); arm.shoulder.position.copy(S);
  }

  /* ---------- позы ладоней ---------- */
  function aim(palm, fing) {   // куда смотрит ладонь и куда направлены пальцы
    var z = palm.clone().normalize(), y = fing.clone().sub(z.clone().multiplyScalar(fing.dot(z))).normalize(), x = V(0, 0, 0).crossVectors(y, z);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  }
  function pose(p, palm, fing, c) { return { p: V(p[0], p[1], p[2]), q: aim(V(palm[0], palm[1], palm[2]), V(fing[0], fing[1], fing[2])), c: c }; }
  var LEFT, RIGHT;
  function makePoses() {
    LEFT = {
      calm: pose([-1.2, -1.82, .3], [.1, 1, .25], [.92, .05, -.35], .14),
      alarm: pose([-1.15, -1.68, .35], [.15, 1, .25], [.9, .1, -.35], .32),
      deep: pose([-1.4, -1.12, .35], [.92, .32, .1], [.08, 1, -.18], .74),
      hope: pose([-1.3, -1.95, .3], [.1, 1, .25], [.92, 0, -.35], .04)
    };
    RIGHT = {
      calm: pose([4.3, -2.4, .2], [-.8, .2, .5], [-.45, .85, 0], .2),
      alarm: pose([2.3, -.75, .9], [-.7, .1, .62], [-.45, .85, 0], .3),
      deep: pose([1.4, -1.12, .35], [-.92, .32, .1], [-.08, 1, -.18], .74),
      hope: pose([3.2, -1.35, .6], [-.6, .4, .65], [-.5, .85, 0], 0)
    };
  }
  function spotWorld(k) { return earthG.localToWorld(ll(SPOT[k][0], SPOT[k][1], 1.02)); }
  function grabPose(k, lift) {
    var P = spotWorld(k), n = P.clone().sub(C).normalize(), q = aim(n.clone().negate(), V(-.74, .62, 0));
    var p = P.clone().sub(V(0, .76 * HS, .42 * HS).applyQuaternion(q)).addScaledVector(n, .12 + lift);
    return { p: p, q: q, c: lift > .2 ? .2 : .74 };
  }
  function runScript(dt) {
    if (!seg) {
      seg = script.shift(); if (!seg) return false;
      seg.t = 0; seg.p0 = handR.g.position.clone(); seg.q0 = handR.g.quaternion.clone(); seg.c0 = handR.c;
    }
    seg.t += dt; var k = Math.min(seg.t / seg.d, 1), e = ease(k), to = seg.to();
    handR.g.position.lerpVectors(seg.p0, to.p, e); handR.g.quaternion.copy(seg.q0).slerp(to.q, e); handR.curl(seg.c0 + (to.c - seg.c0) * e);
    if (k >= 1) { var done = seg.done; seg = null; if (done) done(); }
    return true;
  }
  function follow(hand, to, dt, rate) {
    var k = Math.min(1, dt * rate);
    hand.g.position.lerp(to.p, k); hand.g.quaternion.slerp(to.q, k); hand.curl(hand.c + (to.c - hand.c) * k);
  }

  /* ---------- мир ---------- */
  function makeWorld() {
    globeG = new THREE.Group(); globeG.position.copy(C); scene.add(globeG);
    earthG = new THREE.Group(); globeG.add(earthG);
    var real = window.EarthReal && window.GEO ? EarthReal.create(window.innerWidth < 700) : null;
    if (real) { earth = real.mesh; earth.visible = true; earth.material.transparent = false; earth.material.depthWrite = true; earth.userData.uni = real.uniforms; real.uniforms.uK.value = 1; real.uniforms.uSunDir.value.set(-.42, .45, .78); }
    else { earth = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), new THREE.MeshBasicMaterial({ color: 0x0d2b57 })); }
    earthG.add(earth);
    var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0x57b6ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5 }));
    halo.position.set(0, 0, -.9); halo.scale.set(3.4, 3.4, 1); globeG.add(halo); globeG.userData.halo = halo;
    ORDER.forEach(function (k, ci) {
      var col = new THREE.Color(D.countries[k].color), grp = new THREE.Group(), fill = new THREE.MeshBasicMaterial({ color: col.clone(), transparent: true, opacity: .78, side: THREE.DoubleSide, depthWrite: false }), edge = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .6 });
      ((window.GEO && GEO.detail[k]) || []).forEach(function (ring) {
        var pts = [], q; for (q = 0; q < ring.length; q += 2) pts.push(new THREE.Vector2(ring[q], ring[q + 1]));
        if (pts.length > 2 && pts[0].equals(pts[pts.length - 1])) pts.pop();
        if (pts.length < 3) return;
        var geo = new THREE.ShapeGeometry(new THREE.Shape(pts)), pos = geo.attributes.position, i;
        for (i = 0; i < pos.count; i++) { var p = ll(pos.getY(i), pos.getX(i), 1.016); pos.setXYZ(i, p.x, p.y, p.z); }
        pos.needsUpdate = true; geo.computeBoundingSphere();
        grp.add(new THREE.Mesh(geo, fill));
        grp.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts.map(function (p) { return ll(p.y, p.x, 1.019); })), edge));
      });
      var at = ll(SPOT[k][0], SPOT[k][1], 1.022), n = at.clone().normalize();
      var dot = new THREE.Mesh(new THREE.CircleGeometry(.02, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
      dot.position.copy(at); dot.quaternion.setFromUnitVectors(V(0, 0, 1), n); grp.add(dot);
      earthG.add(grp);
      countries[k] = { grp: grp, fill: fill, base: col, heat: 0, heatT: 0, flash: 0, crack: 0, crackT: 0, cracks: makeCracks(at, ci), dent: 1 };
    });
  }
  function makeCracks(at, seed) {   // трещины расходятся от страны, когда её сжимают
    var mat = new THREE.MeshBasicMaterial({ color: 0xffb04a, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false }), list = [], b, i;
    var s = 7 + seed * 131; function r() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
    var n = at.clone().normalize(), t1 = V(0, 1, 0).cross(n).normalize(), t2 = n.clone().cross(t1);
    for (b = 0; b < 4; b++) {
      var ang = b / 4 * Math.PI * 2 + r() * 1.2, dir = t1.clone().multiplyScalar(Math.cos(ang)).addScaledVector(t2, Math.sin(ang)), p = n.clone(), pts = [p.clone().multiplyScalar(1.024)];
      for (i = 0; i < 6; i++) {
        var side = p.clone().cross(dir).normalize();
        p.addScaledVector(dir, .035 + r() * .03).addScaledVector(side, (r() - .5) * .07).normalize();
        pts.push(p.clone().multiplyScalar(1.024));
      }
      var geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "catmullrom", .05), 24, .0068, 4, false);
      geo.setDrawRange(0, 0); var m = new THREE.Mesh(geo, mat); earthG.add(m); list.push(m);
    }
    return { list: list, mat: mat };
  }

  /* ---------- монеты-капитал, искры, волны ---------- */
  function makeCoins() {
    var tex = canvasTex(96, 96, function (x) {
      var g = x.createRadialGradient(36, 32, 4, 48, 48, 46); g.addColorStop(0, "#fff3b0"); g.addColorStop(.6, "#ffc933"); g.addColorStop(1, "#b57a00");
      x.fillStyle = g; x.beginPath(); x.arc(48, 48, 44, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = "#8a5a00"; x.stroke();
      x.fillStyle = "#6b4400"; x.font = "900 56px system-ui,sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("$", 48, 52);
    });
    var n = window.innerWidth < 700 ? 18 : 34, i;
    for (i = 0; i < n; i++) {
      var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      s.scale.set(.17, .17, 1); s.visible = false; scene.add(s); coins.push({ s: s, t: -i / n * 2.4, d: 1, from: V(0, 0, 0), to: V(0, 0, 0), mid: V(0, 0, 0), dir: "" });
    }
  }
  function launch(c) {
    var k = ORDER[Math.floor(Math.random() * 6)], P = spotWorld(k), a = rnd(0, Math.PI * 2), far = V(Math.cos(a) * rnd(3.4, 5.4), Math.sin(a) * rnd(2.2, 3.4), rnd(.2, 1.6));
    c.dir = mood === "calm" || mood === "hope" ? "in" : "out";
    c.from.copy(c.dir === "in" ? far : P); c.to.copy(c.dir === "in" ? P : far);
    c.mid.copy(P).add(P.clone().sub(C).normalize().multiplyScalar(1.1));
    c.t = 0; c.d = rnd(1.5, 2.8);
  }
  function updateCoins(dt) {
    var active = Math.round(coins.length * (mood === "calm" ? 1 : mood === "alarm" ? .85 : mood === "deep" ? .45 : .7));
    coins.forEach(function (c, i) {
      c.t += dt / (c.d || 1);
      if (c.t >= 1 || (c.t >= 0 && !c.dir)) { if (i < active) launch(c); else { c.s.visible = false; c.dir = ""; c.t = -Math.random(); return; } }
      if (c.t < 0 || !c.dir || REDUCED) { c.s.visible = false; return; }
      var k = c.t, u = 1 - k; c.s.visible = true;
      c.s.position.set(u * u * c.from.x + 2 * u * k * c.mid.x + k * k * c.to.x, u * u * c.from.y + 2 * u * k * c.mid.y + k * k * c.to.y, u * u * c.from.z + 2 * u * k * c.mid.z + k * k * c.to.z);
      c.s.material.opacity = Math.min(1, Math.min(k, u) * 6);
      var sz = .17 * (c.dir === "in" ? 1 - k * .5 : .6 + k * .7); c.s.scale.set(sz * (.35 + .65 * Math.abs(Math.cos(T * 5 + i))), sz, 1);
    });
  }
  function burst(at, color, count, power) {
    var p = new Float32Array(count * 3), v = [], n = at.clone().sub(C).normalize(), i;
    for (i = 0; i < count; i++) { p.set([at.x, at.y, at.z], i * 3); v.push(V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().addScaledVector(n, .8).multiplyScalar(rnd(.3, 1) * power)); }
    var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    var m = new THREE.PointsMaterial({ color: color, size: .06, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    var pt = new THREE.Points(g, m); pt.frustumCulled = false; scene.add(pt); bursts.push({ pt: pt, v: v, t: 0 });
  }
  function updateBursts(dt) {
    for (var i = bursts.length - 1; i >= 0; i--) {
      var b = bursts[i], a = b.pt.geometry.attributes.position; b.t += dt;
      b.v.forEach(function (v, j) { v.y -= dt * 1.6; v.multiplyScalar(1 - dt * .9); a.setXYZ(j, a.getX(j) + v.x * dt, a.getY(j) + v.y * dt, a.getZ(j) + v.z * dt); });
      a.needsUpdate = true; b.pt.material.opacity = Math.max(0, 1 - b.t / 1.7);
      if (b.t > 1.7) { scene.remove(b.pt); b.pt.geometry.dispose(); b.pt.material.dispose(); bursts.splice(i, 1); }
    }
  }
  function wave(k, color) {
    var at = ll(SPOT[k][0], SPOT[k][1], 1.03), m = new THREE.Mesh(new THREE.RingGeometry(.84, 1, 56), new THREE.MeshBasicMaterial({ color: color, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.copy(at); m.quaternion.setFromUnitVectors(V(0, 0, 1), at.clone().normalize()); earthG.add(m);
    tween(1.3, function (q) { var s = .03 + .36 * (1 - Math.pow(1 - q, 3)); m.scale.set(s, s, s); m.material.opacity = 1 - q; }, function () { earthG.remove(m); m.geometry.dispose(); m.material.dispose(); });
  }

  /* ---------- подписи поверх сцены ---------- */
  function screen(v) { var p = v.clone().project(cam); return { x: (p.x + 1) / 2 * box.clientWidth, y: (1 - p.y) / 2 * box.clientHeight }; }
  function popText(k, text, good) {   // цифра, вылетающая над сжатой страной
    var el = document.createElement("div"); el.className = "st-pop" + (good ? " good" : "") + (/\d/.test(text) ? "" : " word"); el.textContent = text;
    var s = screen(spotWorld(k)), off = PIN[k]; el.style.left = (s.x + off[0]) + "px"; el.style.top = (s.y + off[1] - 34) + "px";
    box.querySelector(".st-pins").appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3300);
  }
  function ringText(k, text, good) {   // итоги года: цифры встают кольцом вокруг мира и остаются
    var el = document.createElement("div"); el.className = "st-ring" + (good ? " good" : "");
    var small = document.createElement("small"); small.textContent = (good ? "рост · " : "ВВП · ") + D.countries[k].name;
    var big = document.createElement("b"); big.textContent = text; el.appendChild(small); el.appendChild(big);
    var c = screen(C), r = screen(C.clone().add(V(R, 0, 0))).x - c.x, o = k === "indonesia" && box.clientWidth < 900 ? [-1.1, -1] : RING[k];   // внизу узкого экрана — подпись, ставим выше
    el.style.top = (c.y + o[1] * r) + "px";
    box.querySelector(".st-pins").appendChild(el);
    // не заезжаем под боковые карточки (на узком экране — за край)
    var wide = box.clientWidth >= 900, cap = box.querySelector(".st-cap"), score = box.querySelector(".st-score"), half = el.offsetWidth / 2 + 6;
    var min = (wide ? cap.offsetLeft + cap.offsetWidth : 0) + half, max = (wide ? score.offsetLeft : box.clientWidth) - half;
    el.style.left = Math.max(min, Math.min(max, c.x + o[0] * r)) + "px";
  }
  function updatePins() {
    var k0 = box.clientWidth < 900 ? .62 : 1;
    ORDER.forEach(function (k) {
      var c = countries[k], P = spotWorld(k), front = P.clone().sub(C).dot(cam.position.clone().sub(P)) > 0, s = screen(P);
      c.pin.style.opacity = front ? 1 : 0;
      c.pin.style.transform = "translate(" + (s.x + PIN[k][0] * k0).toFixed(1) + "px," + (s.y + PIN[k][1] * k0).toFixed(1) + "px) translate(-50%,-50%)";
    });
  }
  function renderRow(k, flash) {
    var li = box.querySelector('.st-score li[data-k="' + k + '"]'), st = shown[k] || [100, ""];
    var v = st[0] === null ? 100 : st[0];
    var falling = !!st[2];   // курс уже падает, но итоговой цифры за этот месяц нет
    li.querySelector("b").textContent = falling ? "↓" : v;
    li.classList.toggle("fall", falling);
    li.querySelector(".st-bar i").style.width = v + "%";
    li.querySelector("small").textContent = st[1] || " ";
    li.classList.toggle("low", v <= 60); li.classList.toggle("mid", v > 60 && v < 100); li.classList.toggle("good", mood === "hope");
    countries[k].pin.classList.toggle("hit", countries[k].heatT > .4 && mood !== "hope");
    if (flash) { li.classList.remove("flash"); void li.offsetWidth; li.classList.add("flash"); }
  }
  function merge(into, step_) { var s = STEPS[step_].set || {}; Object.keys(s).forEach(function (k) { into[k] = [s[k][0] === null ? (into[k] ? into[k][0] : 100) : s[k][0], s[k][1], s[k][2]]; }); return into; }
  function stateAt(i) { var o = {}, j; for (j = 0; j <= i; j++) merge(o, j); return o; }

  function caption(i) {
    var s = STEPS[i], cap = box.querySelector(".st-cap");
    cap.querySelector(".st-year").textContent = s.year;
    cap.querySelector(".st-date").textContent = s.date;
    cap.querySelector("h2").textContent = s.title;
    cap.querySelector(".st-text").textContent = s.text;
    cap.querySelector(".st-simple span").textContent = s.simple;
    cap.querySelector(".st-src").innerHTML = window.AppUI ? window.AppUI.chips(s.src) : "";
    cap.classList.remove("go"); void cap.offsetWidth; cap.classList.add("go");
    box.querySelector(".st-fill").style.width = s.pos + "%";
    box.querySelectorAll(".st-dot").forEach(function (d, j) { d.classList.toggle("on", j === i); d.classList.toggle("done", j < i); });
    box.querySelectorAll(".st-bg").forEach(function (b) { b.classList.toggle("on", b.classList.contains(s.mood)); });
    box.style.setProperty("--sc", MOOD[s.mood].sc);
  }
  function playButton() {
    var b = box.querySelector(".st-play"), end = step === STEPS.length - 1;
    b.textContent = end ? "↺" : playing ? "❚❚" : "▶";
    b.setAttribute("aria-label", end ? "Сначала" : playing ? "Пауза" : "Смотреть");
    b.classList.toggle("playing", playing && !end);
  }
  function schedule() {
    clearTimeout(timer);
    if (playing && !REDUCED && step < STEPS.length - 1) timer = setTimeout(function () { go(step + 1); }, STEPS[step].dur * 1000);
    playButton();
  }
  function quake(ms) { canvas.classList.add("shake"); var t = token; setTimeout(function () { if (t === token && canvas) canvas.classList.remove("shake"); }, ms); }

  /* сжатие одной страны */
  function hit(k, s) {
    var c = countries[k], P = spotWorld(k);
    c.heatT = .8; c.crackT = .75; c.flash = 1; c.dent = .985; impulse = 1;
    wave(k, 0xff4d5e); burst(P, 0xff7a3d, 110, 1.9); sfx("crunch"); quake(380);
    if (s.pop && s.pop[k]) popText(k, s.pop[k]);
    var st = stateAt(step); shown[k] = st[k]; renderRow(k, true);
  }

  function go(i) {
    i = Math.max(0, Math.min(STEPS.length - 1, i));
    var prevMood = mood, s = STEPS[i], j, t;
    token++; step = i; mood = s.mood; script = []; seg = null; tweens.forEach(function (w) { if (w.done) w.done(); }); tweens = [];
    canvas.classList.remove("shake"); box.querySelectorAll(".st-pop,.st-ring").forEach(function (p) { p.parentNode.removeChild(p); });
    t = token;
    var grabbed = {}; for (j = 0; j < i; j++) (STEPS[j].grab || []).forEach(function (k) { grabbed[k] = true; });
    ORDER.forEach(function (k) {
      var c = countries[k], was = !!grabbed[k];
      c.heatT = mood === "deep" ? 1 : mood === "hope" ? .22 : was ? .75 : 0;
      c.crackT = mood === "deep" ? 1 : mood === "hope" ? .7 : was ? .75 : 0;
      c.dent = mood === "alarm" && was ? .993 : mood === "deep" ? .99 : 1;
    });
    caption(i);
    shown = i ? stateAt(i - 1) : {};
    var grab = s.grab || [];
    var now = stateAt(i);
    ORDER.forEach(function (k) {
      if (grab.indexOf(k) < 0) { var changed = !!(s.set && s.set[k]); shown[k] = now[k]; renderRow(k, changed && i > 0); }
      else renderRow(k, false);
    });
    if (mood !== prevMood) { var op = faceMat; tween(.7, function (q) { if (q < .5) op.opacity = 1 - q * 2; else { if (op.userData.m !== s.mood) { op.userData.m = s.mood; drawFace(s.mood); } op.opacity = (q - .5) * 2; } }, function () { op.userData.m = s.mood; drawFace(s.mood); op.opacity = 1; }); }

    /* движения руки */
    grab.forEach(function (k, n) {
      script.push({ d: n ? .65 : .9, to: function () { return grabPose(k, .75); } });
      script.push({ d: .32, to: function () { return grabPose(k, 0); }, done: function () { if (t === token) hit(k, s); } });
      script.push({ d: .55, to: function () { return grabPose(k, -.03); } });
      script.push({ d: .35, to: function () { return grabPose(k, .5); } });
    });
    if (grab.length) { var last = grab[grab.length - 1]; yawT = -(SPOT[last][1] - LON0) * Math.PI / 180 * .45; lookX = (SPOT[last][1] - LON0) / 20; }
    else { yawT = 0; lookX = 0; }

    if (i === 0) { sfx("coin"); sfx("coin", .35); }
    if (mood === "alarm" && prevMood === "calm") sfx("siren");
    if (mood === "deep") {
      sfx("boom"); sfx("crunch", .5); quake(900);
      setTimeout(function () {
        if (t !== token) return; sfx("crunch"); quake(500); impulse = 1.4;
        ORDER.forEach(function (k, n) { setTimeout(function () { if (t !== token) return; countries[k].flash = 1; wave(k, 0xff2335); burst(spotWorld(k), 0xff5a2a, 60, 1.5); ringText(k, s.pop[k]); }, n * 260); });
      }, REDUCED ? 0 : 1100);
    }
    if (mood === "hope") {
      sfx("rise");
      setTimeout(function () { if (t !== token) return; ORDER.forEach(function (k, n) { if (s.pop[k]) setTimeout(function () { if (t === token) { wave(k, 0x39ffb0); ringText(k, s.pop[k], true); } }, n * 300); }); }, 900);
    }
    schedule();
    if (onChange) onChange(i, STEPS.length);
  }

  /* ---------- кадр ---------- */
  function resize() {
    if (!rn || !box) return;
    var w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    rn.setSize(w, h, false); cam.aspect = w / h;
    // на узком экране расширяем обзор по ширине и поднимаем сцену над подписью
    cam.fov = cam.aspect < 1.15 ? Math.min(78, 2 * Math.atan(2.1 / (6.85 * cam.aspect)) * 180 / Math.PI) : 45;
    if (w < 900) cam.setViewOffset(w, h, 0, h * .07, w, h); else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }
  function frame() {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    var now = performance.now(), dt = Math.min((now - lastT) / 1000, .1); lastT = now; T += dt;
    var M = MOOD[mood], i;
    for (i = tweens.length - 1; i >= 0; i--) { var w = tweens[i]; w.t += dt; var q = Math.min(w.t / w.d, 1); w.fn(q); if (q >= 1) { tweens.splice(i, 1); if (w.done) w.done(); } }

    // великан: поднимается, дышит и смотрит на ту страну, которую сжимает
    giant.position.y = damp(giant.position.y, M.gy, 2.2, dt);
    var breath = REDUCED ? 1 : 1 + Math.sin(T * 1.7) * .008; giant.scale.set(breath, breath, 1);
    head.rotation.y = damp(head.rotation.y, lookX * .16, 2.5, dt); head.rotation.x = damp(head.rotation.x, mood === "calm" ? .05 : .16, 2, dt);
    head.rotation.z = REDUCED ? 0 : Math.sin(T * .9) * (mood === "deep" ? .05 : .015);
    var rim = new THREE.Color(M.rim), pulse = mood === "deep" && !REDUCED ? 1 + .18 * Math.sin(T * 7) : 1;
    [bodyMat, handMat].forEach(function (m) { m.uniforms.uRim.value.lerp(rim, Math.min(1, dt * 2)); m.uniforms.uK.value = damp(m.uniforms.uK.value, M.k, 2, dt) ; });
    aura.material.color.lerp(rim, Math.min(1, dt * 2)); aura.material.opacity = damp(aura.material.opacity, mood === "calm" ? .28 : mood === "deep" ? .75 : .5, 2, dt) * pulse;
    aura.material.opacity = Math.min(.85, aura.material.opacity);
    face.scale.setScalar(pulse);

    // мир: поворот, сплющивание в хватке, дрожь
    yaw = damp(yaw, yawT, 2.4, dt);
    earthG.quaternion.setFromAxisAngle(UP, yaw + (REDUCED ? 0 : Math.sin(T * .45) * .05)).multiply(baseQ);
    var hits = 0; ORDER.forEach(function (k) { if (countries[k].heatT > .4) hits++; });
    var sx = mood === "deep" ? .82 : mood === "alarm" ? 1 - hits * .012 : 1, sy = mood === "deep" ? 1.09 : mood === "alarm" ? 1 + hits * .007 : 1, sz = mood === "deep" ? .9 : 1;
    squash.x = damp(squash.x, sx, 3, dt); squash.y = damp(squash.y, sy, 3, dt); squash.z = damp(squash.z, sz, 3, dt);
    impulse = damp(impulse, 0, 5, dt);
    var wob = impulse * Math.sin(T * 34) * .035;
    globeG.scale.set(R * (squash.x - impulse * .055 + wob), R * (squash.y + impulse * .03 - wob), R * squash.z);
    var tremble = mood === "deep" && !REDUCED ? .012 : 0;
    globeG.position.set(C.x + rnd(-tremble, tremble), C.y + rnd(-tremble, tremble), C.z);
    var halo = globeG.userData.halo; halo.material.color.lerp(new THREE.Color(mood === "alarm" || mood === "deep" ? 0xff4455 : mood === "hope" ? 0x39ffb0 : 0x57b6ff), Math.min(1, dt * 2));
    if (earth.userData.uni) { earth.userData.uni.uT.value = REDUCED ? 0 : T; earth.userData.uni.uTint.value.lerp(V(M.tint[0], M.tint[1], M.tint[2]), Math.min(1, dt * 1.5)); }
    var burnt = new THREE.Color(0xe0061f), white = new THREE.Color(0xffffff);
    ORDER.forEach(function (k) {
      var c = countries[k];
      c.heat = damp(c.heat, c.heatT, 3.5, dt); c.flash = damp(c.flash, 0, 3, dt); c.crack = damp(c.crack, c.crackT, 2.2, dt);
      c.fill.color.copy(c.base).lerp(burnt, Math.min(1, c.heat)).lerp(white, c.flash);
      c.fill.opacity = .78 + c.heat * .22;
      var d = damp(c.grp.scale.x, c.dent, 6, dt); c.grp.scale.setScalar(d);
      c.cracks.list.forEach(function (m) { var n = m.geometry.index.count; m.geometry.setDrawRange(0, Math.floor(c.crack * n / 24) * 24); });
      c.cracks.mat.opacity = damp(c.cracks.mat.opacity, mood === "hope" ? .22 : .95, 2, dt);
    });
    scene.updateMatrixWorld();

    // ладони и предплечья
    var left = LEFT[mood], right = RIGHT[mood], bob = REDUCED ? 0 : Math.sin(T * 1.3) * .03;
    if (REDUCED) { script = []; seg = null; (STEPS[step].grab || []).forEach(function (k) { if (countries[k].heatT < .5) hit(k, STEPS[step]); }); }
    follow(handL, { p: left.p.clone().add(V(0, bob, 0)), q: left.q, c: left.c + (mood === "alarm" ? hits * .045 : 0) }, REDUCED ? 1 : dt, REDUCED ? 100 : 2.6);
    if (!runScript(dt)) follow(handR, { p: right.p.clone().add(V(0, -bob, 0)), q: right.q, c: right.c }, REDUCED ? 1 : dt, REDUCED ? 100 : 2.6);
    updateArm(armL, handL); updateArm(armR, handR);
    updateCoins(dt); updateBursts(dt); updatePins();
    if (mood === "deep" && !REDUCED && Math.random() < dt * 3) burst(spotWorld(ORDER[Math.floor(Math.random() * 6)]), 0xff6a2a, 16, .7);
    rn.render(scene, cam);
  }

  /* ---------- разметка ---------- */
  function markup() {
    var rows = ORDER.map(function (k) {
      var c = D.countries[k];
      return '<li data-k="' + k + '" style="--cc:' + c.color + '"><div class="st-r1"><img src="img/flags/' + k + '.svg" alt=""><span>' + c.name + '</span><b>100</b></div><div class="st-bar"><i></i></div><small> </small></li>';
    }).join("");
    var years = [["1996", 4], ["1997", 22], ["1998", 80], ["1999", 96]].map(function (y) { return '<span class="st-yl" style="left:' + y[1] + '%">' + y[0] + '</span>'; }).join("");
    var dots = STEPS.map(function (s, i) { return '<button class="st-dot ' + s.mood + '" data-i="' + i + '" style="left:' + s.pos + '%" title="' + s.date + ' — ' + s.title + '" aria-label="' + s.date + ' — ' + s.title + '"></button>'; }).join("");
    var pins = ORDER.map(function (k) { return '<span class="st-pin" data-k="' + k + '" style="--cc:' + D.countries[k].color + '">' + D.countries[k].name + '</span>'; }).join("");
    return '<div class="st-bg calm"></div><div class="st-bg alarm"></div><div class="st-bg deep"></div><div class="st-bg hope"></div>' +
      '<canvas class="st-canvas" aria-label="3D: великан-кризис сжимает мир"></canvas><div class="st-pins">' + pins + '</div>' +
      '<section class="st-cap" aria-live="polite"><div class="st-kick">Кризис в одной руке</div><div class="st-year"></div><div class="st-date"></div><h2></h2><p class="st-text"></p>' +
      '<p class="st-simple"><b>Простыми словами:</b> <span></span></p><div class="st-src"></div><p class="st-key">🖐 Рука — это кризис: чем сильнее сжимает, тем хуже экономике.</p></section>' +
      '<aside class="st-score"><h3>Цена валюты <small>до кризиса = 100</small></h3><ul>' + rows + '</ul></aside>' +
      '<div class="st-line"><button class="st-play" aria-label="Пауза">❚❚</button><div class="st-track"><div class="st-rail"><i class="st-fill"></i></div>' + dots + years + '</div></div>';
  }

  window.Giant = {
    start: function (el, opts) {
      this.stop(); opts = opts || {};
      box = el; box.hidden = false; box.innerHTML = markup(); onChange = opts.onStep || null;
      canvas = box.querySelector(".st-canvas");
      UP = V(0, 1, 0); C = V(0, -.12, 0);
      var f = ll(LAT0, LON0, 1), north = ll(LAT0 + .5, LON0, 1).sub(f).normalize(), rightv = V(0, 0, 0).crossVectors(north, f).normalize();
      baseQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(rightv, north, f)).invert();
      scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(45, 1, .1, 100); cam.position.set(0, .35, 6.85); cam.lookAt(0, .35, 0);
      rn = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); rn.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      var pts = [], i; for (i = 0; i < 700; i++) pts.push(V(rnd(-1, 1), rnd(-1, 1), rnd(-1, -.15)).normalize().multiplyScalar(rnd(16, 24)));
      scene.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts), new THREE.PointsMaterial({ color: 0xffffff, size: .06, transparent: true, opacity: .7 })));
      squash = V(1, 1, 1); impulse = 0; mood = "calm"; yaw = yawT = lookX = 0;
      makeWorld(); makeGiant(); faceMat.userData.m = "calm";
      handL = makeHand(1); handR = makeHand(-1); armL = makeArm(-1); armR = makeArm(1); makePoses(); makeCoins();
      var l0 = LEFT.calm, r0 = RIGHT.calm; handL.g.position.copy(l0.p); handL.g.quaternion.copy(l0.q); handL.curl(l0.c); handR.g.position.copy(r0.p); handR.g.quaternion.copy(r0.q); handR.curl(r0.c);
      giant.position.y = MOOD.calm.gy;
      ORDER.forEach(function (k) { countries[k].pin = box.querySelector('.st-pin[data-k="' + k + '"]'); });
      box.onclick = function (e) {
        var d = e.target.closest(".st-dot"), p = e.target.closest(".st-play");
        if (d) { playing = false; go(+d.dataset.i); }
        else if (p) window.Giant.toggle();
      };
      alive = true; lastT = performance.now(); T = 0;
      if (window.Globe) Globe.paused = true;
      resize(); window.addEventListener("resize", resize);
      playing = opts.step ? false : !REDUCED;
      go(opts.step || 0);
      frame();
    },
    stop: function () {
      if (!box) return;
      alive = false; token++; clearTimeout(timer); cancelAnimationFrame(raf); window.removeEventListener("resize", resize);
      if (scene) scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      if (rn) { rn.dispose(); rn.forceContextLoss(); rn = null; }
      scene = null; canvas = null; countries = {}; coins = []; bursts = []; tweens = []; script = []; seg = null;
      box.onclick = null; box.innerHTML = ""; box.hidden = true; box = null;
      if (window.Globe) Globe.paused = false;
    },
    next: function () { if (!box || step >= STEPS.length - 1) return false; playing = false; go(step + 1); return true; },
    prev: function () { if (!box || step <= 0) return false; playing = false; go(step - 1); return true; },
    toggle: function () {
      if (!box) return;
      if (step === STEPS.length - 1) { playing = true; go(0); return; }
      playing = !playing; schedule();
    },
    state: function () { return { step: step, playing: playing, active: !!box, mood: mood }; },
    count: STEPS.length,
    stepOf: function (k) { for (var i = 0; i < STEPS.length; i++) if ((STEPS[i].grab || []).indexOf(k) >= 0) return i; return 0; }
  };
})();
