/* Финальный слайд-розыгрыш: «разнести планету» или «мир». Всё понарошку.
   Своя 3D-сцена: бомба, метеорит, «возвращение Дума», разлёт планеты на осколки,
   затем «Спасибо за внимание» с мемами из STORY.memes. */
(function () {
  var ST = window.STORY;
  var box, ui, flashEl, rn, scene, cam, earth, glow, raf = 0, timers = [], tweens = [], clock, finished = false, spinSpeed = .12, alive = false;
  function $(s) { return box.querySelector(s); }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  /* анимация на dur секунд: fn(доля 0..1, прошло секунд) */
  function tween(dur, fn, done) { tweens.push({ d: dur, t: 0, fn: fn, done: done }); }

  /* ---------- текстуры и вспомогательные объекты ---------- */
  function radial(stops) {
    var c = document.createElement("canvas"); c.width = c.height = 128; var x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  }
  var TX;
  function makeTextures() {
    TX = {
      fire: radial([[0, "rgba(255,255,255,1)"], [.22, "rgba(255,230,140,.95)"], [.5, "rgba(255,120,30,.6)"], [1, "rgba(180,30,0,0)"]]),
      smoke: radial([[0, "rgba(255,255,255,.95)"], [.5, "rgba(255,255,255,.6)"], [1, "rgba(255,255,255,0)"]]),
      green: radial([[0, "rgba(230,255,220,1)"], [.3, "rgba(80,255,110,.8)"], [1, "rgba(0,120,40,0)"]]),
      blue: radial([[0, "rgba(120,190,255,.55)"], [.62, "rgba(60,150,255,.35)"], [1, "rgba(30,90,255,0)"]])
    };
  }
  function sprite(tex, size, additive, color) {
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, color: color === undefined ? 0xffffff : color }));
    s.scale.set(size, size, 1); scene.add(s); return s;
  }
  function drop(o) { scene.remove(o); if (o.material) o.material.dispose(); if (o.geometry) o.geometry.dispose(); }
  function flash(color, ms) {
    flashEl.style.transition = "none"; flashEl.style.background = color || "#fff"; flashEl.style.opacity = 1;
    void flashEl.offsetWidth; flashEl.style.transition = "opacity " + (ms || 900) + "ms ease-out"; flashEl.style.opacity = 0;
  }
  function shake(ms) { box.classList.add("shake"); later(function () { box.classList.remove("shake"); }, ms || 700); }
  function ring(pos, color, to, dur) {
    var m = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 96), new THREE.MeshBasicMaterial({ color: color, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.copy(pos); m.lookAt(cam.position); scene.add(m);
    tween(dur, function (k) { var s = .05 + to * (1 - Math.pow(1 - k, 3)); m.scale.set(s, s, s); m.material.opacity = 1 - k; }, function () { drop(m); });
  }

  /* ---------- сцена ---------- */
  function setup() {
    var canvas = document.createElement("canvas"); canvas.className = "g-canvas"; box.insertBefore(canvas, box.firstChild);
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(45, 1, .1, 100); cam.position.set(0, 0, 4.5);
    rn = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); rn.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    makeTextures();
    var real = EarthReal.create(window.innerWidth < 700);
    earth = real.mesh; earth.visible = true; earth.material.depthWrite = true; earth.userData.uni = real.uniforms;
    real.uniforms.uK.value = 1; real.uniforms.uSunDir.value.set(-.65, .45, .62);
    earth.rotation.y = -200 * Math.PI / 180; scene.add(earth);
    glow = sprite(TX.blue, 3.25, true); glow.position.set(0, 0, -.6);
    var pts = []; for (var i = 0; i < 900; i++) pts.push(new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, .2)).normalize().multiplyScalar(rnd(14, 22)));
    scene.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts), new THREE.PointsMaterial({ color: 0xffffff, size: .06, transparent: true, opacity: .75 })));
    clock = new THREE.Clock(); alive = true; resize(); loop();
  }
  function resize() {
    if (!rn) return; var w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    rn.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  function loop() {
    if (!alive) return; raf = requestAnimationFrame(loop);
    var dt = Math.min(clock.getDelta(), .08), t = clock.elapsedTime;
    if (earth.visible) { earth.rotation.y += dt * spinSpeed; earth.userData.uni.uT.value = t; }
    for (var i = tweens.length - 1; i >= 0; i--) {
      var w = tweens[i]; w.t += dt; var k = Math.min(w.t / w.d, 1); w.fn(k, w.t, dt);
      if (k >= 1) { tweens.splice(i, 1); if (w.done) w.done(); }
    }
    rn.render(scene, cam);
  }

  /* ---------- разлёт планеты ---------- */
  function shatter() {
    var geo = new THREE.IcosahedronGeometry(1, 8), pos = geo.attributes.position, n = pos.count;
    var center = new Float32Array(n * 3), dir = new Float32Array(n * 3), axis = new Float32Array(n * 3), speed = new Float32Array(n), uv = new Float32Array(n * 2);
    for (var i = 0; i < n; i += 3) {
      var c = new THREE.Vector3(), v = [], j;
      for (j = 0; j < 3; j++) { v.push(new THREE.Vector3().fromBufferAttribute(pos, i + j)); c.add(v[j]); }
      c.multiplyScalar(1 / 3);
      var d = c.clone().normalize().add(new THREE.Vector3(rnd(-.35, .35), rnd(-.35, .35), rnd(-.35, .35))).normalize();
      var a = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), sp = rnd(.45, 2.1);
      var us = v.map(function (p) { var lon = Math.atan2(p.x, p.z) * 180 / Math.PI - 90; if (lon < -180) lon += 360; return (lon + 180) / 360; });
      if (Math.max.apply(null, us) - Math.min.apply(null, us) > .5) us = us.map(function (u) { return u < .5 ? u + 1 : u; });
      for (j = 0; j < 3; j++) {
        var q = (i + j) * 3;
        center.set([c.x, c.y, c.z], q); dir.set([d.x, d.y, d.z], q); axis.set([a.x, a.y, a.z], q); speed[i + j] = sp;
        uv.set([us[j], .5 + Math.asin(Math.max(-1, Math.min(1, v[j].clone().normalize().y))) / Math.PI], (i + j) * 2);
      }
    }
    [["aCenter", center, 3], ["aDir", dir, 3], ["aAxis", axis, 3], ["aSpeed", speed, 1], ["aUv", uv, 2]].forEach(function (a) { geo.setAttribute(a[0], new THREE.BufferAttribute(a[1], a[2])); });
    var uni = { uMap: { value: earth.userData.uni.uDay.value }, uT: { value: 0 } };
    var mat = new THREE.ShaderMaterial({
      uniforms: uni, transparent: true, side: THREE.DoubleSide,
      vertexShader: "attribute vec3 aCenter; attribute vec3 aDir; attribute vec3 aAxis; attribute float aSpeed; attribute vec2 aUv; uniform float uT; varying vec2 vUv; varying float vHeat; varying vec3 vN;" +
        "vec3 rot(vec3 v, vec3 a, float g){ return v*cos(g) + cross(a,v)*sin(g) + a*dot(a,v)*(1.0-cos(g)); }" +
        "void main(){ float g = uT*aSpeed*2.2; vec3 local = rot(position - aCenter, aAxis, g) * max(0.2, 1.0 - uT*0.11);" +
        "vec3 p = aCenter + local + aDir*aSpeed*((1.0 - exp(-uT*2.2))*0.9 + uT*0.16); vUv = aUv; vHeat = exp(-uT*0.75); vN = normalize(normalMatrix*rot(normalize(aCenter), aAxis, g));" +
        "gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0); }",
      fragmentShader: "uniform sampler2D uMap; uniform float uT; varying vec2 vUv; varying float vHeat; varying vec3 vN;" +
        "void main(){ vec3 c = texture2D(uMap, vUv).rgb; float l = 0.4 + 0.95*abs(dot(normalize(vN), normalize(vec3(-0.5,0.5,0.7))));" +
        "vec3 col = mix(c*l, vec3(1.0,0.5,0.1)*1.35, vHeat*0.8) + vec3(0.7,0.18,0.0)*vHeat*0.35 + vec3(0.25,0.05,0.0)*(1.0-vHeat);" +
        "gl_FragColor = vec4(col, 1.0 - smoothstep(7.0, 11.0, uT)*0.75); }"
    });
    var mesh = new THREE.Mesh(geo, mat); mesh.rotation.copy(earth.rotation); mesh.frustumCulled = false;
    // направления заданы в системе самой планеты, поэтому разлёт поворачивается вместе с ней
    scene.add(mesh); earth.visible = false;
    tween(60, function (k, t) { uni.uT.value = t; mesh.rotation.y += .0007; });
  }
  function sparks() {
    var N = 1600, p = new Float32Array(N * 3), v = [], col = new Float32Array(N * 3), i;
    for (i = 0; i < N; i++) {
      v.push(new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(.6, 4.2)));
      col.set([1, rnd(.35, .95), rnd(0, .35)], i * 3);
    }
    var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    var m = new THREE.PointsMaterial({ size: .05, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    var pt = new THREE.Points(g, m); pt.frustumCulled = false; scene.add(pt);
    tween(5, function (k, t) {
      var e = 1 - Math.exp(-t * 1.4);
      for (var j = 0; j < N; j++) { p[j * 3] = v[j].x * (e + t * .05); p[j * 3 + 1] = v[j].y * (e + t * .05); p[j * 3 + 2] = v[j].z * (e + t * .05); }
      g.attributes.position.needsUpdate = true; m.opacity = 1 - k * k;
    }, function () { drop(pt); });
  }
  function explode(after) {
    flash("#fff", 1300); shake(1100); glow.visible = false; shatter(); sparks();
    var core = sprite(TX.fire, .4, true);
    tween(2.6, function (k) { var s = .4 + 6.5 * (1 - Math.pow(1 - k, 3)); core.scale.set(s, s, 1); core.material.opacity = 1 - k; }, function () { drop(core); });
    ring(new THREE.Vector3(0, 0, 0), 0xffb060, 4.2, 1.5); later(function () { ring(new THREE.Vector3(0, 0, 0), 0x66aaff, 5, 1.8); }, 220);
    later(after, 2300);
  }

  /* ---------- три способа ---------- */
  var HIT = new THREE.Vector3(-.12, .42, .9).normalize();
  function bomb(done) {
    var g = new THREE.Group();
    function part(geo, color, y) { var m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: color })); m.position.y = y; g.add(m); return m; }
    part(new THREE.CylinderGeometry(.12, .12, .34, 20), 0x39424e, 0);
    part(new THREE.SphereGeometry(.12, 20, 12), 0x5b6674, -.17);
    part(new THREE.CylinderGeometry(.121, .121, .05, 20), 0xffd400, .05);
    part(new THREE.CylinderGeometry(.04, .09, .12, 12), 0x2a313b, .23);
    for (var i = 0; i < 4; i++) { var f = part(new THREE.BoxGeometry(.02, .14, .13), 0xc0392b, .3); f.position.x = Math.sin(i * Math.PI / 2) * .09; f.position.z = Math.cos(i * Math.PI / 2) * .09; f.rotation.y = i * Math.PI / 2; }
    var start = new THREE.Vector3(-.55, 1.55, 1.35), end = HIT.clone().multiplyScalar(1.05);
    g.position.copy(start); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), end.clone().sub(start).normalize()); scene.add(g);
    var num = 3; (function count() { if (num > 0) { say('<div class="g-count">' + num + '</div>'); num--; later(count, 650); } else say('<div class="g-shout red">БОМБА ПОШЛА!</div>'); })();
    tween(1.95, function (k, t) { g.rotation.z += Math.sin(t * 22) * .006; }, function () {
      tween(1.0, function (k) { g.position.lerpVectors(start, end, k * k); }, function () { drop(g); g.children.forEach(drop); say(""); mushroom(done); });
    });
  }
  function mushroom(done) {
    flash("#fff6d8", 1100); shake(900); ring(HIT.clone().multiplyScalar(1.04), 0xffd27a, 1.5, 1.4);
    var up = new THREE.Vector3(0, 1, 0), base = HIT.clone().multiplyScalar(1.0), parts = [], i;
    var hot = new THREE.Color(0xffe0a0), mid = new THREE.Color(0xff6a1a), cold = new THREE.Color(0x6b5a52);
    for (i = 0; i < 150; i++) {
      var cap = i > 50, a = rnd(0, Math.PI * 2), rr = cap ? Math.sqrt(Math.random()) * .55 : rnd(0, .08), h = cap ? .82 + rnd(-.13, .15) * (1 - rr) : rnd(0, .8);
      var s = sprite(TX.smoke, .1, false, 0xffe0a0); parts.push({ s: s, a: a, r: rr, h: h, size: cap ? rnd(.2, .38) : rnd(.13, .22), cap: cap, shade: rnd(.55, 1.2) });
    }
    var core = sprite(TX.fire, .3, true); core.position.copy(base);
    tween(2.7, function (k) {
      var rise = 1 - Math.pow(1 - Math.min(k * 1.35, 1), 3);
      parts.forEach(function (p) {
        var h = p.h * rise, spread = p.cap ? p.r * (.25 + .75 * rise) : p.r;
        p.s.position.set(base.x + Math.cos(p.a) * spread, base.y + h * 1.05, base.z + .12 + Math.sin(p.a) * spread * .5);
        var s = p.size * (.35 + rise * .75); p.s.scale.set(s, s, 1);
        if (k < .4) p.s.material.color.copy(hot).lerp(mid, k / .4); else p.s.material.color.copy(mid).lerp(cold, (k - .4) / .6);
        p.s.material.color.multiplyScalar(p.shade);
      });
      var c = .3 + 1.8 * Math.sin(Math.min(k * 1.6, 1) * Math.PI); core.scale.set(c, c, 1); core.material.opacity = 1 - k;
    }, function () { parts.forEach(function (p) { drop(p.s); }); drop(core); explode(done); });
  }
  function meteor(done) {
    var geo = new THREE.IcosahedronGeometry(.24, 2), p = geo.attributes.position, seen = {};
    for (var i = 0; i < p.count; i++) {
      var key = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3), f = seen[key] || (seen[key] = rnd(.7, 1.32));
      p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f);
    }
    var cols = []; for (i = 0; i < p.count; i += 3) { var c = rnd(.18, .42); for (var j = 0; j < 3; j++) cols.push(c * 1.35, c * .8, c * .5); }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    var rock = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true })); scene.add(rock);
    var start = new THREE.Vector3(2.9, 1.75, 1.3), end = HIT.clone().multiplyScalar(1.08), halo = sprite(TX.fire, .95, true), acc = 0;
    say('<div class="g-shout orange">МЕТЕОРИТ НА ПОДХОДЕ!</div>');
    tween(2.6, function (k, t, dt) {
      var e = Math.pow(k, 1.7); rock.position.lerpVectors(start, end, e); rock.rotation.x += dt * 4; rock.rotation.y += dt * 3;
      var s = 1 + k * .5; rock.scale.set(s, s, s); halo.position.copy(rock.position).add(new THREE.Vector3(.04, .03, -.15)); halo.scale.setScalar(.8 + k * .55 + Math.sin(t * 30) * .05);
      acc += dt; if (acc > .025) {
        acc = 0; (function () {
          var tr = sprite(TX.fire, .42 * s, true); tr.position.copy(rock.position).add(new THREE.Vector3(rnd(-.05, .09), rnd(-.05, .07), -.05));
          tween(.75, function (q) { var z = .42 * s * (1 - q * .75); tr.scale.set(z, z, 1); tr.material.opacity = 1 - q; }, function () { drop(tr); });
        })();
      }
    }, function () {
      drop(rock); drop(halo); say(""); flash("#ffd9a0", 700); shake(700); ring(HIT.clone().multiplyScalar(1.04), 0xff7a2a, 1.7, .9);
      var crater = sprite(TX.fire, .2, true); crater.position.copy(HIT.clone().multiplyScalar(1.07));
      tween(.9, function (k) { var z = .2 + 1.7 * k; crater.scale.set(z, z, 1); }, function () { drop(crater); explode(done); });
    });
  }
  function doom(done) {
    box.classList.add("doom");
    say('<div class="g-shout green">ДУМ ВЕРНУЛСЯ!<small>ХА-ХА-ХА-ХА!</small></div>');
    var portal = new THREE.Mesh(new THREE.TorusGeometry(.55, .045, 14, 90), new THREE.MeshBasicMaterial({ color: 0x4dff6a, transparent: true, blending: THREE.AdditiveBlending }));
    var top = new THREE.Vector3(0, 1.42, .35); portal.position.copy(top); portal.rotation.x = 1.15; scene.add(portal);
    var eye = sprite(TX.green, .2, true); eye.position.copy(top);
    var bolts = [], acc = 0;
    tween(3.6, function (k, t, dt) {
      var grow = Math.min(k * 3, 1); portal.scale.setScalar(grow * (1 + Math.sin(t * 14) * .05)); portal.rotation.z += dt * 3; eye.scale.setScalar(.2 + 1.5 * grow + Math.sin(t * 20) * .08);
      glow.material.color.setRGB(1 - k * .75, 1, 1 - k * .7); earth.position.set(rnd(-1, 1) * .025 * k, rnd(-1, 1) * .025 * k, 0);
      acc += dt; if (acc > .09 && k > .18) {
        acc = 0; bolts.forEach(drop); bolts = [];
        for (var n = 0; n < 4; n++) {
          var to = new THREE.Vector3(rnd(-.75, .75), rnd(-.35, .85), rnd(.55, 1)).normalize().multiplyScalar(1.02), base = [], s;
          for (s = 0; s <= 10; s++) { var q = s / 10, v = top.clone().lerp(to, q); if (s > 0 && s < 10) v.add(new THREE.Vector3(rnd(-.11, .11), rnd(-.07, .07), rnd(-.05, .05))); base.push(v); }
          [0, .008, -.008].forEach(function (off) {
            var l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(base.map(function (v) { return v.clone().add(new THREE.Vector3(off, off, 0)); })), new THREE.LineBasicMaterial({ color: off ? 0x38ff5c : 0xe8ffe8, transparent: true, blending: THREE.AdditiveBlending }));
            scene.add(l); bolts.push(l);
          });
          var hit = sprite(TX.green, .22, true); hit.position.copy(to); bolts.push(hit);
        }
        if (Math.random() < .4) flash("#2cff58", 160);
      }
    }, function () { bolts.forEach(drop); drop(portal); drop(eye); earth.position.set(0, 0, 0); box.classList.remove("doom"); say(""); explode(done); });
  }

  /* ---------- экраны ---------- */
  function say(html) { ui.innerHTML = html; }
  function choice() {
    finished = false; document.body.classList.remove("g-done");
    say('<div class="g-vote"><div class="g-head"><div class="g-kicker">Финальное голосование</div><h2>Судьба планеты — в ваших руках!</h2></div>' +
      '<div class="g-choice"><button class="g-btn bad" data-a="menu">💥<b>Разнести планету</b></button><button class="g-btn good" data-a="peace">🕊️<b>Мир во всём мире</b></button></div></div>');
  }
  function weapons() {
    say('<div class="g-vote"><div class="g-head"><div class="g-kicker">Режим разрушения включён 😈</div><h2>Чем будем разносить?</h2></div>' +
      '<div class="g-choice three"><button class="g-btn bad" data-a="bomb">☢️<b>Атомная бомба</b></button><button class="g-btn warm" data-a="meteor">☄️<b>Метеорит</b></button><button class="g-btn doomb" data-a="doom">🦹<b>Возвращение Дума</b></button></div>' +
      '<button class="btn small g-back" data-a="back">← Передумать</button></div>');
  }
  function floaters(list) {
    var w = document.createElement("div"); w.className = "g-float";
    for (var i = 0; i < 26; i++) { var s = document.createElement("span"); s.textContent = list[i % list.length]; s.style.left = rnd(2, 96) + "%"; s.style.animationDelay = rnd(0, 2.4) + "s"; s.style.fontSize = rnd(22, 52) + "px"; w.appendChild(s); }
    ui.appendChild(w);
  }
  function peace() {
    say('<div class="g-peace"><h2 class="g-thanks">Фух… Огромное спасибо! 🙏</h2><p>Планета спасена. Какие же вы хорошие люди!</p></div>'); floaters(["🕊️", "💚", "🌿", "✨", "🌍"]);
    spinSpeed = .35; glow.material.color.setRGB(.75, 1.25, 1);
    later(function () {
      say('<div class="g-peace think"><h2>Хотя… стоп.</h2><div class="g-think">🤔<i>.</i><i>.</i><i>.</i></div></div>'); box.classList.add("dark"); spinSpeed = .02; glow.material.color.setRGB(1, .55, .45);
      tween(2.7, function (k) { cam.position.z = 4.5 - 1.1 * k * k; });
    }, 3400);
    later(function () { say('<div class="g-shout red huge">ВСЁ РАВНО ВЗОРВУ!<small>😈</small></div>'); shake(1200); flash("#ff2a2a", 500); }, 6400);
    later(function () { box.classList.remove("dark"); tween(.8, function (k) { cam.position.z = 3.4 + 1.1 * k; }); (Math.random() < .5 ? meteor : bomb)(function () { end("peace"); }); }, 8300);
  }
  function end(kind) {
    finished = true; document.body.classList.add("g-done");
    var set = ST.finale[kind];
    var figs = ST.memes.map(function (m, i) {
      return '<figure style="--d:' + i + ';--r:' + ((i % 2 ? 1 : -1) * (2 + (i * 1.7) % 4)).toFixed(1) + 'deg"><div class="ph"' + (m.ratio ? ' style="aspect-ratio:' + m.ratio + '"' : "") + '><img src="' + m.file + '" alt="' + m[kind] + '"></div><figcaption>' + m[kind] + '</figcaption></figure>';
    }).join("");
    say('<div class="g-end"><h2 class="g-title">СПАСИБО ЗА ВНИМАНИЕ!</h2><p class="g-punch">' + set.punch + '</p><div class="g-memes n' + ST.memes.length + '">' + figs + '</div>' +
      '<div class="g-ticker"><span>' + set.ticker.concat(set.ticker).join(" ✦ ") + '</span></div>' +
      '<div class="g-btns"><button class="btn" data-a="again">↺ Голосовать ещё раз</button><button class="btn primary" data-a="home">В начало</button></div></div>');
    box.classList.add("ended");
  }
  /* заново собрать планету после взрыва */
  function reset() {
    timers.forEach(clearTimeout); timers = []; tweens = []; box.className = ""; spinSpeed = .12;
    teardown(); setup();
  }
  function act(a) {
    if (a === "menu") weapons();
    else if (a === "back") choice();
    else if (a === "again") { reset(); choice(); }
    else if (a === "home") window.__app.goIntro();
    else if (window.REDUCED) end(a === "peace" ? "peace" : "destroy");
    else if (a === "peace") peace();
    else if (a === "bomb" || a === "meteor" || a === "doom") { say(""); ({ bomb: bomb, meteor: meteor, doom: doom })[a](function () { end("destroy"); }); }
  }
  function teardown() {
    alive = false; cancelAnimationFrame(raf);
    if (rn) { rn.dispose(); rn.forceContextLoss(); if (rn.domElement.parentNode) rn.domElement.parentNode.removeChild(rn.domElement); rn = null; }
    scene = null;
  }

  window.Finale = {
    start: function () {
      this.stop();
      box = document.getElementById("game"); box.hidden = false; box.className = "";
      box.innerHTML = '<div id="gameFlash"></div><div id="gameUI"></div>'; ui = $("#gameUI"); flashEl = $("#gameFlash");
      box.onclick = function (e) { var b = e.target.closest("[data-a]"); if (b) act(b.getAttribute("data-a")); };
      window.Globe.paused = true; spinSpeed = .12; setup(); choice();
      ST.memes.forEach(function (m) { new Image().src = m.file; });
    },
    stop: function () {
      if (!box) return;
      timers.forEach(clearTimeout); timers = []; tweens = []; teardown(); finished = false;
      box.innerHTML = ""; box.hidden = true; box.className = ""; box = null;
      window.Globe.paused = false; document.body.classList.remove("g-done");
    },
    done: function () { return finished; }
  };
})();
