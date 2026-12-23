// Efek bunyi dibuat langsung oleh Web Audio; kalimat memakai rekaman.
import REKAMAN from 'rekaman';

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
  if (!v) diam();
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
// Nada panjang yang volumenya rata, untuk sirene, klakson, dan mesin.
function rata(tipe, titik, kuat, lama, { saring = 2400, t = ctx.currentTime, getar } = {}) {
  const g = ctx.createGain(), fl = ctx.createBiquadFilter();
  fl.type = 'lowpass'; fl.frequency.value = saring;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(kuat, t + 0.04);
  g.gain.setValueAtTime(kuat, t + lama * 0.75); g.gain.linearRampToValueAtTime(0.0001, t + lama);
  let ujung = fl;
  if (getar) {
    const a = ctx.createGain(), l = ctx.createOscillator(), d = ctx.createGain();
    a.gain.value = 0.55; d.gain.value = 0.45; l.type = 'triangle';
    l.frequency.setValueAtTime(getar, t); l.frequency.linearRampToValueAtTime(getar * 1.6, t + lama * 0.4); l.frequency.linearRampToValueAtTime(getar, t + lama);
    l.connect(d).connect(a.gain); l.start(t); l.stop(t + lama); fl.connect(a); ujung = a;
  }
  ujung.connect(g).connect(utama);
  nada(tipe, titik, 0, 0, lama, t, fl);
}
const naikTurun = (rendah, tinggi, tempo, kali) => Array.from({ length: kali * 2 + 1 }, (_, i) => [i * tempo, i % 2 ? tinggi : rendah]);
const deru = (titik, lama, kuat = 0.16) => { for (const [m, v] of [[1, 1], [2.01, 0.5], [0.5, 0.8]]) rata('sawtooth', titik.map(([a, f]) => [a, f * m]), kuat * v, lama, { saring: 1900 }); desir('bandpass', 900, 0.6, kuat * 0.8, lama * 0.4, lama); };
const BUNYI = {
  mesin: () => { rata('sawtooth', [[0, 48], [0.7, 82], [2.6, 50]], 0.34, 2.8, { saring: 620, getar: 13 }); desir('bandpass', 240, 0.8, 0.4, 0.4, 2.8); },
  mundur: () => { BUNYI.mesin(); for (let i = 0; i < 4; i++) rata('square', [[0, 1050]], 0.06, 0.32, { t: ctx.currentTime + 0.2 + i * 0.65 }); },
  sirenePemadam: () => { rata('sawtooth', naikTurun(420, 980, 0.8, 2), 0.13, 3.2); rata('square', [[0, 185]], 0.1, 0.6, { saring: 900 }); },
  sireneAmbulans: () => { for (let i = 0; i < 6; i++) rata('square', [[0, i % 2 ? 640 : 860]], 0.09, 0.5, { t: ctx.currentTime + i * 0.5, saring: 1800 }); },
  sirenePolisi: () => rata('sawtooth', naikTurun(620, 1450, 0.2, 7), 0.12, 2.8),
  telolet: () => [659, 784, 1047, 784, 659, 784, 1047, 1047].forEach((f, i) => { for (const m of [1, 1.26]) rata('square', [[0, f * m]], 0.055, i === 7 ? 0.7 : 0.19, { t: ctx.currentTime + i * 0.2, saring: 2600 }); }),
  balap: () => deru([[0, 110], [0.6, 390], [0.68, 240], [1.3, 460], [1.38, 290], [2.1, 520], [2.9, 130]], 2.9),
  motor: () => deru([[0, 150], [0.35, 420], [0.5, 200], [0.9, 520], [1.0, 350], [1.9, 680], [2.6, 190]], 2.6, 0.13),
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

// Rekaman suara manusia-buatan dari rekaman/, disisipkan oleh build.mjs sebagai { kalimat: dataUrl }.
const suaraId = () => window.speechSynthesis?.getVoices().find((v) => /^(id|in)([-_]|$)/i.test(v.lang));
export const bisaBicara = () => Object.keys(REKAMAN).length > 0 || !!suaraId();
const siap = new Map();
let giliran = 0, putaran = null;

function muat(teks) {
  if (!siap.has(teks)) {
    const biner = atob(REKAMAN[teks].split(',')[1]);
    siap.set(teks, ctx.decodeAudioData(Uint8Array.from(biner, (c) => c.charCodeAt(0)).buffer));
  }
  return siap.get(teks);
}
export function diam() {
  giliran++;
  window.speechSynthesis?.cancel();
  try { putaran?.stop(); } catch { /* sudah berhenti */ }
  putaran = null;
}
// Kalimat yang belum direkam memakai suara Indonesia bawaan perangkat, bila ada.
function perangkat(teks) {
  const v = suaraId();
  if (!v) return Promise.resolve();
  return new Promise((selesai) => {
    const u = new SpeechSynthesisUtterance(teks);
    u.voice = v; u.lang = v.lang; u.rate = 0.92; u.onend = u.onerror = selesai;
    speechSynthesis.speak(u);
  });
}
export async function bicara(teks, tunda = 0) {
  diam();
  if (!hidup || !ctx) return;
  const saya = giliran;
  if (tunda) await new Promise((r) => setTimeout(r, tunda));
  for (const t of [teks].flat()) {
    if (saya !== giliran) return;
    if (!REKAMAN[t]) { await perangkat(t); continue; }
    const isi = await muat(t);
    if (saya !== giliran) return;
    await new Promise((selesai) => {
      putaran = ctx.createBufferSource();
      putaran.buffer = isi; putaran.connect(utama); putaran.onended = selesai; putaran.start();
    });
    await new Promise((r) => setTimeout(r, 160));
  }
}
