/* ==========================================================================
   Sampaikan: SATU-SATUNYA file yang perlu kamu edit.
   Isi di bawah masih DATA CONTOH. Ganti semuanya, lalu ubah demoMode ke false.
   ========================================================================== */

window.SAMPAIKAN = {
  demoMode: true,
  brand: 'Sampaikan',
  domain: 'sampaikan.id',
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
  templates: [
    {
      id: 'tpl-birthday-velvet', backendId: 'malam-berbintang', name: 'Velvet Midnight Birthday',
      category: 'ulang-tahun', demo: 'candle', tone: '#161311',
      description: 'Tema gelap kecokelatan dengan tiup lilin interaktif, musik latar, dan galeri kenangan.',
      features: ['Tiup lilin interaktif', 'Musik latar pilihan', 'Galeri 10 foto polaroid', 'Ucapan rahasia setelah lilin padam']
    },
    {
      id: 'tpl-anniv-letter', backendId: 'scrapbook', name: 'Dear My Forever',
      category: 'anniversary', demo: 'envelope', tone: '#5C3A21',
      description: 'Amplop surat digital bernuansa krem vintage, dengan timeline perjalanan dan hitung hari bersama.',
      features: ['Animasi buka amplop', 'Hitung hari bersama', 'Timeline momen spesial', 'Pemutar lagu']
    },
    {
      id: 'tpl-confess-playful', backendId: 'scrapbook', name: 'Will You Be Mine?',
      category: 'confession', demo: 'confess', tone: '#3B2313',
      description: 'Halaman untuk menyatakan perasaan. Tombol "Tidak" menghindar saat disentuh.',
      features: ['Tombol yang menghindar', 'Jawaban dikirim ke WhatsApp pengirim', 'Daftar alasan kenapa suka', 'Efek konfeti']
    },
    {
      id: 'tpl-bday-scrapbook', backendId: 'scrapbook', name: 'Cream Espresso Scrapbook',
      category: 'ulang-tahun', demo: 'envelope', tone: '#8B5A2B',
      description: 'Desain jurnal hangat dengan catatan tulisan tangan, pemutar piringan hitam, dan pesan dari sahabat.',
      features: ['Layout jurnal dan polaroid', 'Animasi piringan hitam', 'Kotak harapan dan doa', 'Nyaman di layar HP']
    },
    {
      id: 'tpl-grad-milestone', backendId: 'scrapbook', name: 'Golden Chapter Graduation',
      category: 'spesial', demo: 'envelope', tone: '#26211D',
      description: 'Untuk kelulusan, sidang skripsi, atau pencapaian karier. Halaman apresiasi bergaya editorial.',
      features: ['Kartu apresiasi gelar baru', 'Galeri perjalanan kuliah', 'Tombol kirim hadiah atau traktir', 'Link dengan nama wisudawan']
    },
    {
      id: 'tpl-anniv-museum', backendId: 'scrapbook', name: 'Museum of Us',
      category: 'anniversary', demo: 'envelope', tone: '#3B2313',
      description: 'Pameran kenangan berdua: foto dengan cerita di baliknya, voice note, dan kapsul waktu.',
      features: ['Pameran foto dan cerita', 'Voice note atau audio', 'Kapsul waktu terkunci', 'Revisi teks dan foto']
    }
  ],
  packages: [
    {
      id: 'pkg-manis', name: 'Paket Manis', price: 35000, duration: 'Aktif 3 bulan',
      desc: 'Untuk ucapan singkat yang praktis.',
      features: ['1 halaman ucapan interaktif', 'Maksimal 5 foto', '1 lagu latar (YouTube atau MP3)', 'Link sampaikan.id/nama-dia', 'Selesai 12–24 jam']
    },
    {
      id: 'pkg-istimewa', name: 'Paket Istimewa', price: 55000, duration: 'Aktif 1 tahun', recommended: true,
      desc: 'Fitur interaktif lengkap dan galeri lebih luas.',
      features: ['Semua fitur interaktif (lilin, amplop, game)', 'Maksimal 15 foto dan timeline cerita', 'Nama link sesuai permintaan', '2 kali revisi teks dan foto', 'Pengerjaan 6–12 jam']
    },
    {
      id: 'pkg-abadi', name: 'Paket Abadi', price: 85000, duration: 'Aktif selamanya',
      desc: 'Disimpan tanpa batas waktu.',
      features: ['Masa aktif selamanya', 'Foto tanpa batas dan video embed', 'Boleh pilih semua template premium', 'Revisi sampai sebelum hari-H', 'Express 3 jam dan kartu QR cetak']
    }
  ],
  addons: [
    { id: 'express', name: 'Express 3 jam', desc: 'Naik ke antrean teratas untuk kebutuhan mendadak.', price: 15000 },
    { id: 'vip', name: 'Subdomain VIP dan kartu QR cetak (PDF)', desc: 'Kartu QR siap cetak untuk diselipkan di kado atau buket.', price: 25000 }
  ]
};