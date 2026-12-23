// Data semua kendaraan: bentuk, gerak, petunjuk, dan fakta. Semua kendaraan menghadap +x.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const { sin, cos, PI, max, min, abs } = Math;

/* ---------- Bahan ---------- */
export const BAHAN = new Map(); // dipakai main.js untuk mengatur pantulan siang/malam
function cat(warna, r = 0.32, m = 0, o) {
  const k = [warna, r, m].join();
  if (!o && BAHAN.has(k)) return BAHAN.get(k);
  const b = new THREE.MeshStandardMaterial({ color: warna, roughness: r, metalness: m, ...o });
  BAHAN.set(o ? Symbol() : k, b);
  return b;
}
const KACA = cat(0x16242e, 0.08, 0.2), BAN = cat(0x1b1b1d, 0.9), BESI = cat(0x9aa1a8, 0.35, 0.8), GELAP = cat(0x26292d, 0.7), PUTIH = cat(0xf4f3ee), KUNING = cat(0xf5b014, 0.42), KROM = cat(0xd9dde0, 0.2, 0.9);

/* ---------- Alat bentuk ---------- */
const taruh = (induk, geo, mat, p = [0, 0, 0], rot = [0, 0, 0]) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p); m.rotation.set(...rot);
  m.castShadow = m.receiveShadow = true;
  induk.add(m);
  return m;
};
const grup = (induk, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); induk.add(g); return g; };
const kotak = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, min(r, w / 2.01, h / 2.01, d / 2.01));
const tabung = (r, p, r2 = r, n = 24) => new THREE.CylinderGeometry(r2, r, p, n);
const poros = (r, p, n = 28) => tabung(r, p, r, n).rotateX(PI / 2); // tabung melintang (sumbu z)
function batang(induk, mat, a, b, r) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A);
  const m = taruh(induk, new THREE.CapsuleGeometry(r, d.length(), 5, 14), mat, A.clone().addScaledVector(d, 0.5).toArray());
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}
// Profil samping [x, y, radiusSudut] ditarik selebar `lebar`; `roda` melubangi spatbor di sisi bawah.
function profil(titik, lebar, bev = 0.05, roda) {
  const s = new THREE.Shape(), n = titik.length;
  titik.forEach(([x, y, r = 0], i) => {
    const a = titik[(i + n - 1) % n], b = titik[(i + 1) % n], ujung = roda && (i === 0 || i === n - 1);
    const ke = (q) => { const l = Math.hypot(q[0] - x, q[1] - y), t = min(r / l, 0.5); return [x + (q[0] - x) * t, y + (q[1] - y) * t]; };
    if (!r || ujung) return i ? s.lineTo(x, y) : s.moveTo(x, y);
    const p = ke(a), q = ke(b);
    i ? s.lineTo(...p) : s.moveTo(...p);
    s.quadraticCurveTo(x, y, ...q);
  });
  if (roda) for (const x of [...roda.x].sort((a, b) => a - b)) {
    const yb = titik[n - 1][1], a = Math.asin((yb - roda.y) / roda.r), dx = cos(a) * roda.r;
    s.lineTo(x - dx, yb); s.absarc(x, roda.y, roda.r, PI - a, a, true);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: lebar - bev * 2, bevelSize: bev, bevelThickness: bev, bevelOffset: -bev, bevelSegments: 3, curveSegments: 12 });
  return toCreasedNormals(g.translate(0, 0, bev - lebar / 2), 0.6);
}
// Kaca depan/belakang yang miring, dari (x1,y1) ke (x2,y2).
const kacaMiring = (induk, x1, y1, x2, y2, w, mat = KACA) =>
  taruh(induk, kotak(Math.hypot(x2 - x1, y2 - y1), 0.03, w, 0.012), mat, [(x1 + x2) / 2, (y1 + y2) / 2, 0], [0, 0, Math.atan2(y2 - y1, x2 - x1)]);
function tulisan(induk, isi, w, h, p, { warna = '#fff', latar, roty = 0, rot, gambar } = {}) {
  const c = document.createElement('canvas'); c.height = 128; c.width = Math.round((128 * w) / h);
  const x = c.getContext('2d');
  if (latar) { x.fillStyle = latar; x.fillRect(0, 0, c.width, 128); }
  x.fillStyle = warna;
  if (gambar) gambar(x, c.width);
  else { x.font = '700 112px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(isi, c.width / 2, 72, c.width * 0.96); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: !latar, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.set(...p); m.rotation.set(...(rot ?? [0, roty, 0])); m.receiveShadow = true;
  induk.add(m);
  return m;
}
const duaSisi = (induk, isi, w, h, [x, y, z], o) => { tulisan(induk, isi, w, h, [x, y, z], o); tulisan(induk, isi, w, h, [x, y, -z], { ...o, roty: PI }); };

/* ---------- Bagian bersama ---------- */
function roda(k, x, z, r, w, o = {}) {
  const g = grup(o.induk ?? k.badanBawah, x, o.y ?? r, z), s = Math.sign(z) || 1;
  const b = min(0.05, r * 0.2), i = r * (o.velg ?? 0.62);
  const pr = [[i, -w / 2], [r - b, -w / 2], [r - b * 0.3, -w / 2 + b * 0.35], [r, -w / 2 + b], [r, w / 2 - b], [r - b * 0.3, w / 2 - b * 0.35], [r - b, w / 2], [i, w / 2]];
  taruh(g, toCreasedNormals(new THREE.LatheGeometry(pr.map((p) => new THREE.Vector2(...p)), 36).rotateX(PI / 2), 0.7), BAN);
  const v = o.warna ?? BESI;
  taruh(g, poros(i, w * 0.55), GELAP);
  for (const q of z ? [s] : [1, -1]) {
    const muka = q * w * 0.3;
    taruh(g, new THREE.TorusGeometry(i * 0.95, i * 0.09, 8, 32), v, [0, 0, q * w * 0.47]);
    for (let j = 0; j < (o.jari ?? 5); j++) { const a = (j / (o.jari ?? 5)) * PI * 2; taruh(g, kotak(i * 0.92, i * (o.tebal ?? 0.26), w * 0.12, 0.01), v, [cos(a) * i * 0.48, sin(a) * i * 0.48, muka], [0, 0, a]); }
    taruh(g, poros(i * 0.26, w * 0.2), v, [0, 0, muka]);
  }
  if (o.kembang) for (let j = 0; j < o.kembang; j++) for (const q of [1, -1]) {
    const a = ((j + (q > 0 ? 0.5 : 0)) / o.kembang) * PI * 2;
    taruh(g, new THREE.BoxGeometry(r * 0.12, r * 0.13, w * 0.5), BAN, [cos(a) * r, sin(a) * r, q * w * 0.25], [0, q * 0.45, a]);
  }
  k.b.roda.push([g, r]);
  return g;
}
const empatRoda = (k, xs, z, r, w, o) => { for (const x of xs) for (const s of [1, -1]) roda(k, x, s * z, r, w, o); };

function rantai(k, z, p, r, w) {
  const g = grup(k.badanBawah, 0, r + 0.03, z), n = 34, K = 2 * p + 2 * PI * r, ruas = [];
  taruh(g, profil([[-p / 2 - r * 0.8, -r * 0.8, r], [p / 2 + r * 0.8, -r * 0.8, r], [p / 2 + r * 0.8, r * 0.8, r], [-p / 2 - r * 0.8, r * 0.8, r]], w * 0.6), GELAP);
  for (let i = 0; i < 6; i++) taruh(g, poros(i % 5 ? r * 0.36 : r * 0.78, w * 0.86), i % 5 ? BESI : KUNING, [-p / 2 + (p * i) / 5, i % 5 ? -r * 0.52 : 0, 0]);
  const geo = kotak((K / n) * 0.86, 0.055, w, 0.012);
  for (let i = 0; i < n; i++) ruas.push(taruh(g, geo, BAN));
  k.b.rantai.push((s) => ruas.forEach((m, i) => {
    let u = (((i / n) * K + s) % K + K) % K;
    if (u < p) return m.position.set(p / 2 - u, -r, 0), m.rotation.set(0, 0, 0);
    u -= p;
    if (u < PI * r) { const a = -PI / 2 - u / r; return m.position.set(-p / 2 + cos(a) * r, sin(a) * r, 0), m.rotation.set(0, 0, a + PI / 2); }
    u -= PI * r;
    if (u < p) return m.position.set(-p / 2 + u, r, 0), m.rotation.set(0, 0, 0);
    const a = PI / 2 - (u - p) / r; m.position.set(p / 2 + cos(a) * r, sin(a) * r, 0); m.rotation.set(0, 0, a + PI / 2);
  }));
}

function lampu(k, induk, p, r, warna = 0xfff2cc, lonjong = 1) {
  const m = new THREE.MeshStandardMaterial({ color: warna, roughness: 0.2, emissive: warna, emissiveIntensity: 0.8 });
  const g = taruh(induk, new THREE.SphereGeometry(r, 18, 12), m, p);
  g.scale.set(0.4, 1, lonjong); g.castShadow = false;
  k.mata.push(m);
}
const lampuDepanBelakang = (k, x, y, z, xb, yb, r = 0.075, l = 1.3) => { for (const s of [1, -1]) { lampu(k, k.badan, [x, y, s * z], r, 0xfff2cc, l); lampu(k, k.badan, [xb, yb, s * z], r * 0.8, 0xd3201c, l); } };

function sirene(k, induk, x, y, w, warna = [0xff2a1f, 0x2a62ff]) {
  taruh(induk, kotak(0.2, 0.05, w, 0.02), GELAP, [x, y, 0]);
  warna.forEach((c, i) => {
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.2, emissive: c, emissiveIntensity: 0 });
    taruh(induk, kotak(0.17, 0.11, w * 0.44, 0.04), m, [x, y + 0.07, (i ? -1 : 1) * w * 0.25]);
    k.b.sirene.push(m);
  });
}
const spion = (induk, x, y, z, mat = GELAP) => { for (const s of [1, -1]) { batang(induk, GELAP, [x - 0.02, y, s * (z - 0.05)], [x + 0.05, y, s * (z + 0.07)], 0.012); taruh(induk, kotak(0.05, 0.16, 0.09, 0.02), mat, [x + 0.06, y, s * (z + 0.1)]); } };

