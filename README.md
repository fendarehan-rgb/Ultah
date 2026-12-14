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
