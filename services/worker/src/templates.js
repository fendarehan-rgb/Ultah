// Daftar template + aturan isian. Sumber kebenaran tunggal: frontend membaca ini lewat GET /api/templates.

const MB = 1024 * 1024;

export const LIMITS = { image: 6 * MB, audio: 12 * MB, video: 40 * MB };

export const ALLOWED_TYPES = {
  image: ['image/jpeg', 'image/png', 'image/webp'],
  audio: ['audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/x-m4a', 'audio/ogg', 'audio/wav', 'audio/x-wav'],
  video: ['video/mp4', 'video/webm', 'video/quicktime']
};

// Slot media yang dibutuhkan semua template saat ini.
export const MEDIA = [
  { slot: 'foto1', kind: 'image', label: 'Foto 1', hint: 'Foto utama, tampil paling besar' },
  { slot: 'foto2', kind: 'image', label: 'Foto 2' },
  { slot: 'foto3', kind: 'image', label: 'Foto 3' },
  { slot: 'lagu1', kind: 'audio', optional: true, label: 'Lagu pembuka', hint: 'Opsional. Diputar dari awal sampai video' },
  { slot: 'video', kind: 'video', label: 'Video', hint: 'Video pendek, disarankan berbentuk persegi' },
  { slot: 'lagu2', kind: 'audio', optional: true, label: 'Lagu penutup', hint: 'Opsional. Diputar saat foto dan pesan akhir' }
];
export const SLOTS = new Set(MEDIA.map(m => m.slot));

export const FIELDS = [
  { key: 'nama', label: 'Nama penerima', type: 'text', max: 40, required: true, placeholder: 'Contoh: Rasya Zidan' },
  { key: 'dari', label: 'Dari (namamu)', type: 'text', max: 40, required: true, placeholder: 'Contoh: Fenda' },
  { key: 'intro', label: 'Kalimat pembuka', type: 'text', max: 80, default: 'Ada kado kecil buat kamu.' },
  { key: 'ucapan', label: 'Ucapan ulang tahun', type: 'textarea', max: 200, default: 'Selamat ulang tahun! Semoga harimu menyenangkan.' },
  { key: 'teksVideo', label: 'Kalimat sebelum video', type: 'text', max: 100, default: 'Ada yang mau ku tunjukkan.' },
  { key: 'kataHadiah', label: 'Pesan di akhir', type: 'textarea', max: 600, default: 'Terima kasih sudah jadi bagian dari ceritaku. Semoga semua harapanmu terwujud.' }
];

/* ---------- template: dibaca dari public/templates/index.json (dibuat scripts/build-templates.mjs) ---------- */
const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
let cache = { at: 0, list: [] };
export async function loadTemplates(env, origin) {
  if (cache.list.length && Date.now() - cache.at < 30000) return cache.list;
  try {
    const res = await env.ASSETS.fetch(new Request(origin + '/templates/index.json'));
    if (res.ok) {
      const j = await res.json();
      const list = (j.templates || []).filter(t => t && ID_RE.test(t.id)).map(t => ({
        ...t, path: `/templates/${t.id}/index.html`, harga: Number(t.harga) || 15000, base: t.base || {}, contoh: t.contoh || {}
      }));
      cache = { at: Date.now(), list };
    }
  } catch (e) { console.error('loadTemplates', e); }
  return cache.list;
}
export const getTemplate = async (env, origin, id) => (await loadTemplates(env, origin)).find(t => t.id === id) || null;

export const publicTemplate = t => ({
  id: t.id, nama: t.nama, kategori: t.kategori, deskripsi: t.deskripsi, fitur: t.fitur || [],
  harga: t.harga, warna: t.warna, contohUrl: `/c/${t.id}`
});

export const kindOf = slot => (MEDIA.find(m => m.slot === slot) || {}).kind || null;

const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function validateFields(input) {
  const values = {}, errors = {};
  for (const f of FIELDS) {
    let v = typeof input?.[f.key] === 'string' ? input[f.key].replace(CTRL, '').trim() : '';
    if (f.type === 'text') v = v.replace(/\s+/g, ' ');
    if (!v && f.required) { errors[f.key] = `${f.label} wajib diisi.`; continue; }
    if (!v && f.default) v = f.default;
    if (v.length > f.max) { errors[f.key] = `${f.label} maksimal ${f.max} karakter.`; continue; }
    values[f.key] = v;
  }
  return { values, errors };
}

// Susun objek CONFIG yang disisipkan ke halaman template (window.ORDER_CONFIG).
export function buildConfig(tpl, order, origin) {
  const url = slot => `${origin}/m/${order.id}/${slot}`;
  const has = slot => !Array.isArray(order.media) || order.media.includes(slot);   // pesanan lama tanpa catatan: anggap ada
  return {
    ...tpl.base,
    // Hanya kolom template: data pesanan (WhatsApp, paket, harga) tidak boleh ikut ke halaman publik.
    ...Object.fromEntries(FIELDS.filter(f => f.key in order.fields).map(f => [f.key, order.fields[f.key]])),
    foto: ['foto1', 'foto2', 'foto3'].map(url),
    // Lagu opsional: kalau tidak diunggah, pakai lagu contoh bawaan (bukan file pelanggan).
    lagu1: has('lagu1') ? url('lagu1') : `${origin}/templates/_contoh/lagu1.mp3`,
    video: url('video'),
    lagu2: has('lagu2') ? url('lagu2') : `${origin}/templates/_contoh/lagu2.mp3`,
    wishesApi: `${origin}/api/s/${order.slug}/wish`
  };
}

// Config untuk halaman contoh (/c/:id): data dan media contoh dari public/templates/_contoh/
export function buildDemoConfig(tpl, origin) {
  const m = `${origin}/templates/_contoh`;
  const fields = {};
  for (const f of FIELDS) fields[f.key] = f.default || '';
  fields.nama = 'Nama Penerima'; fields.dari = 'Pengirim';
  return {
    ...tpl.base, ...fields, ...tpl.contoh,
    foto: [1, 2, 3].map(i => `${m}/foto${i}.jpg`),
    lagu1: `${m}/lagu1.mp3`, video: `${m}/video.mp4`, lagu2: `${m}/lagu2.mp3`,
    wishesApi: `${origin}/api/s/demo/wish`
  };
}

/* ---------- harga: satu sumber, public/pricing.json ---------- */
export async function loadPricing(env, origin) {
  const res = await env.ASSETS.fetch(new Request(origin + '/pricing.json'));
  if (!res.ok) throw new Error('pricing.json tidak bisa dimuat');
  const p = await res.json();
  const ok = x => x && x.id && Number.isInteger(x.price) && x.price >= 0;
  if (!p.packages?.length || !p.packages.every(ok) || !(p.addons || []).every(ok)) throw new Error('pricing.json tidak valid');
  return { packages: p.packages, addons: p.addons || [] };
}
export const defaultPackage = p => p.packages.find(x => x.recommended) || p.packages[0];

// Harga dihitung dari ID saja; angka kiriman browser tidak pernah dipakai.
export function quote(pricing, packageId, addonIds) {
  const paket = packageId ? pricing.packages.find(x => x.id === packageId) : defaultPackage(pricing);
  if (!paket) return { error: 'Paket tidak ditemukan.' };
  const ids = [...new Set(Array.isArray(addonIds) ? addonIds : [])];
  const addons = ids.map(id => pricing.addons.find(a => a.id === id));
  if (addons.some(a => !a)) return { error: 'Tambahan tidak ditemukan.' };
  return { packageId: paket.id, packageName: paket.name, addons: ids, harga: addons.reduce((n, a) => n + a.price, paket.price) };
}