/* ---------- Gerak ---------- */
// maju = kecepatan roda, dorong = maju sesaat, lebih = gerak khas kendaraan.
const gerak = ({ maju = 0, dorong = 0, getar = 0.006, lebih } = {}) => (b, t, a) => {
  const dt = max(0, min(0.1, t - (b.t0 ?? t)));
  b.t0 = t;
  b.jalan += dt * maju * a;
  for (const [g, r] of b.roda) g.rotation.z = -b.jalan / r;
  for (const f of b.rantai) f(b.jalan);
  b.semua.position.x = a * dorong;
  b.badan.position.y = sin(t * 34) * getar * (0.5 + a) ;
  b.badan.rotation.z = sin(t * 2.3) * 0.003 + a * (dorong ? 0.012 : 0);
  b.sirene.forEach((m, i) => (m.emissiveIntensity = a > 0.04 && sin(t * 13 + i * PI) > 0 ? 3.2 : 0));
  lebih?.(b, t, a, dt);
};

function kendaraan(def, rakit) {
  return {
    ...def, kendaraan: true, lamaAksi: def.lamaAksi ?? 3.2,
    buat(d) {
      const akar = new THREE.Group(), semua = grup(akar), badan = grup(semua);
      const k = { akar, mata: [], badan, badanBawah: semua, b: { semua, badan, roda: [], rantai: [], sirene: [], jalan: 0 } };
      rakit(k);
      k.b.rantai.forEach((f) => f(0));
      akar.scale.setScalar((def.skala ?? 1) * 0.86);
      return { akar, tulang: k.b, mata: k.mata, def: d };
    },
  };
}

/* ---------- Mobil kecil ---------- */
function sedan(k, { warna, atas, kabin, jendela, depan, belakang, lebar = 1.34, xr = [-1.0, 1.02], r = 0.31, rodaOpsi }) {
  const B = k.badan, L = lebar;
  taruh(B, profil(atas, L, 0.07, { x: xr, y: r, r: r + 0.06 }), warna);
  taruh(B, kotak(2.2, 0.24, L * 0.8), GELAP, [0, 0.36, 0]);
  taruh(B, profil(kabin, L - 0.2, 0.08), warna);
  for (const j of jendela) taruh(B, profil(j, L - 0.18, 0.01), KACA);
  kacaMiring(B, ...depan, L - 0.36); kacaMiring(B, ...belakang, L - 0.4);
  empatRoda(k, xr, L / 2 - 0.12, r, 0.24, rodaOpsi);
}

const polisi = (k) => {
  const B = k.badan, biru = cat(0x17357f, 0.25);
  sedan(k, {
    warna: PUTIH,
    atas: [[1.62, 0.24], [1.66, 0.5, 0.1], [1.55, 0.7, 0.14], [0.72, 0.84, 0.1], [-1.05, 0.88, 0.1], [-1.6, 0.82, 0.1], [-1.64, 0.5, 0.1], [-1.6, 0.24]],
    kabin: [[0.82, 0.8], [0.28, 1.26, 0.2], [-0.62, 1.28, 0.2], [-1.18, 0.82]],
    jendela: [[[0.62, 0.86, 0.04], [0.24, 1.17, 0.07], [-0.1, 1.19, 0.03], [-0.1, 0.87, 0.03]], [[-0.18, 0.87, 0.03], [-0.18, 1.19, 0.03], [-0.6, 1.19, 0.07], [-0.92, 0.88, 0.05]]],
    depan: [0.77, 0.87, 0.36, 1.21], belakang: [-1.09, 0.91, -0.71, 1.22],
    rodaOpsi: { warna: KROM, jari: 6 },
  });
  for (const s of [1, -1]) taruh(B, kotak(1.24, 0.42, 0.02, 0.01), biru, [-0.02, 0.6, s * 0.67]);
  taruh(B, kotak(0.6, 0.02, 1.0, 0.01), biru, [1.12, 0.785, 0], [0, 0, -0.165]);
  duaSisi(B, 'POLISI', 1.0, 0.28, [-0.02, 0.6, 0.684]);
  taruh(B, kotak(0.04, 0.14, 0.7), GELAP, [1.645, 0.46, 0]);
  lampuDepanBelakang(k, 1.6, 0.6, 0.48, -1.63, 0.64);
  sirene(k, B, -0.16, 1.3, 0.86);
  spion(B, 0.55, 0.9, 0.6, PUTIH);
};

