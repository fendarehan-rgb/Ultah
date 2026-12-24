# sampaikan (Worker pembuat ucapan)

Backend untuk halaman `/buat/`: menerima pesanan, menyimpan foto/lagu/video di R2, data pesanan di KV,
menjalankan pembayaran **simulasi**, lalu menyajikan hasilnya di `https://<worker>/u/<nama-penerima>`.

## Alur
1. `GET /api/templates` → daftar template, kolom isian, batas ukuran file.
2. `POST /api/orders` → membuat pesanan (status pending, hangus 7 hari kalau tidak dibayar).
3. `PUT /api/orders/:id/media/:slot` → unggah tiap file (streaming langsung ke R2).
4. `POST /api/orders/:id/pay` → bayar (simulasi), membuat slug dari nama penerima (`rasya-zidan`, kembar jadi `-2`, `-3`).
5. `GET /u/:slug` → mengambil template dari GitHub Pages dan menyisipkan `window.ORDER_CONFIG`.
6. `GET /m/:id/:slot` → file media (mendukung Range, jadi video bisa di-seek di iOS).
7. Harapan penerima: `POST /api/s/:slug/wish`; pemilik membacanya lewat `GET /api/orders/:id/wishes` + token.

Sumber data pesanan adalah tabel Supabase `orders`; KV hanya salinan dan indeks slug. Worker **wajib** punya secret `SUPABASE_SERVICE_KEY`.
`POST /api/orders` mengembalikan `manageToken`; upload dan `pay` harus mengirimnya di header `X-Manage-Token`.
Harga hanya dari `public/pricing.json` (paket + tambahan), dihitung Worker dan disimpan di `orders.fields.order`. `harga` di `template.json` hanya untuk pesanan lama.
Tes: `node --test --experimental-test-module-mocks services/worker/test/*.test.mjs`

## Deploy pertama kali
Butuh akun Cloudflare dengan **R2 sudah diaktifkan** (Dashboard → R2) dan bucket `ultah-studio-media`.
KV sudah dibuat (`sampaikan-db`, id-nya ada di `wrangler.toml`).
Kalau Worker dibangun otomatis dari Git (Workers Builds), cukup push: deploy berjalan sendiri.

```bash
npx wrangler login
npx wrangler deploy      # dijalankan dari akar repo; konfigurasinya di wrangler.toml
```

Alamat Worker (`https://sampaikan.fendarehan-ultah.workers.dev`) langsung menampilkan menu pembuat ucapan.
Isi halamannya diambil dari GitHub Pages (`/buat/`), jadi mengubah `buat/index.html` cukup lewat push, tanpa deploy ulang Worker.
Kalau nama atau alamat Worker berubah, sesuaikan `name` di `wrangler.toml` dan `CONFIG.api` di `buat/index.html`.

Pengaturan di `wrangler.toml` (akar repo): `PAGES_BASE` (alamat GitHub Pages) dan `ALLOWED_ORIGINS` (siapa yang boleh memanggil API).

## Uji lokal
```bash
npx wrangler dev --local --var ALLOWED_ORIGINS:'*' --var PAGES_BASE:http://localhost:8123
# di terminal lain, dari root repo:
npx http-server -p 8123 .
# buka http://localhost:8123/buat/index.html?api=http://localhost:8787
```

## Mengganti pembayaran simulasi dengan yang sungguhan
Ubah hanya `src/payments.js` (petunjuk di dalam file): buat transaksi ke Midtrans/Xendit, kembalikan
`{ status: 'pending', paymentUrl }`, lalu tambahkan endpoint webhook yang menandai pesanan lunas.

## Template dan catatan penting
- Template memakai halaman `index.html` (Malam Berbintang) dan `v2/index.html` (Scrapbook) di GitHub Pages.
  **Mengubah dua file itu juga mengubah semua ucapan pelanggan.** Pertahankan nama kunci di `CONFIG`, atau
  salin dulu ke folder khusus template kalau mau mengedit versi pribadimu.
- Pesanan menimpa `CONFIG` lewat `window.ORDER_CONFIG`. Karakter stiker tidak dipakai di pesanan pelanggan.
- Batas file: foto 6 MB, lagu 12 MB, video 40 MB. Semua 6 file wajib diisi.

## Belum ada (sebaiknya ditambah sebelum dibuka untuk umum)
- Pembatasan laju (rate limit) / Turnstile agar unggahan tidak disalahgunakan.
- Pembersihan file R2 dari pesanan yang tidak pernah dibayar (data KV-nya hangus sendiri, filenya belum).
- Akun/login untuk pembeli. Saat ini link, QR, dan token harapan hanya tersimpan di browser pembeli.
- Slug memakai KV (konsistensi akhir): dua pesanan nama sama dalam hitungan detik berisiko bentrok. D1 menyelesaikannya.
