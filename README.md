# Ultah

Repository untuk platform pembuat dan penyimpan template ucapan digital.

## Struktur

- `index.html` — template ucapan utama yang sedang dipakai production.
- `templates/` — koleksi template ucapan yang bisa dikembangkan.
  - `templates/scrapbook/` — template versi scrapbook/eksperimen.
- `studio/builder/` — halaman pembuat ucapan dan aset pendukungnya.
- `assets/media/` — (kosong) tempat media halaman pribadi v1; tidak dipakai platform.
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

## Sumber tampilan (frontend)

**Satu-satunya sumber tampilan toko adalah `public/`** (`index.html`, `css/style.css`, `js/app.js`, `js/config.js`).
- `/` disajikan langsung sebagai aset statis dari `public/`.
- `/pesan` disajikan Worker dari salinan tertanam `services/worker/src/storefront.generated.js`. File itu dibuat otomatis dari `public/` oleh `scripts/embed-storefront.mjs` (dijalankan oleh `[build]` di `wrangler.toml`). Jangan diedit tangan. Setelah mengubah `public/`, jalankan `node scripts/embed-storefront.mjs` lalu commit hasilnya.
- Dashboard admin berada di `public/admin/` dan dilayani Worker di `/admin/`. Direktori lama `dashboard/` hanya menyimpan petunjuk lokasi dan ikon.
- Pembatas laju (per IP, 1 jam): 10 pesanan, 60 unggahan, 20 pembayaran, 20 harapan. Tanggal harapan = satu tahun dari hari kirim. Lagu opsional (kosong = lagu contoh); foto 1-3 dan video wajib.

## Alur pemesanan

Home (`/`) = etalase: hero, cara kerja, katalog template, harga, FAQ.
Kartu template punya "Coba demo" (`/c/<id>`, tab baru) dan "Gunakan template ini" (`/pesan?template=<id>`).
`/pesan` = editor langsung, detail pesanan, konfirmasi, dan invoice.

## Live editor: bagian `editor` di `template.json`

Editor memakai halaman template yang sama (`/c/<id>?editor=1`) di dalam iframe. Pelanggan hanya mengisi data terstruktur (`nama`, `intro`, `foto1`, dst.), tidak pernah HTML. Lengkapi bagian `editor` sebelum menawarkan template untuk dipesan.

```json
"editor": {
  "pages": [
    { "label": "Pembuka", "sel": "#h0" },
    { "label": "Kado", "sel": "#h1", "add": [{ "sel": "#h1", "cls": "show" }], "hide": [] }
  ],
  "fields": { "nama": [{ "sel": "#nama", "page": 1 }], "ucapan": [{ "sel": "#msg", "tpl": "{v}", "page": 1 }] },
  "media":  { "foto1": { "sel": "#fotos img", "index": 0, "page": 3 } }
}
```

- `pages`: halaman template yang bisa dibuka lewat tab. `sel` = elemen halaman, `add` = kelas yang ditambahkan supaya isinya terlihat, `hide` = elemen yang disembunyikan.
- `fields`: kunci data → elemen teks yang berubah saat diketik (`tpl` memakai `{v}`), dan `page` = nomor halaman di `pages`.
- `media`: petakan `foto1`, `foto2`, `foto3` dan `video` ke elemen gambar dan video, masing-masing dengan `sel` dan indeks `page`.
- Elemen yang terdaftar diberi garis putus-putus dan label. Ketuk teks untuk mengetik di tempat, atau ketuk foto dan video untuk memilih file. Ketuk di luar teks untuk menyimpan atau tekan Escape untuk membatalkan.

## Dashboard pesanan

Dashboard baca-saja tersedia di `/admin/` pada domain Worker. Gunakan domain deployment yang sama dengan toko. Akses database dan Storage dilakukan Worker setelah memverifikasi sesi Supabase Auth dan mencocokkan ID pengguna dengan konfigurasi admin.

### Aktivasi

1. Di proyek Supabase yang menyimpan tabel `orders`, buka **Authentication → Users**. Buat atau pilih pengguna email dan kata sandi milik admin yang sudah dikonfirmasi. Salin **User UID** dari akun itu. Akun ini terpisah dari login dashboard Supabase.
2. Di Cloudflare **Workers & Pages → sampaikan → Settings → Variables and Secrets**, tambahkan variabel teks `ADMIN_USER_ID` dengan nilai UID tersebut. Pastikan secret `SUPABASE_SERVICE_KEY` sudah ada di Worker. Hanya gunakan publishable key untuk `SUPABASE_PUBLISHABLE_KEY`. Jangan menyimpan kata sandi atau service key di Git, HTML, atau JavaScript publik.
3. Deploy Worker dan aset dari revisi yang sama. Jika memakai preview, atur variabel secara terpisah. Aktifkan akses hanya pada deployment tepercaya karena preview dapat memakai database produksi.
4. Buka `/admin/`, masuk dengan akun dari langkah 1, lalu cari nomor invoice lengkap atau sebagian. Periksa bahwa akun lain ditolak. Untuk mencabut akses, hapus atau ubah `ADMIN_USER_ID` dan terapkan konfigurasi Worker.

Halaman memuat 20 pesanan terbaru per halaman. Status menunggu lebih dari tujuh hari ditampilkan sebagai kedaluwarsa tanpa mengubah database. Status lunas saat ini berasal dari simulasi. Media dimuat saat tombolnya dipilih, termasuk untuk pesanan yang masih menunggu. Tautan ucapan hanya muncul untuk pesanan yang sudah terbit.

Sesi disimpan dalam memori tab. Setelah memuat ulang halaman atau saat sesi habis, masuk kembali. Tombol Keluar menghapus data di tab dan meminta Supabase menutup sesi lokal. Kebijakan akses tabel tetap mengikuti `supabase/orders.sql`. Tidak diperlukan tabel tambahan.

### Jika login berhenti sebelum pemeriksaan kata sandi

Gunakan domain produksi terbaru dari **Workers & Pages → sampaikan → Domains & Routes**. Buka `/admin/` pada domain tersebut. Tautan preview dari PR dapat menunjuk ke versi lama dengan konfigurasi berbeda.

Jika halaman menyebut variabel yang hilang, buka **Settings → Variables and Secrets** pada Worker produksi. Periksa nama persisnya, simpan perubahan dan terapkan deploy. Gunakan variabel runtime, bukan variabel build. UID yang sudah terhapus perlu diisi kembali. Pengaturan `keep_vars = true` mempertahankan variabel dashboard pada deploy berikutnya. Simpan `SUPABASE_SERVICE_KEY` hanya sebagai Secret. Jangan salin secret produksi ke preview untuk menguji login.