const reli = (k) => {
  const B = k.badan, biru = cat(0x1452c4, 0.25), kuning = cat(0xffc817, 0.35);
  sedan(k, {
    warna: biru, r: 0.34, lebar: 1.42, xr: [-0.98, 0.98], rodaOpsi: { warna: cat(0xd9a520, 0.35, 0.5), jari: 7, tebal: 0.18, kembang: 16 },
    atas: [[1.52, 0.3], [1.56, 0.56, 0.1], [1.44, 0.8, 0.14], [0.76, 0.94, 0.1], [-1.2, 1.0, 0.1], [-1.48, 0.92, 0.12], [-1.52, 0.55, 0.1], [-1.46, 0.3]],
    kabin: [[0.88, 0.9], [0.3, 1.4, 0.2], [-0.95, 1.42, 0.2], [-1.36, 0.95]],
    jendela: [[[0.68, 0.98, 0.04], [0.27, 1.3, 0.07], [-0.14, 1.32, 0.03], [-0.14, 0.99, 0.03]], [[-0.22, 0.99, 0.03], [-0.22, 1.32, 0.03], [-0.82, 1.32, 0.08], [-1.04, 1.01, 0.05]]],
    depan: [0.83, 0.98, 0.39, 1.36], belakang: [-1.29, 1.05, -1.04, 1.36],
  });
  for (const s of [1, -1]) {
    taruh(B, profil([[0.52, 0.5], [0.52, 0.74], [-0.5, 0.9], [-1.4, 0.93], [-1.4, 0.81], [-0.56, 0.72]], 0.02, 0.004), kuning, [0, 0, s * 0.712]);
    taruh(B, new THREE.CylinderGeometry(0.2, 0.2, 0.02, 32).rotateX(PI / 2), PUTIH, [-0.02, 0.68, s * 0.722]);
    taruh(k.badanBawah, kotak(0.02, 0.26, 0.26, 0.008), cat(0xc9231e, 0.6), [-1.38, 0.24, s * 0.58]);
    taruh(B, kotak(0.34, 0.24, 0.04, 0.02), biru, [-1.36, 1.44, s * 0.5]);
  }
  duaSisi(B, '7', 0.26, 0.3, [-0.02, 0.68, 0.736], { warna: '#111' });
  taruh(B, kotak(0.36, 0.045, 1.3, 0.02), kuning, [-1.42, 1.56, 0], [0, 0, 0.12]);
  taruh(B, kotak(0.34, 0.1, 0.4, 0.04), GELAP, [0.02, 1.45, 0]);
  taruh(B, kotak(0.08, 0.22, 1.0, 0.03), GELAP, [1.52, 0.52, 0]);
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * 0.27;
    taruh(B, new THREE.CylinderGeometry(0.12, 0.09, 0.1, 24).rotateZ(-PI / 2), GELAP, [1.5, 0.84, z]);
    lampu(k, B, [1.555, 0.84, z], 0.1);
  }
  lampuDepanBelakang(k, 1.49, 0.66, 0.56, -1.5, 0.76, 0.08);
  spion(B, 0.6, 1.02, 0.63, biru);
  // Debu di belakang roda
  k.b.debu = Array.from({ length: 16 }, (_, i) => {
    const m = taruh(k.badanBawah, new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: 0xc3a071, transparent: true, opacity: 0, depthWrite: false, roughness: 1 }));
    m.castShadow = false; m.userData = { f: i / 16, z: (i % 2 ? 1 : -1) * (0.45 + (i % 3) * 0.1) };
    return m;
  });
};

const balap = (k) => {
  const B = k.badan, merah = cat(0xd8141b, 0.22), hitam = cat(0x17181b, 0.45);
  taruh(B, profil([[1.75, 0.2, 0.05], [1.78, 0.28, 0.05], [0.75, 0.52, 0.2], [0.35, 0.55, 0.05], [0.3, 0.4, 0.05], [-0.25, 0.4, 0.05], [-0.32, 0.86, 0.08], [-0.6, 0.86, 0.15], [-1.5, 0.46, 0.1], [-1.6, 0.24, 0.05]], 0.46, 0.09), merah);
  taruh(B, kotak(2.5, 0.05, 1.1, 0.02), hitam, [-0.2, 0.15, 0]);
  for (const s of [1, -1]) {
    taruh(B, profil([[0.32, 0.17], [0.3, 0.45, 0.1], [-0.3, 0.46, 0.15], [-1.15, 0.24, 0.05], [-1.2, 0.17]], 0.4, 0.08), merah, [0, 0, s * 0.38]);
    taruh(B, kotak(0.05, 0.19, 0.28, 0.03), hitam, [0.31, 0.32, s * 0.38]);
    taruh(B, kotak(0.42, 0.24, 0.03, 0.01), merah, [1.72, 0.2, s * 0.72]);
    taruh(B, profil([[-1.42, 0.3], [-1.85, 0.3], [-1.88, 0.98, 0.05], [-1.46, 0.98, 0.05]], 0.03, 0.006), hitam, [0, 0, s * 0.5]);
    for (const [x, z] of [[1.12, 0.58], [-1.2, 0.56]]) for (const y of [0.22, 0.38]) { batang(B, hitam, [x - 0.12, y, s * 0.15], [x, y, s * z], 0.013); batang(B, hitam, [x + 0.14, y, s * 0.15], [x, y, s * z], 0.013); }
    batang(B, hitam, [0.32, 0.62, s * 0.13], [-0.24, 0.8, s * 0.2], 0.022);
    batang(B, GELAP, [0.34, 0.5, s * 0.2], [0.38, 0.58, s * 0.36], 0.01); taruh(B, kotak(0.05, 0.08, 0.14, 0.02), merah, [0.38, 0.6, s * 0.4]);
  }
  batang(B, hitam, [0.5, 0.52, 0], [0.33, 0.64, 0], 0.022); batang(B, hitam, [0.32, 0.62, -0.13], [0.32, 0.62, 0.13], 0.022);
  taruh(B, kotak(0.3, 0.03, 1.44, 0.012), PUTIH, [1.76, 0.13, 0], [0, 0, -0.08]); taruh(B, kotak(0.16, 0.025, 1.4, 0.01), merah, [1.62, 0.22, 0], [0, 0, -0.25]);
  taruh(B, kotak(0.26, 0.035, 1.0, 0.012), merah, [-1.62, 0.92, 0], [0, 0, 0.2]); taruh(B, kotak(0.16, 0.03, 1.0, 0.012), PUTIH, [-1.76, 0.98, 0], [0, 0, 0.5]);
  taruh(B, new THREE.SphereGeometry(0.145, 24, 18), cat(0xffd21c, 0.2), [0.02, 0.66, 0]); taruh(B, kotak(0.09, 0.075, 0.2, 0.03), KACA, [0.12, 0.67, 0]);
  tulisan(B, '1', 0.24, 0.26, [1.05, 0.475, 0], { rot: [-PI / 2, 0.2, PI / 2, 'YXZ'] }); duaSisi(B, '1', 0.24, 0.24, [-0.62, 0.64, 0.232]);
  lampu(k, B, [-1.64, 0.36, 0], 0.06, 0xff2a1f);
  for (const s of [1, -1]) { roda(k, 1.12, s * 0.66, 0.3, 0.27, { velg: 0.55, jari: 8, tebal: 0.14 }); roda(k, -1.2, s * 0.68, 0.33, 0.36, { velg: 0.52, jari: 8, tebal: 0.14 }); }
  for (const [g, r] of k.b.roda) for (const s of [1, -1]) taruh(g, new THREE.TorusGeometry(r * 0.8, 0.012, 6, 40), KUNING, [0, 0, s * (r > 0.31 ? 0.18 : 0.135)]);
};

