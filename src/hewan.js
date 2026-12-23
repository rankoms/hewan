// Data semua hewan: tulang, bentuk, gerak, petunjuk, dan fakta. Semua hewan menghadap +x.
import * as THREE from 'three';

const { sin, cos, PI } = Math;
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.4, ...o });
const GADING = std(0xfff4dc), HITAM = std(0x0b0a0a, { roughness: 0.18 }), KILAU = new THREE.MeshBasicMaterial({ color: 0xffffff });
const KUKU = std(0x1c1713), LIDAH = std(0xc9485b, { roughness: 0.35 });
const bola = new THREE.SphereGeometry(1, 20, 14), kerucut = new THREE.ConeGeometry(1, 1, 9).translate(0, 0.5, 0);
const Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);

function runcing(p, arah, r, bahan = GADING, pipih = 1) {
  const g = new THREE.Group(), m = new THREE.Mesh(kerucut, bahan);
  m.scale.set(r, p, r * pipih);
  g.add(m);
  g.quaternion.setFromUnitVectors(Y, new THREE.Vector3(...arah).normalize());
  return g;
}

function pasangMata({ kulitDi, tempel, h }, { dari, arah, r, warna, kelopak, celah = 0.4 }) {
  for (const s of [1, -1]) {
    const d = new THREE.Vector3(arah[0], arah[1], arah[2] * s).normalize();
    const p = kulitDi([dari[0], dari[1], (dari[2] ?? 0) * s], d.toArray());
    const g = new THREE.Group();
    const iris = new THREE.Mesh(bola, std(warna, { roughness: 0.15, emissive: warna, emissiveIntensity: 0.9 }));
    iris.scale.setScalar(r);
    const pupil = new THREE.Mesh(bola, HITAM);
    pupil.scale.set(r * celah, r * 0.72, r * 0.35);
    pupil.position.z = r * 0.74;
    const kilau = new THREE.Mesh(bola, KILAU);
    kilau.scale.setScalar(r * 0.17);
    kilau.position.set(r * 0.28, r * 0.36, r * 0.94);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.16, 18, 10, 0, PI * 2, 0, PI * 0.36), std(kelopak, { roughness: 0.8 }));
    lid.rotation.set(0.5, 0, s * 0.3);
    g.add(iris, pupil, kilau, lid);
    g.quaternion.setFromUnitVectors(Z, d);
    g.position.set(0, 0, 0);
    tempel('kepala', g, [p[0] - d.x * r * 0.35, p[1] - d.y * r * 0.35, p[2] - d.z * r * 0.35]);
    h.mata.push(iris.material);
  }
}

