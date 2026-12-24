// Payment provider sementara untuk development.
// MODE INI TIDAK MENAGIH UANG DAN TIDAK TERHUBUNG KE BANK/QRIS/E-WALLET.
// Saat gateway asli siap, file ini menjadi satu titik penggantian provider.

export const PAYMENT_MODE = 'simulation';

export async function settlePayment(env, order, tpl, body) {
  // Jangan pernah menganggap request ini sebagai transaksi nyata.
  // Provider simulasi hanya dipakai untuk menguji alur order -> paid -> halaman ucapan.
  if (PAYMENT_MODE !== 'simulation') {
    throw new Error('Payment provider belum dikonfigurasi.');
  }

  return {
    status: 'paid',
    provider: PAYMENT_MODE,
    method: String(body?.method || 'simulasi').slice(0, 30),
    reference: 'SIM-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
    amount: order.fields.order?.harga ?? tpl.harga   // fallback: pesanan lama tanpa paket
  };
}
