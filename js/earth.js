/* «Настоящая» Земля для вступительного слайда: текстуры рисуются кодом (без загрузки картинок),
   освещение — от солнца у края планеты, ночная сторона с огнями, плывущие облака.
   Всё это декоративное оформление, а не данные. */
(function () {
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  var R = rng(1997), P = new Uint8Array(512), V = new Float32Array(256), i;
  for (i = 0; i < 256; i++) { P[i] = i; V[i] = R(); }
  for (i = 255; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = P[i]; P[i] = P[j]; P[j] = t; }
  for (i = 0; i < 256; i++) P[256 + i] = P[i];
  function lerp(a, b, t) { return a + (b - a) * t; }
  function noise(x, y, z) {
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
    xi &= 255; yi &= 255; zi &= 255;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    var a = P[xi] + yi, b = P[xi + 1] + yi, aa = P[a] + zi, ab = P[a + 1] + zi, ba = P[b] + zi, bb = P[b + 1] + zi;
    return lerp(lerp(lerp(V[P[aa]], V[P[ba]], u), lerp(V[P[ab]], V[P[bb]], u), v),
      lerp(lerp(V[P[aa + 1]], V[P[ba + 1]], u), lerp(V[P[ab + 1]], V[P[bb + 1]], u), v), w);
  }
  function fbm(x, y, z, o) { var s = 0, a = .5, k; for (k = 0; k < o; k++) { s += a * noise(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= .5; } return s / (1 - Math.pow(.5, o)); }
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  /* обход всех пикселей равнопромежуточной карты с координатами на единичной сфере */
  function eachPixel(w, h, fn) {
    var c = canvas(w, h), x = c.getContext("2d"), img = x.createImageData(w, h), d = img.data, px, py, n = 0;
    var cs = new Float32Array(w), sn = new Float32Array(w);
    for (px = 0; px < w; px++) { var lon = px / w * Math.PI * 2; cs[px] = Math.cos(lon); sn[px] = Math.sin(lon); }
    for (py = 0; py < h; py++) {
      var lat = Math.PI / 2 - py / h * Math.PI, cl = Math.cos(lat), y = Math.sin(lat);
      for (px = 0; px < w; px++, n += 4) fn(cl * cs[px], y, cl * sn[px], d, n, py / h);
    }
    x.putImageData(img, 0, 0); return c;
  }

  function build(mobile) {
    var GEO = window.GEO, W = mobile ? 1024 : 2048, H = W / 2, NW = mobile ? 512 : 1024, NH = NW / 2, GW = 512, GH = 256;
    var rings = GEO.world.concat(["thailand", "hongkong", "indonesia", "philippines", "korea", "malaysia"].reduce(function (a, k) { return a.concat(GEO.detail[k] || []); }, []));
    for (var e = 0; e < 7; e++) rings = rings.concat(GEO.detail["x" + e] || []);
    function X(lon) { return (lon + 180) / 360 * W; } function Y(lat) { return (90 - lat) / 180 * H; }
    function path(x, r) { x.beginPath(); for (var q = 0; q < r.length; q += 2) { if (q) x.lineTo(X(r[q]), Y(r[q + 1])); else x.moveTo(X(r[q]), Y(r[q + 1])); } x.closePath(); }
    function blob(x, lon, lat, rx, ry, rgb, a) {
      x.save(); x.translate(X(lon), Y(lat)); x.scale(rx / 360 * W, ry / 180 * H);
      var g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, "rgba(" + rgb + "," + a + ")"); g.addColorStop(.6, "rgba(" + rgb + "," + a * .75 + ")"); g.addColorStop(1, "rgba(" + rgb + ",0)");
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore();
    }
    // рельефный шум для суши и океана
    var grain = eachPixel(GW, GH, function (sx, sy, sz, d, n) {
      var v = fbm(sx * 9 + 11, sy * 9 + 5, sz * 9 + 7, 4) - .5, t = v > 0;
      d[n] = d[n + 1] = d[n + 2] = t ? 235 : 0; d[n + 3] = Math.min(255, Math.abs(v) * (t ? 190 : 330));
    });
    // суша
    var land = canvas(W, H), lx = land.getContext("2d");
    lx.fillStyle = "#37602f"; rings.forEach(function (r) { path(lx, r); lx.fill(); });
    var mask = canvas(NW, NH), mx = mask.getContext("2d"); mx.drawImage(land, 0, 0, NW, NH);
    lx.globalCompositeOperation = "source-atop";
    [[105, 5, 40, 26, "22,78,34"], [-62, -6, 24, 15, "17,70,30"], [22, 0, 17, 11, "20,74,32"], [95, 61, 75, 11, "34,66,48"], [-100, 57, 50, 9, "34,66,48"]].forEach(function (b) { blob(lx, b[0], b[1], b[2], b[3], b[4], .85); });
    [[8, 22, 36, 13], [47, 22, 16, 12], [62, 33, 18, 9], [96, 41, 25, 8], [71, 27, 7, 6], [133, -25, 20, 11], [21, -24, 10, 9], [-70, -23, 5, 11], [-109, 32, 13, 9], [-69, -44, 7, 10], [48, 7, 9, 7]].forEach(function (b) { blob(lx, b[0], b[1], b[2], b[3], "190,153,96", .96); });
    [[88, 33, 18, 7], [-70, -17, 4, 28], [-113, 46, 7, 17], [38, 8, 7, 8]].forEach(function (b) { blob(lx, b[0], b[1], b[2], b[3], "112,90,66", .85); });
    blob(lx, -42, 74, 22, 14, "236,242,248", 1);
    var snow = lx.createLinearGradient(0, Y(82), 0, Y(60)); snow.addColorStop(0, "rgba(236,242,248,.95)"); snow.addColorStop(1, "rgba(236,242,248,0)");
    lx.fillStyle = snow; lx.fillRect(0, 0, W, Y(60)); lx.fillStyle = "#e8eef6"; lx.fillRect(0, Y(-63), W, H - Y(-63));
    lx.globalAlpha = .62; lx.drawImage(grain, 0, 0, W, H); lx.globalAlpha = 1;
    // день: океан + мелководье + суша
    var day = canvas(W, H), dx = day.getContext("2d");
    var og = dx.createLinearGradient(0, 0, 0, H); og.addColorStop(0, "#0a1d40"); og.addColorStop(.3, "#0d3470"); og.addColorStop(.5, "#11448a"); og.addColorStop(.72, "#0d3470"); og.addColorStop(1, "#0a1d40");
    dx.fillStyle = og; dx.fillRect(0, 0, W, H); dx.globalAlpha = .16; dx.drawImage(grain, 0, 0, W, H); dx.globalAlpha = 1;
    dx.lineJoin = "round"; dx.shadowColor = "rgba(60,185,205,.9)"; dx.shadowBlur = W / 200; dx.strokeStyle = "rgba(48,150,180,.45)"; dx.lineWidth = W / 340;
    rings.forEach(function (r) { path(dx, r); dx.stroke(); }); dx.shadowBlur = 0;
    dx.drawImage(land, 0, 0);
    // ночь: огни городов (декоративные)
    var md = mx.getImageData(0, 0, NW, NH).data;
    function isLand(lon, lat) { var a = Math.floor((lon + 180) / 360 * NW) % NW, b = Math.max(0, Math.min(NH - 1, Math.floor((90 - lat) / 180 * NH))); return md[(b * NW + a) * 4 + 3] > 120; }
    var night = canvas(NW, NH), nx = night.getContext("2d"), r2 = rng(2026);
    nx.fillStyle = "#000"; nx.fillRect(0, 0, NW, NH); nx.globalCompositeOperation = "lighter";
    function dot(lon, lat, s, a) { if (!isLand(lon, lat)) return; nx.fillStyle = "rgba(255," + Math.floor(175 + r2() * 55) + ",105," + a + ")"; nx.beginPath(); nx.arc((lon + 180) / 360 * NW, (90 - lat) / 180 * NH, s * NW / 1024, 0, 7); nx.fill(); }
    var k, q;
    for (k = 0; k < 9000; k++) { var lo = r2() * 360 - 180, la = r2() * 118 - 52; if (noise(lo / 7 + 40, la / 7 + 40, 3) > .6) dot(lo, la, .5 + r2() * .6, .25 + r2() * .35); }
    [[116, 36, 9, 6, 520], [120, 30, 5, 5, 420], [113, 23, 4, 3, 260], [128, 36.5, 2, 2, 190], [138, 35.5, 4, 2.5, 330], [121, 24.5, 1.2, 1.5, 80], [100.5, 14, 3, 3, 170], [107, -6.5, 5, 1.6, 210], [101.5, 3, 2, 2, 110], [104, 1.4, .8, .5, 50], [121, 14.6, 1.6, 2, 130], [106.5, 11, 2.5, 4, 110], [78, 24, 9, 9, 620], [8, 49, 13, 7, 640], [36, 55, 9, 5, 180], [31, 30, 1.2, 2, 90], [50, 27, 5, 4, 110], [-76, 40, 7, 5, 440], [-90, 36, 10, 7, 300], [-120, 36, 3, 5, 150], [-99, 20, 4, 3, 120], [-46, -23, 5, 4, 170], [-59, -35, 3, 3, 80], [28, -26, 3, 3, 70], [151, -33, 2, 5, 80]].forEach(function (c) {
      for (q = 0; q < c[4]; q++) { var g1 = (r2() + r2() + r2() - 1.5) / 1.5, g2 = (r2() + r2() + r2() - 1.5) / 1.5; dot(c[0] + g1 * c[2] * 1.5, c[1] + g2 * c[3] * 1.5, .45 + r2() * r2() * 1.1, .4 + r2() * .6); }
    });
    // облака (R) и маска суши (G)
    var info = eachPixel(NW, NH, function (sx, sy, sz, d, n, v) {
      var wq = fbm(sx * 2.1 + 3, sy * 4.2 + 9, sz * 2.1 + 1, 2);
      var c = fbm(sx * 3.4 + wq * 2.4, sy * 6.2 + wq * 1.3, sz * 3.4 + wq * 2.4, 4);
      var band = .86 + .14 * Math.cos(v * Math.PI * 6);
      var a = Math.max(0, Math.min(1, (c * band - .47) / .24)); a = a * a * (3 - 2 * a);
      d[n] = a * 255; d[n + 1] = md[n + 3]; d[n + 2] = 0; d[n + 3] = 255;
    });
    return { day: day, night: night, info: info };
  }

  var built = null;
  window.EarthReal = {
    create: function (mobile) {
      var c = built || (built = build(mobile));
      function tex(cv) { var t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
      var uni = { uDay: { value: tex(c.day) }, uNight: { value: tex(c.night) }, uInfo: { value: tex(c.info) }, uSunDir: { value: new THREE.Vector3(-.8, .5, .05) }, uK: { value: 0 }, uT: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) } };
      var mat = new THREE.ShaderMaterial({
        uniforms: uni, transparent: true, depthWrite: false,
        vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }",
        fragmentShader: [
          "uniform sampler2D uDay; uniform sampler2D uNight; uniform sampler2D uInfo; uniform vec3 uSunDir; uniform float uK; uniform float uT; uniform vec3 uTint;",
          "varying vec2 vUv; varying vec3 vN; varying vec3 vP;",
          "void main(){",
          "  vec3 N = normalize(vN); vec3 L = normalize(uSunDir); vec3 V = normalize(-vP);",
          "  float ndl = dot(N, L); float dayA = smoothstep(-0.14, 0.3, ndl);",
          "  vec3 day = texture2D(uDay, vUv).rgb; float landM = texture2D(uInfo, vUv).g;",
          "  vec2 cuv = vec2(vUv.x + uT * 0.0016, vUv.y);",
          "  float cl = texture2D(uInfo, cuv).r; float sh = 1.0 - 0.34 * texture2D(uInfo, cuv + vec2(-0.0035, 0.0028)).r;",
          "  vec3 lit = day * (0.14 + 1.5 * max(ndl, 0.0)) * sh;",
          "  vec3 H = normalize(L + V); float spec = pow(max(dot(N, H), 0.0), 110.0) * (1.0 - landM);",
          "  lit += vec3(1.0, 0.8, 0.5) * spec * 0.5;",
          "  lit = mix(lit, vec3(0.97, 0.98, 1.0) * (0.14 + 1.08 * max(ndl, 0.0)), cl * 0.82);",
          "  vec3 lights = texture2D(uNight, vUv).rgb * (1.0 - cl * 0.7) * 1.5;",
          "  vec3 night = day * 0.07 + vec3(0.012, 0.018, 0.034) * cl + lights;",
          "  vec3 col = mix(night, lit, dayA);",
          "  float term = exp(-pow((ndl - 0.07) * 6.5, 2.0)); col += vec3(0.5, 0.2, 0.05) * term * (0.1 + 0.22 * cl);",
          "  float fr = pow(1.0 - max(dot(N, V), 0.0), 2.6);",
          "  col = mix(col, vec3(0.34, 0.63, 1.0) * (0.2 + 0.95 * dayA), clamp(fr * 0.72, 0.0, 1.0));",
          "  gl_FragColor = vec4(col * uTint, uK);",
          "}"
        ].join("\n")
      });
      var mesh = new THREE.Mesh(new THREE.SphereGeometry(1.0025, mobile ? 64 : 128, mobile ? 64 : 128), mat);
      mesh.renderOrder = 1; mesh.visible = false;
      return { mesh: mesh, uniforms: uni };
    }
  };
})();
