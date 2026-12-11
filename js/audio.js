/* Звуковые эффекты синтезируются прямо в браузере (Web Audio) — без аудиофайлов. Фоновой музыки здесь нет.
   Ovoz.sfx('имя', задержка в секундах)   — один звуковой эффект
   Ovoz.toggle('fx')                      — включить / выключить (браузер запоминает выбор)
   Правило браузера: звук появляется только после первого нажатия пользователя. */
(function () {
'use strict';
const AC = window.AudioContext || window.webkitAudioContext;
const KEY = 'ovoz-sozlama';   // общий с игрой на том же сайте, поэтому чужие настройки не затираем
const VOL = 0.8;
const cfg = { fx: true };
try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* по умолчанию звуки включены */ }

let ctx = null, bus = null, noiseBuf = null;
const hz = midi => 440 * Math.pow(2, (midi - 69) / 12);

function start() {
  if (!AC) return;
  if (!ctx) {
    ctx = new AC();
    const out = ctx.createDynamicsCompressor();
    out.connect(ctx.destination);
    bus = ctx.createGain();
    bus.gain.value = cfg.fx ? VOL : 0;
    bus.connect(out);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
}
addEventListener('pointerdown', start, true);
addEventListener('keydown', start, true);

/* Громкость: быстро нарастает, плавно затухает */
function envelope(t, dur, vol, attack, dest) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(dest);
  return g;
}
function filter(type, freq, q, dest) {
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q || 0.8;
  f.connect(dest);
  return f;
}
/* Одна нота. o: type, vol, attack, to (конечная частота), cutoff */
function tone(freq, t, dur, o) {
  o = o || {};
  const osc = ctx.createOscillator();
  const dest = o.cutoff ? filter('lowpass', o.cutoff, 0.8, bus) : bus;
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  osc.connect(envelope(t, dur, o.vol || 0.25, o.attack || 0.012, dest));
  osc.start(t); osc.stop(t + dur + 0.05);
}
/* Шум (ветер, взрыв, удар). o: type, freq, to, q, vol, attack */
function noise(t, dur, o) {
  o = o || {};
  const src = ctx.createBufferSource();
  const f = filter(o.type || 'lowpass', o.freq || 900, o.q, envelope(t, dur, o.vol || 0.3, o.attack || 0.01, bus));
  if (o.to) { f.frequency.setValueAtTime(o.freq || 900, t); f.frequency.exponentialRampToValueAtTime(o.to, t + dur); }
  src.buffer = noiseBuf; src.loop = true;
  src.connect(f);
  src.start(t); src.stop(t + dur + 0.05);
}

/* ---------- эффекты ---------- */
const notes = (t, list, step, dur, o) => list.forEach((m, i) => tone(hz(m), t + i * step, dur, o));
const SFX = {
  click: t => tone(hz(84), t, 0.07, { type: 'triangle', vol: 0.2 }),
  pick: t => notes(t, [76, 83], 0.06, 0.13, { type: 'triangle', vol: 0.28 }),
  unpick: t => notes(t, [76, 69], 0.06, 0.12, { type: 'triangle', vol: 0.2 }),
  coin: t => notes(t, [88, 93], 0.09, 0.35, { type: 'square', vol: 0.1 }),
  whoosh: t => noise(t, 0.5, { type: 'bandpass', freq: 280, to: 3800, q: 1.3, vol: 0.45, attack: 0.2 }),
  alarm: t => {
    SFX.boom(t);
    for (let i = 0; i < 3; i++) notes(t + 0.15 + i * 0.44, [81, 75], 0.22, 0.24, { type: 'sawtooth', vol: 0.17, cutoff: 2600 });
  },
  boom: t => {
    tone(120, t, 1.3, { to: 28, vol: 0.9 });
    noise(t, 1.7, { freq: 2000, to: 60, vol: 0.75 });
  },
  whistle: t => tone(2200, t, 1.3, { to: 260, vol: 0.14, attack: 0.3 }),
  crunch: t => {   // сжатие: глухой удар и хруст
    tone(90, t, 0.5, { to: 34, vol: 0.75 });
    for (let i = 0; i < 6; i++) noise(t + i * 0.035, 0.07, { type: 'bandpass', freq: 900 + Math.random() * 2200, q: 2.5, vol: 0.3 });
  },
  rise: t => notes(t, [60, 64, 67, 72, 76], 0.13, 0.7, { type: 'triangle', vol: 0.2 }),
  siren: t => {
    for (let i = 0; i < 2; i++) {
      tone(440, t + i * 1.1, 0.6, { type: 'sawtooth', to: 900, vol: 0.13, cutoff: 2400, attack: 0.1 });
      tone(900, t + i * 1.1 + 0.55, 0.6, { type: 'sawtooth', to: 440, vol: 0.13, cutoff: 2400, attack: 0.05 });
    }
  },
  buzz: t => {
    for (let i = 0; i < 14; i++) tone(180 + Math.random() * 70, t + i * 0.11, 0.14, { type: 'sawtooth', vol: 0.09, cutoff: 1600 });
  },
  bounce: t => [0, 0.34, 0.6, 0.79].forEach((d, i) => tone(190, t + d, 0.16, { to: 70, vol: 0.6 / (i + 1) })),
  pop: t => tone(320, t, 0.13, { to: 950, vol: 0.28 }),
  zap: t => {
    noise(t, 0.12, { type: 'highpass', freq: 2500, vol: 0.28 });
    tone(1500, t, 0.1, { type: 'square', to: 180, vol: 0.08 });
  },
  drumroll: t => { for (let i = 0; i < 36; i++) noise(t + i * 0.055, 0.06, { type: 'bandpass', freq: 240, q: 1.4, vol: 0.2 + i * 0.012 }); },
  fanfare: t => {
    notes(t, [67, 72, 76], 0.14, 0.2, { type: 'sawtooth', vol: 0.15, cutoff: 3000 });
    [72, 76, 79, 84].forEach(m => tone(hz(m), t + 0.46, 1.3, { type: 'sawtooth', vol: 0.1, cutoff: 2800 }));
  }
};

window.Ovoz = {
  sfx(name, delay) {
    if (!cfg.fx || !ctx || !SFX[name]) return;
    SFX[name](ctx.currentTime + 0.01 + (delay || 0));
  },
  toggle(kind) {
    cfg[kind] = !cfg[kind];
    try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { /* выбор не сохранится, но работает */ }
    start();
    if (ctx) bus.gain.setTargetAtTime(cfg.fx ? VOL : 0, ctx.currentTime, 0.08);
    return cfg[kind];
  },
  on: kind => cfg[kind],
  get state() { return { context: ctx ? ctx.state : 'нет' }; }
};
})();
