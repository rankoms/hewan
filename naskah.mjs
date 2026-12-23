// Menulis daftar kalimat untuk direkam: node naskah.mjs > naskah.json
import { NASKAH } from './src/naskah.js';
console.log(JSON.stringify(Object.fromEntries(NASKAH), null, 1));