/* ---------- Hewan berkaki empat ---------- */
function kakiEmpat(o) {
  const { hx = 1.12, hy = 1.5, kr = 0.31, ms = 0.24, mr = 0.17, kaki = 1, dada = 0.39, pinggul = 0.33, perutR = 0.32, moncong, telinga, ekor } = o;
  const mx = hx + 0.14, my = hy - 0.05;
  const L = (v) => v * kaki;
  const prims = [
    { t: 'akar', a: [-0.62, 1.08, 0], b: [0.05, 1.07, 0], r: pinggul, r2: perutR, bl: 1 },
    { t: 'dada', a: [0.05, 1.07, 0], b: [0.55, 1.1, 0], r: perutR, r2: dada, bl: 1 },
    { t: 'leher', a: [0.62, 1.2, 0], b: [hx - 0.08, hy - 0.04, 0], r: dada * 0.8, r2: kr * 0.82, k: 0.16, bl: 1 },
    { t: 'kepala', c: [hx, hy, 0], e: [kr, kr * 0.92, kr * 0.98] },
    { t: 'fu$', a: [0.56, 1.02, 0.22], b: [0.52, 0.55, 0.25], r: L(0.18), r2: L(0.115), k: 0.13 },
    { t: 'fl$', a: [0.52, 0.55, 0.25], b: [0.56, 0.14, 0.25], r: L(0.115), r2: L(0.092), k: 0.05, w: o.kakiBawah },
    { t: 'fl$', c: [0.64, 0.085, 0.25], e: [L(0.17), 0.09, L(0.125)], k: 0.06, w: o.telapak },
    { t: 'bu$', a: [-0.62, 1.0, 0.2], b: [-0.48, 0.62, 0.25], r: L(0.24), r2: L(0.14), k: 0.13 },
    { t: 'bl$', a: [-0.48, 0.62, 0.25], b: [-0.74, 0.36, 0.25], r: L(0.13), r2: L(0.085), k: 0.05, w: o.kakiBawah },
    { t: 'bl$', a: [-0.74, 0.36, 0.25], b: [-0.68, 0.12, 0.25], r: L(0.085), r2: L(0.085), k: 0.05, w: o.kakiBawah },
    { t: 'bl$', c: [-0.6, 0.085, 0.25], e: [L(0.17), 0.09, L(0.12)], k: 0.06, w: o.telapak },
    { t: 'kepala', a: [mx, my, 0], b: [mx + ms, my - 0.05, 0], r: mr * 1.1, r2: mr * 0.82, k: 0.1, w: moncong, dalam: -1 },
    ...(o.pipi ? [{ t: 'kepala', c: [hx + 0.05, hy - 0.13, kr * 0.62], e: [0.15, 0.15, 0.12], m: 1, k: 0.08, w: o.pipi }] : []),
    { t: 'kepala', c: [mx + ms + mr * 0.62, my + 0.045, 0], e: [0.055, 0.05, 0.075], k: 0.02, w: o.hidung ?? 0x1a1212, taj: 0.008 },
    ...telinga(hx, hy, kr),
    ...ekor,
    ...(o.lebih?.(hx, hy) ?? []),
    { t: 'rahang', a: [hx + 0.1, hy - 0.24, 0], b: [mx + ms * 0.86, my - 0.42, 0], r: mr * 0.72, r2: mr * 0.52, k: 0.03, w: o.dagu ?? moncong, dalam: 1 },
  ];
  return {
    warna: o.warna, perut: o.perut, pola: o.pola, skala: o.skala, prims, gerak: gerakKaki, naik: o.naik,
    tulang: [
      ['akar', null, [0, 1.05, 0]], ['dada', 'akar', [0.1, 1.1, 0]], ['leher', 'dada', [0.62, 1.22, 0]],
      ['kepala', 'leher', [hx - 0.1, hy - 0.06, 0]], ['rahang', 'kepala', [hx + 0.06, hy - 0.2, 0]],
      ['fu$', 'dada', [0.56, 0.98, 0.22]], ['fl$', 'fu$', [0.52, 0.55, 0.25]],
      ['bu$', 'akar', [-0.62, 1.0, 0.2]], ['bl$', 'bu$', [-0.48, 0.62, 0.25]],
      ['e1', 'akar', [-0.88, 1.15, 0]], ['e2', 'e1', [-1.2, 0.95, 0]], ['e3', 'e2', [-1.45, 0.8, 0]],
    ],
    tambahan(b) {
      const { kulitDi, tempel } = b;
      pasangMata(b, { dari: [hx, hy + 0.05], arah: o.arahMata ?? [0.8, 0.22, 0.5], r: o.rMata ?? 0.062, warna: o.mata, kelopak: o.kelopak ?? o.warna, celah: o.celah });
      for (const s of [1, -1]) {
        const x = mx + ms * 0.92;
        tempel('kepala', runcing(0.15, [0, -1, 0], 0.03), kulitDi([x, my - 0.05, s * mr * 0.5], [0, -1, 0]).map((v, i) => (i === 1 ? v + 0.03 : v)));
        tempel('rahang', runcing(0.1, [0.1, 1, 0], 0.024), kulitDi([mx + ms * 0.8, my - 0.41, s * mr * 0.26], [0, 1, 0]).map((v, i) => (i === 1 ? v - 0.02 : v)));
        for (let i = 0; i < 3; i++)
          tempel('kepala', runcing(0.05, [0, -1, 0], 0.017), kulitDi([x + 0.045, my - 0.05, (i - 1) * 0.04], [0, -1, 0]).map((v, j) => (j === 1 ? v + 0.012 : v)));
        for (const [t, x0] of [['fl', 0.78], ['bl', -0.46]])
          for (let i = -1; i < 2; i++) tempel(t + (s > 0 ? 'L' : 'R'), runcing(0.085, [1, -0.45, 0], 0.02, KUKU), [x0 + (kaki - 1) * 0.12, 0.075, s * 0.25 + i * 0.06 * kaki]);
        if (o.kumis) for (let i = 0; i < 3; i++) {
          const k = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.004, 0.34, 4).translate(0, 0.17, 0), KILAU);
          const g = new THREE.Group(); g.add(k);
          g.quaternion.setFromUnitVectors(Y, new THREE.Vector3(-0.15, 0.22 - i * 0.2, s).normalize());
          tempel('kepala', g, [mx + ms * 0.75, my - 0.04 - i * 0.03, s * mr * 0.72]);
        }
      }
      const ld = new THREE.Mesh(bola, LIDAH);
      ld.scale.set(ms * 0.62, 0.022, mr * 0.36);
      ld.rotation.z = -0.62;
      tempel('rahang', ld, [mx + ms * 0.4, my - 0.24, 0]);
    },
  };
}

function gerakKaki(b, t, a, def) {
  const n = sin(t * 2.1);
  b.akar.position.y = b.akar.userData.y0 + n * 0.008;
  b.akar.rotation.z = a * (def.naik ?? 0.12);
  b.dada.rotation.z = n * 0.012 + a * 0.06;
  b.leher.rotation.z = sin(t * 0.9) * 0.05 + a * 0.02;
  b.leher.rotation.y = sin(t * 0.63) * 0.16 * (1 - a);
  b.kepala.rotation.y = sin(t * 0.63 + 0.4) * 0.2 * (1 - a) + sin(t * 22) * 0.035 * a;
  b.kepala.rotation.z = a * 0.06;
  b.rahang.rotation.z = 0.46 - Math.max(0, sin(t * 0.8) - 0.75) * 0.6 - a * 0.68;
  const angkat = a * (def.naik ?? 0.12);
  for (const s of ['L', 'R']) {
    const f = s === 'L' ? 1 : 0.35;
    b['bu' + s].rotation.z = -angkat;
    b['fu' + s].rotation.z = -angkat + a * 0.75 * f + sin(t * 9) * 0.12 * a * f;
    b['fl' + s].rotation.z = -a * 0.7 * f;
  }
  b.e1.rotation.y = sin(t * 1.5) * 0.3; b.e2.rotation.y = sin(t * 1.5 - 0.7) * 0.4; b.e3.rotation.y = sin(t * 1.5 - 1.4) * 0.5;
  b.e1.rotation.z = -a * 0.35;
}

