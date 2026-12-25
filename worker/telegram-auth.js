/* HSM TECHNOLOGY - Telegram Login verification Worker (free tier).
 * The bot token lives ONLY in the TELEGRAM_BOT_TOKEN Worker secret.
 * It is never sent to the browser and never stored in GitHub.
 */
const ALLOWED_ORIGIN = 'https://hashim0925738714-maker.github.io';
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
const AUTH_MAX_AGE_SECONDS = 300;
const TELEGRAM_FIELDS = ['auth_date', 'first_name', 'id', 'last_name', 'photo_url', 'username'];
const enc = new TextEncoder();
const dec = new TextDecoder();
function corsHeaders(request) {
  const origin = request.headers.get('Origin');
  const headers = {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'Vary': 'Origin'
  };
  if (origin === ALLOWED_ORIGIN) {
    headers['Access-Control-Allow-Origin'] = ALLOWED_ORIGIN;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type';
    headers['Access-Control-Max-Age'] = '86400';
  }
  return headers;
}
function json(request, body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(request) });
}
function bytesToHex(bytes) {
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function base64Url(bytes) {
  let binary = '';
  for (const b of new Uint8Array(bytes)) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
function base64UrlDecode(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}
async function sha256(value) {
  return crypto.subtle.digest('SHA-256', enc.encode(value));
}
async function hmacKey(rawKey) {
  return crypto.subtle.importKey('raw', rawKey, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
async function verifyTelegramAuth(data, botToken) {
  if (!data || typeof data !== 'object' || typeof data.hash !== 'string') return false;
  const authDate = Number(data.auth_date);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(authDate) || authDate < now - AUTH_MAX_AGE_SECONDS || authDate > now + 60) return false;
  if (!/^\d+$/.test(String(data.id || ''))) return false;
  const checkString = TELEGRAM_FIELDS.filter((field) => data[field] !== undefined && data[field] !== null && data[field] !== '').map((field) => field + '=' + String(data[field])).join('\n');
  const key = await hmacKey(await sha256(botToken));
  const signature = await crypto.subtle.sign('HMAC', key, enc.encode(checkString));
  return timingSafeEqual(bytesToHex(signature), data.hash.toLowerCase());
}
async function sessionKey(botToken) {
  return hmacKey(await sha256('hsm-telegram-session-v1:' + botToken));
}
async function issueSession(profile, botToken) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(enc.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const payload = base64Url(enc.encode(JSON.stringify({ iss: 'hsm-telegram-auth', aud: 'hsm-technology-site', sub: String(profile.id), name: profile.name, username: profile.username || null, picture: profile.photo_url || null, iat: now, exp: now + SESSION_TTL_SECONDS })));
  const signingInput = header + '.' + payload;
  const signature = await crypto.subtle.sign('HMAC', await sessionKey(botToken), enc.encode(signingInput));
  return signingInput + '.' + base64Url(signature);
}
async function verifySession(token, botToken) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  let signature;
  try { signature = base64UrlDecode(parts[2]); } catch { return null; }
  const valid = await crypto.subtle.verify('HMAC', await sessionKey(botToken), signature, enc.encode(parts[0] + '.' + parts[1]));
  if (!valid) return null;
  let payload;
  try { payload = JSON.parse(dec.decode(base64UrlDecode(parts[1]))); } catch { return null; }
  const now = Math.floor(Date.now() / 1000);
  if (payload.iss !== 'hsm-telegram-auth' || payload.aud !== 'hsm-technology-site') return null;
  if (!payload.sub || !payload.exp || payload.exp <= now) return null;
  return payload;
}
function publicProfile(data) {
  const name = [data.first_name, data.last_name].filter(Boolean).join(' ').trim() || data.username || 'Telegram user';
  return { id: String(data.id), name, username: data.username || null, photo_url: data.photo_url || null };
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const configured = Boolean(env.TELEGRAM_BOT_TOKEN);
    if (request.method === 'OPTIONS') {
      if (origin !== ALLOWED_ORIGIN) return json(request, { error: 'origin_not_allowed' }, 403);
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }
    if (url.pathname === '/' && request.method === 'GET') {
      return json(request, { service: 'hsm-telegram-auth', configured, endpoints: ['/health', '/auth/telegram', '/auth/me'] });
    }
    if (url.pathname === '/health' && request.method === 'GET') {
      return json(request, { ok: true, configured });
    }
    if (origin !== ALLOWED_ORIGIN) return json(request, { error: 'origin_not_allowed' }, 403);
    if (!configured) return json(request, { error: 'not_configured' }, 503);
    if (url.pathname === '/auth/telegram' && request.method === 'POST') {
      const contentType = request.headers.get('Content-Type') || '';
      if (!contentType.includes('application/json')) return json(request, { error: 'json_required' }, 415);
      const text = await request.text();
      if (text.length > 8192) return json(request, { error: 'payload_too_large' }, 413);
      let data;
      try { data = JSON.parse(text); } catch { return json(request, { error: 'invalid_json' }, 400); }
      const valid = await verifyTelegramAuth(data, env.TELEGRAM_BOT_TOKEN);
      if (!valid) return json(request, { error: 'invalid_telegram_auth' }, 401);
      const profile = publicProfile(data);
      const token = await issueSession(profile, env.TELEGRAM_BOT_TOKEN);
      return json(request, { token, token_type: 'Bearer', expires_in: SESSION_TTL_SECONDS, profile });
    }
    if (url.pathname === '/auth/me' && request.method === 'GET') {
      const authorization = request.headers.get('Authorization') || '';
      const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
      const payload = await verifySession(token, env.TELEGRAM_BOT_TOKEN);
      if (!payload) return json(request, { error: 'invalid_session' }, 401);
      return json(request, { profile: { id: payload.sub, name: payload.name, username: payload.username, photo_url: payload.picture }, expires_at: payload.exp });
    }
    if (url.pathname === '/auth/logout' && request.method === 'POST') {
      return json(request, { ok: true });
    }
    return json(request, { error: 'not_found' }, 404);
  }
};
