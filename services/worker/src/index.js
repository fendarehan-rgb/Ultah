import { admin } from './admin.js';
import { STORE_HTML, STORE_CSS, STORE_JS, STORE_LINK, STORE_SCRIPTS } from './storefront.generated.js';
import { loadTemplates, buildDemoConfig, MEDIA, SLOTS, LIMITS, ALLOWED_TYPES, FIELDS, loadPricing, defaultPackage, quote, getTemplate, publicTemplate, kindOf, validateFields, buildConfig } from './templates.js';
import { settlePayment } from './payments.js';

const PENDING_TTL = 60 * 60 * 24 * 7;           // pesanan yang tidak dibayar hangus setelah 7 hari
const ID_RE = /^[a-f0-9]{32}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RESERVED = new Set(['api', 'm', 'u', 'c', 'demo', 'buat', 'admin', 'static', 'assets', 'favicon-ico', 'robots-txt']);
const MAX_WISHES = 50;
// Status yang berarti sudah dibayar. 'cancelled' dan 'pending' tidak pernah boleh terbit.
const PAID = new Set(['paid', 'processing', 'completed']);

/* ---------- util ---------- */
function corsHeaders(req, env) {
  const list = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const origin = req.headers.get('Origin') || '';
  const h = {
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Manage-Token',
    'Access-Control-Max-Age': '86400'
  };
  if (list.includes('*')) h['Access-Control-Allow-Origin'] = '*';
  else if (list.includes(origin)) h['Access-Control-Allow-Origin'] = origin;
  return h;
}
const json = (data, status, req, env, extra = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...corsHeaders(req, env), ...extra }
});
const randomHex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const randomToken = () => randomHex(18);

function slugify(name) {
  let s = String(name || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/g, '');
  if (!s) s = 'ucapan';
  if (RESERVED.has(s)) s += '-ultah';
  return s;
}
async function allocateSlug(env, name, id) {
  const base = slugify(name);
  for (let i = 1; i <= 60; i++) {
    const s = i === 1 ? base : `${base}-${i}`;
    const owner = await env.DB.get(`slug:${s}`);
    if (!owner || owner === id) { await env.DB.put(`slug:${s}`, id); return s; }
  }
  const s = `${base}-${randomHex(3)}`;
  await env.DB.put(`slug:${s}`, id);
  return s;
}
// Tanggal harapan "dibuka": satu tahun dari hari kirim.
const tanggalKirim = () => { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() + 1); return d.toISOString().slice(0, 10); };

// Pembatas laju sederhana per IP (jendela 1 jam, di KV). Cukup untuk menahan spam; bukan pengganti Turnstile.
async function terlaluSering(req, env, nama, maks) {
  const ip = req.headers.get('CF-Connecting-IP') || 'lokal';
  const key = `rl:${nama}:${ip}:${Math.floor(Date.now() / 3600000)}`;
  const n = Number(await env.DB.get(key)) || 0;
  if (n >= maks) return json({ error: 'Terlalu banyak permintaan. Coba lagi dalam beberapa menit.' }, 429, req, env, { 'Retry-After': '1800' });
  await env.DB.put(key, String(n + 1), { expirationTtl: 7200 });
  return null;
}

/* ---------- data pesanan: Supabase "orders" adalah sumber kebenaran, KV hanya salinan ---------- */
function toRow(o) {
  const iso = t => (t ? new Date(t).toISOString() : null);
  return {
    id: o.id,
    invoice_code: o.invoiceCode || `SP-LEGACY-${o.id}`,
    template: o.template,
    fields: o.fields,
    status: o.status,
    slug: o.slug || null,
    manage_token: o.manageToken || null,
    payment: o.payment ? { ...o.payment, media: o.media } : null,
    created_at: iso(o.createdAt || Date.now()),
    paid_at: iso(o.paidAt)
  };
}
const fromRow = r => ({
  id: r.id, invoiceCode: r.invoice_code, template: r.template, fields: r.fields, status: r.status,
  slug: r.slug, manageToken: r.manage_token, payment: r.payment, media: r.payment?.media,
  createdAt: Date.parse(r.created_at), paidAt: r.paid_at ? Date.parse(r.paid_at) : null
});

