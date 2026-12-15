// Membuat public/templates/index.json dari folder public/templates/<id>/ (butuh index.html + template.json).
// Folder yang namanya diawali "_" atau "." diabaikan (mis. _contoh = media contoh untuk demo).
// Dijalankan otomatis saat deploy (lihat [build] di wrangler.toml). Tidak pernah membuat deploy gagal.
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'templates');
const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const KATEGORI = ['ulang-tahun', 'anniversary', 'confession', 'spesial'];
const out = [];

for (const id of readdirSync(dir).sort()) {
  if (id.startsWith('_') || id.startsWith('.') || !statSync(join(dir, id)).isDirectory()) continue;
  const skip = why => console.warn(`[templates] LEWATI "${id}": ${why}`);
  if (!ID_RE.test(id)) { skip('nama folder harus huruf kecil/angka/strip, contoh: ulang-tahun-pastel'); continue; }
  if (!existsSync(join(dir, id, 'index.html'))) { skip('tidak ada index.html'); continue; }
  if (!existsSync(join(dir, id, 'template.json'))) { skip('tidak ada template.json'); continue; }
  let m;
  try { m = JSON.parse(readFileSync(join(dir, id, 'template.json'), 'utf8')); } catch (e) { skip('template.json tidak valid: ' + e.message); continue; }
  const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  if (!str(m.nama, 60)) { skip('"nama" wajib diisi'); continue; }
  out.push({
    id,
    nama: str(m.nama, 60),
    kategori: KATEGORI.includes(m.kategori) ? m.kategori : 'ulang-tahun',
    deskripsi: str(m.deskripsi, 240),
    fitur: Array.isArray(m.fitur) ? m.fitur.map(f => str(f, 80)).filter(Boolean).slice(0, 6) : [],
    harga: Number.isFinite(m.harga) && m.harga >= 0 ? m.harga : 15000,
    warna: /^#[0-9a-fA-F]{6}$/.test(m.warna || '') ? m.warna : '#161311',
    urutan: Number.isFinite(m.urutan) ? m.urutan : 999,
    base: m.base && typeof m.base === 'object' ? m.base : {},
    contoh: m.contoh && typeof m.contoh === 'object' ? m.contoh : {},
    editor: m.editor && typeof m.editor === 'object' && Array.isArray(m.editor.pages) ? m.editor : null
  });
}
out.sort((a, b) => a.urutan - b.urutan || a.nama.localeCompare(b.nama));
writeFileSync(join(dir, 'index.json'), JSON.stringify({ templates: out }, null, 2) + '\n');
console.log(`[templates] ${out.length} template: ${out.map(t => t.id).join(', ') || '(kosong)'}`);
