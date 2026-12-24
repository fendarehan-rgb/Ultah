/* ==========================================================================
   Sampaikan: SATU-SATUNYA file yang perlu kamu edit.
   Kontak dan rekening di bawah masih DATA CONTOH. Ganti dulu sebelum demoMode dimatikan.
   ========================================================================== */

window.SAMPAIKAN = {
  demoMode: true,
  brand: 'Sampaikan',
  domain: location.host + '/u',
  whatsappAdmin: '6281234567890',
  instagram: '@sampaikan.id',
  hours: '08.00 – 22.00 WIB',
  payment: {
    qris: { image: '', merchantName: 'Sampaikan Digital Creative', nmid: '' },
    banks: [
      { bank: 'BCA', number: '8820451920', holder: 'Sampaikan Digital Studio' },
      { bank: 'Bank Mandiri', number: '1370019283745', holder: 'Sampaikan Digital Studio' }
    ],
    ewallet: { label: 'DANA / GoPay / OVO / ShopeePay', number: '081234567890', holder: 'Sampaikan Studio' }
  },
  defaults: { template: 'tpl-anniv-letter', package: 'pkg-istimewa' },
  categories: [
    { id: 'ulang-tahun', label: 'Ulang tahun' },
    { id: 'anniversary', label: 'Anniversary' },
    { id: 'confession',  label: 'Confession' },
    { id: 'spesial',     label: 'Wisuda & spesial' }
  ],
  // Template TIDAK diisi di sini. Otomatis dari folder public/templates/<nama>/ (lihat README, bagian "Menambah template").
  templates: []
  // Harga paket dan tambahan ada di public/pricing.json (dibaca toko DAN Worker).
};
