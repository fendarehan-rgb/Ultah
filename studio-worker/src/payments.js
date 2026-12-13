// Lapisan pembayaran. SAAT INI SIMULASI: pesanan langsung dianggap lunas.
//
// Untuk pembayaran sungguhan (Midtrans / Xendit / dll), ganti isi settlePayment:
//   1. Buat transaksi ke penyedia, simpan referensinya.
//   2. Kembalikan { status: 'pending', paymentUrl } supaya frontend mengarahkan pembeli ke sana.
//   3. Tambahkan endpoint webhook di index.js yang memverifikasi tanda tangan penyedia,
//      lalu memanggil markPaid(order) (lihat index.js) saat pembayaran berhasil.
// Bagian lain (unggah media, pembuatan link, QR) tidak perlu diubah.

export async function settlePayment(env, order, tpl, body) {
  return {
    status: 'paid',
    provider: 'simulasi',
    method: String(body?.method || 'simulasi').slice(0, 30),
    reference: 'SIM-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
    amount: tpl.harga
  };
}
