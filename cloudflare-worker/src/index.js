const REPO = "fendarehan-rgb/Ultah";
const DEFAULT_ORIGIN = "*";

function corsHeaders(env) {
  return {
    "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || DEFAULT_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": "no-store"
  };
}

function response(body, status, env) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(env) }
  });
}

function base64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(env) });
    const url = new URL(request.url);
    if (url.pathname !== "/api/wishes" || request.method !== "POST") return response({ error: "Not found" }, 404, env);
    if (!env.GITHUB_TOKEN) return response({ error: "Server belum dikonfigurasi." }, 500, env);

    let body;
    try { body = await request.json(); } catch { return response({ error: "Data tidak valid." }, 400, env); }
    const wish = typeof body?.wish === "string" ? body.wish.trim() : "";
    if (!wish) return response({ error: "Harapan masih kosong." }, 400, env);
    if (wish.length > 800) return response({ error: "Harapan maksimal 800 karakter." }, 400, env);

    const now = new Date();
    const stamp = now.toISOString().replace(/[:.]/g, "-");
    const suffix = crypto.randomUUID().slice(0, 8);
    const path = `harapan/harapan-${stamp}-${suffix}.txt`;
    const content = [
      `Diterima: ${now.toISOString()}`,
      "",
      "Harapan:",
      wish,
      ""
    ].join("\n");

    const gh = await fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, {
      method: "PUT",
      headers: {
        "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "Ultah-Wish-Form",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: `chore: save birthday wish ${stamp}`,
        content: base64(content)
      })
    });

    if (!gh.ok) {
      const detail = await gh.text();
      console.error("GitHub API error:", gh.status, detail);
      return response({ error: "Harapan belum tersimpan. Coba lagi nanti." }, 502, env);
    }
    return response({ ok: true }, 201, env);
  }
};
