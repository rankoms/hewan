import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HEWAN } from './hewan.js';
import { KENDARAAN, BAHAN } from './kendaraan.js';
import { buatHewan } from './bentuk.js';
import { buatDunia } from './dunia.js';
import * as S from './suara.js';

const $ = (id) => document.getElementById(id);
const uji = new URLSearchParams(location.search); // ?hewan=singa&terang=1 untuk melihat satu model
const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BINTANG = '<svg viewBox="0 0 24 24" class="KELAS" style="--i:NO"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5L7 14.1 1.8 9.2l7.1-.9z"/></svg>';
const gambarBintang = (n) => [0, 1, 2].map((i) => BINTANG.replace('KELAS', i < n ? 'dapat' : '').replace('NO', i)).join('');
const kocok = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const renderer = new THREE.WebGLRenderer({ canvas: $('kanvas'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
const dunia = buatDunia(scene);

const senter = new THREE.SpotLight(0xfff0c8, 420, 0, 0.13, 0.45, 2);
senter.castShadow = true;
senter.shadow.mapSize.set(1024, 1024);
senter.shadow.bias = -0.0008; senter.shadow.normalBias = 0.03;
senter.shadow.camera.near = 2;
scene.add(senter, senter.target);

// Pantulan halus untuk cat dan kaca kendaraan saja.
const pantul = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

/* ---------- Gambar ---------- */
const SET = {
  hewan: { daftar: HEWAN, tanya: 'Hewan apa ini?', hebat: 'Hebat! Kamu kenal banyak hewan', tamat: 'Semua hewan sudah ditemukan!' },
  kendaraan: { daftar: KENDARAAN, tanya: 'Kendaraan apa ini?', hebat: 'Hebat! Kamu kenal banyak kendaraan', tamat: 'Semua kendaraan sudah ditemukan!' },
};
const tempatDef = (d) => (d.laut ? 'laut' : d.tempat ?? 'hutan');
const simpanan = new Map();
function ambil(def) {
  if (!simpanan.has(def.id)) {
    performance.mark('b');
    simpanan.set(def.id, def.buat ? def.buat(def) : buatHewan(def));
    BAHAN.forEach((m) => (m.envMap = pantul));
    performance.measure('bentuk:' + def.id, 'b');
  }
  return simpanan.get(def.id);
}
let kini = null;
function tampilkan(def) {
  if (kini) scene.remove(kini.akar);
  kini = ambil(def);
  kini.akar.position.x = 0;
  scene.add(kini.akar);
  putar = 0; aksi = 0; aksiMulai = -99;
}

/* ---------- Permainan ---------- */
let set = SET.hewan, urutan = [], ronde = 0, salah = 0, dibantu = false, hasil = [], terkunci = false;
let siang = 0, siangTuju = 0, putar = 0, aksi = 0, aksiMulai = -99, waktu = 0, gertak = -99;

const layar = (n) => { document.body.dataset.layar = n; atur(); };
function jejak() {
  $('jejak').innerHTML = urutan.map((_, i) => `<li class="${i < hasil.length ? 'sudah' : i === ronde ? 'kini' : ''}"></li>`).join('');
  $('jejak').setAttribute('aria-label', `Hewan ke-${ronde + 1} dari ${urutan.length}`);
}
const tirai = (fn) => {
  $('tirai').classList.add('tutup');
  setTimeout(() => { fn(); requestAnimationFrame(() => requestAnimationFrame(() => $('tirai').classList.remove('tutup'))); }, 370);
};

function mulai(nama) {
  if (nama) set = SET[nama];
  S.mulaiSuara(); S.klik();
  urutan = kocok(set.daftar);
  if (uji.get('hewan')) urutan.sort((a, b) => (b.id === uji.get('hewan')) - (a.id === uji.get('hewan')));
  ronde = 0; hasil = [];
  tirai(babak);
}

function babak() {
  const def = urutan[ronde];
  tampilkan(def);
  siang = siangTuju = 0; salah = 0; dibantu = false; terkunci = false;
  S.suasana.malam = tempatDef(def) === 'hutan';
  geser.sentuh = -99;
  jejak();
  $('pesan').textContent = set.tanya;
  $('petunjuk').disabled = false; $('petunjuk').hidden = false;
  $('dengar').hidden = !S.bisaBicara();
  const pilihan = kocok([def, ...kocok(set.daftar.filter((h) => h !== def && !h.laut)).slice(0, 3)]);
  $('pilihan').replaceChildren(...pilihan.map((h) => {
    const b = document.createElement('button');
    b.textContent = h.nama; b.dataset.id = h.id;
    b.onclick = () => tebak(h, b);
    return b;
  }));
  layar('tanya');
  S.bicara(set.tanya, 500);
}

function tebak(h, tombol) {
  if (terkunci || tombol.disabled) return;
  const def = urutan[ronde];
  if (h !== def) {
    salah++;
    tombol.disabled = true; tombol.classList.add('salah');
    $('pesan').textContent = `Bukan ${h.nama}. Coba lagi!`;
    gertak = waktu;
    S.salah(); S.bicara(`Bukan ${h.nama}. Coba lagi!`, 350);
    atur();
    return;
  }
  terkunci = true;
  tombol.classList.add('benar');
  const n = Math.max(1, 3 - salah - (dibantu ? 1 : 0));
  hasil.push({ def, n });
  S.benar(); S.suasana.malam = false;
  siangTuju = 1; aksiMulai = waktu + 0.75;
  setTimeout(() => S.bersuara(def.suara), 750);
  setTimeout(() => {
    $('namaHewan').textContent = def.nama;
    $('fakta').textContent = def.fakta;
    $('bintang').innerHTML = gambarBintang(n);
    $('bintang').setAttribute('aria-label', `${n} dari 3 bintang`);
    $('lanjut').textContent = ronde + 1 < urutan.length ? 'Lanjut' : 'Lihat hasil';
    jejak(); layar('jawab'); $('lanjut').focus({ preventScroll: true });
    S.bicara(`${def.nama}. ${def.fakta}`, 1700);
  }, 900);
  // Hewan berikutnya dibentuk lebih awal supaya pergantian tidak tersendat.
  const berikut = urutan[ronde + 1];
  if (berikut) setTimeout(() => ambil(berikut), 4000);
}

function lanjut() {
  S.klik(); window.speechSynthesis?.cancel();
  $('lanjut').disabled = true;
  setTimeout(() => ($('lanjut').disabled = false), 700);
  ronde++;
  if (ronde < urutan.length) return tirai(babak);
  const total = hasil.reduce((a, h) => a + h.n, 0), maks = hasil.length * 3;
  $('judulAkhir').textContent = total === maks ? 'Sempurna! Semua bintang terkumpul' : total >= maks * 0.7 ? set.hebat : set.tamat;
  $('ringkas').textContent = `Kamu mendapat ${total} dari ${maks} bintang.`;
  $('album').innerHTML = hasil.map(({ def, n }) => `<li>${def.nama}<span class="bintang" role="img" aria-label="${n} bintang">${gambarBintang(n)}</span></li>`).join('');
  layar('akhir'); S.benar(); S.bicara($('judulAkhir').textContent, 500);
  $('lagi').focus({ preventScroll: true });
}

$('mulaiHewan').onclick = () => mulai('hewan');
$('mulaiKendaraan').onclick = () => mulai('kendaraan');
$('lagi').onclick = () => mulai();
$('ganti').onclick = () => { S.klik(); layar('awal'); $('mulaiHewan').focus({ preventScroll: true }); };
$('lanjut').onclick = lanjut;
$('petunjuk').onclick = () => {
  if (terkunci) return;
  dibantu = true; S.klik();
  $('pesan').textContent = urutan[ronde].petunjuk; $('petunjuk').hidden = true;
  S.bicara(urutan[ronde].petunjuk, 100); atur();
};
$('dengar').onclick = () => S.bicara([$('pesan').textContent, ...[...document.querySelectorAll('#pilihan button:not(:disabled)')].map((b) => b.textContent)].join(', '));
$('ulangSuara').onclick = () => { aksiMulai = waktu; S.bersuara(hasil.at(-1).def.suara); };
$('suara').onclick = () => {
  const v = $('suara').getAttribute('aria-pressed') !== 'true';
  $('suara').setAttribute('aria-pressed', v); S.setelSuara(v);
};

/* ---------- Senter & putar ---------- */
const geser = { x: 0, y: 0, sentuh: -99, seret: false, lx: 0 };
const kanvas = $('kanvas');
addEventListener('pointermove', (e) => {
  if (e.target !== kanvas && !geser.seret) return;
  geser.x = (e.clientX / innerWidth) * 2 - 1; geser.y = -(e.clientY / innerHeight) * 2 + 1; geser.sentuh = waktu;
  if (geser.seret && siangTuju) putar += (e.clientX - geser.lx) * 0.009;
  geser.lx = e.clientX;
});
kanvas.addEventListener('pointerdown', (e) => {
  kanvas.setPointerCapture(e.pointerId); geser.seret = true; geser.lx = e.clientX;
  geser.x = (e.clientX / innerWidth) * 2 - 1; geser.y = -(e.clientY / innerHeight) * 2 + 1; geser.sentuh = waktu;
});
addEventListener('pointerup', () => (geser.seret = false));
addEventListener('pointercancel', () => (geser.seret = false));
const panah = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
addEventListener('keydown', (e) => {
  if (document.body.dataset.layar === 'tanya' && '1234'.includes(e.key)) document.querySelectorAll('#pilihan button')[e.key - 1]?.click();
  const p = panah[e.key];
  if (!p) return;
  e.preventDefault();
  if (siangTuju) putar += p[0] * 0.2;
  geser.x = THREE.MathUtils.clamp(geser.x + p[0] * 0.07, -1, 1); geser.y = THREE.MathUtils.clamp(geser.y + p[1] * 0.1, -1, 1); geser.sentuh = waktu;
});

/* ---------- Kamera: hewan selalu pas di ruang di atas panel ---------- */
let jarakKam = 8, skalaPx = 100;
function atur() {
  const W = innerWidth, H = innerHeight;
  const panel = document.querySelector(`#${document.body.dataset.layar}`).offsetHeight + 16;
  const atas = 64, ruang = Math.max(150, H - panel - atas);
  skalaPx = Math.min(W / 3.75, ruang / 2.6);
  jarakKam = H / (2 * Math.tan(THREE.MathUtils.degToRad(16)) * skalaPx);
  camera.aspect = W / H;
  camera.setViewOffset(W, H, 0, H / 2 - (atas + ruang / 2), W, H);
  if (kanvas.width !== Math.floor(W * renderer.getPixelRatio()) || kanvas.height !== Math.floor(H * renderer.getPixelRatio())) renderer.setSize(W, H, false);
}
addEventListener('resize', atur);

const timer = new THREE.Timer();
timer.connect(document);
const pusat = new THREE.Vector3(0, 1.12, 0), arah = new THREE.Vector3(), bidik = new THREE.Vector3(0, 1.2, 0), n = new THREE.Vector3(), ray = new THREE.Raycaster(), bidang = new THREE.Plane();
let jk = 0;
function gambar() {
  timer.update();
  const dt = Math.min(timer.getDelta(), 0.05);
  waktu += dt;
  siang = THREE.MathUtils.damp(siang, siangTuju, 2.6, dt);
  const def = kini.def;

  // Aksi: satu auman saat ketahuan, lalu berulang pelan.
  let u = waktu - aksiMulai;
  if (siangTuju && u > 7 && !uji.get('diam')) { aksiMulai = waktu; u = 0; }
  const g = waktu - gertak;
  const tuju = u > 0 && u < (def.lamaAksi ?? 1.9) ? 1 : g < 0.45 ? 0.5 : 0;
  aksi = THREE.MathUtils.damp(aksi, tuju, tuju ? 7 : 4, dt);
  def.gerak(kini.tulang, waktu, aksi, def);
  const hadap = def.hadap ?? (def.id === 'elang' ? -0.95 : def.id === 'kobra' ? -0.95 : -0.82);
  kini.akar.rotation.y = hadap + Math.sin(waktu * 0.35) * 0.28 + putar;
  if (def.kendaraan) BAHAN.forEach((m) => (m.envMapIntensity = siang * 0.5));
  kini.mata.forEach((m) => (m.emissiveIntensity = THREE.MathUtils.lerp(0.85, 0.12, siang)));

  jk = jk ? THREE.MathUtils.damp(jk, jarakKam * (1 - siang * 0.03), 5, dt) : jarakKam;
  const a = tenang ? 0 : Math.sin(waktu * 0.2) * 0.05;
  camera.position.set(Math.sin(a) * jk, 1.12 + jk * 0.1, Math.cos(a) * jk);
  camera.lookAt(pusat);
  scene.fog.near = 0;

  const diam = waktu - geser.sentuh > 5;
  if (diam) bidik.lerp(arah.set(Math.sin(waktu * 0.7) * 1.25, 1.15 + Math.sin(waktu * 1.1) * 0.5, 0), 1 - Math.exp(-3 * dt));
  else {
    camera.updateMatrixWorld();
    ray.setFromCamera(geser, camera);
    bidang.setFromNormalAndCoplanarPoint(camera.getWorldDirection(n), pusat);
    if (ray.ray.intersectPlane(bidang, arah)) bidik.lerp(arah, 1 - Math.exp(-14 * dt));
  }
  senter.target.position.copy(bidik);
  senter.position.copy(camera.position).add(arah.set(0.5, 0.35, 0));
  const js = senter.position.distanceTo(bidik);
  const sempit = document.body.dataset.layar === 'tanya' ? 0.66 - Math.min(ronde, 9) * 0.018 : 0.85;
  senter.angle = Math.atan(sempit / js);
  senter.intensity = 7.5 * js * js * (1 - siang);
  senter.castShadow = siang < 0.95;

  dunia.atur(tempatDef(def), siang, waktu, def.kendaraan ? 0.3 : 1);
  // Kabut mengikuti jarak kamera supaya layar sempit tidak ikut berkabut.
  scene.fog.near += jk; scene.fog.far += jk;
  renderer.render(scene, camera);
}

tampilkan([...HEWAN, ...KENDARAAN].find((h) => h.id === (uji.get('hewan') || 'harimau')));
if (uji.get('terang')) siangTuju = siang = 1;
if (uji.get('aksi')) aksiMulai = 0;
atur();
document.fonts?.load('700 20px "Baloo 2"').then(atur);
renderer.setAnimationLoop(gambar);