const motor = (k) => {
  const B = k.badan, biru = cat(0x0f43c8, 0.22), kuning = cat(0xffcf14, 0.3), kulit = cat(0x20242c, 0.6);
  const rd = { jari: 5, tebal: 0.16, warna: kuning, velg: 0.7, induk: B };
  roda(k, 0.82, 0, 0.32, 0.15, rd); roda(k, -0.72, 0, 0.33, 0.21, rd);
  taruh(B, profil([[0.98, 0.72, 0.05], [0.8, 0.98, 0.12], [0.5, 1.0, 0.1], [0.42, 0.82, 0.05], [0.02, 0.66, 0.05], [-0.22, 0.34, 0.1], [0.3, 0.2, 0.12], [0.46, 0.42, 0.1], [0.72, 0.62, 0.1]], 0.34, 0.09), biru);
  taruh(B, profil([[0.5, 0.86, 0.1], [0.3, 1.0, 0.14], [0.02, 0.96, 0.12], [-0.16, 0.76, 0.05], [0.4, 0.7, 0.05]], 0.28, 0.1), kuning);
  taruh(B, profil([[-0.12, 0.76, 0.05], [-0.42, 0.8, 0.1], [-1.05, 1.06, 0.03], [-1.08, 1.0, 0.03], [-0.6, 0.66, 0.1], [-0.15, 0.62, 0.05]], 0.22, 0.05), biru);
  taruh(B, kotak(0.42, 0.34, 0.26, 0.06), GELAP, [-0.02, 0.48, 0]);
  kacaMiring(B, 0.86, 0.97, 0.6, 1.13, 0.22);
  for (const s of [1, -1]) {
    batang(B, KROM, [0.82, 0.32, s * 0.12], [0.62, 0.9, s * 0.12], 0.028);
    batang(B, GELAP, [-0.1, 0.42, s * 0.14], [-0.72, 0.33, s * 0.14], 0.035);
    batang(B, GELAP, [0.62, 0.92, s * 0.1], [0.55, 0.92, s * 0.32], 0.02);
    taruh(B, poros(0.13, 0.015), BESI, [0.82, 0.32, s * 0.09]);
    // Pembalap
    batang(B, kulit, [-0.38, 0.92, s * 0.1], [0.06, 0.78, s * 0.24], 0.085); batang(B, kulit, [0.06, 0.78, s * 0.24], [-0.24, 0.44, s * 0.2], 0.062);
    batang(B, GELAP, [-0.26, 0.4, s * 0.2], [-0.12, 0.37, s * 0.2], 0.05);
    batang(B, biru, [0.12, 1.24, s * 0.15], [0.26, 0.98, s * 0.33], 0.058); batang(B, biru, [0.26, 0.98, s * 0.33], [0.53, 0.94, s * 0.28], 0.048);
    taruh(B, new THREE.SphereGeometry(0.06, 12, 10), GELAP, [0.55, 0.94, s * 0.28]);
    batang(B, kuning, [-0.3, 1.02, s * 0.09], [0.06, 1.22, s * 0.1], 0.07);
  }
  batang(B, biru, [-0.38, 0.96, 0], [0.1, 1.2, 0], 0.15);
  taruh(B, new THREE.SphereGeometry(0.17, 28, 20), kuning, [0.32, 1.32, 0]).scale.set(1.12, 1, 0.95);
  taruh(B, new THREE.SphereGeometry(0.16, 24, 16, 0, PI * 2, PI * 0.36, PI * 0.26), KACA, [0.365, 1.32, 0]).scale.set(1.05, 1, 0.98);
  batang(B, KROM, [-0.3, 0.42, -0.2], [-0.82, 0.58, -0.22], 0.055);
  duaSisi(B, '8', 0.2, 0.2, [0.12, 0.45, 0.177]);
  lampu(k, B, [0.93, 0.8, 0.07], 0.05); lampu(k, B, [0.93, 0.8, -0.07], 0.05); lampu(k, B, [-1.07, 1.03, 0], 0.035, 0xff2a1f);
};

/* ---------- Kendaraan besar ---------- */
function kabinTruk(k, warna, { x = 0.92, tinggi = 1.62, w = 1.2 } = {}) {
  const B = k.badan, y = tinggi;
  taruh(B, profil([[1.62, 0.34, 0.04], [1.66, 0.85, 0.06], [1.5, y, 0.14], [x, y, 0.08], [x, 0.34, 0.03]], w, 0.06), warna);
  kacaMiring(B, 1.655, 0.98, 1.525, y - 0.12, w - 0.18);
  taruh(B, profil([[1.5, 0.98, 0.04], [1.42, y - 0.14, 0.06], [x + 0.14, y - 0.14, 0.05], [x + 0.14, 0.98, 0.04]], w + 0.02, 0.01), KACA);
  taruh(B, kotak(0.12, 0.2, w + 0.04, 0.04), GELAP, [1.64, 0.36, 0]);
  taruh(B, kotak(0.03, 0.16, w * 0.56, 0.01), GELAP, [1.665, 0.66, 0]);
  for (const s of [1, -1]) { lampu(k, B, [1.675, 0.52, s * w * 0.38], 0.075, 0xfff2cc, 1.4); taruh(B, kotak(0.12, 0.025, 0.03, 0.01), KROM, [x + 0.22, 0.84, s * (w / 2 + 0.01)]); }
  spion(B, 1.48, 1.2, w / 2);
}
function sasis(k, xs, { w = 1.2, r = 0.3, belakang = -1.65, warna } = {}) {
  taruh(k.badan, kotak(1.6 - belakang, 0.14, w * 0.6), GELAP, [(1.6 + belakang) / 2, 0.44, 0]);
  empatRoda(k, xs, w / 2 - 0.1, r, 0.24, { warna: warna ?? BESI, velg: 0.55, jari: 6 });
  for (const s of [1, -1]) lampu(k, k.badan, [belakang - 0.01, 0.5, s * w * 0.38], 0.055, 0xd3201c, 1.3);
}

