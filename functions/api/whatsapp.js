const verifyURL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

function reply(status, body = {}) {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      ...(status === 405 && { Allow: 'POST' }),
    },
  });
}

function isInvite(value) {
  try {
    const url = new URL(value);
    return url.origin === 'https://chat.whatsapp.com' && !url.username && !url.password
      && /^\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname);
  } catch {
    return false;
  }
}

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return reply(405);
  const site = new URL(request.url);
  if (request.headers.get('Origin') !== site.origin) return reply(403);
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return reply(415);
  if (Number(request.headers.get('Content-Length')) > 4096) return reply(413);

  const secret = env.TURNSTILE_SECRET_KEY;
  const invite = env.WHATSAPP_JOIN_LINK;
  if (!secret || !isInvite(invite)) return reply(503);

  const body = await request.json().catch(() => null);
  const token = body?.token;
  if (typeof token !== 'string' || !token.trim() || token.length > 2048) return reply(400);

  const payload = new URLSearchParams({ secret, response: token });
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip) payload.set('remoteip', ip);

  try {
    // Siteverify consumes the single-use token. Also bind it to this host and action.
    const result = await fetch(verifyURL, {
      method: 'POST',
      body: payload,
      signal: AbortSignal.timeout(8000),
    });
    if (!result.ok) return reply(503);
    const check = await result.json();
    if (check.success !== true || check.hostname !== site.hostname || check.action !== 'whatsapp_join') {
      return reply(403);
    }
    return reply(200, { invite });
  } catch {
    return reply(503);
  }
}