const telingaBulat = (w, r = 0.105, dlm) => (hx, hy, kr) => [
  { t: 'kepala', c: [hx - 0.06, hy + kr * 0.82, kr * 0.68], e: [0.05, r, r], m: 1, k: 0.05, w },
  { t: 'kepala', c: [hx - 0.02, hy + kr * 0.83, kr * 0.68], e: [0.034, r * 0.62, r * 0.62], m: 1, k: 0.01, w: dlm ?? 0x3a221a, taj: 0.008 },
];
const ekorPanjang = (w, ujung, r = 0.07, bongkol = 0.07) => [
  { t: 'e1', a: [-0.86, 1.15, 0], b: [-1.2, 0.95, 0], r: r * 1.15, r2: r, k: 0.1, w },
  { t: 'e2', a: [-1.2, 0.95, 0], b: [-1.45, 0.8, 0], r, r2: r * 0.9, k: 0.04, w },
  { t: 'e3', a: [-1.45, 0.8, 0], b: [-1.72, 0.92, 0], r: r * 0.9, r2: bongkol, k: 0.04, w: ujung },
];

function surai(hx, hy) {
  const p = [];
  for (const [x, jari, panjang, n, t, w, geser] of [
    [hx - 0.09, 0.3, 0.27, 13, 'kepala', 0xa0561c, 0], [hx - 0.2, 0.33, 0.33, 14, 'leher', 0x6d3512, 0.22], [hx - 0.36, 0.33, 0.36, 13, 'leher', 0x4a230d, 0.1],
  ]) for (let i = 0; i < n; i++) {
    const u = (i / n) * PI * 2 + geser, c = cos(u), s = sin(u), bawah = c < 0 ? 1.18 : 1;
    const y = hy - 0.04 - (hx - x) * 0.35;
    p.push({ t, a: [x, y + c * jari * 0.8, s * jari * 0.8], b: [x - 0.17, y + c * (jari + panjang * 0.72) * bawah, s * (jari + panjang * 0.68)], r: 0.125, r2: 0.035, k: 0.045, w, taj: 0.012 });
  }
  return p;
}

/* ---------- Buaya & komodo ---------- */
function melata(o) {
  const y = o.y, B = o.badan, tl = [[-0.7, y], [-1.25, y - 0.05], [-1.8, y - 0.14], [-2.35, y - 0.2 - (o.turun ?? 0)]];
  const tr = [B * 0.86, B * 0.6, B * 0.36, 0.045];
  const s = [1, o.pipih, 1];
  const S = (p) => p;
  return {
    warna: o.warna, perut: o.perut, pola: o.pola, skala: o.skala, gerak: gerakMelata, tutup: o.tutup,
    tulang: [
      ['akar', null, [0, y, 0]], ['dada', 'akar', [0.25, y, 0]], ['leher', 'dada', [0.65, y, 0]],
      ['kepala', 'leher', o.kepala], ['rahang', 'kepala', o.engsel],
      ['e1', 'akar', [-0.7, y, 0]], ['e2', 'e1', [-1.25, y - 0.05, 0]], ['e3', 'e2', [-1.8, y - 0.14, 0]],
      ['fu$', 'dada', [0.42, y, 0.22]], ['fl$', 'fu$', [0.44, y - 0.08, 0.56]],
      ['bu$', 'akar', [-0.55, y, 0.22]], ['bl$', 'bu$', [-0.45, y - 0.06, 0.58]],
    ],
    prims: [
      { t: 'akar', a: [-0.7, y, 0], b: [0.05, y, 0], r: B * 0.88, r2: B, s, bl: 1 },
      { t: 'dada', a: [0.05, y, 0], b: [0.5, y, 0], r: B, r2: B * 0.84, s, bl: 1 },
      ...[0, 1, 2].map((i) => S({ t: 'e' + (i + 1), a: [...tl[i], 0], b: [...tl[i + 1], 0], r: tr[i], r2: tr[i + 1], k: 0.06, bl: 1 })),
      ...[['f', 0.42, 0.44, 0.5], ['b', -0.55, -0.45, -0.38]].flatMap(([n, x0, x1, x2]) => [
        { t: n + 'u$', a: [x0, y, 0.2], b: [x1, y - 0.06, 0.56], r: 0.13, r2: 0.1, k: 0.1 },
        { t: n + 'l$', a: [x1, y - 0.06, 0.56], b: [x2, 0.08, 0.66], r: 0.1, r2: 0.075, k: 0.04 },
        ...[-1, 0, 1].map((i) => ({ t: n + 'l$', a: [x2, 0.06, 0.66], b: [x2 + 0.19 - Math.abs(i) * 0.03, 0.04, 0.68 + i * 0.1], r: 0.05, r2: 0.03, k: 0.03 })),
      ]),
      ...o.kepalaPrims,
    ],
    tambahan(b) {
      pasangMata(b, o.mataOpsi);
      for (const s2 of ['L', 'R']) for (const [n, x] of [['fl', 0.68], ['bl', -0.2]]) for (let i = -1; i < 2; i++)
        b.tempel(n + s2, runcing(0.09, [1, -0.3, i * 0.3 * (s2 === 'L' ? 1 : -1)], 0.02, KUKU), [x - Math.abs(i) * 0.03, 0.045, (0.68 + i * 0.1) * (s2 === 'L' ? 1 : -1)]);
      o.tambahan(b);
    },
  };
}
function gerakMelata(b, t, a, def) {
  const g = 1 + a * 1.4, w = t * 1.3;
  b.akar.rotation.y = sin(w) * 0.04;
  b.dada.rotation.y = sin(w + 0.8) * 0.05;
  b.leher.rotation.y = sin(t * 0.7) * 0.13 * (1 - a);
  b.leher.rotation.z = sin(t * 1.9) * 0.015 + a * 0.12;
  b.kepala.rotation.z = a * 0.2;
  b.kepala.rotation.y = sin(t * 0.7 + 0.5) * 0.1;
  const gigit = a * (0.65 + 0.35 * sin(t * 11));
  b.rahang.rotation.z = def.tutup - Math.max(0, sin(t * 0.6) - 0.6) * def.tutup - gigit * (def.tutup + 0.22);
  b.e1.rotation.y = sin(w) * 0.16 * g; b.e2.rotation.y = sin(w - 0.8) * 0.24 * g; b.e3.rotation.y = sin(w - 1.6) * 0.32 * g;
  for (const s of ['L', 'R']) b['fu' + s].rotation.y = sin(t * 5 + (s === 'L' ? 0 : PI)) * 0.2 * a;
  if (b.lidah) b.lidah.scale.x = Math.max(0.02, sin(t * 2.2) > 0.1 ? Math.abs(sin(t * 9)) : 0.02);
}

