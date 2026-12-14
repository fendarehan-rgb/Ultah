// Membuat services/worker/src/storefront.generated.js dari public/index.html, public/css/style.css, public/js/app.js.
// Worker menyajikan toko dari string ini. JANGAN edit file hasilnya; edit file di public/ lalu jalankan skrip ini
// (otomatis saat deploy lewat [build] di wrangler.toml). Memakai JSON.stringify supaya karakter seperti $$ tidak rusak.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(root, p), 'utf8');
const html = read('public/index.html');
const css = read('public/css/style.css');
const js = read('public/js/app.js');

const LINK = '<link rel="stylesheet" href="./css/style.css">';
const SCRIPTS = '<script src="./js/config.js"></script><script src="./js/app.js"></script>';
for (const [name, s] of [['link css', LINK], ['script config/app', SCRIPTS]]) {
  if (!html.includes(s)) { console.error(`[storefront] GAGAL: public/index.html tidak memuat "${name}" persis seperti yang diharapkan`); process.exit(1); }
}
const out = `// DIHASILKAN OTOMATIS oleh scripts/embed-storefront.mjs. Jangan diedit.
export const STORE_HTML = ${JSON.stringify(html)};
export const STORE_CSS = ${JSON.stringify(css)};
export const STORE_JS = ${JSON.stringify(js)};
export const STORE_LINK = ${JSON.stringify(LINK)};
export const STORE_SCRIPTS = ${JSON.stringify(SCRIPTS)};
`;
writeFileSync(join(root, 'services', 'worker', 'src', 'storefront.generated.js'), out);
console.log(`[storefront] OK (${html.length + css.length + js.length} karakter)`);