const pemadam = (k) => {
  const B = k.badan, merah = cat(0xd01818, 0.24);
  kabinTruk(k, merah, { x: 0.72 }); sasis(k, [1.12, -1.0], { warna: PUTIH });
  taruh(B, profil([[0.68, 0.42], [0.68, 1.42, 0.05], [-1.68, 1.42, 0.05], [-1.68, 0.42]], 1.22, 0.04, { x: [-1.0], y: 0.3, r: 0.38 }), merah);
  for (const s of [1, -1]) {
    for (const x of [0.34, -0.22, -1.38]) { taruh(B, kotak(0.46, 0.52, 0.02, 0.02), BESI, [x, 1.02, s * 0.61]); for (let i = 0; i < 6; i++) taruh(B, new THREE.BoxGeometry(0.42, 0.008, 0.012), GELAP, [x, 0.83 + i * 0.075, s * 0.622]); }
    taruh(B, kotak(0.5, 0.52, 0.02, 0.02), merah, [-0.8, 1.02, s * 0.615]);
    for (let i = 0; i < 3; i++) taruh(B, new THREE.TorusGeometry(0.17 - i * 0.05, 0.024, 8, 28), cat(0xf2e2b4, 0.8), [-0.8, 1.02, s * 0.64]);
    taruh(B, kotak(1.3, 0.09, 0.012, 0.004), cat(0xffd21c, 0.4), [0.02, 0.62, s * 0.614]);
  }
  duaSisi(B, 'PEMADAM', 1.35, 0.17, [-0.5, 1.36, 0.616]);
  sirene(k, B, 1.2, 1.66, 0.9, [0xff2a1f, 0xff2a1f]);
  const meja = grup(B, -1.25, 1.46, 0);
  taruh(meja, tabung(0.26, 0.12), GELAP, [0, 0.03, 0]);
  const tangga = grup(meja, 0, 0.18, 0), ujung = grup(tangga);
  const buat = (g, p, w, y) => { for (const s of [1, -1]) { taruh(g, kotak(p, 0.05, 0.035, 0.01), BESI, [p / 2 - 0.2, y, s * w]); taruh(g, kotak(p, 0.025, 0.025, 0.008), BESI, [p / 2 - 0.2, y + 0.14, s * w]); for (let x = 0; x <= p; x += p / 6) taruh(g, new THREE.BoxGeometry(0.02, 0.14, 0.02), BESI, [x - 0.2, y + 0.07, s * w]); } for (let x = 0.1; x < p; x += 0.16) taruh(g, poros(0.014, w * 2, 8), BESI, [x - 0.2, y, 0]); };
  buat(tangga, 2.35, 0.2, 0); buat(ujung, 2.1, 0.145, 0.05);
  taruh(ujung, tabung(0.045, 0.24, 0.03).rotateZ(-PI / 2), merah, [1.98, 0.16, 0]);
  const air = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshStandardMaterial({ color: 0xaee3ff, roughness: 0.1, emissive: 0x3388bb, emissiveIntensity: 0.4 }), 90);
  air.frustumCulled = false; ujung.add(air); air.position.set(2.1, 0.16, 0);
  Object.assign(k.b, { meja, tangga, ujung, air });
};
const M = new THREE.Matrix4();
const gerakPemadam = gerak({ lebih(b, t, a) {
  b.meja.rotation.y = -a * 0.25;
  b.tangga.rotation.z = a * 0.24; b.ujung.position.x = a * 0.15;
  const kuat = THREE.MathUtils.smoothstep(a, 0.7, 0.98);
  for (let i = 0; i < 90; i++) {
    const u = (i / 90 + t * 0.9) % 1, s = kuat * (0.6 + u), y = u * 0.5 - u * u * 2.3;
    M.makeScale(s, s, s).setPosition(u * 1.7, y + sin(i * 7.1) * 0.12 * u, cos(i * 5.3) * 0.14 * u);
    b.air.setMatrixAt(i, M);
  }
  b.air.instanceMatrix.needsUpdate = true;
} });

const ambulans = (k) => {
  const B = k.badan, merah = cat(0xe0261f, 0.3), biru = '#1d55c9';
  taruh(B, profil([[1.55, 0.28], [1.6, 0.6, 0.08], [1.5, 0.82, 0.1], [1.05, 0.98, 0.08], [0.62, 1.55, 0.14], [0.4, 1.72, 0.1], [-1.5, 1.74, 0.12], [-1.56, 0.6, 0.06], [-1.54, 0.28]], 1.24, 0.08, { x: [-0.98, 0.98], y: 0.3, r: 0.36 }), PUTIH);
  taruh(B, kotak(2.4, 0.2, 0.95), GELAP, [0, 0.36, 0]);
  kacaMiring(B, 1.06, 0.995, 0.66, 1.515, 1.02);
  taruh(B, profil([[0.92, 1.0, 0.04], [0.58, 1.46, 0.06], [0.24, 1.46, 0.04], [0.24, 1.0, 0.04]], 1.25, 0.01), KACA);
  taruh(B, kotak(0.55, 0.32, 1.25, 0.03), KACA, [-0.12, 1.3, 0]);
  for (const s of [1, -1]) { taruh(B, kotak(2.96, 0.13, 0.014, 0.005), merah, [-0.02, 0.8, s * 0.617]); for (const x of [0.2, -0.46]) taruh(B, new THREE.BoxGeometry(0.01, 1.06, 0.01), GELAP, [x, 1.0, s * 0.618]); }
  const bintang = (x) => { x.translate(64, 64); for (let i = 0; i < 3; i++) { x.fillRect(-14, -58, 28, 116); x.rotate(PI / 3); } };
  duaSisi(B, '', 0.42, 0.42, [-1.05, 1.36, 0.622], { warna: biru, gambar: bintang });
  duaSisi(B, 'AMBULANS', 0.92, 0.19, [-0.98, 1.0, 0.622], { warna: '#c9170f' });
  taruh(B, kotak(0.05, 0.13, 0.62), GELAP, [1.585, 0.52, 0]); taruh(B, kotak(0.12, 0.14, 1.22, 0.04), GELAP, [1.56, 0.32, 0]);
  lampuDepanBelakang(k, 1.555, 0.68, 0.46, -1.56, 0.72, 0.085);
  sirene(k, B, 0.42, 1.76, 0.95); sirene(k, B, -1.36, 1.76, 0.7);
  spion(B, 0.86, 1.08, 0.58);
  empatRoda(k, [0.98, -0.98], 0.5, 0.3, 0.22, { warna: KROM, jari: 6 });
};

const bus = (k) => {
  const B = k.badan, hijau = cat(0x0f9d8f, 0.25), jingga = cat(0xff9320, 0.3);
  taruh(B, profil([[1.88, 0.26], [1.93, 0.7, 0.08], [1.8, 1.72, 0.2], [-1.8, 1.74, 0.16], [-1.86, 0.26]], 1.2, 0.08, { x: [-1.08, 1.2], y: 0.29, r: 0.35 }), hijau);
  taruh(B, kotak(3.1, 0.2, 0.92), GELAP, [0, 0.36, 0]);
  taruh(B, profil([[1.72, 0.92, 0.05], [1.66, 1.5, 0.08], [-1.72, 1.52, 0.08], [-1.74, 0.92, 0.05]], 1.215, 0.01), KACA);
  for (const s of [1, -1]) {
    for (let i = 0; i < 6; i++) taruh(B, new THREE.BoxGeometry(0.035, 0.58, 0.01), hijau, [1.02 - i * 0.5, 1.21, s * 0.61]);
    taruh(B, profil([[1.8, 0.62], [1.84, 0.74], [-0.2, 0.84], [-1.78, 0.86], [-1.8, 0.5], [-0.7, 0.72]], 0.014, 0.003), jingga, [0, 0, s * 0.605]);
  }
  kacaMiring(B, 1.915, 0.8, 1.83, 1.46, 1.02);
  tulisan(B, 'PARIWISATA', 0.86, 0.15, [1.853, 1.56, 0], { warna: '#ffd34d', latar: '#101417', roty: PI / 2 });
  taruh(B, kotak(0.7, 0.12, 0.8), PUTIH, [-0.4, 1.78, 0]); taruh(B, kotak(0.1, 0.14, 1.2, 0.04), GELAP, [1.89, 0.32, 0]);
  for (const s of [1, -1]) { batang(B, GELAP, [1.8, 1.62, s * 0.5], [2.02, 1.42, s * 0.56], 0.018); taruh(B, kotak(0.05, 0.22, 0.1, 0.02), GELAP, [2.03, 1.32, s * 0.57]); }
  lampuDepanBelakang(k, 1.925, 0.56, 0.44, -1.86, 0.62, 0.085);
  empatRoda(k, [1.2, -1.08], 0.48, 0.29, 0.22, { warna: KROM, jari: 6 });
};