function lidahCabang(b, tulang, p, panjang) {
  const g = new THREE.Group(), bahan = std(0xd8455f, { roughness: 0.3 });
  const batang = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, panjang, 6).rotateZ(-PI / 2).translate(panjang / 2, 0, 0), bahan);
  g.add(batang);
  for (const s of [1, -1]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.14, 6).rotateZ(-PI / 2).translate(0.06, 0, 0), bahan);
    c.position.x = panjang; c.rotation.y = s * 0.45; g.add(c);
  }
  b.tempel(tulang, g, p);
  b.h.tulang.lidah = g;
}

const by = 0.42, buaya = melata({
  y: by, badan: 0.36, pipih: 0.8, warna: 0x55652f, perut: 0xc9bd84, pola: 'sisik', skala: 0.88, tutup: 0.3,
  kepala: [0.8, by + 0.04, 0], engsel: [0.88, by - 0.03, 0],
  kepalaPrims: [
    { t: 'leher', a: [0.5, by, 0], b: [0.85, by + 0.03, 0], r: 0.28, r2: 0.22, s: [1, 0.8, 1], bl: 1 },
    { t: 'kepala', c: [0.95, by + 0.06, 0], e: [0.25, 0.15, 0.22] },
    { t: 'kepala', a: [1.0, by + 0.05, 0], b: [1.72, by + 0.02, 0], r: 0.19, r2: 0.12, s: [1, 0.5, 1], k: 0.07, dalam: -1 },
    { t: 'kepala', c: [1.74, by + 0.07, 0], e: [0.09, 0.055, 0.1], k: 0.05 },
    { t: 'kepala', c: [0.98, by + 0.19, 0.12], e: [0.09, 0.075, 0.065], m: 1, k: 0.05 },
    { t: 'rahang', a: [0.88, by - 0.08, 0], b: [1.68, by - 0.31, 0], r: 0.17, r2: 0.1, s: [1, 0.45, 1], k: 0.03, bl: 1, dalam: 1 },
  ],
  mataOpsi: { dari: [0.99, by + 0.18, 0.11], arah: [0.45, 0.35, 0.8], r: 0.05, warna: 0xf2c230, kelopak: 0x46542a, celah: 0.2 },
  tambahan(b) {
    const duri = std(0x3f4b24, { roughness: 0.75 });
    for (let i = 0; i < 25; i++) {
      const x = 0.6 - i * 0.118, tl = x > 0.25 ? 'dada' : x > -0.7 ? 'akar' : x > -1.25 ? 'e1' : x > -1.8 ? 'e2' : 'e3';
      const yy = x > -0.7 ? by : by - (-0.7 - x) * 0.115;
      for (const z of x > -0.9 ? [-0.2, -0.07, 0.07, 0.2] : x > -1.5 ? [-0.06, 0.06] : [0]) {
        const p = b.kulitDi([x, yy, z], [0, 1, 0]);
        b.tempel(tl, runcing(x > -1.5 ? 0.1 : 0.14, [-0.45, 1, z], 0.055, duri, 0.45), [p[0], p[1] - 0.02, p[2]]);
      }
    }
    for (let i = 0; i < 9; i++) for (const s of [1, -1]) {
      const u = i / 8, x = 1.12 + u * 0.6, pj = [0.07, 0.09, 0.07, 0.11, 0.08, 0.07, 0.1, 0.08, 0.09][i];
      b.tempel('kepala', runcing(pj, [0, -1, s * 0.12], 0.02), [x, by + 0.02 - 0.045 * (1 - u * 0.4), s * (0.165 - u * 0.055)]);
      if (i < 8) b.tempel('rahang', runcing(pj * 0.85, [0, 1, s * 0.1], 0.018), [x + 0.02, by - 0.115 - u * 0.185, s * (0.125 - u * 0.045)]);
    }
  },
});

const ky = 0.55, komodo = melata({
  y: ky, badan: 0.27, pipih: 0.95, warna: 0x6f6350, perut: 0x9d8c69, pola: 'sisikHalus', skala: 0.92, tutup: 0.27, turun: 0.12,
  kepala: [1.05, 0.88, 0], engsel: [1.14, 0.84, 0],
  kepalaPrims: [
    { t: 'leher', a: [0.5, ky + 0.02, 0], b: [1.02, 0.86, 0], r: 0.22, r2: 0.15, k: 0.12, bl: 1 },
    { t: 'kepala', c: [1.16, 0.93, 0], e: [0.22, 0.13, 0.145], k: 0.08 },
    { t: 'kepala', a: [1.22, 0.92, 0], b: [1.55, 0.89, 0], r: 0.12, r2: 0.085, s: [1, 0.72, 1], k: 0.06, dalam: -1 },
    { t: 'kepala', c: [1.17, 1.0, 0.09], e: [0.09, 0.05, 0.05], m: 1, k: 0.05 },
    { t: 'rahang', a: [1.12, 0.8, 0], b: [1.5, 0.67, 0], r: 0.095, r2: 0.06, s: [1, 0.65, 1], k: 0.025, bl: 1, dalam: 1 },
  ],
  mataOpsi: { dari: [1.2, 0.97, 0.06], arah: [0.35, 0.2, 0.85], r: 0.042, warna: 0xe39a2c, kelopak: 0x4d4437, celah: 0.55 },
  tambahan(b) {
    lidahCabang(b, 'rahang', [1.38, 0.775, 0], 0.4);
    for (let i = 0; i < 6; i++) for (const s of [1, -1])
      b.tempel('kepala', runcing(0.045, [-0.2, -1, 0], 0.011), [1.28 + i * 0.05, 0.855, s * (0.088 - i * 0.006)]);
    const lipat = std(0x4d4437, { roughness: 0.8 });
    for (let i = 0; i < 16; i++) {
      const x = 0.4 - i * 0.1, p = b.kulitDi([x, x > -0.7 ? ky : ky - (-0.7 - x) * 0.1, 0], [0, 1, 0]);
      b.tempel(x > 0.25 ? 'dada' : x > -0.7 ? 'akar' : 'e1', runcing(0.05, [-0.5, 1, 0], 0.035, lipat, 0.4), [p[0], p[1] - 0.012, 0]);
    }
  },
});

