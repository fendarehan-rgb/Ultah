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
  { slot: 'lagu1', kind: 'audio', label: 'Lagu pembuka', hint: 'Diputar dari awal sampai video' },
  { slot: 'video', kind: 'video', label: 'Video', hint: 'Video pendek, disarankan berbentuk persegi' },
  { slot: 'lagu2', kind: 'audio', label: 'Lagu penutup', hint: 'Diputar saat foto dan pesan akhir' }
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

export const TEMPLATES = [
  {
    id: 'malam-berbintang',
    nama: 'Malam Berbintang',
    deskripsi: 'Langit malam, kado yang dibuka dengan goyangan HP, lalu video dan foto.',
    harga: 15000,
    path: '/templates/malam-berbintang/index.html',          // halaman template di GitHub Pages
    contoh: '/templates/malam-berbintang/index.html',
    gambar: 'img/malam-berbintang.jpg',
    base: { tampilkanKarakter: false, karakter: [] }
  },
  {
    id: 'scrapbook',
    nama: 'Scrapbook',
    deskripsi: 'Kertas kraft dan polaroid: gosok untuk membuka, amplop, kado, video, foto.',
    harga: 15000,
    path: '/templates/scrapbook/index.html',
    contoh: '/templates/scrapbook/index.html',
    gambar: 'img/scrapbook.jpg',
    base: { karakter: [] }
  }
];

export const getTemplate = id => TEMPLATES.find(t => t.id === id) || null;

export function publicTemplate(t, pagesBase) {
  return {
    id: t.id, nama: t.nama, deskripsi: t.deskripsi, harga: t.harga,
    contohUrl: pagesBase + t.contoh, gambar: t.gambar
  };
}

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
  return {
    ...tpl.base,
    ...order.fields,
    foto: ['foto1', 'foto2', 'foto3'].map(url),
    lagu1: url('lagu1'),
    video: url('video'),
    lagu2: url('lagu2'),
    wishesApi: `${origin}/api/s/${order.slug}/wish`
  };
}
