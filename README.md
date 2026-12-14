# Ultah

Repository untuk platform pembuat dan penyimpan template ucapan digital.

## Struktur

- `index.html` — template ucapan utama yang sedang dipakai production.
- `templates/` — koleksi template ucapan yang bisa dikembangkan.
  - `templates/scrapbook/` — template versi scrapbook/eksperimen.
- `studio/builder/` — halaman pembuat ucapan dan aset pendukungnya.
- `assets/media/` — aset media demo: foto, karakter, audio, dan video.
- `services/worker/` — Cloudflare Worker utama untuk platform.
- `archive/` — kode lama yang masih disimpan untuk referensi, tetapi tidak dipakai production.
- `wrangler.toml` — konfigurasi deployment Cloudflare Worker.

## Catatan

Data harapan tidak disimpan lagi di repository. Penyimpanan harapan menggunakan Supabase Database, sedangkan media menggunakan Supabase Storage.

Jangan menaruh data pribadi, token rahasia, atau hasil input pengguna ke repository.

## Menambah template

Semua template ada di satu folder: `public/templates/`. Tiap template = satu folder berisi dua file:

```
public/templates/nama-template/
  index.html       ← halaman template (membaca window.ORDER_CONFIG, lihat template lain sebagai contoh)
  template.json    ← nama, kategori, deskripsi, fitur, dll.
```

Contoh `template.json`:

```json
{
  "nama": "Pastel Ulang Tahun",
  "kategori": "ulang-tahun",
  "deskripsi": "Satu kalimat tentang template ini.",
  "fitur": ["Fitur 1", "Fitur 2", "Fitur 3"],
  "harga": 15000,
  "warna": "#8B5A2B",
  "urutan": 3
}
```

- `kategori`: `ulang-tahun`, `anniversary`, `confession`, atau `spesial`.
- Nama folder: huruf kecil, angka, dan tanda strip (contoh `pastel-ulang-tahun`). Folder berawalan `_` diabaikan.
- Setelah di-push, template otomatis muncul di kartu "Template" dan di formulir pesanan. Daftarnya (`public/templates/index.json`) dibuat otomatis saat deploy oleh `scripts/build-templates.mjs`. Menjalankannya sendiri: `node scripts/build-templates.mjs`.
- Tombol "Coba demo" membuka `/c/nama-template` dengan data dan media contoh dari `public/templates/_contoh/` (ganti file di sana kalau mau contoh lain).
- Folder yang salah (tanpa `template.json`, nama tidak valid) dilewati dengan peringatan di log build, dan tidak menggagalkan deploy.