const jungkit = (k) => {
  const B = k.badan;
  kabinTruk(k, KUNING); sasis(k, [1.2, -0.55, -1.2], { warna: KUNING });
  const bak = grup(B, -1.62, 0.6, 0);
  const G = cat(0x3d4650, 0.5, 0.3);
  taruh(bak, kotak(2.4, 0.08, 1.24, 0.02), G, [1.2, 0, 0]);
  for (const s of [1, -1]) { taruh(bak, profil([[0, 0], [2.4, 0], [2.4, 0.82, 0.04], [0.1, 0.7, 0.04]], 0.06, 0.012), KUNING, [0, 0, s * 0.6]); for (let i = 0; i < 5; i++) taruh(bak, kotak(0.07, 0.66, 0.05, 0.015), KUNING, [0.3 + i * 0.46, 0.36, s * 0.645]); }
  taruh(bak, kotak(0.07, 0.9, 1.24, 0.02), KUNING, [2.38, 0.42, 0]); taruh(bak, kotak(0.55, 0.05, 1.24, 0.02), KUNING, [2.62, 0.86, 0]);
  const pintu = grup(bak, 0.08, 0.68, 0); taruh(pintu, kotak(0.05, 0.66, 1.14, 0.015), KUNING, [-0.03, -0.33, 0]);
  const tanah = cat(0x7a4f2c, 1), isi = grup(bak, 1.2, 0.4, 0);
  for (let i = 0; i < 26; i++) taruh(isi, new THREE.IcosahedronGeometry(0.2 + (i % 4) * 0.05, 1), tanah, [((i * 0.37) % 1) * 1.9 - 0.95, 0.1 + 0.24 * sin((((i * 0.37) % 1)) * PI) + (i % 3) * 0.04, ((i * 0.61) % 1) * 0.7 - 0.35], [i, i * 2, 0]);
  Object.assign(k.b, { bak, pintu, isi });
};

const molen = (k) => {
  const B = k.badan, biru = cat(0x1f6fd0, 0.28);
  kabinTruk(k, PUTIH, { tinggi: 1.5 }); sasis(k, [1.2, -0.6, -1.22], { warna: PUTIH });
  taruh(B, kotak(0.3, 0.7, 0.9), biru, [0.66, 0.84, 0]); taruh(B, kotak(0.3, 0.62, 0.8), biru, [-1.2, 0.8, 0]);
  const miring = grup(B, -0.3, 1.24, 0); miring.rotation.z = -0.22;
  const tong = grup(miring);
  const pr = [[0.02, 0.92], [0.24, 0.92], [0.34, 0.86], [0.6, 0.36], [0.63, 0.1], [0.6, -0.16], [0.3, -0.98], [0.3, -1.08], [0.24, -1.08], [0.22, -0.98]];
  const R = (x) => { for (let i = 1; i < 7; i++) if (x <= pr[i - 1][1] && x >= pr[i][1]) { const u = (x - pr[i][1]) / (pr[i - 1][1] - pr[i][1] || 1); return pr[i][0] + (pr[i - 1][0] - pr[i][0]) * u; } return 0.3; };
  taruh(tong, toCreasedNormals(new THREE.LatheGeometry(pr.map((p) => new THREE.Vector2(...p)).reverse(), 40).rotateZ(-PI / 2), 0.5), PUTIH).material = cat(0xf4f3ee, 0.4, 0, { side: THREE.DoubleSide });
  for (const f of [0, PI]) {
    const kurva = new THREE.CatmullRomCurve3(Array.from({ length: 46 }, (_, i) => { const x = 0.8 - (i / 45) * 1.72, a = f + (i / 45) * PI * 3.2, r = R(x) + 0.004; return new THREE.Vector3(x, cos(a) * r, sin(a) * r); }));
    taruh(tong, new THREE.TubeGeometry(kurva, 120, 0.045, 8), cat(0xe8452a, 0.4));
  }
  taruh(B, profil([[-1.45, 1.86], [-1.62, 1.86], [-1.78, 1.3], [-1.55, 1.3]], 0.5, 0.03), biru); // corong
  taruh(B, kotak(0.62, 0.05, 0.26, 0.02), BESI, [-1.86, 0.98, 0], [0, 0, 0.75]);
  for (const s of [1, -1]) batang(B, biru, [-1.3, 1.06, s * 0.36], [-1.6, 1.62, s * 0.2], 0.03);
  k.b.tong = tong;
};

const traktor = (k) => {
  const B = k.badan, hijau = cat(0x2c8a2f, 0.3), kuning = cat(0xffcb1f, 0.35);
  taruh(B, profil([[1.36, 0.6, 0.05], [1.4, 1.06, 0.1], [1.2, 1.2, 0.12], [0.1, 1.28, 0.05], [0.1, 0.6, 0.03]], 0.62, 0.08), hijau);
  taruh(B, kotak(1.9, 0.26, 0.42), GELAP, [0.3, 0.56, 0]);
  taruh(B, kotak(0.03, 0.36, 0.42, 0.01), GELAP, [1.395, 0.86, 0]);
  for (const s of [1, -1]) {
    taruh(B, kotak(0.9, 0.05, 0.012, 0.004), kuning, [0.72, 1.08, s * 0.312]);
    for (let i = 0; i < 5; i++) taruh(B, new THREE.BoxGeometry(0.03, 0.22, 0.01), GELAP, [0.5 + i * 0.1, 0.88, s * 0.312]);
    lampu(k, B, [1.36, 1.02, s * 0.2], 0.07);
    const sp = taruh(B, new THREE.CylinderGeometry(0.76, 0.76, 0.36, 32, 1, true, PI * 0.52, PI * 0.9).rotateX(PI / 2), cat(0x2c8a2f, 0.3, 0, { side: THREE.DoubleSide }), [-0.72, 0.68, s * 0.62]); sp.rotation.z = PI * 0.02;
    for (const [x1, x2] of [[0.08, -0.06], [-0.98, -0.92]]) batang(B, GELAP, [x1, 1.26, s * 0.42], [x2, 2.0, s * 0.4], 0.028);
    taruh(B, kotak(0.86, 0.6, 0.015, 0.006), cat(0x9fc6d6, 0.05, 0, { transparent: true, opacity: 0.35 }), [-0.5, 1.64, s * 0.41]).castShadow = false;
    lampu(k, B, [0.05, 2.0, s * 0.3], 0.045);
  }
  taruh(B, kotak(1.24, 0.1, 1.02, 0.05), hijau, [-0.48, 2.06, 0]);
  taruh(B, kotak(1.0, 0.5, 0.86, 0.06), hijau, [-0.48, 1.02, 0]);
  taruh(B, kotak(0.4, 0.12, 0.4), GELAP, [-0.62, 1.34, 0]); taruh(B, kotak(0.1, 0.44, 0.4), GELAP, [-0.84, 1.54, 0]);
  batang(B, GELAP, [0.06, 1.26, 0], [-0.12, 1.5, 0], 0.02); taruh(B, new THREE.TorusGeometry(0.16, 0.02, 8, 28).rotateY(PI / 2), GELAP, [-0.14, 1.52, 0], [0, 0, 0.6]);
  batang(B, GELAP, [0.86, 1.2, 0.16], [0.86, 1.72, 0.16], 0.035);
  const o = { warna: kuning, velg: 0.55, jari: 6, kembang: 18 };
  for (const s of [1, -1]) { roda(k, -0.72, s * 0.62, 0.68, 0.34, o); roda(k, 0.98, s * 0.5, 0.4, 0.24, { ...o, kembang: 14 }); }
  k.b.asap = asap(B, 0.86, 1.8, 0.16);
};

