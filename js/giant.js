/* «Кризис в одной руке» — 3D-хроника 1996–1999: великан (кризис) держит мир и по очереди сжимает страны.
   Управление: «Далее» / «Назад», ← →, точки на шкале, пробел — пауза.
   Числа и даты — из data.js (src — номера источников). Великан, руки и монеты — образ для объяснения, а не данные.
   Сама фигура великана — js/titan.js. */
(function () {
  var D = window.DATA;
  var REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var R = 1.3, LAT0 = 11, LON0 = 113, GS = .78, GPOS = [0, -4.32, -2.5];   // радиус мира, вид на Азию, размер и место великана
  var ORDER = ["thailand", "philippines", "malaysia", "indonesia", "hongkong", "korea"];   // в этом порядке приходил кризис
  var SPOT = { thailand: [15, 101], philippines: [13, 122], malaysia: [4, 102.5], indonesia: [-3, 114], hongkong: [22.3, 114.2], korea: [36.5, 127.8] };
  /* куда вокруг мира ставить итоги года (в радиусах шара) */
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
    calm: { gy: 0, tint: [1, 1, 1], sc: "#5ab8ff", top: 0x0a1736, low: 0x02040c, glow: 0x1f66dd, light: 0x3d8bff, bloom: .5, cam: [0, .55, 7.15], look: .42, ember: .35 },
    alarm: { gy: .24, tint: [.9, .8, .82], sc: "#ff5d6c", top: 0x22070f, low: 0x060206, glow: 0xc21c38, light: 0xff2f4f, bloom: .65, cam: [.45, .2, 6.9], look: .34, ember: .65 },
    deep: { gy: .68, tint: [.8, .52, .5], sc: "#ff3347", top: 0x300507, low: 0x080102, glow: 0xee2a10, light: 0xff2012, bloom: .85, cam: [0, -.55, 6.8], look: .56, ember: 1 },
    hope: { gy: .02, tint: [1.02, 1.05, 1.05], sc: "#39ffb0", top: 0x05261f, low: 0x020807, glow: 0x18a878, light: 0x2fe6a0, bloom: .55, cam: [-.35, .55, 7.1], look: .4, ember: .5 }
  };

  var box, canvas, rn, scene, cam, composer, bloom, raf = 0, alive = false, step = 0, playing = true, timer = 0, lastT = 0, T = 0;
  var globeG, earthG, earth, titan, env, shade, embers, bg, lights;
  var countries = {}, coins = [], bursts = [], tweens = [], shown = {}, onChange = null, baseQ, UP, C;
  var script = { L: [], R: [] }, cur = { L: null, R: null }, last = { L: null, R: null };
  var squash, impulse = 0, mood = "calm", yawT = 0, yaw = 0, lookK = null, strain = 0, strainT = 0, effortT = 0, effort = 0, roarT = 0, kick = 0, camPos, camLook = .42, heavy = true, fps = null, token = 0, quality = 1, level = 0, frameNo = 0;

  function V(x, y, z) { return new THREE.Vector3(x, y, z); }
  function ll(lat, lon, r) { var p = (90 - lat) * Math.PI / 180, t = (lon + 180) * Math.PI / 180; return V(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t)); }
  function ease(k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function easeIn(k) { return k * k * k; }
  function easeOut(k) { return 1 - Math.pow(1 - k, 3); }
  function damp(a, b, rate, dt) { return a + (b - a) * Math.min(1, dt * rate); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function tween(d, fn, done) { tweens.push({ d: d, t: 0, fn: fn, done: done }); }
  function sfx(n, delay) { if (window.Ovoz) Ovoz.sfx(n, delay); }

  /* ---------- картинки на холсте ---------- */
  function canvasTex(w, h, draw) { var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return new THREE.CanvasTexture(c); }
  function glowTex() {
    return canvasTex(128, 128, function (x) { var g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(.4, "rgba(255,255,255,.32)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  }

  /* ---------- декорации: дымное небо, свет, угли ---------- */
  function makeBackground() {
    bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      depthTest: true, depthWrite: false,
      uniforms: { uTop: { value: new THREE.Color(MOOD.calm.top) }, uLow: { value: new THREE.Color(MOOD.calm.low) }, uGlow: { value: new THREE.Color(MOOD.calm.glow) }, uT: { value: 0 }, uA: { value: 1.7 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.99999, 1.0); }",
      fragmentShader: "uniform vec3 uTop, uLow, uGlow; uniform float uT, uA; varying vec2 vUv;\n" +
        "float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }\n" +
        "float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }\n" +
        "float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a*n(p); p = p*2.03 + 7.1; a *= 0.5; } return s; }\n" +
        "void main(){ vec2 p = (vUv - vec2(0.5, 0.62))*vec2(uA, 1.0); float d = length(p);\n" +
        " float s = fbm(vec2(p.x*2.2 + uT*0.025, p.y*2.6 - uT*0.05) + fbm(p*3.0 - uT*0.02));\n" +
        " vec3 c = mix(uLow, uTop, smoothstep(0.0, 0.9, vUv.y));\n" +
        " c += uGlow*exp(-d*d*3.4)*(0.22 + 1.0*s*s) + uGlow*0.2*smoothstep(0.45, 0.85, s)*(1.0 - smoothstep(0.2, 1.1, d));\n" +
        " c *= 1.0 - 0.45*smoothstep(0.5, 1.15, length((vUv-0.5)*vec2(1.15,1.0)));\n" +
        " gl_FragColor = vec4(c + (h(vUv*913.0)-0.5)/255.0, 1.0); }"
    }));
    bg.frustumCulled = false; bg.renderOrder = 50; scene.add(bg);
  }
  function makeLights() {
    var key = new THREE.DirectionalLight(0xffeadb, 1.65); key.position.set(-4, 4.6, 5); key.target.position.set(0, -.3, -1);
    if (heavy) {
      key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0004; key.shadow.normalBias = .025; key.shadow.radius = 3;
      var s = key.shadow.camera; s.left = -4.2; s.right = 4.2; s.top = 4.2; s.bottom = -4.2; s.near = 1; s.far = 20;
    }
    var rimA = new THREE.DirectionalLight(MOOD.calm.light, .9), rimB = new THREE.DirectionalLight(MOOD.calm.light, .65), under = new THREE.PointLight(MOOD.calm.light, 1, 6.5, 1.6);
    rimA.position.set(-5, 2.5, -6); rimB.position.set(5.5, .8, -4); under.position.set(0, -1.15, .55);
    scene.add(new THREE.HemisphereLight(0x9fb2e6, 0x2c1216, .45), key, key.target, rimA, rimB, under);
    lights = { key: key, rimA: rimA, rimB: rimB, under: under };
  }
  function makeEnv() {   // отражения на коже
    var s = new THREE.Scene(), geo = new THREE.SphereGeometry(10, 32, 16), mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: "varying vec3 vP; void main(){ vec3 d = normalize(vP); vec3 c = mix(vec3(0.015,0.01,0.02), vec3(0.1,0.13,0.25), smoothstep(-0.2,0.9,d.y)); c += vec3(2.2,1.8,1.4)*pow(max(dot(d, normalize(vec3(-0.55,0.6,0.55))),0.0), 28.0); c += vec3(0.9,0.3,0.25)*pow(max(dot(d, normalize(vec3(0.85,0.1,-0.45))),0.0), 8.0); c += vec3(0.2,0.4,1.0)*pow(max(dot(d, normalize(vec3(-0.9,0.0,-0.35))),0.0), 8.0); gl_FragColor = vec4(c,1.0);\n#include <encodings_fragment>\n }"
    });
    s.add(new THREE.Mesh(geo, mat));
    var pm = new THREE.PMREMGenerator(rn), t = pm.fromScene(s, .02); pm.dispose(); geo.dispose(); mat.dispose();
    return t;
  }
  function makeEmbers() {   // искры и пепел, поднимающиеся снизу
    var n = window.innerWidth < 760 ? 120 : 300, p = new Float32Array(n * 3), s = new Float32Array(n), i;
    for (i = 0; i < n; i++) { p.set([rnd(-5.5, 5.5), rnd(0, 7), rnd(-3.5, 2.2)], i * 3); s[i] = rnd(0, 1); }
    var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("aS", new THREE.BufferAttribute(s, 1));
    embers = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(MOOD.calm.light) }, uK: { value: .35 }, uPx: { value: 600 } },
      vertexShader: "attribute float aS; uniform float uT, uPx; varying float vA; void main(){ vec3 p = position; float y = mod(p.y + uT*(0.18+0.5*aS), 7.0); p.x += sin(uT*0.7 + aS*20.0 + y)*0.18; p.y = y - 3.3; vA = smoothstep(0.0, 0.6, y)*(1.0 - smoothstep(5.0, 7.0, y))*(0.55 + 0.45*sin(uT*5.0 + aS*40.0)); vec4 mv = modelViewMatrix*vec4(p,1.0); gl_PointSize = (0.03 + 0.05*aS)*uPx/-mv.z; gl_Position = projectionMatrix*mv; }",
      fragmentShader: "uniform vec3 uC; uniform float uK; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d)*vA*uK; gl_FragColor = vec4(mix(uC, vec3(1.0,0.85,0.6), smoothstep(0.25,0.0,d))*1.5, a); }"
    }));
    embers.frustumCulled = false; scene.add(embers);
  }
  function makeShade() {   // тень пальцев на шаре и жар там, где они давят: «шапка» только под каждой кистью — так намного быстрее
    var geo = new THREE.SphereGeometry(1, 56, 28, 0, Math.PI * 2, 0, 1.35);
    shade = new THREE.Group(); scene.add(shade);
    [0, 1].forEach(function () {
      var a = [], b = [], i; for (i = 0; i < 16; i++) { a.push(new THREE.Vector4(0, -99, 0, .1)); b.push(new THREE.Vector4(0, -99, 0, 0)); }
      var m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, premultipliedAlpha: true,
        uniforms: { uA: { value: a }, uB: { value: b }, uGlow: { value: new THREE.Color(0xff5a1e) } },
        vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }",
        fragmentShader: "uniform vec4 uA[16]; uniform vec4 uB[16]; uniform vec3 uGlow; varying vec3 vW; void main(){ float occ = 0.0, hot = 0.0; for (int i = 0; i < 16; i++) { vec3 pa = vW - uA[i].xyz, ba = uB[i].xyz - uA[i].xyz; float h = clamp(dot(pa,ba)/max(dot(ba,ba),1e-5), 0.0, 1.0); float d = length(pa - ba*h), r = uA[i].w; occ = max(occ, 1.0 - smoothstep(r*0.6, r*2.5, d)); hot = max(hot, uB[i].w*(1.0 - smoothstep(r*0.7, r*2.0, d))); } gl_FragColor = vec4(uGlow*min(hot*3.2, 1.1), occ*0.66); }"
      }));
      m.renderOrder = 2; m.frustumCulled = false; shade.add(m);
    });
  }
  function updateShade() {
    var seg = titan ? titan.segments : [], dir = V(0, 0, 0);
    shade.position.copy(globeG.position); shade.scale.copy(globeG.scale).multiplyScalar(1.027);
    shade.children.forEach(function (m, h) {
      var u = m.material.uniforms, i, s;
      dir.set(0, 0, 0);
      for (i = 0; i < 16 && (s = seg[h * 16 + i]); i++) { u.uA.value[i].set(s.a.x, s.a.y, s.a.z, s.r); u.uB.value[i].set(s.b.x, s.b.y, s.b.z, s.press); dir.add(s.a).add(s.b); }
      m.visible = i === 16;
      if (m.visible) m.quaternion.setFromUnitVectors(UP, dir.multiplyScalar(1 / 32).sub(shade.position).divide(shade.scale).normalize());
    });
  }

  /* ---------- позы кистей: направление от центра шара к ладони, куда смотрят пальцы, сгиб ---------- */
  function pose(u, f, lift, curl, spread, press, cup) {
    return { u: V(u[0], u[1], u[2]).normalize(), f: V(f[0], f[1], f[2]).normalize(), lift: lift, curl: curl.slice(), spread: spread, press: press, cup: cup };
  }
  function mirror(p) { return pose([-p.u.x, p.u.y, p.u.z], [-p.f.x, p.f.y, p.f.z], p.lift, p.curl, p.spread, p.press, p.cup); }
  var REST, POISED;
  function makePoses() {
    REST = {
      calm: pose([-.74, -.62, .27], [.5, .16, .85], .05, [.3, .32, .4, .48, .55], .15, 0, .35),
      alarm: pose([-.8, -.36, .48], [.34, .52, .78], 0, [1.0, 1.35, 1.45, 1.5, 1.55], .38, .02, .6),
      deep: pose([-.96, -.08, .27], [.14, .7, .7], -.02, [1.6, 1.7, 1.7, 1.7, 1.7], .35, .11, 1),
      hope: pose([-.64, -.76, .12], [.62, .04, .78], .22, [.05, .08, .16, .24, .32], .6, 0, 0)
    };
    POISED = pose([.93, .2, .3], [-.25, .82, .52], .42, [.1, .22, .34, .46, .58], .55, 0, .2);   // свободная рука замерла перед ударом
  }
  function rest(side) {
    if (side === "R") return REST[mood];
    return mood === "alarm" ? POISED : mirror(REST[mood]);
  }
  function lerpPose(a, b, k) {
    return {
      u: a.u.clone().lerp(b.u, k).normalize(), f: a.f.clone().lerp(b.f, k).normalize(), lift: a.lift + (b.lift - a.lift) * k,
      curl: a.curl.map(function (c, i) { return c + (b.curl[i] - c) * k; }), spread: a.spread + (b.spread - a.spread) * k, press: a.press + (b.press - a.press) * k, cup: a.cup + (b.cup - a.cup) * k
    };
  }
  function spotWorld(k) { return earthG.localToWorld(ll(SPOT[k][0], SPOT[k][1], 1.02)); }
  /* какой рукой и с какой стороны берут страну, чтобы её было видно между пальцами */
  var GRAB = { thailand: ["R", .12], malaysia: ["R", -.3], indonesia: ["R", -.55], philippines: ["L", -.15], hongkong: ["L", .5], korea: ["L", .3] };
  function grabPose(k, far, lift, curl, spread, press) {
    var side = GRAB[k][0], sx = side === "L" ? 1 : -1, n = spotWorld(k).sub(C).normalize();
    var away = V(sx, GRAB[k][1], .2); away.addScaledVector(n, -away.dot(n)).normalize();
    var a = .66 * far, u = n.clone().multiplyScalar(Math.cos(a)).addScaledVector(away, Math.sin(a));
    var f = away.clone().negate().add(V(0, .3, 0)).normalize();
    return { u: u.normalize(), f: f, lift: lift, curl: [curl * .8, curl, curl, curl * 1.05, curl * 1.1], spread: spread, press: press, cup: Math.max(0, curl) * .6 };
  }
  function handTarget(side, dt) {
    var seg = cur[side], out;
    if (!seg) { seg = cur[side] = script[side].shift() || null; if (seg) { seg.t = 0; seg.from = last[side]; } }
    if (seg) {
      seg.t += dt; var k = Math.min(seg.t / seg.d, 1);
      out = lerpPose(seg.from, seg.to(), (seg.e || ease)(k));
      if (seg.strain) strainT = Math.max(strainT, seg.strain);
      if (seg.effort) effortT = Math.max(effortT, seg.effort);
      if (k >= 1) { cur[side] = null; last[side] = out; if (seg.done) seg.done(); }
    } else {
      var r = rest(side), m = 1 - Math.exp(-dt * 2.4), bob = REDUCED ? 0 : Math.sin(T * 1.25 + (side === "L" ? 1.6 : 0)) * .022;
      out = lerpPose(last[side], r, m); out.lift = last[side].lift + (r.lift + bob - last[side].lift) * m;
    }
    last[side] = out;
    return out;
  }

  /* ---------- мир ---------- */
  function makeWorld() {
    globeG = new THREE.Group(); globeG.position.copy(C); scene.add(globeG);
    earthG = new THREE.Group(); globeG.add(earthG);
    var real = window.EarthReal && window.GEO ? EarthReal.create(window.innerWidth < 700) : null;
    if (real) { earth = real.mesh; earth.visible = true; earth.material.transparent = false; earth.material.depthWrite = true; earth.userData.uni = real.uniforms; real.uniforms.uK.value = 1; real.uniforms.uSunDir.value.set(-.42, .45, .78); }
    else { earth = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), new THREE.MeshBasicMaterial({ color: 0x0d2b57 })); }
    earth.renderOrder = -5;   // шар рисуется первым: всё, что он закрывает, не считается
    earth.castShadow = true; earthG.add(earth);
    var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0x57b6ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .38 }));
    halo.position.set(0, 0, -.9); halo.scale.set(3.2, 3.2, 1); globeG.add(halo); globeG.userData.halo = halo;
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
    var n = window.innerWidth < 700 ? 16 : 28, i;
    for (i = 0; i < n; i++) {
      var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xcfc6b0, transparent: true, depthWrite: false }));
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
    var active = Math.round(coins.length * (mood === "calm" ? 1 : mood === "alarm" ? .7 : mood === "deep" ? .35 : .7));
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
    box.querySelector(".st-pins").appendChild(el);
    // табло под миром: цифры не закрывают ни лицо, ни пальцы великана
    var list = good ? ORDER.filter(function (c) { return STEPS[step].pop[c]; }) : ORDER;
    var wide = box.clientWidth >= 900, cols = wide ? list.length : 3, n = list.indexOf(k), row = Math.floor(n / cols), rows = Math.ceil(list.length / cols);
    var cell = Math.min((box.clientWidth - 12) / cols, 168), h = el.offsetHeight + 6, bottom = box.querySelector(wide ? ".st-line" : ".st-cap").offsetTop - 8;   // на узком экране подпись занимает низ — встаём над ней
    el.style.width = (cell - 8) + "px";
    el.style.left = (box.clientWidth / 2 + (n % cols - (cols - 1) / 2) * cell) + "px";
    el.style.top = (bottom - (rows - row - .5) * h) + "px";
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

  /* пальцы сомкнулись на стране */
  function hit(k, s) {
    var c = countries[k], P = spotWorld(k);
    c.heatT = .8; c.crackT = .75; c.flash = 1; c.dent = .985; impulse = 1; kick = 1;
    wave(k, 0xff4d5e); burst(P, 0xff7a3d, 110, 1.9); sfx("crunch"); quake(380);
    if (s.pop && s.pop[k]) popText(k, s.pop[k]);
    var st = stateAt(step); shown[k] = st[k]; renderRow(k, true);
  }

  /* движения рук для каждой сжимаемой страны: замах → удар → хватка → давление → отпустить */
  function planGrabs(list, s, t) {
    var free = { L: 0, R: 0 };   // когда рука освободится
    list.forEach(function (k, n) {
      var side = GRAB[k][0], other = side === "L" ? "R" : "L", wait = n * 1.15 - free[side];
      if (wait > .05) { script[side].push({ d: wait, to: function () { return rest(side); } }); free[side] += wait; }
      var g = function (far, lift, curl, spread, press) { return function () { return grabPose(k, far, lift, curl, spread, press); }; };
      script[side].push({ d: .62, to: g(1.3, .62, -.22, 1, 0), effort: .35 });
      script[side].push({ d: .3, to: g(1.02, .07, -.02, .85, 0), e: easeIn, effort: 1 });
      script[side].push({ d: .34, to: g(1, 0, 1.7, .4, .03), e: easeOut, effort: 1, strain: .5, done: function () { if (t === token) hit(k, s); } });
      script[side].push({ d: .85, to: g(.94, -.035, 1.75, .3, .16), effort: .9, strain: 1 });
      script[side].push({ d: .5, to: g(1.15, .28, .35, .5, 0), effort: .2 });
      free[side] += .62 + .3 + .34 + .85 + .5;
    });
  }

  function go(i) {
    i = Math.max(0, Math.min(STEPS.length - 1, i));
    var prevMood = mood, s = STEPS[i], j, t;
    token++; step = i; mood = s.mood; script.L = []; script.R = []; cur.L = cur.R = null; roarT = 0; tweens.forEach(function (w) { if (w.done) w.done(); }); tweens = [];
    canvas.classList.remove("shake"); box.querySelectorAll(".st-pop,.st-ring").forEach(function (p) { p.parentNode.removeChild(p); });
    t = token;
    if (titan) titan.setMood(mood, REDUCED);
    var grabbed = {}; for (j = 0; j < i; j++) (STEPS[j].grab || []).forEach(function (k) { grabbed[k] = true; });
    ORDER.forEach(function (k) {
      var c = countries[k], was = !!grabbed[k];
      c.heatT = mood === "deep" ? 1 : mood === "hope" ? .22 : was ? .75 : 0;
      c.crackT = mood === "deep" ? 1 : mood === "hope" ? .7 : was ? .75 : 0;
      c.dent = mood === "alarm" && was ? .993 : mood === "deep" ? .99 : 1;
    });
    caption(i);
    shown = i ? stateAt(i - 1) : {};
    var grab = s.grab || [], now = stateAt(i);
    ORDER.forEach(function (k) {
      if (grab.indexOf(k) < 0) { var changed = !!(s.set && s.set[k]); shown[k] = now[k]; renderRow(k, changed && i > 0); }
      else renderRow(k, false);
    });

    if (grab.length) { planGrabs(grab, s, t); var lastK = grab[grab.length - 1]; yawT = -(SPOT[lastK][1] - LON0) * Math.PI / 180 * .45; lookK = grab[0]; if (grab.length > 1) setTimeout(function () { if (t === token) lookK = grab[1]; }, 1150); }
    else { yawT = 0; lookK = null; }

    if (i === 0) { sfx("coin"); sfx("coin", .35); }
    if (mood === "alarm" && prevMood === "calm") sfx("siren");
    if (mood === "deep") {
      sfx("boom"); sfx("crunch", .5); quake(900);
      ["L", "R"].forEach(function (side) {   // обе руки: широкий замах и общий зажим
        var base = side === "R" ? function () { return REST.deep; } : function () { return mirror(REST.deep); };
        script[side].push({ d: .7, to: function () { var p = lerpPose(base(), base(), 0); p.lift = .6; p.curl = [-.2, -.2, -.2, -.2, -.2]; p.spread = 1; p.press = 0; return p; }, effort: .3 });
        script[side].push({ d: .42, to: base, e: easeIn, effort: 1, strain: 1, done: side === "L" ? function () { if (t === token) { impulse = 1.5; kick = 1.4; roarT = 2.6; sfx("crunch"); quake(500); } } : null });
        script[side].push({ d: 3.5, to: base, effort: .8, strain: .9 });
      });
      setTimeout(function () {
        if (t !== token) return;
        ORDER.forEach(function (k, n) { setTimeout(function () { if (t !== token) return; countries[k].flash = 1; wave(k, 0xff2335); burst(spotWorld(k), 0xff5a2a, 60, 1.5); ringText(k, s.pop[k]); }, n * 260); });
      }, REDUCED ? 0 : 1150);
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
    rn.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25, 1360 / w) * quality);
    rn.setSize(w, h, false); cam.aspect = w / h;
    if (composer) { composer.setPixelRatio(rn.getPixelRatio()); composer.setSize(w, h); bloom.setSize(w * rn.getPixelRatio() * .5, h * rn.getPixelRatio() * .5); }   // свечение размытое — ему хватает четверти пикселей
    // на узком экране расширяем обзор по ширине и поднимаем сцену над подписью
    cam.fov = cam.aspect < 1.15 ? Math.min(78, 2 * Math.atan(2.1 / (6.85 * cam.aspect)) * 180 / Math.PI) : 45;
    if (w < 900) cam.setViewOffset(w, h, 0, h * .07, w, h); else cam.clearViewOffset();
    cam.updateProjectionMatrix();
    if (bg) bg.material.uniforms.uA.value = w / h;
    if (embers) embers.material.uniforms.uPx.value = h * rn.getPixelRatio();
  }
  function lighten() {   // слабый компьютер: по шагам упрощаем картинку, чтобы движения оставались плавными
    level++;
    if (level === 1) quality = .82;                                   // чуть меньше пикселей
    else if (level === 2) composer = null;                            // без свечения
    else { quality = .72; heavy = false; lights.key.castShadow = false; }   // без теней
    resize(); fps = level < 3 ? { n: 0, t: 0 } : null;
  }
  function frame() {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    var now = performance.now(), dt = Math.min((now - lastT) / 1000, .1); lastT = now; T += dt;
    var M = MOOD[mood], i, k = Math.min(1, dt * 1.8), col = new THREE.Color();
    for (i = tweens.length - 1; i >= 0; i--) { var w = tweens[i]; w.t += dt; var q = Math.min(w.t / w.d, 1); w.fn(q); if (q >= 1) { tweens.splice(i, 1); if (w.done) w.done(); } }
    if (fps && !document.hidden) { fps.n++; if (fps.n > 20) { fps.t += dt; if (fps.n === 70) { if (fps.t / 50 > .038) lighten(); else fps = null; } } }
    if (heavy) rn.shadowMap.needsUpdate = (++frameNo & 1) === 1;   // тени обновляются через кадр

    // свет, небо, угли
    var bu = bg.material.uniforms; bu.uT.value = REDUCED ? 0 : T;
    bu.uTop.value.lerp(col.set(M.top), k); bu.uLow.value.lerp(col.set(M.low), k); bu.uGlow.value.lerp(col.set(M.glow), k);
    col.set(M.light); lights.rimA.color.lerp(col, k); lights.rimB.color.lerp(col, k); lights.under.color.lerp(col, k);
    lights.under.intensity = damp(lights.under.intensity, mood === "deep" ? 1.5 + (REDUCED ? 0 : Math.sin(T * 9) * .3) : .65, 3, dt);
    var eu = embers.material.uniforms; eu.uT.value = REDUCED ? 0 : T; eu.uC.value.lerp(col, k); eu.uK.value = damp(eu.uK.value, M.ember, 2, dt);
    if (bloom) bloom.strength = damp(bloom.strength, M.bloom, 2, dt);

    // камера: медленно плывёт, при ударе подаётся вперёд
    var sway = REDUCED ? 0 : 1;
    camPos.lerp(V(M.cam[0] + Math.sin(T * .21) * .24 * sway, M.cam[1] + Math.sin(T * .17) * .09 * sway, M.cam[2]), Math.min(1, dt * 1.3));
    kick = damp(kick, 0, 3.2, dt);
    camLook = damp(camLook, M.look, 1.4, dt);
    cam.position.copy(camPos); cam.position.z -= kick * .22; cam.lookAt(0, camLook, 0);

    // мир: поворот, сплющивание в хватке, дрожь
    yaw = damp(yaw, yawT, 2.4, dt);
    earthG.quaternion.setFromAxisAngle(UP, yaw + (REDUCED ? 0 : Math.sin(T * .45) * .05)).multiply(baseQ);
    var hits = 0; ORDER.forEach(function (n) { if (countries[n].heatT > .4) hits++; });
    var sx = mood === "deep" ? .86 : mood === "alarm" ? 1 - hits * .01 : 1, sy = mood === "deep" ? 1.07 : mood === "alarm" ? 1 + hits * .006 : 1, sz = mood === "deep" ? .92 : 1;
    squash.x = damp(squash.x, sx, 3, dt); squash.y = damp(squash.y, sy, 3, dt); squash.z = damp(squash.z, sz, 3, dt);
    impulse = damp(impulse, 0, 5, dt);
    var wob = impulse * Math.sin(T * 34) * .035;
    globeG.scale.set(R * (squash.x - impulse * .055 + wob), R * (squash.y + impulse * .03 - wob), R * squash.z);
    var tremble = mood === "deep" && !REDUCED ? .01 : 0;
    globeG.position.set(C.x + rnd(-tremble, tremble), C.y + rnd(-tremble, tremble), C.z);
    var halo = globeG.userData.halo; halo.material.color.lerp(col.set(mood === "alarm" || mood === "deep" ? 0xff4455 : mood === "hope" ? 0x39ffb0 : 0x57b6ff), Math.min(1, dt * 2));
    if (earth.userData.uni) { earth.userData.uni.uT.value = REDUCED ? 0 : T; earth.userData.uni.uTint.value.lerp(V(M.tint[0], M.tint[1], M.tint[2]), Math.min(1, dt * 1.5)); }
    var burnt = new THREE.Color(0xe0061f), white = new THREE.Color(0xffffff);
    ORDER.forEach(function (n) {
      var c = countries[n];
      c.heat = damp(c.heat, c.heatT, 3.5, dt); c.flash = damp(c.flash, 0, 3, dt); c.crack = damp(c.crack, c.crackT, 2.2, dt);
      c.fill.color.copy(c.base).lerp(burnt, Math.min(1, c.heat)).lerp(white, c.flash);
      c.fill.opacity = .78 + c.heat * .22;
      var d = damp(c.grp.scale.x, c.dent, 6, dt); c.grp.scale.setScalar(d);
      c.cracks.list.forEach(function (m) { var cnt = m.geometry.index.count; m.geometry.setDrawRange(0, Math.floor(c.crack * cnt / 24) * 24); });
      c.cracks.mat.opacity = damp(c.cracks.mat.opacity, mood === "hope" ? .22 : .95, 2, dt);
    });
    scene.updateMatrixWorld();

    // великан и его руки
    if (REDUCED) { script.L = []; script.R = []; cur.L = cur.R = null; last.L = rest("L"); last.R = rest("R"); (STEPS[step].grab || []).forEach(function (n) { if (countries[n].heatT < .5) hit(n, STEPS[step]); }); }
    strainT = mood === "deep" ? .35 : 0; effortT = mood === "deep" ? .6 : 0;
    var hands = { L: handTarget("L", dt), R: handTarget("R", dt) };
    strain = damp(strain, strainT, 6, dt); effort = damp(effort, effortT, 5, dt); roarT = Math.max(0, roarT - dt);
    if (titan) {
      titan.group.position.y = damp(titan.group.position.y, GPOS[1] + M.gy, 2, dt);
      titan.group.updateMatrixWorld();
      var look = lookK ? spotWorld(lookK) : mood === "calm" ? null : C.clone().add(V(Math.sin(T * .6) * .5, -.2, .6));
      titan.update(dt, {
        T: T, center: globeG.position, radius: R, squash: V(globeG.scale.x / R, globeG.scale.y / R, globeG.scale.z / R), hands: hands, lookAt: look,
        strain: REDUCED ? 0 : strain, effort: effort, roar: roarT > 0 ? Math.min(1, roarT) : 0, snap: REDUCED
      });
      updateShade();
    }
    updateCoins(dt); updateBursts(dt); updatePins();
    if (mood === "deep" && !REDUCED && Math.random() < dt * 3) burst(spotWorld(ORDER[Math.floor(Math.random() * 6)]), 0xff6a2a, 16, .7);
    if (composer) composer.render(); else rn.render(scene, cam);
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
    return '<canvas class="st-canvas" aria-label="3D: великан-кризис сжимает мир"></canvas><div class="st-pins">' + pins + '</div>' +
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
      heavy = window.innerWidth >= 760;
      scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(45, 1, .1, 100); camPos = V(MOOD.calm.cam[0], MOOD.calm.cam[1], MOOD.calm.cam[2]); camLook = MOOD.calm.look; cam.position.copy(camPos); cam.lookAt(0, camLook, 0);
      rn = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: "high-performance" }); quality = 1; level = frameNo = 0;
      rn.shadowMap.enabled = true; rn.shadowMap.type = THREE.PCFShadowMap; rn.shadowMap.autoUpdate = false;
      makeBackground();
      var pts = [], i; for (i = 0; i < 500; i++) pts.push(V(rnd(-1, 1), rnd(-1, 1), rnd(-1, -.15)).normalize().multiplyScalar(rnd(16, 24)));
      scene.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts), new THREE.PointsMaterial({ color: 0xffffff, size: .06, transparent: true, opacity: .55 })));
      squash = V(1, 1, 1); impulse = 0; mood = "calm"; yaw = yawT = 0; lookK = null; strain = effort = roarT = kick = 0;
      makePoses(); last.L = rest("L"); last.R = rest("R");
      makeLights(); makeWorld(); makeShade(); makeEmbers(); makeCoins();
      titan = null;
      if (window.Titan && window.GIANT_MESH) {
        env = makeEnv();
        titan = Titan.create({ scale: GS, env: env.texture });
        titan.group.position.set(GPOS[0], GPOS[1] + MOOD.calm.gy, GPOS[2]);
        titan.setMood("calm", true); scene.add(titan.group);
      }
      composer = bloom = null;
      if (heavy && THREE.EffectComposer && THREE.UnrealBloomPass) {
        var target = null;
        if (rn.capabilities.isWebGL2) { target = new THREE.WebGLMultisampleRenderTarget(4, 4, { format: THREE.RGBAFormat }); target.samples = 2; }
        composer = new THREE.EffectComposer(rn, target || undefined);
        composer.addPass(new THREE.RenderPass(scene, cam));
        bloom = new THREE.UnrealBloomPass(new THREE.Vector2(512, 512), MOOD.calm.bloom, .42, .82); composer.addPass(bloom);
      }
      fps = { n: 0, t: 0 };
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
      if (titan) titan.dispose();
      if (scene) scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      if (env) { env.dispose(); env = null; }
      if (composer) { composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); }
      if (bloom) bloom.dispose();
      composer = bloom = titan = null;
      if (rn) { rn.dispose(); rn.forceContextLoss(); rn = null; }
      scene = null; canvas = null; countries = {}; coins = []; bursts = []; tweens = []; script = { L: [], R: [] }; cur = { L: null, R: null };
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
    state: function () { return { step: step, playing: playing, active: !!box, mood: mood, figure: !!titan, effects: !!composer }; },
    count: STEPS.length,
    stepOf: function (k) { for (var i = 0; i < STEPS.length; i++) if ((STEPS[i].grab || []).indexOf(k) >= 0) return i; return 0; }
  };
})();
