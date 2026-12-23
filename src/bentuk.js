// Membentuk tubuh hewan dari potongan sederhana (kapsul & elipsoid) yang dilebur halus,
// lalu mengubahnya menjadi satu mesh berkulit (SkinnedMesh) dengan tulang.
import * as THREE from 'three';
import { bahanKulit } from './kulit.js';

const SEL = 0.034;
const cermin = (v) => [v[0], v[1], -v[2]];

function siapkan(p) {
  const s = p.s || [1, 1, 1];
  const o = { ...p, k: p.k ?? 0.1, s, ms: Math.min(...s) };
  if (p.a) {
    o.r2 = p.r2 ?? p.r;
    o.A = p.a.map((v, i) => v / s[i]);
    o.D = p.b.map((v, i) => v / s[i] - o.A[i]);
    o.L = o.D[0] ** 2 + o.D[1] ** 2 + o.D[2] ** 2 || 1e-6;
    const R = Math.max(o.r, o.r2);
    o.min = p.a.map((v, i) => Math.min(v, p.b[i]) - R * s[i]);
    o.max = p.a.map((v, i) => Math.max(v, p.b[i]) + R * s[i]);
  } else {
    const R = Math.max(...p.e);
    o.min = p.c.map((v) => v - R);
    o.max = p.c.map((v) => v + R);
    if (p.rot) {
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...p.rot)).transpose().elements;
      o.M = [m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]];
    }
  }
  return o;
}

function jarak(p, x, y, z) {
  if (p.A) {
    const { A, D, s } = p;
    const px = x / s[0] - A[0], py = y / s[1] - A[1], pz = z / s[2] - A[2];
    let t = (px * D[0] + py * D[1] + pz * D[2]) / p.L;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const dx = px - D[0] * t, dy = py - D[1] * t, dz = pz - D[2] * t;
    return (Math.sqrt(dx * dx + dy * dy + dz * dz) - (p.r + (p.r2 - p.r) * t)) * p.ms;
  }
  let a = x - p.c[0], b = y - p.c[1], c = z - p.c[2];
  if (p.M) {
    const m = p.M;
    [a, b, c] = [m[0] * a + m[1] * b + m[2] * c, m[3] * a + m[4] * b + m[5] * c, m[6] * a + m[7] * b + m[8] * c];
  }
  const e = p.e;
  const k0 = Math.hypot(a / e[0], b / e[1], c / e[2]);
  if (k0 < 1e-4) return -Math.min(...e);
  return (k0 * (k0 - 1)) / Math.hypot(a / e[0] ** 2, b / e[1] ** 2, c / e[2] ** 2);
}

function lebur(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

// Surface nets: satu titik per sel yang dilewati permukaan.
function jadikanMesh(prims) {
  const lo = [0, 1, 2].map((i) => Math.min(...prims.map((p) => p.min[i])) - SEL * 3);
  const hi = [0, 1, 2].map((i) => Math.max(...prims.map((p) => p.max[i])) + SEL * 3);
  const [nx, ny, nz] = lo.map((v, i) => Math.ceil((hi[i] - v) / SEL) + 1);
  const f = new Float32Array(nx * ny * nz).fill(9);
  const id = (i, j, k) => i + nx * (j + ny * k);
  for (const p of prims) {
    const m = p.k / p.ms + SEL * 2.5;
    const a = [0, 1, 2].map((i) => Math.max(0, Math.floor((p.min[i] - m - lo[i]) / SEL)));
    const b = [nx, ny, nz].map((n, i) => Math.min(n - 1, Math.ceil((p.max[i] + m - lo[i]) / SEL)));
    for (let k = a[2]; k <= b[2]; k++)
      for (let j = a[1]; j <= b[1]; j++)
        for (let i = a[0]; i <= b[0]; i++) {
          const n = id(i, j, k);
          f[n] = lebur(f[n], jarak(p, lo[0] + i * SEL, lo[1] + j * SEL, lo[2] + k * SEL), p.k);
        }
  }
  const titik = new Int32Array(f.length).fill(-1);
  const pos = [], idx = [];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let n = 0, sx = 0, sy = 0, sz = 0;
        const v = (c) => f[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
        let tanda = 0;
        for (let c = 0; c < 8; c++) if (v(c) < 0) tanda |= 1 << c;
        if (!tanda || tanda === 255) continue;
        for (let c = 0; c < 8; c++)
          for (let ax = 0; ax < 3; ax++) {
            const d = c | (1 << ax);
            if (d === c) continue;
            const a = v(c), b = v(d);
            if (a < 0 === b < 0) continue;
            const t = a / (a - b);
            sx += (c & 1) + (ax === 0 ? t : 0);
            sy += ((c >> 1) & 1) + (ax === 1 ? t : 0);
            sz += (c >> 2) + (ax === 2 ? t : 0);
            n++;
          }
        titik[id(i, j, k)] = pos.length / 3;
        pos.push(lo[0] + (i + sx / n) * SEL, lo[1] + (j + sy / n) * SEL, lo[2] + (k + sz / n) * SEL);
      }
  const segi = (a, b, c, d, balik) => (balik ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d));
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const s = f[id(i, j, k)] < 0;
        const T = (a, b, c) => titik[id(i - a, j - b, k - c)];
        if (s !== f[id(i + 1, j, k)] < 0) segi(T(0, 1, 1), T(0, 0, 1), T(0, 0, 0), T(0, 1, 0), !s);
        if (s !== f[id(i, j + 1, k)] < 0) segi(T(1, 0, 1), T(1, 0, 0), T(0, 0, 0), T(0, 0, 1), !s);
        if (s !== f[id(i, j, k + 1)] < 0) segi(T(1, 1, 0), T(0, 1, 0), T(0, 0, 0), T(1, 0, 0), !s);
      }
  return { pos, idx };
}