function asap(induk, x, y, z) {
  return Array.from({ length: 7 }, (_, i) => {
    const m = taruh(induk, new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: 0x8d9196, transparent: true, opacity: 0, depthWrite: false, roughness: 1 }), [x, y, z]);
    m.castShadow = false; m.userData = { f: i / 7, x, y };
    return m;
  });
}
const kepul = (b, t, a) => b.asap?.forEach((m) => {
  const u = (m.userData.f + t * 0.55) % 1;
  m.position.set(m.userData.x - u * 0.35, m.userData.y + u * 0.75, m.position.z); m.scale.setScalar(0.04 + u * 0.12); m.material.opacity = a * 0.5 * (1 - u);
});

const ekskavator = (k) => {
  for (const s of [1, -1]) rantai(k, s * 0.5, 1.3, 0.24, 0.32);
  taruh(k.badanBawah, kotak(0.9, 0.24, 0.8), GELAP, [0, 0.36, 0]); taruh(k.badanBawah, tabung(0.34, 0.14), GELAP, [0, 0.52, 0]);
  const R = grup(k.badan, 0, 0.6, 0);
  taruh(R, kotak(1.5, 0.12, 1.16), GELAP, [-0.2, 0.03, 0]);
  taruh(R, profil([[-0.1, 0.06], [-0.1, 0.62, 0.08], [-0.85, 0.66, 0.14], [-1.02, 0.5, 0.14], [-1.0, 0.06, 0.08]], 1.14, 0.07), KUNING);
  taruh(R, profil([[0.52, 0.08, 0.04], [0.52, 0.62, 0.06], [0.34, 1.12, 0.1], [-0.2, 1.12, 0.08], [-0.2, 0.08, 0.02]], 0.52, 0.05), KUNING, [0, 0, 0.32]);
  taruh(R, profil([[0.46, 0.5, 0.04], [0.31, 1.04, 0.05], [-0.12, 1.04, 0.04], [-0.12, 0.5, 0.04]], 0.535, 0.01), KACA, [0, 0, 0.32]); kacaMiring(R, 0.53, 0.5, 0.385, 1.05, 0.42).position.z = 0.32;
  for (let i = 0; i < 4; i++) taruh(R, new THREE.BoxGeometry(0.3, 0.02, 0.01), GELAP, [-0.6, 0.26 + i * 0.07, -0.572]);
  batang(R, GELAP, [-0.72, 0.6, -0.3], [-0.72, 0.86, -0.3], 0.035);
  lampu(k, R, [0.4, 1.12, 0.45], 0.05); lampu(k, R, [0.4, 1.12, 0.2], 0.05);
  const lengan1 = grup(R, 0.36, 0.24, -0.14);
  taruh(lengan1, profil([[-0.1, -0.08, 0.05], [0.62, 0.62, 0.2], [1.42, 0.5, 0.06], [1.42, 0.36, 0.05], [0.72, 0.36, 0.2], [0.12, -0.1, 0.05]].reverse(), 0.2, 0.03), KUNING);
  batang(lengan1, KROM, [0.25, -0.04, 0], [0.7, 0.4, 0], 0.035); batang(lengan1, KROM, [0.58, 0.52, 0], [1.22, 0.62, 0], 0.035);
  const lengan2 = grup(lengan1, 1.38, 0.43, 0);
  taruh(lengan2, profil([[-0.16, 0.2, 0.05], [0.12, 0.12, 0.05], [0.09, -0.9, 0.04], [-0.05, -0.9, 0.04], [-0.1, -0.1, 0.05]].reverse(), 0.16, 0.025), KUNING);
  taruh(lengan2, poros(0.07, 0.24), GELAP);
  const ember = grup(lengan2, 0.02, -0.86, 0);
  taruh(ember, profil([[0.1, 0.06, 0.04], [0.16, -0.2, 0.12], [-0.02, -0.42, 0.14], [-0.34, -0.38, 0.02], [-0.3, -0.33, 0.02], [-0.08, -0.32, 0.1], [0.04, -0.16, 0.08], [-0.08, 0.05, 0.03]].reverse(), 0.44, 0.02), GELAP);
  for (const s of [1, -1]) taruh(ember, profil([[0.1, 0.05, 0.03], [0.14, -0.2, 0.1], [-0.02, -0.4, 0.1], [-0.33, -0.36], [-0.08, 0.04]].reverse(), 0.03, 0.005), GELAP, [0, 0, s * 0.21]);
  for (let i = -2; i < 3; i++) taruh(ember, new THREE.ConeGeometry(0.03, 0.13, 6).rotateZ(PI / 2), KROM, [-0.38, -0.36, i * 0.095]);
  Object.assign(k.b, { menara: R, lengan1, lengan2, ember });
};

const buldoser = (k) => {
  for (const s of [1, -1]) rantai(k, s * 0.52, 1.35, 0.3, 0.32);
  const B = k.badan;
  taruh(B, kotak(1.7, 0.4, 0.74), GELAP, [0, 0.5, 0]);
  taruh(B, profil([[0.95, 0.5, 0.04], [0.98, 1.04, 0.08], [0.1, 1.16, 0.04], [0.1, 0.5]].reverse(), 0.66, 0.05), KUNING);
  for (let i = 0; i < 5; i++) taruh(B, new THREE.BoxGeometry(0.012, 0.03, 0.5), GELAP, [0.985, 0.62 + i * 0.08, 0]);
  for (const s of [1, -1]) { for (let i = 0; i < 4; i++) taruh(B, new THREE.BoxGeometry(0.09, 0.24, 0.01), GELAP, [0.3 + i * 0.14, 0.84, s * 0.332]); lampu(k, B, [0.99, 0.98, s * 0.22], 0.055); lampu(k, B, [0.1, 1.86, s * 0.3], 0.05); }
  taruh(B, kotak(0.95, 0.5, 0.92, 0.05), KUNING, [-0.42, 0.88, 0]);
  taruh(B, profil([[0.08, 1.1], [0.02, 1.78, 0.05], [-0.74, 1.78, 0.05], [-0.78, 1.1]], 0.8, 0.04), KACA);
  for (const s of [1, -1]) for (const x of [[0.1, 0.03], [-0.36, -0.36], [-0.8, -0.75]]) batang(B, KUNING, [x[0], 1.1, s * 0.4], [x[1], 1.78, s * 0.4], 0.028);
  taruh(B, kotak(1.04, 0.09, 0.96, 0.04), KUNING, [-0.36, 1.84, 0]);
  batang(B, GELAP, [0.62, 1.05, 0.14], [0.62, 1.5, 0.14], 0.04);
  k.b.asap = asap(B, 0.62, 1.58, 0.14);
  const pisau = grup(B, 0, 0.42, 0);
  for (const s of [1, -1]) { taruh(pisau, kotak(1.4, 0.13, 0.09, 0.02), KUNING, [0.66, -0.06, s * 0.74]); batang(pisau, KROM, [0.7, 0.42, s * 0.3], [1.24, 0.12, s * 0.3], 0.035); }
  taruh(pisau, profil([[1.52, -0.36], [1.34, -0.1, 0.12], [1.34, 0.2, 0.12], [1.5, 0.5, 0.02], [1.42, 0.5, 0.02], [1.24, 0.2, 0.1], [1.24, -0.12, 0.1], [1.42, -0.36]], 1.72, 0.012), KUNING);
  taruh(pisau, kotak(0.05, 0.1, 1.74, 0.01), KROM, [1.49, -0.33, 0], [0, 0, -0.5]);
  const garu = grup(B, -0.95, 0.5, 0);
  taruh(garu, kotak(0.3, 0.14, 0.7, 0.03), GELAP, [-0.1, 0, 0]); for (const z of [-0.25, 0, 0.25]) taruh(garu, new THREE.ConeGeometry(0.06, 0.46, 6).rotateX(PI), GELAP, [-0.22, -0.2, z]);
  k.b.pisau = pisau;
};

