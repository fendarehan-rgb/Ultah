// Alur order -> upload -> pay -> publish dengan Supabase, Storage, KV, dan ASSETS tiruan.
import { test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

let payStatus = 'paid';
const real = await import('../src/payments.js?real');
mock.module('../src/payments.js', { namedExports: {
  settlePayment: async (...a) => ({ ...(await real.settlePayment(...a)), status: payStatus, reference: 'SIM-TEST' })
} });
const { default: worker } = await import('../src/index.js');

globalThis.HTMLRewriter = class { on() { return this; } transform(r) { return r; } };
const ORIGIN = 'https://w.test';
let kv, rows, files, env, pricing;
const file = p => readFileSync(new URL('../../../public/' + p, import.meta.url), 'utf8');

const reply = (body, status = 200) => new Response(body === null ? null : JSON.stringify(body), { status });
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(input), method = init.method || 'GET';
  const headers = new Headers(init.headers);
  assert.equal(headers.get('apikey'), 'service', 'setiap request Supabase memakai kunci');
  if (url.pathname.startsWith('/storage/')) {
    const key = url.pathname.split('/media/')[1];
    if (method === 'POST') { files.add(key); return reply({}); }
    return new Response(method === 'HEAD' ? null : 'x', { status: files.has(key) ? 200 : 404 });
  }
  const eq = [...url.searchParams].filter(([, v]) => v.startsWith('eq.')).map(([k, v]) => [k, v.slice(3)]);
  const match = rows.filter(r => eq.every(([k, v]) => r[k] === v));
  if (method === 'POST') {
    const row = JSON.parse(init.body);
    if (!rows.some(r => r.id === row.id)) rows.push(row);
    return reply(null, 201);
  }
  if (method === 'PATCH') match.forEach(r => Object.assign(r, JSON.parse(init.body)));
  return reply(match);
};

beforeEach(() => {
  payStatus = 'paid'; kv = new Map(); rows = []; files = new Set();
  const index = file('templates/index.json');
  pricing = JSON.parse(file('pricing.json'));
  env = {
    SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_KEY: 'service', SUPABASE_MEDIA_BUCKET: 'media',
    DB: {
      get: async (k, t) => (kv.has(k) ? (t === 'json' ? JSON.parse(kv.get(k)) : kv.get(k)) : null),
      put: async (k, v) => { kv.set(k, v); }
    },
    ASSETS: { fetch: async req => new Response(req.url.endsWith('index.json') ? index : req.url.endsWith('pricing.json') ? JSON.stringify(pricing) : '<head></head>') }
  };
});

const call = async (method, path, { token, body, type } = {}) => {
  const headers = {};
  if (token) headers['X-Manage-Token'] = token;
  if (type) Object.assign(headers, { 'Content-Type': type, 'Content-Length': '1' });
  const res = await worker.fetch(new Request(ORIGIN + path, { method, headers, body }), env);
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
};
const create = async () => (await call('POST', '/api/orders', {
  body: JSON.stringify({ template: 'scrapbook', fields: { nama: 'Budi', dari: 'Ani' } })
})).data;
const upload = (o, slot, token = o.manageToken) => call('PUT', `/api/orders/${o.id}/media/${slot}`,
  { token, body: 'x', type: slot === 'video' ? 'video/mp4' : 'image/jpeg' });
const uploadAll = async o => { for (const s of ['foto1', 'foto2', 'foto3', 'video']) assert.equal((await upload(o, s)).status, 200); };
const pay = (o, token = o.manageToken) => call('POST', `/api/orders/${o.id}/pay`, { token });
const mirror = o => JSON.parse(kv.get(`order:${o.id}`));

test('order baru pending di Supabase dan KV', async () => {
  const o = await create();
  assert.equal(rows[0].status, 'pending');
  assert.equal(mirror(o).status, 'pending');
});

test('upload dan pay ditolak tanpa token pemilik', async () => {
  const o = await create();
  for (const token of [null, 'salah']) {
    assert.equal((await upload(o, 'foto1', token)).status, 403);
    assert.equal((await pay(o, token)).status, 403);
  }
  assert.equal(files.size, 0);
  assert.equal(rows[0].status, 'pending');
});

test('pay -> Supabase paid, KV konsisten, URL terbuka', async () => {
  const o = await create(); await uploadAll(o);
  assert.equal((await call('GET', `/m/${o.id}/foto1`)).status, 404, 'media belum terbuka sebelum lunas');
  const r = await pay(o);
  assert.equal(r.status, 200);
  assert.equal(rows[0].status, 'paid');
  assert.ok(rows[0].paid_at);
  assert.equal(rows[0].slug, 'budi');
  assert.equal(rows[0].payment.reference, 'SIM-TEST');
  assert.equal(mirror(o).status, 'paid');
  assert.equal((await call('GET', '/u/budi')).status, 200);
  assert.equal((await call('GET', `/m/${o.id}/foto1`)).status, 200);
  assert.equal((await pay(o)).data.slug, 'budi');
  assert.equal((await upload(o, 'foto1')).status, 409);
  assert.equal((await pay(o, null)).status, 403, 'token tidak bocor lewat order ID');
});

test('pembayaran belum berhasil / order dibatalkan tidak terbit', async () => {
  const o = await create(); await uploadAll(o);
  payStatus = 'pending';
  assert.equal((await pay(o)).status, 202);
  assert.equal(rows[0].status, 'pending');
  assert.equal((await call('GET', '/u/budi')).status, 404);
  payStatus = 'paid'; rows[0].status = 'cancelled';
  assert.equal((await pay(o)).status, 409);
  assert.equal((await call('GET', '/u/budi')).status, 404);
});

