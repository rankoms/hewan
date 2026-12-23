// Panggung: hutan malam dan dasar laut, langit, bulan, kunang-kunang, serta pergantian malam ke siang.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const acak = (a, b) => a + Math.random() * (b - a);
const LANGIT = {
  hutan: { malam: ['#0a1830', '#1d3a4c'], siang: ['#5fb4e6', '#ffe3ad'], tanah: '#3f5a2c' },
  kota: { malam: ['#0a1734', '#2b3558'], siang: ['#5fb4e6', '#ffe3ad'], tanah: '#555a61' },
  proyek: { malam: ['#0a1830', '#33405a'], siang: ['#5fb4e6', '#ffe3ad'], tanah: '#a8794a' },
  sirkuit: { malam: ['#0a1734', '#24385a'], siang: ['#4fabe6', '#d8efff'], tanah: '#4c5057' },
  laut: { malam: ['#04203a', '#08324a'], siang: ['#37b3dc', '#0d6f9e'], tanah: '#b59d6c' },
};

export function buatDunia(scene) {
  const grad = { atas: { value: new THREE.Color() }, bawah: { value: new THREE.Color() } };
  const langit = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: grad,
    vertexShader: 'varying float h; void main(){ h=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 atas,bawah; varying float h; void main(){ gl_FragColor=vec4(mix(bawah,atas,smoothstep(-.02,.32,h)),1.);
      #include <colorspace_fragment>
    }`,
  }));
  scene.add(langit);
  scene.fog = new THREE.Fog(0, 9, 34);

  const tGeo = new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2);
  const tanahMat = new THREE.MeshStandardMaterial({ roughness: 1 });
  const tanah = new THREE.Mesh(tGeo, tanahMat);
  tanah.receiveShadow = true;
  scene.add(tanah);

  const hutan = new THREE.Group(), laut = new THREE.Group();
  const kota = new THREE.Group(), proyek = new THREE.Group(), sirkuit = new THREE.Group(), langitMalam = new THREE.Group();
  const tempatnya = { hutan, laut, kota, proyek, sirkuit };
  scene.add(hutan, laut, kota, proyek, sirkuit, langitMalam);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const banyak = (induk, geo, mat, n, atur, bayang = false) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    for (let i = 0; i < n; i++) {
      C.set(0xffffff); E.set(0, 0, 0); S.set(1, 1, 1);
      atur(i); m.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), S)); m.setColorAt(i, C);
    }
    m.castShadow = bayang; m.receiveShadow = true; m.frustumCulled = false; induk.add(m);
    return m;
  };
  const angin = { value: 0 };
  const goyang = (mat, kuat) => {
    mat.onBeforeCompile = (s) => {
      s.uniforms.angin = angin;
      s.vertexShader = 'uniform float angin;\n' + s.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>\n transformed.x += sin(angin*1.6+instanceMatrix[3].x*1.3+instanceMatrix[3].z)*${kuat}*position.y*position.y;`);
    };
    mat.customProgramCacheKey = () => 'goyang' + kuat;
    return mat;
  };

  // Rumput
  const helai = new THREE.PlaneGeometry(0.05, 1, 1, 4).translate(0, 0.5, 0);
  { const p = helai.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y * 0.92)); p.setZ(i, y * y * 0.35); } helai.computeVertexNormals(); }
  banyak(hutan, helai, goyang(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 }), '.12'), 3800, () => {
    let r, a; do { r = Math.sqrt(Math.random()) * 15; a = Math.random() * 6.283; P.set(Math.cos(a) * r, 0, Math.sin(a) * r); } while (P.z > 4.6);
    const dekat = Math.hypot(P.x / 2.4, P.z / 1.2) < 1;
    S.set(1, dekat ? acak(0.05, 0.12) : acak(0.16, 0.48), 1); E.set(0, Math.random() * 6.28, 0);
    C.setHSL(acak(0.22, 0.3), acak(0.45, 0.65), acak(0.2, 0.36));
  });
  // Pohon
  const pohon = [];
  for (let i = 0; i < 30; i++) {
    const u = (i + Math.random() * 0.7) / 30, sd = Math.PI * (1.02 + u * 0.96), r = i % 2 ? acak(6, 8.5) : acak(9.5, 15);
    const x = Math.cos(sd) * r * 1.25, z = Math.sin(sd) * r;
    if (Math.abs(x - 2.6) < 1.4 && r < 9) continue; // celah untuk bulan
    pohon.push([x, z, acak(0.8, 1.35)]);
  }
  const batang = new THREE.CylinderGeometry(0.17, 0.36, 5, 9).translate(0, 2.5, 0);
  banyak(hutan, batang, new THREE.MeshStandardMaterial({ roughness: 1 }), pohon.length, (i) => {
    const [x, z, s] = pohon[i]; P.set(x, 0, z); S.set(s, s, s); E.set(acak(-0.05, 0.05), i, acak(-0.05, 0.05)); C.setHSL(0.07, 0.35, acak(0.16, 0.25));
  }, true);
  const rimbun = mergeVertices(new THREE.IcosahedronGeometry(1, 7).deleteAttribute('normal').deleteAttribute('uv'));
  { const p = rimbun.attributes.position; for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i); const d = 1 + 0.13 * Math.sin(P.x * 7 + P.y * 5) * Math.sin(P.z * 7 - P.y * 3) + 0.06 * Math.sin(P.x * 17) * Math.sin(P.y * 15) * Math.sin(P.z * 16); p.setXYZ(i, P.x * d, P.y * d, P.z * d); } rimbun.computeVertexNormals(); }
  banyak(hutan, rimbun, new THREE.MeshStandardMaterial({ roughness: 1 }), pohon.length * 5, (i) => {
    const [x, z, s] = pohon[i % pohon.length]; const l = Math.floor(i / pohon.length);
    P.set(x + (l ? acak(-1.3, 1.3) : 0) * s, (4.1 + (l ? acak(-0.4, 1.5) : 1.2)) * s, z + (l ? acak(-0.8, 0.8) : 0) * s);
    const u = acak(0.9, 1.5) * s; S.set(u, u * 0.78, u); E.set(0, Math.random() * 6, 0); C.setHSL(acak(0.25, 0.36), acak(0.38, 0.55), acak(0.17, 0.29));
  }, true);
  // Semak
  const daun = new THREE.PlaneGeometry(0.3, 1.4, 2, 6).translate(0, 0.7, 0);
  { const p = daun.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 1.4; p.setX(i, p.getX(i) * Math.sin(Math.PI * Math.min(1, y * 0.93 + 0.07)) * 1.1); p.setZ(i, y * y * 0.95 - Math.abs(p.getX(i)) * 0.4); p.setY(i, y * 1.4 * (1 - y * 0.32)); } daun.computeVertexNormals(); }
  const rumpun = [[-3.7, -1.3, 1], [3.9, -1.5, 1.05], [-2.6, -2.8, 0.9], [2.4, -3.2, 0.85], [-5.2, -2.6, 1.3], [5.6, -3, 1.3], [0.2, -4, 0.9], [-4.4, 0.7, 0.75], [4.7, 0.5, 0.75]];
  banyak(hutan, daun, goyang(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), '.05'), rumpun.length * 13, (i) => {
    const [x, z, s] = rumpun[i % rumpun.length]; const l = Math.floor(i / rumpun.length);
    P.set(x, -0.03, z); E.set(l % 2 ? 0.42 : 0.06, l * 2.4, 0, 'YXZ'); const u = s * acak(0.75, 1.15); S.set(u, u, u); C.setHSL(acak(0.28, 0.36), 0.5, acak(0.17, 0.3));
  }, true);
  const batu = new THREE.IcosahedronGeometry(1, 1);
  const taruhBatu = (induk, warna) => banyak(induk, batu, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), 16, (i) => {
    const s = acak(0.14, 0.5); P.set(acak(2.2, 6.5) * (i % 2 ? 1 : -1), s * 0.2, acak(-4, 0.9)); S.set(s * 1.4, s * 0.8, s); E.set(0, i, 0.2); C.set(warna).multiplyScalar(acak(0.6, 1));
  }, true);
  taruhBatu(hutan, 0x7a8078); taruhBatu(laut, 0x6c7f86);

  const bintang = new THREE.BufferGeometry();
  bintang.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 260 }, () => { const a = acak(3.3, 6.1), y = acak(0.12, 0.8); return [Math.cos(a) * 50, y * 50, Math.sin(a) * 50]; }).flat(), 3));
  const bintangMat = new THREE.PointsMaterial({ color: 0xfff3d0, size: 2.2, sizeAttenuation: false, transparent: true, fog: false });
  langitMalam.add(new THREE.Points(bintang, bintangMat));
  const bulan = new THREE.Mesh(new THREE.SphereGeometry(2.3, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffeec2, fog: false }));
  bulan.position.set(12, 12.6, -40); langitMalam.add(bulan);

  const titikBulat = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#ffffffaa'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const taburan = (induk, n, warna, size, isi) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ color: warna, size, map: titikBulat, transparent: true, depthWrite: false });
    const p = new THREE.Points(g, m); p.frustumCulled = false; induk.add(p);
    const b = Array.from({ length: n }, () => [acak(-6, 6), acak(0.2, 3.6), acak(-4, 1.6), Math.random() * 9]);
    return { m, maju(t) { const a = g.attributes.position; b.forEach((q, i) => a.setXYZ(i, ...isi(q, t))); a.needsUpdate = true; } };
  };
  const kunang = taburan(hutan, 34, 0xffe37a, 0.12, ([x, y, z, f], t) => [x + Math.sin(t * 0.5 + f) * 0.6, y + Math.sin(t * 0.8 + f * 2) * 0.3, z + Math.cos(t * 0.4 + f) * 0.5]);
  const buih = taburan(laut, 60, 0xc9f4ff, 0.1, ([x, y, z, f], t) => [x + Math.sin(t + f) * 0.12, (y + f + t * 0.5) % 5, z]);

  // Laut: rumput laut & karang
  const pita = new THREE.PlaneGeometry(0.16, 1, 1, 10).translate(0, 0.5, 0);
  const pitaMat = goyang(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), '.28');
  banyak(laut, pita, pitaMat, 130, (i) => {
    const s = i % 2 ? 1 : -1; P.set(s * acak(1.6, 8), 0, acak(-7, -1)); S.set(1.2, acak(0.8, 2.6), 1); E.set(0, Math.random() * 3, 0); C.setHSL(acak(0.3, 0.42), 0.6, acak(0.2, 0.34));
  });
  const cabang = new THREE.ConeGeometry(0.11, 1, 7).translate(0, 0.5, 0);
  const warnaKarang = [0xe8604c, 0xf0a33c, 0xc75b93];
  banyak(laut, cabang, new THREE.MeshStandardMaterial({ roughness: 0.8 }), 90, (i) => {
    const g = i % 10, s = g % 2 ? 1 : -1; P.set(s * (2 + g * 0.42), 0, -0.9 - (g * 1.7) % 3.6); const u = acak(0.4, 0.95); S.set(u * 1.3, u, u * 1.3); E.set(acak(-0.7, 0.7), 0, acak(-0.7, 0.7)); C.set(warnaKarang[g % 3]);
  }, true);

  // Kota
  const kubus = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const polos = (warna, r = 0.9) => new THREE.MeshStandardMaterial({ color: warna, roughness: r });
  const benda = (induk, geo, mat, p, s = [1, 1, 1], rot = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.scale.set(...s); m.rotation.set(...rot); m.castShadow = m.receiveShadow = true; induk.add(m); return m;
  };
  const jendelaMat = ['#c9735a', '#d9b98a', '#7f9bb0', '#b8c0c4'].map((dinding) => {
    const buat = (malam) => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d');
      x.fillStyle = malam ? '#000' : dinding; x.fillRect(0, 0, 128, 256);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { x.fillStyle = malam ? (Math.random() < 0.4 ? '#ffc966' : '#000') : '#3a5468'; x.fillRect(9 + i * 30, 10 + j * 31, 20, 20); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    };
    return new THREE.MeshStandardMaterial({ map: buat(false), emissiveMap: buat(true), emissive: 0xffffff, roughness: 0.9 });
  });
  for (let i = 0; i < 17; i++) { const dpn = i % 2; benda(kota, kubus, jendelaMat[i % 4], [(i - 8) * 1.75, 0, dpn ? -8 : -11.5], [acak(2, 2.6), dpn ? acak(2.4, 4.4) : acak(5, 8), 2]); }
  benda(kota, kubus, polos(0x9da0a0), [0, 0, -5.4], [44, 0.14, 3.4]);
  for (let i = -8; i <= 8; i++) benda(kota, kubus, polos(0xf1efe6), [i * 1.7, 0, 2.5], [0.95, 0.008, 0.12]).castShadow = false;
  benda(kota, kubus, polos(0xf1efe6), [0, 0, -3.35], [44, 0.008, 0.09]).castShadow = false;
  const bohlam = new THREE.MeshStandardMaterial({ color: 0xfff0c4, emissive: 0xffd98a });
  for (const x of [-7.4, -3.5, 3.5, 7.4]) { benda(kota, new THREE.CylinderGeometry(0.04, 0.06, 3.1, 10), polos(0x2f363c), [x, 1.6, -4.1]); benda(kota, new THREE.SphereGeometry(0.17, 16, 12), bohlam, [x, 3.2, -4.1]); }
  for (const x of [-5.4, -1.6, 1.7, 5.5]) { benda(kota, batang, polos(0x5d4330), [x, 0, -5.4], [0.32, 0.26, 0.32]); benda(kota, rimbun, polos(0x3f7d3a), [x, 1.75, -5.4], [0.75, 0.8, 0.75]); }

  // Proyek
  for (const [x, z, s, h] of [[-5.2, -5, 2.4, 1.5], [4.8, -5.5, 2.8, 1.7], [0.4, -8, 3.5, 1.5], [-9, -7, 3, 1.8], [9.5, -7, 3, 2]]) benda(proyek, rimbun, polos(0x8f6237, 1), [x, 0, z], [s, h, s * 0.8]);
  for (const [x, z] of [[-3.3, -1.6], [-2.4, -2.5], [3.5, -1.5], [2.6, -2.7], [-4, 0.7], [4.3, 0.6]]) {
    benda(proyek, new THREE.ConeGeometry(0.16, 0.5, 20), polos(0xf2641c, 0.6), [x, 0.27, z]); benda(proyek, new THREE.CylinderGeometry(0.075, 0.108, 0.13, 20), polos(0xffffff, 0.6), [x, 0.31, z]); benda(proyek, kubus, polos(0xf2641c, 0.6), [x, 0, z], [0.4, 0.04, 0.4]);
  }
  for (const s of [1, -1]) { for (let i = 0; i < 6; i++) benda(proyek, kubus, polos(i % 2 ? 0xffffff : 0xe33d25, 0.6), [s * 4.6 + (i - 2.5) * 0.3, 0.5, -3.1], [0.3, 0.24, 0.07]); for (const d of [-0.7, 0.7]) benda(proyek, kubus, polos(0x33383d), [s * 4.6 + d, 0, -3.1], [0.08, 0.75, 0.08]); }
  { const kn = polos(0xf0b323, 0.6), x = -6.4, z = -12; benda(proyek, kubus, kn, [x, 0, z], [0.35, 9, 0.35]); benda(proyek, kubus, kn, [x + 2.6, 8.2, z], [9, 0.3, 0.3]); benda(proyek, kubus, polos(0x777d82), [x - 1.6, 7.5, z], [0.9, 0.8, 0.6]); benda(proyek, kubus, polos(0x222222), [x + 5, 5.4, z], [0.04, 2.8, 0.04]); benda(proyek, kubus, kn, [x + 5, 5, z], [0.7, 0.4, 0.4]); }
  for (let i = 0; i < 6; i++) benda(proyek, new THREE.CylinderGeometry(0.26, 0.26, 2.2, 22, 1, false), polos(0x9aa3a8), [5.9 + [0, 0.54, 1.08, 0.27, 0.81, 0.54][i], [0.26, 0.26, 0.26, 0.72, 0.72, 1.18][i], -3.9], [1, 1, 1], [Math.PI / 2, 0, 0]);

  // Sirkuit
  for (let i = -16; i <= 16; i++) benda(sirkuit, kubus, polos(i % 2 ? 0xffffff : 0xd8231f, 0.7), [i * 0.7, 0, -2.9], [0.7, 0.05, 0.42]);
  benda(sirkuit, kubus, polos(0x4b8b37), [0, 0, -6.2], [60, 0.03, 6.1]); benda(sirkuit, kubus, polos(0xffffff), [0, 0, 2.3], [44, 0.008, 0.1]).castShadow = false;
  for (let i = -10; i <= 10; i++) for (let j = 0; j < 2; j++) benda(sirkuit, new THREE.TorusGeometry(0.19, 0.09, 10, 20), polos(i % 3 ? 0x232427 : j ? 0xffffff : 0xd8231f), [i * 0.62, 0.11 + j * 0.17, -4.3], [1, 1, 1], [Math.PI / 2, 0, 0]);
  for (let j = 0; j < 6; j++) benda(sirkuit, kubus, polos(j % 2 ? 0x8a949c : 0xa8b1b8), [0, 0, -8 - j * 0.7], [26, 0.8 + j * 0.5, 0.7]);
  banyak(sirkuit, new THREE.CapsuleGeometry(0.11, 0.2, 3, 8).translate(0, 0.2, 0), polos(0xffffff), 300, () => { const j = Math.floor(Math.random() * 6); P.set(acak(-12, 12), 0.8 + j * 0.5, -7.9 - j * 0.7); C.setHSL(Math.random(), 0.75, acak(0.35, 0.6)); });
  for (const x of [-5.5, 5.5]) { benda(sirkuit, kubus, polos(0x30363c), [x, 0, -5], [0.14, 3.6, 0.14]); }
  for (let i = 0; i < 22; i++) for (let j = 0; j < 2; j++) benda(sirkuit, kubus, polos((i + j) % 2 ? 0x16181a : 0xffffff, 0.7), [-5.25 + i * 0.5, 2.9 + j * 0.35, -5], [0.5, 0.35, 0.08]);

  const ambien = new THREE.HemisphereLight(), surya = new THREE.DirectionalLight(0xfff0d0, 0), rim = new THREE.DirectionalLight(0x8fb8ff, 0.5);
  surya.position.set(3.5, 7, 5); surya.castShadow = true; surya.shadow.mapSize.set(2048, 2048); surya.shadow.bias = -0.0006; surya.shadow.normalBias = 0.03;
  Object.assign(surya.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 20 });
  rim.position.set(3, 5, -6);
  scene.add(ambien, surya, rim);

  const a1 = new THREE.Color(), a2 = new THREE.Color();
  return {
    atur(tempat, siang, t, redup = 1) {
      const L = LANGIT[tempat], sea = tempat === 'laut';
      for (const n in tempatnya) tempatnya[n].visible = n === tempat;
      langitMalam.visible = !sea; jendelaMat.forEach((m) => (m.emissiveIntensity = (1 - siang) * 0.9)); bohlam.emissiveIntensity = (1 - siang) * 2.2;
      angin.value = t;
      grad.atas.value.copy(a1.set(L.malam[0])).lerp(a2.set(L.siang[0]), siang);
      grad.bawah.value.copy(a1.set(L.malam[1])).lerp(a2.set(L.siang[1]), siang);
      scene.fog.color.copy(grad.bawah.value); scene.fog.near = sea ? 6 : 9; scene.fog.far = sea ? 22 : 34;
      tanahMat.color.set(L.tanah);
      ambien.color.set(sea ? 0x9fe4ff : 0xbfd8ff).lerp(a1.set(0xffffff), siang * 0.6); ambien.groundColor.set(0x3a4a3a);
      ambien.intensity = 0.16 * redup + siang * 1.7;
      surya.intensity = siang * 3.2; surya.castShadow = siang > 0.02;
      rim.intensity = 0.55 * redup + siang * 0.5;
      bintangMat.opacity = 1 - siang; bulan.visible = siang < 0.5; bulan.position.y = 12.6 - siang * 22;
      kunang.m.opacity = (1 - siang) * (0.65 + 0.35 * Math.sin(t * 2)); buih.m.opacity = 0.35 + siang * 0.4;
      kunang.maju(t); buih.maju(t);
    },
  };
}