/* ---------- Hiu ---------- */
const hiu = {
  warna: 0x5b7484, pola: 'hiu', skala: 1, laut: true,
  tulang: [
    ['akar', null, [0.2, 1.2, 0]], ['kepala', 'akar', [0.6, 1.22, 0]], ['rahang', 'kepala', [0.68, 1.02, 0]],
    ['s1', 'akar', [-0.2, 1.2, 0]], ['s2', 's1', [-0.75, 1.22, 0]], ['s3', 's2', [-1.35, 1.25, 0]],
    ['sirip$', 'akar', [0.35, 1.05, 0.25]],
  ],
  prims: [
    { t: 'akar', a: [0.6, 1.22, 0], b: [-0.1, 1.2, 0], r: 0.37, r2: 0.4, s: [1, 1, 0.84] },
    { t: 's1', a: [-0.1, 1.2, 0], b: [-0.75, 1.22, 0], r: 0.4, r2: 0.26, s: [1, 1, 0.84] },
    { t: 's2', a: [-0.75, 1.22, 0], b: [-1.4, 1.25, 0], r: 0.26, r2: 0.09, s: [1, 1, 0.84] },
    { t: 'kepala', a: [0.6, 1.23, 0], b: [1.32, 1.27, 0], r: 0.36, r2: 0.09, s: [1, 0.92, 0.88], dalam: -1, dalamX: 0.98 },
    { t: 's3', a: [-1.36, 1.27, 0], b: [-1.92, 1.98, 0], r: 0.2, r2: 0.045, s: [1, 1, 0.36], k: 0.07 },
    { t: 's3', a: [-1.36, 1.22, 0], b: [-1.7, 0.8, 0], r: 0.16, r2: 0.04, s: [1, 1, 0.36], k: 0.07 },
    { t: 'akar', a: [0.06, 1.5, 0], b: [-0.3, 2.08, 0], r: 0.27, r2: 0.045, s: [1, 1, 0.3], k: 0.06 },
    { t: 's2', a: [-0.86, 1.42, 0], b: [-1.02, 1.58, 0], r: 0.09, r2: 0.03, s: [1, 1, 0.3], k: 0.04 },
    { t: 'sirip$', a: [0.36, 1.03, 0.24], b: [-0.08, 0.78, 1.0], r: 0.22, r2: 0.05, s: [1, 0.34, 1], k: 0.05 },
    { t: 'rahang', a: [0.62, 0.98, 0], b: [0.98, 0.84, 0], r: 0.2, r2: 0.12, s: [1, 0.5, 1], k: 0.03, dalam: 1 },
  ],
  tambahan(b) {
    pasangMata(b, { dari: [0.92, 1.3], arah: [0.25, 0.12, 1], r: 0.052, warna: 0x26343d, kelopak: 0x465a67, celah: 0.72 });
    for (let i = 0; i < 11; i++) {
      const u = (i / 10 - 0.5) * PI * 0.94;
      const p = b.kulitDi([0.76 + cos(u) * 0.24, 1.12, sin(u) * 0.17], [0, -1, 0]);
      b.tempel('kepala', runcing(0.1, [0.1, -1, 0], 0.036, GADING, 0.45), [p[0], p[1] + 0.02, p[2]]);
      b.tempel('rahang', runcing(0.08, [0, 1, 0], 0.03, GADING, 0.45), [0.77 + cos(u) * 0.24, 0.935 - cos(u) * 0.06, sin(u) * 0.135]);
    }
  },
  gerak(b, t, a) {
    const w = t * (2.4 + 0), g = 1 + a * 0.8;
    b.akar.position.y = 1.2 + sin(t * 1.1) * 0.07;
    b.akar.rotation.set(sin(t * 0.8) * 0.06, sin(w + 0.6) * 0.05, a * 0.14);
    b.kepala.rotation.z = a * 0.22;
    b.kepala.rotation.y = -sin(w) * 0.05;
    b.s1.rotation.y = sin(w - 0.4) * 0.11 * g; b.s2.rotation.y = sin(w - 1.1) * 0.2 * g; b.s3.rotation.y = sin(w - 1.8) * 0.32 * g;
    b.rahang.rotation.z = 0.24 - a * (0.4 + 0.3 * sin(t * 10));
    b.siripL.rotation.x = sin(t * 1.1) * 0.1; b.siripR.rotation.x = -sin(t * 1.1) * 0.1;
  },
};

