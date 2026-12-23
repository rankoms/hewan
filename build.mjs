// Menggabungkan src/ menjadi satu index.html yang bisa dibuka langsung tanpa internet.
import { build } from 'esbuild';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { NASKAH } from './src/naskah.js';

// Rekaman hanya dipakai bila kalimatnya masih sama dengan saat direkam.
const direkam = existsSync('rekaman/naskah.json') ? JSON.parse(readFileSync('rekaman/naskah.json', 'utf8')) : {};
const rekaman = {}, belum = [];
for (const [id, teks] of NASKAH) {
  if (direkam[id] === teks && existsSync(`rekaman/${id}.mp3`)) rekaman[teks] = 'data:audio/mpeg;base64,' + readFileSync(`rekaman/${id}.mp3`, 'base64');
  else belum.push(id);
}
if (belum.length) console.warn(`Belum direkam (${belum.length}): ${belum.join(', ')}`);
const sisipan = {
  name: 'rekaman',
  setup(b) {
    b.onResolve({ filter: /^rekaman$/ }, () => ({ path: 'rekaman', namespace: 'rekaman' }));
    b.onLoad({ filter: /.*/, namespace: 'rekaman' }, () => ({ contents: JSON.stringify(rekaman), loader: 'json' }));
  },
};

const opsi = { bundle: true, minify: true, write: false, plugins: [sisipan], loader: { '.woff2': 'dataurl' } };
const js = (await build({ ...opsi, entryPoints: ['src/main.js'], format: 'iife' })).outputFiles[0].text;
const css = (await build({ ...opsi, entryPoints: ['src/style.css'] })).outputFiles[0].text;
const html = readFileSync('src/index.html', 'utf8')
  .replace('/*CSS*/', () => css)
  .replace('/*JS*/', () => js.replaceAll('</script', '<\\/script'));
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