test('KV bilang paid tapi Supabase cancelled: tidak terbit', async () => {
  const o = await create(); await uploadAll(o); await pay(o);
  rows[0].status = 'cancelled';
  assert.equal((await call('GET', '/u/budi')).status, 404);
  assert.equal(mirror(o).status, 'cancelled');
});

test('pending lewat 7 hari tidak bisa dibayar', async () => {
  const o = await create(); await uploadAll(o);
  rows[0].created_at = new Date(Date.now() - 8 * 864e5).toISOString();
  assert.equal((await pay(o)).status, 410);
});

for (const hasRow of [true, false]) {
  test(`data lama paid hanya di KV tetap terbit (row ${hasRow ? 'pending' : 'tidak ada'})`, async () => {
    const id = 'a'.repeat(32);
    const old = { id, invoiceCode: 'SP-1', template: 'scrapbook', fields: { nama: 'Lama' }, createdAt: Date.now() };
    if (hasRow) rows.push({ id, invoice_code: 'SP-1', template: 'scrapbook', fields: old.fields, status: 'pending', created_at: new Date().toISOString() });
    kv.set(`order:${id}`, JSON.stringify({ ...old, status: 'paid', slug: 'lama', manageToken: 't', paidAt: Date.now() }));
    kv.set('slug:lama', id);
    assert.equal((await call('GET', '/u/lama')).status, 200);
    assert.equal(rows[0].status, 'paid');
    assert.equal(rows[0].manage_token, 't');
  });
}

test('link yang diminta dipakai sebagai slug', async () => {
  const o = (await call('POST', '/api/orders', {
    body: JSON.stringify({ template: 'scrapbook', fields: { nama: 'Budi', dari: 'Ani', slug: 'nadira' } })
  })).data;
  await uploadAll(o);
  assert.equal((await pay(o)).data.url, `${ORIGIN}/u/nadira`);
});

test('token milik order lain ditolak', async () => {
  const a = await create(), b = await create();
  assert.equal((await upload(a, 'foto1', b.manageToken)).status, 403);
  assert.equal((await pay(a, b.manageToken)).status, 403);
  assert.ok(rows.every(r => r.status === 'pending'));
});

const order = fields => call('POST', '/api/orders', { body: JSON.stringify({ template: 'scrapbook', fields: { nama: 'Budi', dari: 'Ani', ...fields } }) });
const payAndCheck = async (o, harga) => {
  assert.equal(o.harga, harga);
  assert.equal(rows.at(-1).fields.order.harga, harga);
  await uploadAll(o);
  assert.equal((await pay(o)).data.harga, harga);
  assert.equal(rows.at(-1).payment.amount, harga);
  assert.equal((await call('GET', `/api/orders/${o.id}`)).data.harga, harga);
};

for (const [id, nama, harga] of [['pkg-manis', 'Paket Manis', 7000], ['pkg-istimewa', 'Paket Istimewa', 15000], ['pkg-romantis', 'Paket Romantis', 20000]]) {
  test(`${nama} Rp${harga}: pricing.json = order = pembayaran`, async () => {
    assert.equal(pricing.packages.find(p => p.id === id).price, harga);
    await payAndCheck((await order({ packageId: id, total: harga })).data, harga);
    assert.equal(rows.at(-1).fields.order.packageId, id);
    assert.equal(rows.at(-1).fields.order.packageName, nama);
  });
}

test('harga asli pricing.json + tambahan tersimpan beserta pilihan pembeli', async () => {
  const [paket] = pricing.packages, [addon] = pricing.addons, harga = paket.price + addon.price;
  const o = (await order({ packageId: paket.id, addons: [addon.id, addon.id], total: harga, whatsapp: '6281234567890', slug: 'nadira', song: 'Lagu', momentDate: '2027-01-01' })).data;
  await payAndCheck(o, harga);
  assert.deepEqual(rows[0].fields.order, { packageId: paket.id, packageName: paket.name, addons: [addon.id], harga, whatsapp: '6281234567890', linkDiminta: 'nadira', momentDate: '2027-01-01', song: 'Lagu' });
});

test('harga dari client tidak dipercaya', async () => {
  const [paket] = pricing.packages;
  assert.equal((await order({ packageId: paket.id, total: 1 })).status, 409);
  assert.equal((await order({ packageId: 'gratis' })).status, 400);
  assert.equal((await order({ packageId: paket.id, addons: ['x'] })).status, 400);
  assert.equal(rows.length, 0);
  const o = (await order({ packageId: paket.id, harga: 1, order: { harga: 1 } })).data;
  await uploadAll(o);
  const r = await call('POST', `/api/orders/${o.id}/pay`, { token: o.manageToken, body: JSON.stringify({ amount: 1, harga: 1 }) });
  assert.equal(r.data.harga, paket.price);
});

test('WhatsApp dan harga tidak ikut ke halaman publik', async () => {
  const o = (await order({ packageId: pricing.packages[0].id, whatsapp: '6281234567890' })).data;
  await uploadAll(o);
  await pay(o);
  const { buildConfig } = await import('../src/templates.js');
  const cfg = JSON.stringify(buildConfig({ base: {} }, { id: o.id, fields: rows[0].fields, slug: 'budi' }, ORIGIN));
  assert.ok(!cfg.includes('6281234567890') && !cfg.includes('harga'));
});

test('copy paket tidak menjanjikan fitur yang belum ditegakkan', () => {
  assert.doesNotMatch(JSON.stringify(pricing.packages), /abadi|selamanya|revisi|tanpa batas|aktif \d|\bjam\b|premium|timeline/i);
});