/* ---------- Kobra ---------- */
const lingkar = [];
{
  const n = 44, titik = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, sd = PI * 0.6 + u * PI * 4.3, R = 0.86 - 0.5 * u;
    titik.push([cos(sd) * R, 0.13 + THREE.MathUtils.smoothstep(u, 0.35, 0.95) * 0.34, sin(sd) * R, 0.035 + 0.105 * Math.min(1, u * 3.2)]);
  }
  for (let i = 0; i < n; i++) lingkar.push({ t: 'akar', a: titik[i].slice(0, 3), b: titik[i + 1].slice(0, 3), r: titik[i][3], r2: titik[i + 1][3], k: 0.012 });
  const z = titik[n];
  lingkar.push({ t: 'akar', a: z.slice(0, 3), b: [-0.12, 0.72, 0.02], r: 0.14, r2: 0.14, k: 0.05 });
}
const kobra = {
  warna: 0x4a3319, pola: 'kobra', skala: 1.12,
  tulang: [
    ['akar', null, [0, 0.3, 0]], ['n1', 'akar', [-0.12, 0.72, 0]], ['n2', 'n1', [-0.12, 1.15, 0]], ['leher', 'n2', [0, 1.6, 0]],
    ['kepala', 'leher', [0.08, 1.92, 0]], ['rahang', 'kepala', [0.16, 1.89, 0]],
  ],
  prims: [
    ...lingkar,
    { t: 'n1', a: [-0.12, 0.72, 0], b: [-0.12, 1.15, 0], r: 0.14, r2: 0.13, k: 0.05 },
    { t: 'n2', a: [-0.12, 1.15, 0], b: [0, 1.6, 0], r: 0.13, r2: 0.12, k: 0.05 },
    { t: 'leher', a: [0, 1.6, 0], b: [0.1, 1.94, 0], r: 0.12, r2: 0.11, k: 0.05 },
    { t: 'leher', c: [-0.03, 1.6, 0], e: [0.085, 0.42, 0.4], rot: [0, 0, -0.2], k: 0.09 },
    { t: 'kepala', c: [0.18, 1.98, 0], e: [0.19, 0.115, 0.155], k: 0.05 },
    { t: 'kepala', a: [0.24, 1.98, 0], b: [0.44, 1.95, 0], r: 0.11, r2: 0.08, s: [1, 0.72, 1], k: 0.05, dalam: -1 },
    { t: 'rahang', a: [0.16, 1.85, 0], b: [0.4, 1.74, 0], r: 0.09, r2: 0.065, s: [1, 0.6, 1], k: 0.02, w: 0xb98d45, dalam: 1 },
  ],
  tambahan(b) {
    pasangMata(b, { dari: [0.24, 2.01, 0.03], arah: [0.55, 0.25, 0.8], r: 0.04, warna: 0xf7a51c, kelopak: 0x2f200f, celah: 0.22 });
    lidahCabang(b, 'rahang', [0.34, 1.83, 0], 0.28);
    for (const s of [1, -1]) b.tempel('kepala', runcing(0.1, [-0.15, -1, 0], 0.014), [0.41, 1.91, s * 0.045]);
  },
  gerak(b, t, a) {
    const g = 1 - a * 0.7;
    b.n1.rotation.set(sin(t * 1.1) * 0.1 * g, 0, 0.05 + a * (0.32 - sin(t * 6) * 0.3));
    b.n2.rotation.set(sin(t * 1.1 - 0.6) * 0.13 * g, 0, a * 0.12 - a * sin(t * 6) * 0.25);
    b.leher.rotation.set(-sin(t * 1.1 - 1) * 0.16 * g, 0, -a * 0.1);
    b.kepala.rotation.set(0, sin(t * 0.7) * 0.25 * g, -0.05 - a * 0.1);
    b.rahang.rotation.z = 0.3 - a * 0.7;
    b.lidah.scale.x = Math.max(0.02, sin(t * 1.9) > 0 || a > 0.5 ? Math.abs(sin(t * 10)) : 0.02);
  },
};

