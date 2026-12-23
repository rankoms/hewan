// Semua bunyi dibuat langsung oleh Web Audio, tanpa file suara.
let ctx, utama, bising, hidup = true;

export function mulaiSuara() {
  if (ctx) return ctx.resume();
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  utama = ctx.createGain();
  utama.gain.value = hidup ? 0.8 : 0;
  utama.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
  bising = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = bising.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  setInterval(jangkrik, 2600);
}
export function setelSuara(v) {
  hidup = v;
  if (utama) utama.gain.setTargetAtTime(v ? 0.8 : 0, ctx.currentTime, 0.03);
  if (!v) window.speechSynthesis?.cancel();
}
export const suasana = { malam: true };

const amplop = (t, puncak, naik, lama) => {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(puncak, t + naik);
  g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
  g.connect(utama);
  return g;
};
function nada(tipe, titik, puncak, naik, lama, t = ctx.currentTime, tujuan) {
  const o = ctx.createOscillator();
  o.type = tipe;
  titik.forEach(([dt, f], i) => (i ? o.frequency.exponentialRampToValueAtTime(f, t + dt) : o.frequency.setValueAtTime(f, t)));
  o.connect(tujuan ?? amplop(t, puncak, naik, lama));
  o.start(t); o.stop(t + lama + 0.05);
  return o;
}
function desir(tipe, f, q, puncak, naik, lama, t = ctx.currentTime) {
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter();
  s.buffer = bising; s.loop = true;
  fl.type = tipe; fl.frequency.value = f; fl.Q.value = q;
  s.connect(fl).connect(amplop(t, puncak, naik, lama));
  s.start(t); s.stop(t + lama + 0.05);
  return fl;
}
function geram(dasar, lama, puncak) {
  const t = ctx.currentTime, fl = ctx.createBiquadFilter(), getar = ctx.createGain(), lfo = ctx.createOscillator(), dl = ctx.createGain();
  fl.type = 'lowpass'; fl.Q.value = 3;
  fl.frequency.setValueAtTime(260, t);
  fl.frequency.exponentialRampToValueAtTime(1150, t + lama * 0.3);
  fl.frequency.exponentialRampToValueAtTime(220, t + lama);
  lfo.frequency.value = 27; dl.gain.value = 0.45; getar.gain.value = 0.6;
  lfo.connect(dl).connect(getar.gain); lfo.start(t); lfo.stop(t + lama);
  fl.connect(getar).connect(amplop(t, puncak, lama * 0.18, lama));
  for (const m of [1, 1.51, 0.5]) nada('sawtooth', [[0, dasar * m], [lama * 0.3, dasar * 1.5 * m], [lama, dasar * 0.6 * m]], 0, 0, lama, t, fl);
  desir('bandpass', 420, 0.8, puncak * 0.7, lama * 0.2, lama);
}
const BUNYI = {
  auman: () => geram(82, 2.1, 0.55),
  geraman: () => geram(58, 1.7, 0.6),
  desis: () => { desir('highpass', 4200, 0.5, 0.28, 0.12, 1.5); desir('bandpass', 7000, 2, 0.2, 0.3, 1.8); },
  lolongan: () => { for (const [m, v] of [[1, 0.24], [2, 0.06]]) nada('sine', [[0, 290 * m], [0.45, 560 * m], [1.5, 540 * m], [2.3, 330 * m]], v, 0.25, 2.4); },
  pekik: () => { for (const d of [0, 0.42, 0.75]) nada('sawtooth', [[0, 2500], [0.07, 3300], [0.36, 1700]], 0.09, 0.03, 0.38, ctx.currentTime + d); },
  gelombang: () => { desir('lowpass', 520, 1, 0.7, 0.7, 2.2); nada('sine', [[0, 72], [1.2, 46]], 0.4, 0.2, 1.4); },
};
export const bersuara = (n) => ctx && BUNYI[n]();
export function benar() {
  if (ctx) [523, 659, 784, 1047].forEach((f, i) => nada('triangle', [[0, f]], 0.2, 0.012, 0.5, ctx.currentTime + i * 0.095));
}
export function salah() {
  if (ctx) [240, 180].forEach((f, i) => nada('triangle', [[0, f], [0.2, f * 0.85]], 0.25, 0.015, 0.26, ctx.currentTime + i * 0.17));
}
export const klik = () => ctx && nada('triangle', [[0, 1300], [0.04, 500]], 0.12, 0.004, 0.07);
function jangkrik() {
  if (!hidup || !suasana.malam || document.hidden) return;
  for (let i = 0; i < 6; i++) nada('sine', [[0, 4300]], 0.011, 0.012, 0.05, ctx.currentTime + i * 0.075);
}

// Hanya berbicara bila perangkat punya suara Bahasa Indonesia; suara asing salah mengucapkannya.
const suaraId = () => window.speechSynthesis?.getVoices().find((v) => /^(id|in)([-_]|$)/i.test(v.lang));
export const bisaBicara = () => !!suaraId();
export function bicara(teks, tunda = 0) {
  const v = suaraId();
  if (!v || !hidup) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(teks);
  u.voice = v; u.lang = v.lang; u.rate = 0.92; u.pitch = 1.1;
  setTimeout(() => hidup && speechSynthesis.speak(u), tunda);
}
