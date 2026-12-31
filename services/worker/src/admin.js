import { serviceHeaders } from './supabase.js';
import { ALLOWED_TYPES, MEDIA } from './templates.js';

const pageSize = 20;
const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin'
};
const reply = (data, status = 200) => Response.json(data, {status, headers: privateHeaders});
const fail = (status, error) => reply({error}, status);

// Validate the access token with Auth on every request. Never trust browser metadata.
export async function admin(req, env, {orderRows, supabaseObjectUrl, paid, ttl}) {
  const url = new URL(req.url);
  const path = url.pathname;
  if (req.method !== 'GET') return fail(405, 'Hanya akses baca.');
  const required = ['ADMIN_USER_ID', 'SUPABASE_SERVICE_KEY', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_URL'];
  const missing = required.filter(name => typeof env[name] !== 'string' || !env[name].trim());
  if (missing.length) {
    return fail(503, 'Konfigurasi Worker belum lengkap. Periksa ' + missing.join(', ') +
      ' di Variables and Secrets untuk deployment ini. Pengaturan preview dan produksi terpisah.');
  }
  if (path === '/api/admin/config') {
    return reply({url:env.SUPABASE_URL, key:env.SUPABASE_PUBLISHABLE_KEY});
  }
  const authorization = req.headers.get('Authorization');
  if (!/^Bearer [^\s]+$/.test(authorization || '')) return fail(401, 'Silakan masuk.');
  let user;
  try {
    const response = await fetch(env.SUPABASE_URL + '/auth/v1/user', {
      headers:{apikey:env.SUPABASE_PUBLISHABLE_KEY, authorization}, redirect:'manual'
    });
    if (response.status === 401 || response.status === 403) return fail(401, 'Sesi berakhir. Masuk kembali.');
    if (response.status === 429) return fail(429, 'Terlalu banyak permintaan login. Coba lagi nanti.');
    if (!response.ok) return fail(502, 'Supabase Auth gagal memeriksa sesi (' + response.status + ').');
    user = await response.json();
  } catch {
    return fail(502, 'Worker gagal menghubungi Supabase Auth untuk memeriksa sesi. Coba lagi.');
  }
  if (!user?.id || user.id !== env.ADMIN_USER_ID.trim()) return fail(403, 'Akun ini tidak memiliki akses admin.');

  const detail = path.match(/^\/api\/admin\/orders\/([a-f0-9]{32})(?:\/media\/([a-z0-9]+))?$/);
  if (!detail && path !== '/api/admin/orders') return fail(404, 'Tidak ditemukan.');
  const params = url.searchParams;
  const query = new URLSearchParams({
    select:'id,invoice_code,template,fields,status,slug,created_at,paid_at,payment',
    order:'created_at.desc,id.desc', limit:String(pageSize+1)
  });
  if (detail) {
    query.set('id','eq.'+detail[1]);
  } else {
    const search = (params.get('invoice') || '').trim();
    const status = params.get('status');
    const page = params.get('page') || '1';
    if (!/^[a-z0-9-]{0,60}$/i.test(search) || !/^[1-9]\d{0,5}$/.test(page))
      return fail(400,'Periksa nomor invoice dan halaman.');
    if (search) query.set('invoice_code','ilike.*'+search+'*');
    query.set('offset',String((Number(page)-1)*pageSize));
    if (status) {
      const cutoff = new Date(Date.now()-ttl*1000).toISOString();
      if (status === 'expired' || status === 'pending') {
        query.set('status','eq.pending');
        query.set('created_at',(status==='expired'?'lt.':'gte.')+cutoff);
      } else if (status === 'paid') query.set('status','in.(paid,processing,completed)');
      else if (status === 'cancelled') query.set('status','eq.cancelled');
      else return fail(400,'Status tidak valid.');
    }
  }
  let rows;
  try {
    rows = await orderRows(env, query.toString());
    if (!Array.isArray(rows)) throw new Error('Invalid orders response');
  } catch (err) {
    if (err.code === '42501' || err.status === 403)
      return fail(502, 'Supabase menolak akses tabel orders. Periksa izin service_role dan SUPABASE_SERVICE_KEY.');
    if (err.status === 401)
      return fail(502, 'Supabase menolak kunci Worker. Periksa SUPABASE_SERVICE_KEY untuk proyek ini.');
    if (['42P01','42703','PGRST204','PGRST205'].includes(err.code) || err.status === 404)
      return fail(502, 'Tabel orders atau kolomnya tidak ditemukan. Periksa skema di supabase/orders.sql.');
    return fail(502, 'Sesi admin valid, tetapi pesanan gagal dimuat dari Supabase. Coba lagi.');
  }
  function summary(r) {
    const fields = r.fields || {};
    return {
      id:r.id, invoice:r.invoice_code, template:r.template, created:r.created_at,
      sender:fields.dari, recipient:fields.nama, amount:fields.order?.harga ?? r.payment?.amount,
      status:r.status==='pending' && Date.now()-Date.parse(r.created_at)>ttl*1000 ? 'expired' : r.status
    };
  }
  if (!detail) return reply({orders:rows.slice(0,pageSize).map(summary),more:rows.length>pageSize});
  const row = rows[0];
  if (!row) return fail(404,'Pesanan tidak ditemukan.');
  if (detail[2]) {
    const spec = MEDIA.find(m=>m.slot===detail[2]);
    if (!spec) return fail(404,'Media tidak dikenal.');
    const file = await fetch(supabaseObjectUrl(env,'o/'+row.id+'/'+spec.slot), {
      headers:serviceHeaders(env),redirect:'manual'
    });
    if ([400,404].includes(file.status)) return fail(404,'File belum diunggah.');
    const type = file.headers.get('Content-Type')?.split(';')[0];
    if (!file.ok || !ALLOWED_TYPES[spec.kind].includes(type)) return fail(502,'Media tidak tersedia.');
    return new Response(file.body,{headers:{...privateHeaders,'Content-Type':type}});
  }
  const f=row.fields || {}, info=f.order || {};
  return reply({
    ...summary(row), paidAt:row.paid_at, method:row.payment?.method, provider:row.payment?.provider,
    site:paid.has(row.status) && row.slug ? '/u/'+encodeURIComponent(row.slug) : null,
    whatsapp:info.whatsapp, package:info.packageName, addons:info.addons,
    date:info.momentDate, song:info.song, requested:info.linkDiminta,
    intro:f.intro, message:f.ucapan, videoText:f.teksVideo, ending:f.kataHadiah,
    media:MEDIA.map(({slot,label,kind})=>({slot,label,kind}))
  });
}