/* ---------- Elang ---------- */
const elang = {
  warna: 0x4a2f1b, pola: 'bulub', skala: 1.02,
  tulang: [
    ['akar', null, [0, 1.6, 0]], ['kepala', 'akar', [0.42, 1.85, 0]], ['rahang', 'kepala', [0.62, 1.9, 0]], ['ekor', 'akar', [-0.4, 1.5, 0]],
    ['su$', 'akar', [0.1, 1.72, 0.16]], ['sf$', 'su$', [0.16, 1.76, 0.72]], ['kaki$', 'akar', [-0.02, 1.42, 0.12]],
  ],
  prims: [
    { t: 'akar', a: [-0.38, 1.5, 0], b: [0.2, 1.7, 0], r: 0.17, r2: 0.24, k: 0.1 },
    { t: 'kepala', a: [0.25, 1.76, 0], b: [0.48, 1.94, 0], r: 0.18, r2: 0.155, k: 0.08, w: 0xf6f1e6, taj: 0.01 },
    { t: 'kepala', c: [0.52, 1.97, 0], e: [0.18, 0.155, 0.15], k: 0.06, w: 0xf6f1e6 },
    { t: 'kepala', a: [0.63, 1.96, 0], b: [0.8, 1.95, 0], r: 0.08, r2: 0.058, k: 0.03, w: 0xf5b21a, taj: 0.008 },
    { t: 'kepala', a: [0.8, 1.95, 0], b: [0.86, 1.83, 0], r: 0.056, r2: 0.022, k: 0.03, w: 0xf0a010 },
    { t: 'rahang', a: [0.62, 1.87, 0], b: [0.76, 1.83, 0], r: 0.045, r2: 0.03, k: 0.01, w: 0xe2940c, taj: 0.008 },
    { t: 'su$', a: [0.1, 1.72, 0.12], b: [0.16, 1.76, 0.72], r: 0.15, r2: 0.12, s: [1, 0.55, 1], k: 0.09 },
    { t: 'sf$', a: [0.16, 1.76, 0.72], b: [0.02, 1.78, 1.28], r: 0.12, r2: 0.07, s: [1, 0.5, 1], k: 0.05 },
    { t: 'kaki$', a: [-0.02, 1.45, 0.12], b: [0.06, 1.22, 0.14], r: 0.12, r2: 0.07, k: 0.06 },
    { t: 'kaki$', a: [0.06, 1.22, 0.14], b: [0.1, 1.05, 0.15], r: 0.04, r2: 0.038, k: 0.02, w: 0xf5b21a, taj: 0.008 },
    ...[-1, 0, 1].map((i) => ({ t: 'kaki$', a: [0.1, 1.04, 0.15], b: [0.23, 0.98, 0.15 + i * 0.1], r: 0.036, r2: 0.028, k: 0.02, w: 0xf5b21a })),
  ],
  tambahan(b) {
    pasangMata(b, { dari: [0.56, 1.99], arah: [0.55, 0.15, 0.8], r: 0.042, warna: 0xffc62b, kelopak: 0xd9d0bd, celah: 0.5 });
    const geo = new THREE.SphereGeometry(0.5, 12, 8).translate(0.5, 0, 0);
    const bulu = (w, p, l) => { const m = new THREE.Mesh(geo, w); m.scale.set(p, 0.022, l); m.receiveShadow = true; return m; };
    const tua = std(0x2c1a0e, { roughness: 0.85 }), muda = std(0x5b3a22, { roughness: 0.85 }), putih = std(0xf6f1e6, { roughness: 0.8 });
    for (const s of [1, -1]) {
      const n = s > 0 ? 'L' : 'R';
      for (let i = 0; i < 8; i++) {
        const z = 0.16 + i * 0.08;
        for (const [w, p, dy] of [[tua, 0.62, -0.02], [muda, 0.36, 0.035]]) {
          const f = bulu(w, p, 0.13); f.rotation.y = PI + s * 0.06; b.tempel('su' + n, f, [0.14, 1.73 + dy + i * 0.004, s * z]);
        }
      }
      for (let i = 0; i < 11; i++) {
        const u = i / 10, z = 0.74 + u * 0.54, sd = PI - s * (0.05 + 0.06) + s * (u * u * 1.45 + 0.1);
        for (const [w, p, dy] of [[tua, 0.62 + u * 0.24, -0.012], [muda, 0.32, 0.03]]) {
          const f = bulu(w, p, 0.12); f.rotation.y = sd; b.tempel('sf' + n, f, [0.12 - u * 0.1, 1.76 + dy + i * 0.003, s * z]);
        }
      }
      for (let i = -1; i < 2; i++) b.tempel('kaki' + n, runcing(0.12, [0.5, -1, i * 0.2], 0.022, KUKU), [0.24, 0.985, s * (0.15 + i * 0.1)]);
    }
    for (let i = -3; i <= 3; i++) { const f = bulu(putih, 0.58 - Math.abs(i) * 0.03, 0.14); f.rotation.y = PI - i * 0.13; b.tempel('ekor', f, [-0.42, 1.49 + Math.abs(i) * 0.004, i * 0.035]); }
  },
  gerak(b, t, a) {
    const c = 3.4, k = sin(t * c), g = 0.42 + a * 0.12;
    b.akar.position.y = 1.55 - k * 0.07;
    b.akar.rotation.z = 0.12 + a * 0.22;
    b.kepala.rotation.z = -0.12 - a * 0.1; b.kepala.rotation.y = sin(t * 0.8) * 0.25 * (1 - a);
    b.suL.rotation.x = -0.12 - k * g; b.suR.rotation.x = 0.12 + k * g;
    b.sfL.rotation.x = 0.1 - sin(t * c - 0.9) * g * 0.8; b.sfR.rotation.x = -b.sfL.rotation.x;
    b.ekor.rotation.z = k * 0.08;
    b.rahang.rotation.z = 0.05 - a * 0.42;
    b.kakiL.rotation.z = -0.35 + a * 0.85 + k * 0.05; b.kakiR.rotation.z = -0.35 + a * 0.6 - k * 0.05;
  },
};

