const MAX_WISH_LENGTH = 800;

function corsHeaders(origin, env) {
  const allowed = env.ALLOWED_ORIGIN || "*";
  const allowOrigin = allowed === "*" || !origin || origin === allowed ? allowed : "null";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8",
    "Vary": "Origin"
  };
}

function json(data, status, request, env) {
  return new Response(JSON.stringify(data), {
    status,
    headers: corsHeaders(request.headers.get("Origin"), env)
  });
}

function futureSendAt(env) {
  return env.WISH_SEND_AT || "2027-12-13T00:00:00+07:00";
}

async function sendWhatsAppTemplate(wish, env) {
  if (!env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID || !env.WHATSAPP_TO) {
    throw new Error("WhatsApp secrets are not configured.");
  }

  const apiVersion = env.WHATSAPP_API_VERSION || "v27.0";
  const templateName = env.WHATSAPP_TEMPLATE_NAME || "future_wish";
  const languageCode = env.WHATSAPP_TEMPLATE_LANGUAGE || "id";

  const response = await fetch(
    `https://graph.facebook.com/${apiVersion}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: env.WHATSAPP_TO,
        type: "template",
        template: {
          name: templateName,
          language: { code: languageCode },
          components: [
            {
              type: "body",
              parameters: [
                { type: "text", text: wish }
              ]
            }
          ]
        }
      })
    }
  );

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.error?.message || `WhatsApp API returned ${response.status}.`);
  }
  return payload;
}

async function processDueWishes(env) {
  const now = new Date().toISOString();
  const due = await env.DB.prepare(
    "SELECT id, wish FROM wishes WHERE status = 'pending' AND send_at <= ? ORDER BY id LIMIT 20"
  ).bind(now).all();

  for (const row of due.results || []) {
    const claim = await env.DB.prepare(
      "UPDATE wishes SET status = 'sending', attempts = attempts + 1 WHERE id = ? AND status = 'pending'"
    ).bind(row.id).run();

    if (!claim.meta?.changes) continue;

    try {
      await sendWhatsAppTemplate(row.wish, env);
      await env.DB.prepare(
        "UPDATE wishes SET status = 'sent', sent_at = ?, last_error = NULL WHERE id = ?"
      ).bind(now, row.id).run();
    } catch (error) {
      await env.DB.prepare(
        "UPDATE wishes SET status = 'pending', last_error = ? WHERE id = ?"
      ).bind(String(error?.message || error).slice(0, 1000), row.id).run();
    }
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(request.headers.get("Origin"), env)
      });
    }

    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({ ok: true, service: "ultah-future-wishes" }, 200, request, env);
    }

    if (url.pathname !== "/api/wishes" || request.method !== "POST") {
      return json({ error: "Not found." }, 404, request, env);
    }

    try {
      const body = await request.json();
      const wish = typeof body?.wish === "string" ? body.wish.trim() : "";

      if (!wish) return json({ error: "Wish is required." }, 400, request, env);
      if (wish.length > MAX_WISH_LENGTH) {
        return json({ error: `Wish must be ${MAX_WISH_LENGTH} characters or less.` }, 400, request, env);
      }

      const sendAt = futureSendAt(env);
      const result = await env.DB.prepare(
        "INSERT INTO wishes (wish, send_at) VALUES (?, ?)"
      ).bind(wish, sendAt).run();

      return json({
        ok: true,
        id: result.meta?.last_row_id ?? null,
        sendAt
      }, 201, request, env);
    } catch (error) {
      return json({ error: "Unable to save wish." }, 500, request, env);
    }
  },

  async scheduled(controller, env, ctx) {
    ctx.waitUntil(processDueWishes(env));
  }
};