// `db: true` menandai salinan yang berasal dari Supabase (bukan data lama yang hanya ada di KV).
const mirrorOrder = (env, o) => env.DB.put(`order:${o.id}`, JSON.stringify({ ...o, db: true }),
  o.status === 'pending' ? { expirationTtl: PENDING_TTL } : undefined);

async function orderRows(env, query, init) {
  const res = await supabaseRest(env, `orders?${query}`, init);
  if (!res.ok) {
    console.error('Supabase orders request failed:', res.status, await res.text());
    throw new Error('Gagal mengakses pesanan.');
  }
  return res.status === 201 ? [] : res.json();
}

async function insertOrderRow(env, order) {
  await orderRows(env, 'on_conflict=id', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Prefer': 'resolution=ignore-duplicates,return=minimal' },
    body: JSON.stringify(toRow(order))
  });
}

const updateOrderRow = (env, filter, patch) => orderRows(env, filter, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json', 'Prefer': 'return=representation' },
  body: JSON.stringify(patch)
});

async function getOrder(env, id) {
  if (!ID_RE.test(id)) return null;
  const cached = await env.DB.get(`order:${id}`, 'json');
  let [row] = await orderRows(env, `select=*&id=eq.${id}`);

  // Data lama: kode sebelumnya hanya menulis status paid ke KV. Salin ke Supabase sekali.
  if (cached && !cached.db) {
    if (!row) {
      await insertOrderRow(env, cached);
      [row] = await orderRows(env, `select=*&id=eq.${id}`);
    } else if (row.status === 'pending' && cached.status === 'paid') {
      const { status, slug, manage_token, payment, paid_at } = toRow(cached);
      [row] = await updateOrderRow(env, `id=eq.${id}&status=eq.pending`, { status, slug, manage_token, payment, paid_at });
    }
  }
  if (!row) return null;
  const o = fromRow(row);
  if (!cached?.db || cached.status !== o.status) await mirrorOrder(env, o);
  return o;
}

const expired = o => o.status === 'pending' && Date.now() - o.createdAt > PENDING_TTL * 1000;
const isOwner = (req, o) => !!o.manageToken && req.headers.get('X-Manage-Token') === o.manageToken;

async function publishedOrder(env, slug) {
  if (!SLUG_RE.test(slug)) return null;
  let id = await env.DB.get(`slug:${slug}`);
  if (!id) {   // KV bersifat eventual consistent; cek Supabase juga.
    const [row] = await orderRows(env, `select=id&slug=eq.${encodeURIComponent(slug)}&limit=1`);
    id = row?.id;
  }
  const o = id && await getOrder(env, id);
  return o && PAID.has(o.status) && o.slug === slug ? o : null;
}

/* ---------- router ---------- */
export default {
  async fetch(req, env, ctx) {
    try { return await route(req, env, ctx); }
    catch (e) { console.error(e); return json({ error: 'Terjadi kesalahan di server.' }, 500, req, env); }
  }
};

async function route(req, env) {
  const url = new URL(req.url), m = req.method;
  const p = url.pathname.replace(/\/+$/, '') || '/';
  const seg = p.split('/').filter(Boolean);
  const origin = url.origin;

  if (p.startsWith('/api/admin/')) return admin(req, env, {orderRows, supabaseObjectUrl, paid:PAID, ttl:PENDING_TTL});
  if (m === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(req, env) });
  if ((p === '/' || p === '/index.html') && m === 'GET') return halamanUtama(env, origin, false);
  if (p === '/pesan' && m === 'GET') return halamanUtama(env, origin, true);
  if (p === '/buat' && m === 'GET') return Response.redirect(origin + '/', 302);

  if (seg[0] === 'u' && seg.length === 2 && m === 'GET') return halamanUcapan(req, env, seg[1], origin);
  if (seg[0] === 'c' && seg.length === 2 && m === 'GET') return halamanContoh(env, seg[1], origin, url);
  if (seg[0] === 'm' && seg.length === 3 && m === 'GET') return mediaFile(req, env, seg[1], seg[2]);
  if (seg[0] !== 'api') return json({ error: 'Tidak ditemukan.' }, 404, req, env);

  if (p === '/api/templates' && m === 'GET') {
    const harga = defaultPackage(await loadPricing(env, origin)).price;
    return json({
      templates: (await loadTemplates(env, origin)).map(t => ({ ...publicTemplate(t), harga })),
      fields: FIELDS, media: MEDIA, limits: LIMITS, accept: ALLOWED_TYPES
    }, 200, req, env);
  }
  if (p === '/api/orders' && m === 'POST') return buatPesanan(req, env);
  if (seg[1] === 'orders' && seg.length === 3 && m === 'GET') return statusPesanan(req, env, seg[2], origin);
  if (seg[1] === 'orders' && seg.length === 5 && seg[3] === 'media' && m === 'PUT') return unggahMedia(req, env, seg[2], seg[4]);
  if (seg[1] === 'orders' && seg.length === 4 && seg[3] === 'pay' && m === 'POST') return bayar(req, env, seg[2], origin);
  if (seg[1] === 'orders' && seg.length === 4 && seg[3] === 'wishes' && m === 'GET') return daftarHarapan(req, env, seg[2], url);
  if (seg[1] === 's' && seg.length === 4 && seg[3] === 'wish' && m === 'POST') return kirimHarapan(req, env, seg[2]);
  return json({ error: 'Tidak ditemukan.' }, 404, req, env);
}

