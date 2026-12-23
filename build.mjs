// Menggabungkan src/ menjadi satu index.html yang bisa dibuka langsung tanpa internet.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const opsi = { bundle: true, minify: true, write: false, loader: { '.woff2': 'dataurl' } };
const js = (await build({ ...opsi, entryPoints: ['src/main.js'], format: 'iife' })).outputFiles[0].text;
const css = (await build({ ...opsi, entryPoints: ['src/style.css'] })).outputFiles[0].text;
const html = readFileSync('src/index.html', 'utf8')
  .replace('/*CSS*/', () => css)
  .replace('/*JS*/', () => js.replaceAll('</script', '<\\/script'));
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
