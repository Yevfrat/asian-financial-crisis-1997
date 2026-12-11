/* Анимации слайдов: переходы, буквы заголовков, «денежный дождь», купюра, диаграмма ВВП.
   Числа берутся из тех же полей, что и текст слайдов (data.js / story.js). */
(function () {
  var D = window.DATA, RED = window.REDUCED;
  var $ = function (s) { return document.querySelector(s); };
  var CUR = { thailand: "฿", hongkong: "HK$", indonesia: "Rp", philippines: "₱", korea: "₩", malaysia: "RM" };
  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

  /* ---------- переход между слайдами ---------- */
  function overlay(html, life) {
    var el = document.createElement("div"); el.className = "fx-over"; el.innerHTML = html;
    $("#stage").appendChild(el); later(function () { el.remove(); }, life);
    return el;
  }
  function wipe(color) { overlay('<div class="fx-wipe" style="--w:' + color + '"><i></i><i></i><i></i></div>', 1300); }
  function chapter(k) {
    var c = D.countries[k], s = window.STORY.countries[k];
    overlay('<div class="fx-chap" style="--w:' + c.color + '"><div><img src="img/flags/' + k + '.svg" alt=""><small>Страна ' + (D.order.indexOf(k) + 1) + ' из ' + D.order.length + '</small><b>' + c.name + '</b><span>' + s.sub + '</span></div></div>', 1900);
  }
  function alarm() { overlay('<div class="fx-flash"></div><div class="fx-stamp">КРИЗИС!</div>', 1700); }

  /* ---------- заголовок по буквам ---------- */
  function letters(el) {
    var n = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) {
          var frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(function (word) {
            if (!word) return;
            if (/^\s+$/.test(word)) { frag.appendChild(document.createTextNode(" ")); return; }
            var w = document.createElement("span"); w.className = "fx-w";
            Array.from(word).forEach(function (letter) {
              var s = document.createElement("span"); s.className = "fx-ch"; s.textContent = letter; s.style.setProperty("--n", n++); w.appendChild(s);
            });
            frag.appendChild(w);
          });
          node.replaceChild(frag, ch);
        } else if (ch.tagName === "EM") { ch.classList.add("fx-em"); ch.style.setProperty("--n", n); n += 9; }   // градиентное слово прилетает целиком
        else if (ch.nodeType === 1 && ch.tagName !== "BR") walk(ch);
      });
    })(el);
    el.classList.remove("in"); el.classList.add("fx-title");
  }

  /* ---------- цифры прокручиваются, как на табло ---------- */
  function odometer(el, delay) {
    var k = 0;
    el.setAttribute("aria-label", el.textContent);
    el.innerHTML = Array.from(el.textContent).map(function (ch) {
      if (!/\d/.test(ch)) return '<span aria-hidden="true">' + (ch === " " ? "&nbsp;" : ch) + '</span>';
      return '<span class="fx-od" aria-hidden="true"><span style="--t:' + (10 + +ch) + ';--dl:' + (delay + k++ * .09) + 's">0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9<br>0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9</span></span>';
    }).join("");
  }

  /* ---------- купюра, от которой отрывается потерянная часть (для плиток про валюту) ---------- */
  function noteVis(t) {
    var lost = Math.abs(t.to), face = '<b>' + t.note + '</b><em>100</em>';
    return '<div class="fx-note" style="--k:' + (100 - lost) + '%"><div class="keep">' + face + '</div><div class="cut">' + face + '</div></div><div class="fx-left">100 → <b>' + (100 - lost) + '</b></div>';
  }

  /* ---------- диаграмма ВВП ---------- */
  var TITLES = { hongkong: "1998: ВВП (две оценки) и биржа за 4 дня, %", malaysia: "ВВП: 1998 и 1999, по две оценки, %" };
  function chart(k) {
    var spec = D.countries[k].charts.filter(function (c) { return c.id === "gdp"; })[0];
    if (!spec) return;
    var W = 520, TOP = 28, H = 140, n = spec.data.length, step = W / n, bw = Math.min(step * .6, 62);
    var hi = Math.max.apply(null, spec.data.concat([0])), lo = Math.min.apply(null, spec.data.concat([0]));
    var unit = H / ((hi - lo) || 1), zero = TOP + hi * unit, bottom = TOP + H + 24, crash = -1;
    var svg = '<line class="zero" x1="0" y1="' + zero + '" x2="' + W + '" y2="' + zero + '"/>';
    spec.data.forEach(function (v, i) {
      var x = i * step + (step - bw) / 2, h = Math.max(Math.abs(v) * unit, 2), neg = v < 0, delay = 1.1 + i * .22;
      if (neg && crash < 0 && v < -3) crash = delay;
      svg += '<g style="--dl:' + delay + 's"><rect class="bar ' + (neg ? "neg" : "pos") + '" x="' + x + '" y="' + (neg ? zero : zero - h) + '" width="' + bw + '" height="' + h + '" rx="4" style="transform-origin:' + (x + bw / 2) + 'px ' + zero + 'px"/>' +
        '<text class="val ' + (neg ? "neg" : "") + '" x="' + (x + bw / 2) + '" y="' + (neg ? zero + h + 20 : zero - h - 7) + '">' + String(v).replace(".", ",") + '</text></g>';
      var label = [].concat(spec.labels[i]);
      svg += label.map(function (l, j) { return '<text class="lab" x="' + (i * step + step / 2) + '" y="' + (bottom + 18 + j * 19) + '">' + l + '</text>'; }).join("");
    });
    var rows = Math.max.apply(null, spec.labels.map(function (l) { return [].concat(l).length; }));
    var el = document.createElement("div"); el.className = "fx-chart";
    el.innerHTML = '<h4>' + (TITLES[k] || "Рост ВВП по годам, %") + '</h4><svg viewBox="0 0 ' + W + ' ' + (bottom + rows * 19 + 6) + '">' + svg + '</svg><div>' + window.AppUI.chips(spec.src) + '</div>';
    $("#show").appendChild(el);
    if (crash >= 0) later(function () { el.classList.add("hit"); window.Ovoz.sfx("boom"); }, (crash + .45) * 1000);
  }

  /* ---------- денежный дождь ---------- */
  var cv = null, ctx = null, parts = [], mode = "", raf = 0, last = 0, W = 0, H = 0;
  var LOOK = {
    boom: { n: 22, fill: "#ffd23f", edge: "#a97400", ink: "#6b4700", vy: [-75, -28], coin: .65 },
    crash: { n: 38, fill: "#ff5d6c", edge: "#8d1020", ink: "#4d040d", vy: [90, 230], coin: .15 },
    calm: { n: 14, fill: "#58e6a8", edge: "#0f7a52", ink: "#05452c", vy: [-38, -16], coin: .35 }
  };
  function sprite(sym, L, coin) {
    var c = document.createElement("canvas"); c.width = coin ? 72 : 128; c.height = 72; var x = c.getContext("2d");
    x.fillStyle = L.fill; x.strokeStyle = L.edge; x.lineWidth = 5;
    x.beginPath();
    if (coin) x.arc(36, 36, 32, 0, 7); else { x.moveTo(12, 4); x.arcTo(125, 4, 125, 68, 10); x.arcTo(125, 68, 3, 68, 10); x.arcTo(3, 68, 3, 4, 10); x.arcTo(3, 4, 125, 4, 10); }
    x.closePath(); x.fill(); x.stroke();
    x.lineWidth = 2; x.beginPath(); x.arc(c.width / 2, 36, coin ? 25 : 24, 0, 7); x.stroke();
    x.fillStyle = L.ink; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 " + (sym.length > 2 ? 21 : sym.length > 1 ? 28 : 38) + "px system-ui,sans-serif"; x.fillText(sym, c.width / 2, 38);
    return c;
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function money(sym, kind) {
    stopMoney(); if (RED) return;
    var L = LOOK[kind], notes = sprite(sym, L, false), coins = sprite(sym, L, true), i;
    cv = document.createElement("canvas"); cv.id = "fxm"; $("#show").insertBefore(cv, $("#showBody")); ctx = cv.getContext("2d");
    mode = kind; parts = [];
    size();
    for (i = 0; i < L.n; i++) {
      var coin = Math.random() < L.coin, z = rnd(.45, 1);
      parts.push({ img: coin ? coins : notes, coin: coin, z: z, x: rnd(0, W), y: kind === "crash" ? rnd(-H, 0) : rnd(0, H), vy: rnd(L.vy[0], L.vy[1]) * z, vx: rnd(-14, 14), a: rnd(0, 7), va: kind === "crash" ? rnd(-3, 3) : rnd(-.7, .7), f: rnd(0, 7), vf: rnd(1.5, 4.5) });
    }
    last = performance.now(); raf = requestAnimationFrame(frame);
  }
  function size() {
    var box = $("#show"), dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    W = box.clientWidth; H = box.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function frame(t) {
    if (!cv) return;
    var dt = Math.min((t - last) / 1000, .1); last = t;
    if (cv.clientWidth !== W || cv.clientHeight !== H) size();
    ctx.clearRect(0, 0, W, H);
    parts.forEach(function (p) {
      p.x += (p.vx + Math.sin(p.f) * 12) * dt; p.y += p.vy * dt; p.a += p.va * dt; p.f += p.vf * dt;
      if (p.vy > 0 && p.y > H + 50) { p.y = -50; p.x = rnd(0, W); }
      if (p.vy < 0 && p.y < -50) { p.y = H + 50; p.x = rnd(0, W); }
      var w = (p.coin ? 36 : 64) * p.z, h = 36 * p.z;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.coin ? 0 : p.a); ctx.scale(Math.cos(p.f), 1);   // купюра переворачивается
      ctx.globalAlpha = (p.x < W * .5 ? .22 : .75) * (.45 + .55 * p.z);                                  // над текстом — едва видно
      ctx.drawImage(p.img, -w / 2, -h / 2, w, h); ctx.restore();
    });
    raf = requestAnimationFrame(frame);
  }
  function stopMoney() { cancelAnimationFrame(raf); if (cv) cv.remove(); cv = ctx = null; parts = []; mode = ""; }

  /* ---------- то, что вызывает show.js ---------- */
  function clear() {
    timers.forEach(clearTimeout); timers = []; stopMoney();
    document.querySelectorAll(".fx-over,.fx-chart").forEach(function (e) { e.remove(); });
  }
  function intro() {
    clear(); if (RED) return;
    var h = $(".sh h1"); if (h) letters(h);
    money("$", "boom");
  }
  function slide(k, step) {
    clear();
    var sh = $(".sh"), c = D.countries[k];
    /* пункт, на котором докладчик щёлкнул, выделяется, остальные гаснут */
    var points = sh.querySelectorAll(".points li");
    points.forEach(function (li) {
      li.addEventListener("click", function () {
        var on = !li.classList.contains("spot");
        points.forEach(function (x) { x.classList.remove("spot", "dim"); if (on) x.classList.add(x === li ? "spot" : "dim"); });
        window.Ovoz.sfx("pick");
      });
    });
    if (step === 2) chart(k);
    if (RED) return;
    var base = step === 0 ? 1.15 : step === 1 ? .75 : .35;   // сколько ждать, пока пройдёт переход
    sh.style.setProperty("--base", base + "s");
    if (step === 0) chapter(k); else { wipe(c.color); if (step === 1) { later(alarm, 250); } }
    var h = sh.querySelector("h2"); if (h) { letters(h); if (step === 1) h.classList.add("fx-glitch"); }
    sh.querySelectorAll(".fact b").forEach(function (b, i) { odometer(b, base + .75 + i * .16); });
    money(CUR[k], step === 0 ? "boom" : step === 1 ? "crash" : "calm");
  }
  function plan() { clear(); }

  window.Fx = { intro: intro, plan: plan, slide: slide, clear: clear, noteVis: noteVis };
})();