/* ---------- pesanan ---------- */
async function buatPesanan(req, env) {
  const lim = await terlaluSering(req, env, 'order', 10); if (lim) return lim;
  let body; try { body = await req.json(); } catch { return json({ error: 'Data tidak valid.' }, 400, req, env); }
  const tpl = await getTemplate(env, new URL(req.url).origin, body?.template);
  if (!tpl) return json({ error: 'Template tidak ditemukan.' }, 400, req, env);
  const { values, errors } = validateFields(body.fields);
  if (Object.keys(errors).length) return json({ error: Object.values(errors)[0], errors }, 400, req, env);
  const input = body.fields || {};
  const q = quote(await loadPricing(env, new URL(req.url).origin), input.packageId, input.addons);
  if (q.error) return json({ error: q.error }, 400, req, env);
  // `total` hanya pembanding: pesanan ditolak kalau yang dilihat pembeli beda dengan harga server.
  if (input.total !== undefined && Number(input.total) !== q.harga) return json({ error: 'Harga sudah berubah. Muat ulang halaman.' }, 409, req, env);
  const teks = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  values.order = {
    ...q,
    whatsapp: teks(input.whatsapp, 20).replace(/\D/g, ''),
    linkDiminta: teks(input.slug, 60) ? slugify(input.slug) : '',
    momentDate: teks(input.momentDate, 20),
    song: teks(input.song, 200)
  };
  const id = randomHex(16);
  const createdAt = Date.now();
  const invoiceCode = `SP-${new Date(createdAt).toISOString().slice(0, 10).replace(/-/g, '')}-${id.slice(0, 8).toUpperCase()}`;
  const order = { id, invoiceCode, template: tpl.id, fields: values, status: 'pending', createdAt, manageToken: randomToken() };
  await insertOrderRow(env, order);
  await mirrorOrder(env, order);
  return json({ id, manageToken: order.manageToken, invoice: invoiceCode, harga: q.harga, status: 'pending' }, 201, req, env);
}

async function statusPesanan(req, env, id, origin) {
  const o = await getOrder(env, id);
  if (!o) return json({ error: 'Pesanan tidak ditemukan.' }, 404, req, env);
  const out = { id: o.id, status: o.status, template: o.template, harga: o.payment?.amount ?? o.fields.order?.harga };
  if (PAID.has(o.status)) { out.slug = o.slug; out.url = `${origin}/u/${o.slug}`; }
  return json(out, 200, req, env);
}

