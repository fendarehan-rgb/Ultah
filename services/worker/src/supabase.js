// Kunci sb_secret dan sb_publishable bukan JWT. Sesi pengguna ditangani terpisah.
export function serviceHeaders(env, extra = {}) {
  const key = (env.SUPABASE_SERVICE_KEY || env.SUPABASE_PUBLISHABLE_KEY).trim();
  const headers = new Headers(extra);
  headers.set('apikey', key);
  if (key.startsWith('sb_secret_') || key.startsWith('sb_publishable_')) {
    headers.delete('Authorization');
  } else {
    headers.set('Authorization', 'Bearer ' + key);
  }
  return headers;
}
