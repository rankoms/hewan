// Semua kalimat yang dibacakan. Rekamannya ada di rekaman/<id>.mp3.
import { HEWAN } from './hewan.js';
import { KENDARAAN } from './kendaraan.js';

export const SET = {
  hewan: { daftar: HEWAN, tanya: 'Hewan apa ini?', hebat: 'Hebat! Kamu kenal banyak hewan', tamat: 'Semua hewan sudah ditemukan!' },
  kendaraan: { daftar: KENDARAAN, tanya: 'Kendaraan apa ini?', hebat: 'Hebat! Kamu kenal banyak kendaraan', tamat: 'Semua kendaraan sudah ditemukan!' },
};
export const SEMPURNA = 'Sempurna! Semua bintang terkumpul';
export const bukan = (d) => `Bukan ${d.nama}. Coba lagi!`;
export const jawaban = (d) => `${d.nama}. ${d.fakta}`;

export const NASKAH = [['sempurna', SEMPURNA]];
for (const [n, s] of Object.entries(SET)) {
  NASKAH.push([`${n}-tanya`, s.tanya], [`${n}-hebat`, s.hebat], [`${n}-tamat`, s.tamat]);
  for (const d of s.daftar) NASKAH.push([`${d.id}-nama`, d.nama], [`${d.id}-petunjuk`, d.petunjuk], [`${d.id}-bukan`, bukan(d)], [`${d.id}-jawaban`, jawaban(d)]);
}