/* ---------- Daftar kendaraan ---------- */
export const KENDARAAN = [
  kendaraan({ id: 'ekskavator', nama: 'Ekskavator', suara: 'mesin', tempat: 'proyek', skala: 0.92, lamaAksi: 4.2,
    petunjuk: 'Lenganku panjang. Aku menggali tanah dengan ember besi.',
    fakta: 'Badan ekskavator bisa berputar penuh tanpa memindahkan rodanya.',
    gerak: gerak({ lebih(b, t, a) {
      const w = t * 2.4;
      b.menara.rotation.y = sin(t * 0.5) * 0.06 * (1 - a) + a * sin(w * 0.5) * 0.28;
      b.lengan1.rotation.z = 0.02 + a * (0.14 + 0.16 * sin(w));
      b.lengan2.rotation.z = -0.1 + a * (0.1 + 0.42 * sin(w + 1.3));
      b.ember.rotation.z = -0.15 + a * 0.6 * sin(w + 2.4);
    } }) }, ekskavator),
  kendaraan({ id: 'buldoser', nama: 'Buldoser', suara: 'mesin', tempat: 'proyek', skala: 1.02,
    petunjuk: 'Aku mendorong tanah dengan pisau besar di depanku.',
    fakta: 'Buldoser memakai rantai besi supaya tidak terperosok di tanah lembek.',
    gerak: gerak({ maju: 0.9, dorong: 0.3, getar: 0.008, lebih(b, t, a) { b.pisau.rotation.z = 0.05 + a * (0.12 + 0.14 * sin(t * 2.6)); kepul(b, t, a); } }) }, buldoser),
  kendaraan({ id: 'jungkit', nama: 'Truk Jungkit', suara: 'mundur', tempat: 'proyek', skala: 0.98, lamaAksi: 3.8,
    petunjuk: 'Bakku bisa terangkat untuk menumpahkan tanah dan pasir.',
    fakta: 'Truk jungkit terbesar di dunia bisa mengangkut lebih dari 400 ton.',
    gerak: gerak({ lebih(b, t, a, dt) { b.naik = THREE.MathUtils.damp(b.naik ?? 0, a, 1.7, dt); b.bak.rotation.z = b.naik * 0.62; b.pintu.rotation.z = -b.naik * 1.15; b.isi.position.x = 1.2 - b.naik * 0.12; } }) }, jungkit),
  kendaraan({ id: 'molen', nama: 'Truk Molen', suara: 'mesin', tempat: 'proyek', skala: 0.98,
    petunjuk: 'Tabung besar di punggungku berputar mengaduk semen.',
    fakta: 'Tabung truk molen terus berputar supaya semennya tidak mengeras.',
    gerak: gerak({ lebih(b, t, a, dt) { b.tong.rotation.x += dt * (0.5 + a * 2.6); } }) }, molen),
  kendaraan({ id: 'traktor', nama: 'Traktor', suara: 'mesin', tempat: 'hutan', skala: 1.04,
    petunjuk: 'Roda belakangku besar sekali. Aku membantu petani di sawah.',
    fakta: 'Roda besar membuat traktor tidak mudah terjebak di lumpur.',
    gerak: gerak({ maju: 1.6, dorong: 0.35, getar: 0.009, lebih: kepul }) }, traktor),
  kendaraan({ id: 'pemadam', nama: 'Mobil Pemadam', suara: 'sirenePemadam', tempat: 'kota', skala: 0.98, lamaAksi: 3.8,
    petunjuk: 'Aku membawa tangga dan air untuk memadamkan api.',
    fakta: 'Di Indonesia, nomor telepon pemadam kebakaran adalah 113.',
    gerak: gerakPemadam }, pemadam),
  kendaraan({ id: 'ambulans', nama: 'Ambulans', suara: 'sireneAmbulans', tempat: 'kota', skala: 1.04,
    petunjuk: 'Aku mengantar orang sakit ke rumah sakit dengan cepat.',
    fakta: 'Mobil lain harus memberi jalan saat sirene ambulans berbunyi.',
    gerak: gerak({ maju: 3, dorong: 0.35 }) }, ambulans),
  kendaraan({ id: 'polisi', nama: 'Mobil Polisi', suara: 'sirenePolisi', tempat: 'kota', skala: 1.1,
    petunjuk: 'Aku berpatroli menjaga keamanan kota.',
    fakta: 'Lampu sirene polisi berkedip supaya terlihat dari jauh.',
    gerak: gerak({ maju: 4, dorong: 0.45 }) }, polisi),
  kendaraan({ id: 'bus', nama: 'Bus', suara: 'telolet', tempat: 'kota', skala: 0.94,
    petunjuk: 'Aku panjang dan bisa membawa banyak penumpang.',
    fakta: 'Satu bus bisa membawa penumpang sebanyak belasan mobil.',
    gerak: gerak({ maju: 2.2, dorong: 0.3, lebih(b, t, a) { b.badan.rotation.x = sin(t * 7) * 0.025 * a; } }) }, bus),
  kendaraan({ id: 'balap', nama: 'Mobil Balap', suara: 'balap', tempat: 'sirkuit', skala: 0.95,
    petunjuk: 'Aku rendah dan sangat cepat. Rodaku tidak tertutup.',
    fakta: 'Mobil balap formula bisa melaju lebih dari 300 kilometer per jam.',
    gerak: gerak({ maju: 9, dorong: 0.3, getar: 0.004 }) }, balap),
  kendaraan({ id: 'reli', nama: 'Mobil Reli', suara: 'balap', tempat: 'hutan', skala: 1.1,
    petunjuk: 'Aku balapan di jalan tanah dan berlumpur.',
    fakta: 'Di mobil reli ada dua orang: pengemudi dan pembaca peta jalan.',
    gerak: gerak({ maju: 7, dorong: 0.35, lebih(b, t, a) {
      const l = abs(sin(t * 3.2));
      b.semua.position.y = a * l * 0.14; b.semua.rotation.set(0, a * sin(t * 3.2) * 0.2, a * cos(t * 3.2) * 0.05);
      b.debu.forEach((m) => { const u = (m.userData.f + t * 1.1) % 1; m.position.set(-1.2 - u * 1.3, 0.1 + u * 0.45, m.userData.z * (1 + u * 0.6)); m.scale.setScalar(0.07 + u * 0.24); m.material.opacity = a * 0.55 * (1 - u); });
    } }) }, reli),
  kendaraan({ id: 'motor', nama: 'Motor Balap', suara: 'motor', tempat: 'sirkuit', skala: 1.5,
    petunjuk: 'Rodaku hanya dua, tetapi aku sangat kencang.',
    fakta: 'Pembalap motor memiringkan badannya sampai hampir menyentuh aspal saat menikung.',
    gerak: gerak({ maju: 7, dorong: 0.2, getar: 0.003, lebih(b, t, a) {
      const n = a * (0.4 + 0.05 * sin(t * 6)), px = -0.72, py = 0.33; // berdiri di roda belakang
      b.badan.rotation.z = n; b.badan.position.set(px - (px * cos(n) - py * sin(n)), py - (px * sin(n) + py * cos(n)), 0);
    } }) }, motor),
];
