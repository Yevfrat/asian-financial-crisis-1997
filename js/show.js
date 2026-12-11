/* Слайды презентации: вступление, план, «о стране» и два слайда о кризисе. */
(function () {
  var D = window.DATA, ST = window.STORY, RED = window.REDUCED;
  var $ = function (s) { return document.querySelector(s); };
  var timer = 0, layer = 0, planI = 0, PLAN_MS = 4200;

  function d(i) { return ' style="--d:' + i + '"'; }
  function flag(k, cls) { return '<img class="' + (cls || "fl") + '" src="img/flags/' + k + '.svg" alt="Флаг: ' + D.countries[k].name + '">'; }
  /* фотография за текстом: два слоя плавно сменяют друг друга */
  function backdrop(k) {
    var a = $("#bdA"), b = $("#bdB"), ph = k && (window.IMG || {})[k];
    if (!ph) { a.classList.remove("on"); b.classList.remove("on"); return; }
    layer = 1 - layer; var on = layer ? b : a, off = layer ? a : b;
    on.style.backgroundImage = 'url("' + ph.file + '")'; on.classList.add("on"); off.classList.remove("on");
  }
  function credit(k) { var p = (window.IMG || {})[k]; return p && p.sid ? '<a href="#" class="cr bdcr" data-sid="' + p.sid + '" title="Автор и лицензия фото">©</a>' : ""; }
  function body(html, cls) { $("#showBody").innerHTML = '<div class="sh ' + cls + '">' + html + '</div>'; }
  function stageSide(o) { var f = Globe.sideFrame(); for (var k in o) f[k] = o[k]; Globe.stage(f); }
  function stageIntro(o) { var f = Globe.introFrame(); for (var k in o) f[k] = o[k]; Globe.stage(f); }

  var Show = {
    hide: function () { clearInterval(timer); timer = 0; window.Fx.clear(); $("#showBody").innerHTML = ""; backdrop(null); },

    intro: function () {
      var t = ST.team, cols = ["#ff6b4a", "#ffb02e", "#39ffb0", "#4ab0ff", "#9a7bff", "#e04a6f"];
      var crew = (t.people || []).map(function (n, i) { return '<li class="in" style="--d:' + (3 + i * .55) + ';--pc:' + cols[i % cols.length] + '"><i>' + n.charAt(0) + '</i>' + n + '</li>'; }).join("");
      var rows = (t.members || []).map(function (m, i) {
        return '<li class="in"' + d(6 + i) + '><b>' + m.who + '</b><span>' + m.countries.map(function (k) { return '<i style="--cc:' + D.countries[k].color + '">' + D.countries[k].name + '</i>'; }).join("") + '</span></li>';
      }).join("");
      body('<h1 class="in"' + d(0) + '>Азиатский<br>финансовый кризис<br><em>1997–1998</em></h1>' +
        '<div class="meta in"' + d(2) + '><div><small>Группа</small><b>' + (t.group || "—") + '</b></div><div><small>Тема</small><span>' + t.topic + '</span></div></div>' +
        '<div class="crew"><small class="in"' + d(3) + '>Команда</small><ul>' + crew + '</ul></div>' + (rows ? '<ul class="team">' + rows + '</ul>' : "") +
        '<button class="cta in" id="introStory"' + d(7) + '><span>🖐</span> Кризис за 1 минуту — в 3D</button>', "s-intro");
      $("#introStory").addEventListener("click", function () { window.AppUI.story(0); });
      window.Fx.intro();
      stageIntro({ marks: "none", sun: true, spin: .05, lat: 14, lon: 150, dur: 2.2 });
    },

    plan: function () {
      var items = D.order.map(function (k, i) { return '<li class="in"' + d(1 + i * .6) + '><button data-k="' + k + '" style="--cc:' + D.countries[k].color + '"><i>' + (i + 1) + '</i>' + flag(k) + D.countries[k].name + '</button></li>'; }).join("");
      body('<div class="kicker in"' + d(0) + '>План выступления</div><div class="pname" id="pname"></div><ol class="plist">' + items + '<li class="in"' + d(5) + '><span class="plast"><i>7</i>Итоги и обсуждение</span></li></ol><div id="pcred"></div>', "s-plan");
      planI = 0;
      function show(i, first) {
        planI = i; var k = D.order[i], c = D.countries[k];
        document.documentElement.style.setProperty("--c", c.color);
        var n = $("#pname"); n.innerHTML = flag(k, "flag") + '<span>' + c.name + '</span>';
        n.classList.remove("go"); void n.offsetWidth; n.classList.add("go");
        document.querySelectorAll(".plist button").forEach(function (b) { b.classList.toggle("on", b.dataset.k === k); });
        $("#pcred").innerHTML = credit(k); backdrop(k);
        stageSide({ key: k, marks: "plan", drag: true, dur: first ? 1.6 : 2.0 });
      }
      function auto() { clearInterval(timer); if (!RED) timer = setInterval(function () { show((planI + 1) % 6); }, PLAN_MS); }
      Show.pick = function (k) { var i = D.order.indexOf(k); if (i >= 0) { show(i); auto(); } };
      document.querySelectorAll(".plist button").forEach(function (b) { b.addEventListener("click", function () { Show.pick(b.dataset.k); }); });
      window.Fx.plan();
      show(0, true); auto();
    },

    slide: function (k, step) {
      var c = D.countries[k], s = ST.countries[k], U = window.AppUI;
      var tabs = ["О стране", "Кризис: начало", "Кризис: итоги"].map(function (t, i) { return '<span class="' + (i === step ? "on" : "") + '">' + t + '</span>'; }).join("") + '<span>Анализ на глобусе</span>';
      var head = '<div class="steps in"' + d(0) + '>' + tabs + '</div><div class="kicker in"' + d(0) + '>' + flag(k) + (D.order.indexOf(k) + 1) + ' · ' + c.name + '</div>';
      var tiles = null;
      if (step === 0) {
        body(head + '<h2 class="in"' + d(1) + '>' + c.name + '</h2><div class="sub in"' + d(2) + '>' + s.sub + '</div><p class="lead in"' + d(3) + '>' + s.about + '</p><div class="facts">' +
          s.facts.map(function (f, i) { return '<div class="fact in"' + d(4 + i) + '><b>' + f[0] + '</b><span>' + f[1] + '</span></div>'; }).join("") + '</div><div>' + U.chips(s.src) + '</div>' + credit(k), "s-country");
      } else {
        var cr = s.crisis[step - 1]; tiles = cr.tiles;
        body(head + '<h2 class="in"' + d(1) + '>' + cr.title + '</h2><ol class="points">' + cr.points.map(function (p, i) { return '<li class="in"' + d(2 + i * 1.6) + '><i>' + (i + 1) + '</i>' + p + '</li>'; }).join("") + '</ol><div class="tiles in"' + d(4) + '>' + tiles.map(U.tile).join("") + '</div><button class="cta small in" id="see3d"' + d(5) + '><span>🖐</span> Увидеть это в 3D</button><div>' + U.chips(cr.src) + '</div>' + credit(k), "s-country");
        $("#see3d").addEventListener("click", function () { U.story(step === 1 ? Giant.stepOf(k) : Giant.count - 2); });
        U.animTiles({ tiles: tiles }, $("#showBody"));
      }
      backdrop(k);
      stageSide({ key: k, solo: true, marks: "one", drag: true, dur: 1.7 });
      Globe.alarm(step ? k : null);
      window.Fx.slide(k, step);
    },
    pick: function () {}
  };
  window.Show = Show;

  var rt = 0;
  window.addEventListener("resize", function () {
    clearTimeout(rt); rt = setTimeout(function () {
      var m = window.__app && window.__app.st.mode; if (m !== "intro" && m !== "slide" && m !== "plan") return;
      var f = m === "intro" ? Globe.introFrame() : Globe.sideFrame(); Globe.offT.x = f.ox; Globe.offT.y = f.oy; if (f.az !== undefined) Globe.sunAzT = f.az;
      var p = Globe.cam.position; p.setLength(f.dist); if (Globe.fly) Globe.fly.r1 = f.dist;
    }, 200);
  });
})();