/* ---------- Daftar hewan ---------- */
export const HEWAN = [
  { id: 'singa', nama: 'Singa', suara: 'auman',
    petunjuk: 'Rambut di leherku lebat sekali. Namanya surai.',
    fakta: 'Auman singa bisa terdengar sampai 8 kilometer.',
    ...kakiEmpat({ warna: 0xd09a4e, perut: 0xead2a0, moncong: 0xf0dcb4, pola: 'bulu', mata: 0xe9a21f, kumis: 1, telinga: telingaBulat(0xb9803a), ekor: ekorPanjang(0xc58f45, 0x4a230d, 0.05, 0.11), lebih: surai }) },
  { id: 'harimau', nama: 'Harimau', suara: 'auman',
    petunjuk: 'Badanku oranye dengan belang hitam.',
    fakta: 'Belang setiap harimau berbeda, seperti sidik jari manusia.',
    ...kakiEmpat({ warna: 0xe0731a, perut: 0xfff3e0, moncong: 0xfff3e0, pipi: 0xfff3e0, pola: 'belang', mata: 0xe8c02a, kumis: 1, telinga: telingaBulat(0x1c1410, 0.1, 0xf6e6d2), ekor: ekorPanjang(0xe0731a, 0x17100c) }) },
  { id: 'macantutul', nama: 'Macan Tutul', suara: 'geraman',
    petunjuk: 'Seluruh badanku penuh bintik-bintik hitam.',
    fakta: 'Macan tutul kuat memanjat pohon sambil membawa mangsanya.',
    ...kakiEmpat({ warna: 0xdfa643, perut: 0xfbeed2, moncong: 0xfbeed2, pola: 'tutul', mata: 0xa8c43a, kumis: 1, dada: 0.34, pinggul: 0.29, perutR: 0.27, kaki: 0.9, kr: 0.28, mr: 0.155, skala: 1, telinga: telingaBulat(0x2a1c10, 0.09, 0xe9cfa0), ekor: ekorPanjang(0xdfa643, 0x1c130b, 0.075, 0.075) }) },
  { id: 'serigala', nama: 'Serigala', suara: 'lolongan',
    petunjuk: 'Telingaku runcing. Aku suka melolong pada malam hari.',
    fakta: 'Serigala hidup dan berburu bersama kelompoknya.',
    ...kakiEmpat({ warna: 0x767b84, perut: 0xd9d8d2, moncong: 0xcfcdc6, pipi: 0xd9d8d2, pola: 'bulu', mata: 0xf4c430, kr: 0.255, ms: 0.36, mr: 0.125, dada: 0.36, pinggul: 0.27, perutR: 0.26, kaki: 0.84, kakiBawah: 0xc4c1b9, telapak: 0xc4c1b9, celah: 0.5, rMata: 0.052,
      telinga: (hx, hy, kr) => [
        { t: 'kepala', a: [hx - 0.06, hy + 0.17, 0.14], b: [hx - 0.09, hy + 0.47, 0.18], r: 0.1, r2: 0.012, s: [0.6, 1, 1], m: 1, k: 0.05, w: 0x5a5e66 },
        { t: 'kepala', a: [hx - 0.01, hy + 0.2, 0.145], b: [hx - 0.055, hy + 0.39, 0.175], r: 0.055, r2: 0.01, s: [0.5, 1, 1], m: 1, k: 0.01, w: 0xc99b8d, taj: 0.008 },
      ],
      ekor: [
        { t: 'e1', a: [-0.84, 1.13, 0], b: [-1.15, 0.92, 0], r: 0.08, r2: 0.15, k: 0.08 },
        { t: 'e2', a: [-1.15, 0.92, 0], b: [-1.42, 0.68, 0], r: 0.15, r2: 0.15, k: 0.05 },
        { t: 'e3', a: [-1.42, 0.68, 0], b: [-1.62, 0.48, 0], r: 0.14, r2: 0.03, k: 0.05, w: 0x2e3036 },
      ],
      lebih: (hx, hy) => [-1, 0, 1].flatMap((i) => [
        { t: 'leher', a: [hx - 0.24, hy - 0.12, i * 0.13], b: [hx - 0.42, hy + 0.14 - Math.abs(i) * 0.1, i * 0.24], r: 0.16, r2: 0.03, k: 0.06, w: 0x5a5e66 },
        { t: 'leher', a: [hx - 0.24, hy - 0.26, i * 0.1], b: [hx - 0.27, hy - 0.62, i * 0.16], r: 0.17, r2: 0.03, k: 0.06, w: 0xd9d8d2 },
      ]) }) },
  { id: 'beruang', nama: 'Beruang', suara: 'geraman',
    petunjuk: 'Badanku besar dan gemuk. Aku suka madu dan ikan.',
    fakta: 'Beruang bisa berdiri tegak dengan dua kaki belakangnya.',
    ...kakiEmpat({ warna: 0x5d3a22, perut: 0x4a2d1a, moncong: 0xa9794e, pola: 'bulu', mata: 0x3a1f10, kelopak: 0x4a2d1a, dada: 0.5, pinggul: 0.5, perutR: 0.52, kaki: 1.42, kr: 0.34, ms: 0.25, mr: 0.16, hx: 1.18, hy: 1.42, celah: 0.72, rMata: 0.05, naik: 0.55, kakiBawah: 0x3f2616, telapak: 0x3f2616, skala: 0.98, telinga: telingaBulat(0x5d3a22, 0.115, 0x8a5c3a),
      ekor: [{ t: 'e1', c: [-1.08, 1.2, 0], e: [0.12, 0.12, 0.12], k: 0.06 }], lebih: () => [{ t: 'dada', c: [0.42, 1.42, 0], e: [0.35, 0.24, 0.28], k: 0.15 }] }) },
  { id: 'buaya', nama: 'Buaya', suara: 'geraman',
    petunjuk: 'Moncongku panjang dan gigiku banyak sekali.',
    fakta: 'Gigi buaya yang tanggal akan tumbuh lagi berkali-kali.', ...buaya },
  { id: 'komodo', nama: 'Komodo', suara: 'desis',
    petunjuk: 'Aku kadal terbesar di dunia dan tinggal di Indonesia.',
    fakta: 'Komodo mencium bau mangsa dengan lidahnya yang bercabang.', ...komodo },
  { id: 'hiu', nama: 'Hiu', suara: 'gelombang',
    petunjuk: 'Aku berenang di laut. Siripku ada di punggung.',
    fakta: 'Hiu sudah ada di laut sebelum zaman dinosaurus.', ...hiu },
  { id: 'kobra', nama: 'Ular Kobra', suara: 'desis',
    petunjuk: 'Aku tidak punya kaki. Leherku bisa melebar.',
    fakta: 'Kobra melebarkan lehernya supaya terlihat besar saat merasa terancam.', ...kobra },
  { id: 'elang', nama: 'Elang', suara: 'pekik',
    petunjuk: 'Aku terbang tinggi. Paruhku melengkung tajam.',
    fakta: 'Elang bisa melihat mangsa kecil dari jarak lebih dari satu kilometer.', ...elang },
];