export function buatHewan(def) {
  const daftarTulang = def.tulang.flatMap(([n, ind, p]) =>
    n.includes('$')
      ? [[n.replace('$', 'L'), ind?.replace('$', 'L'), p], [n.replace('$', 'R'), ind?.replace('$', 'R'), cermin(p)]]
      : [[n, ind, p]]);
  const prims = def.prims.flatMap((p) => {
    if (!p.t.includes('$') && !p.m) return [siapkan(p)];
    const lain = { ...p, t: p.t.replace('$', 'R') };
    if (p.a) { lain.a = cermin(p.a); lain.b = cermin(p.b); } else { lain.c = cermin(p.c); if (p.rot) lain.rot = [-p.rot[0], -p.rot[1], p.rot[2]]; }
    return [siapkan({ ...p, t: p.t.replace('$', 'L') }), siapkan(lain)];
  });

  const tulang = {}, asal = {}, urut = [];
  for (const [n, ind, p] of daftarTulang) {
    const b = new THREE.Bone();
    const q = asal[ind] || [0, 0, 0];
    b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    b.userData.y0 = b.position.y;
    tulang[n] = b; asal[n] = p; urut.push(b);
    if (ind) tulang[ind].add(b);
  }
  const noTulang = Object.fromEntries(daftarTulang.map(([n], i) => [n, i]));

  const { pos, idx } = jadikanMesh(prims);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const N = pos.length / 3, nor = g.attributes.normal.array;
  const warna = new Float32Array(N * 3), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4);
  const dasar = new THREE.Color(def.warna), perut = new THREE.Color(def.perut ?? def.warna), mulut = new THREE.Color(0x9c2b34);
  const wp = prims.map((p) => (p.w !== undefined ? new THREE.Color(p.w) : dasar));
  const tp = prims.map((p) => noTulang[p.t]);
  const c = new THREE.Color(), ds = new Float32Array(prims.length), dt = new Float32Array(urut.length);
  for (let v = 0; v < N; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], ny = nor[v * 3 + 1];
    let dm = 9, im = 0;
    dt.fill(9);
    prims.forEach((p, i) => {
      const d = (ds[i] = jarak(p, x, y, z));
      if (d < dm) { dm = d; im = i; }
      if (d < dt[tp[i]]) dt[tp[i]] = d;
    });
    let jml = 0, r = 0, gg = 0, b = 0;
    prims.forEach((p, i) => {
      const w = Math.exp(-(ds[i] - dm) / (p.taj ?? 0.022));
      if (w < 0.01) return;
      c.copy(wp[i]);
      if (p.bl) c.lerp(perut, THREE.MathUtils.smoothstep(-ny, 0.25, 0.85));
      jml += w; r += c.r * w; gg += c.g * w; b += c.b * w;
    });
    c.setRGB(r / jml, gg / jml, b / jml);
    const dlm = prims[im].dalam;
    if (dlm && x < (prims[im].dalamX ?? 9)) c.lerp(mulut, THREE.MathUtils.smoothstep(dlm * ny, 0.6, 0.85));
    c.toArray(warna, v * 3);
    const best = [...dt.keys()].sort((a, q) => dt[a] - dt[q]).slice(0, 4);
    const bw = best.map((q) => Math.exp(-(dt[q] - dm) / 0.045));
    const tot = bw.reduce((a, q) => a + q, 0);
    best.forEach((q, i) => { si[v * 4 + i] = q; sw[v * 4 + i] = bw[i] / tot; });
  }
  g.setAttribute('color', new THREE.BufferAttribute(warna, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));

  const mesh = new THREE.SkinnedMesh(g, bahanKulit(def.pola));
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.add(urut[0]);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(urut));

  // Mencari titik permukaan dari dalam tubuh ke suatu arah, untuk menempel mata, gigi, sisik.
  const kulitDi = (dari, arah) => {
    const l = Math.hypot(...arah), d = arah.map((q) => q / l), q = [...dari];
    for (let i = 0; i < 400; i++) {
      let s = 9;
      for (const p of prims) s = lebur(s, jarak(p, ...q), p.k);
      if (s > 0) break;
      for (let j = 0; j < 3; j++) q[j] += d[j] * 0.006;
    }
    return q;
  };
  const tempel = (nama, obj, p) => {
    const q = asal[nama];
    obj.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    obj.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    tulang[nama].add(obj);
    return obj;
  };
  const akar = new THREE.Group();
  akar.add(mesh);
  const h = { akar, tulang, mata: [], def };
  def.tambahan?.({ kulitDi, tempel, h });
  akar.scale.setScalar(def.skala ?? 1);
  return h;
}