async function unggahMedia(req, env, id, slot) {
  const lim = await terlaluSering(req, env, 'upload', 60); if (lim) return lim;
  const o = await getOrder(env, id);
  if (!o) return json({ error: 'Pesanan tidak ditemukan.' }, 404, req, env);
  if (!isOwner(req, o)) return json({ error: 'Tidak diizinkan.' }, 403, req, env);
  if (expired(o)) return json({ error: 'Pesanan sudah hangus. Buat pesanan baru.' }, 410, req, env);
  if (o.status !== 'pending') return json({ error: 'Pesanan sudah dibayar atau dibatalkan.' }, 409, req, env);
  if (!SLOTS.has(slot)) return json({ error: 'Slot media tidak dikenal.' }, 400, req, env);
  const kind = kindOf(slot);
  const type = (req.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
  if (!ALLOWED_TYPES[kind].includes(type)) return json({ error: `Tipe file tidak didukung untuk ${slot}.` }, 415, req, env);
  const len = Number(req.headers.get('Content-Length'));
  if (!len) return json({ error: 'File kosong atau ukuran tidak diketahui.' }, 411, req, env);
  if (len > LIMITS[kind]) return json({ error: `File terlalu besar (maks ${Math.round(LIMITS[kind] / 1048576)} MB).` }, 413, req, env);
  const storageUrl = supabaseObjectUrl(env, `o/${id}/${slot}`);
  const up = await fetch(storageUrl, {
    method: 'POST',
    headers: { 'apikey': sbKey(env), 'Authorization': `Bearer ${sbKey(env)}`, 'Content-Type': type, 'x-upsert': 'true' },
    body: req.body
  });
  if (!up.ok) {
    console.error('Supabase Storage upload failed:', await up.text());
    return json({ error: 'Gagal menyimpan media.' }, 502, req, env);
  }
  return json({ ok: true, slot }, 200, req, env);
}

async function bayar(req, env, id, origin) {
  const lim = await terlaluSering(req, env, 'pay', 20); if (lim) return lim;
  const o = await getOrder(env, id);
  if (!o) return json({ error: 'Pesanan tidak ditemukan.' }, 404, req, env);
  if (!isOwner(req, o)) return json({ error: 'Tidak diizinkan.' }, 403, req, env);
  const tpl = await getTemplate(env, origin, o.template);
  if (!tpl) return json({ error: 'Template pesanan ini sudah tidak tersedia.' }, 409, req, env);
  if (PAID.has(o.status)) { await mirrorOrder(env, o); return json(hasil(o, origin), 200, req, env); }   // idempoten
  if (expired(o)) return json({ error: 'Pesanan sudah hangus. Buat pesanan baru.' }, 410, req, env);
  if (o.status !== 'pending') return json({ error: 'Pesanan sudah dibatalkan.' }, 409, req, env);

  let body = {};
  try { body = await req.json(); } catch {}
  // Pembayaran diproses setelah semua media tersedia.
  const missing = [], have = [];
  for (const m of MEDIA) {
    const head = await fetch(supabaseObjectUrl(env, `o/${id}/${m.slot}`), {
      method: 'HEAD',
      headers: { 'apikey': sbKey(env), 'Authorization': `Bearer ${sbKey(env)}` }
    });
    if (head.ok) have.push(m.slot); else if (!m.optional) missing.push(m.slot);
  }
  if (missing.length) return json({ error: 'Masih ada file yang belum terunggah.', missing }, 400, req, env);

  const pay = await settlePayment(env, o, tpl, body);
  if (pay.status !== 'paid') return json({ status: pay.status, paymentUrl: pay.paymentUrl || null }, 202, req, env);

  const slug = await allocateSlug(env, o.fields.order?.linkDiminta || o.fields.nama, id);
  // Update bersyarat: hanya pesanan yang masih pending yang bisa menjadi paid.
  const [row] = await updateOrderRow(env, `id=eq.${id}&status=eq.pending`, {
    status: 'paid', slug, paid_at: new Date().toISOString(), payment: { ...pay, media: have }
  });
  const paid = row ? fromRow(row) : await getOrder(env, id);   // kalah cepat dari request lain
  if (!paid || !PAID.has(paid.status)) return json({ error: 'Pesanan tidak bisa dibayar.' }, 409, req, env);
  await mirrorOrder(env, paid);
  return json(hasil(paid, origin), 200, req, env);
}
const hasil = (o, origin) => ({ status: 'paid', id: o.id, slug: o.slug, url: `${origin}/u/${o.slug}`, manageToken: o.manageToken, harga: o.payment?.amount, reference: o.payment?.reference });

/* ---------- toko (storefront): disajikan dari string hasil scripts/embed-storefront.mjs ---------- */
// Penting: replace() memakai fungsi, bukan string, supaya "$$" di dalam JS tidak ikut diubah.
function storefrontHtml(origin, openOrder) {
  const safe = (s, tag) => s.split('</' + tag).join('<\\/' + tag);
  let html = STORE_HTML;
  html = html.replace(STORE_LINK, () => '<style>' + safe(STORE_CSS, 'style') + '</style>');
  html = html.replace(STORE_SCRIPTS, () => '<script src="./js/config.js"></script><script>' + safe(STORE_JS, 'script') + '</script>');
  html = html.replace('</head>', () => '<script>window.STUDIO_API=' + JSON.stringify(origin) + ';window.OPEN_ORDER=' + JSON.stringify(openOrder) + '</script></head>');
  return html;
}

async function halamanUtama(env, origin, openOrder = false) {
  return new Response(storefrontHtml(origin, openOrder), {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}
/* ---------- halaman ucapan: template + data pesanan ---------- */
async function halamanUcapan(req, env, slug, origin) {
  const html404 = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tidak ditemukan</title>
<body style="font:16px system-ui;display:grid;place-items:center;min-height:100vh;margin:0;background:#fff8ef;color:#231a14;text-align:center"><div><h1>Ucapan tidak ditemukan</h1><p>Linknya mungkin salah atau belum dibayar.</p><p><a href="${origin}/">Buat ucapanmu sendiri</a></p></div>`;
  const notFound = () => new Response(html404, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  const o = await publishedOrder(env, slug);
  if (!o) return notFound();
  const tpl = await getTemplate(env, origin, o.template);
  if (!tpl) return notFound();
  return sajikanTemplate(env, tpl, buildConfig(tpl, o, origin), origin);
}

/* ---------- halaman contoh: template + data dan media contoh (tombol "Coba demo") ---------- */
async function halamanContoh(env, id, origin, url) {
  if (!SLUG_RE.test(id)) return new Response('Template tidak ditemukan.', { status: 404 });
  const tpl = await getTemplate(env, origin, id);
  if (!tpl) return new Response('Template tidak ditemukan.', { status: 404 });
  // ?editor=1: mode editor untuk halaman /pesan (skema dari template.json, skrip dari /templates/_editor/editor.js)
  const editor = url.searchParams.get('editor') === '1' && tpl.editor ? tpl.editor : null;
  return sajikanTemplate(env, tpl, buildDemoConfig(tpl, origin), origin, editor);
}

async function sajikanTemplate(env, tpl, config, origin, editor = null) {
  const res = await env.ASSETS.fetch(new Request(origin + tpl.path));
  if (!res.ok) return new Response('Template sedang tidak tersedia.', { status: 502 });
  const cfg = JSON.stringify(config)
    .replace(/</g, '\\u003c').split(String.fromCharCode(0x2028)).join('\\u2028').split(String.fromCharCode(0x2029)).join('\\u2029');
  const esc = j => JSON.stringify(j).replace(/</g, '\\u003c').split(String.fromCharCode(0x2028)).join('\\u2028').split(String.fromCharCode(0x2029)).join('\\u2029');
  const ed = editor ? `<script>window.__EDITOR=${esc(editor)};</script><script src="/templates/_editor/editor.js" defer></script>` : '';
  const inject = `<meta name="robots" content="noindex"><script>window.ORDER_CONFIG=${cfg};</script>${ed}`;
  const out = new HTMLRewriter().on('head', { element(e) { e.prepend(inject, { html: true }); } }).transform(res);
  const h = new Headers(out.headers);
  h.set('Content-Type', 'text/html; charset=utf-8'); h.set('Cache-Control', 'public, max-age=60'); h.delete('Content-Length');
  return new Response(out.body, { status: 200, headers: h });
}

/* ---------- media dari Supabase Storage (mendukung Range untuk video/audio) ---------- */
async function mediaFile(req, env, id, slot) {
  if (!ID_RE.test(id) || !SLOTS.has(slot)) return new Response('Not found', { status: 404 });
  const o = await getOrder(env, id);   // media pelanggan hanya disajikan setelah lunas
  if (!o || !PAID.has(o.status)) return new Response('Not found', { status: 404 });
  const h = new Headers();
  h.set('Cache-Control', 'public, max-age=31536000, immutable');
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('Access-Control-Allow-Origin', '*');
  h.set('Cross-Origin-Resource-Policy', 'cross-origin');
  const headers = new Headers();
  const range = req.headers.get('Range');
  if (range) headers.set('Range', range);
  headers.set('apikey', sbKey(env));
  headers.set('Authorization', `Bearer ${sbKey(env)}`);
  const res = await fetch(supabaseObjectUrl(env, `o/${id}/${slot}`), { headers });
  if (!res.ok) return new Response('Not found', { status: res.status === 404 ? 404 : 502, headers: h });
  for (const [k, v] of res.headers) h.set(k, v);
  h.set('Cache-Control', 'public, max-age=31536000, immutable');
  return new Response(res.body, { status: res.status, headers: h });
}

// Kunci service (secret Cloudflare) dipakai jika ada, supaya RLS/policy anon bisa ditutup rapat. Tanpa itu, jatuh ke kunci publik.
const sbKey = env => env.SUPABASE_SERVICE_KEY || env.SUPABASE_PUBLISHABLE_KEY;

function supabaseObjectUrl(env, path) {
  return `${env.SUPABASE_URL}/storage/v1/object/${env.SUPABASE_MEDIA_BUCKET}/${path}`;
}

async function supabaseRest(env, path, init = {}) {
  const headers = new Headers(init.headers || {});
  headers.set('apikey', sbKey(env));
  headers.set('Authorization', `Bearer ${sbKey(env)}`);
  return fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, { ...init, headers });
}

/* ---------- harapan untuk masa depan, per pesanan ---------- */
async function kirimHarapan(req, env, slug) {
  if (slug === 'demo') return json({ ok: true, demo: true }, 201, req, env);   // halaman contoh: tidak disimpan
  const lim = await terlaluSering(req, env, 'wish', 20); if (lim) return lim;
  const o = await publishedOrder(env, slug);
  if (!o) return json({ error: 'Tidak ditemukan.' }, 404, req, env);
  let body; try { body = await req.json(); } catch { return json({ error: 'Data tidak valid.' }, 400, req, env); }
  const wish = typeof body?.wish === 'string' ? body.wish.trim() : '';
  if (!wish) return json({ error: 'Harapan masih kosong.' }, 400, req, env);
  if (wish.length > 800) return json({ error: 'Harapan maksimal 800 karakter.' }, 400, req, env);
  const existingRes = await supabaseRest(env, `wishes?select=id&slug=eq.${encodeURIComponent(slug)}&limit=${MAX_WISHES + 1}`);
  if (!existingRes.ok) {
    console.error('Supabase wishes count failed:', await existingRes.text());
    return json({ error: 'Gagal menyimpan harapan.' }, 502, req, env);
  }
  const existing = await existingRes.json();
  if (existing.length >= MAX_WISHES) return json({ error: 'Kotak harapan sudah penuh.' }, 429, req, env);
  const at = new Date().toISOString();
  const ins = await supabaseRest(env, 'wishes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
    body: JSON.stringify({ wish, slug, delivery_date: tanggalKirim(), created_at: at })
  });
  if (!ins.ok) {
    console.error('Supabase wish insert failed:', await ins.text());
    return json({ error: 'Gagal menyimpan harapan.' }, 502, req, env);
  }
  return json({ ok: true }, 201, req, env);
}

async function daftarHarapan(req, env, id, url) {
  const o = await getOrder(env, id);
  const token = req.headers.get('X-Manage-Token') || url.searchParams.get('token') || '';
  if (!o || !PAID.has(o.status) || !o.manageToken || token !== o.manageToken) return json({ error: 'Tidak diizinkan.' }, 403, req, env);
  const slug = o.slug;
  const res = await supabaseRest(env, `wishes?select=wish,created_at,delivery_date&slug=eq.${encodeURIComponent(slug)}&order=created_at.desc&limit=${MAX_WISHES}`);
  if (!res.ok) {
    console.error('Supabase wishes list failed:', await res.text());
    return json({ error: 'Gagal mengambil harapan.' }, 502, req, env);
  }
  return json({ wishes: await res.json() }, 200, req, env);
}
