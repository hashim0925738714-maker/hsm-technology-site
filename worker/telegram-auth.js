/* HSM TECHNOLOGY Worker: Telegram login + manual Bankak/MyCash/Ocash store.
 * Free tier: Cloudflare Workers + KV. Receipts/product files live in Telegram
 * (file_id only in KV); no public download URLs. Payments stay DISABLED
 * until admin enters payment details, links admin chat, sets webhook and
 * uploads at least one product file, then explicitly enables the store.
 * Secrets (dashboard only): TELEGRAM_BOT_TOKEN, WEBHOOK_SECRET.
 */
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
const AUTH_MAX_AGE_SECONDS = 300;
const TELEGRAM_FIELDS = ['auth_date', 'first_name', 'id', 'last_name', 'photo_url', 'username'];
const enc = new TextEncoder();
const dec = new TextDecoder();
const nowIso = () => new Date().toISOString();
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function allowedOrigin(env) { return env.ALLOWED_ORIGIN || 'https://hashim0925738714-maker.github.io'; }
function corsHeaders(request, env) {
  const origin = request.headers.get('Origin');
  const headers = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'Vary': 'Origin' };
  if (origin === allowedOrigin(env)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type';
    headers['Access-Control-Max-Age'] = '86400';
  }
  return headers;
}
function json(request, env, body, status = 200) { return new Response(JSON.stringify(body), { status, headers: corsHeaders(request, env) }); }
function err(request, env, status, code, message) { return json(request, env, { ok: false, error: code, message }, status); }
function bytesToHex(bytes) { return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join(''); }
function base64Url(bytes) { let bin = ''; for (const b of new Uint8Array(bytes)) bin += String.fromCharCode(b); return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, ''); }
function base64UrlDecode(value) { const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4); const bin = atob(padded); return Uint8Array.from(bin, (c) => c.charCodeAt(0)); }
async function sha256Bytes(text) { return new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text))); }
async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return bytesToHex(await crypto.subtle.sign('HMAC', key, enc.encode(message)));
}
function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i); return diff === 0;
}
function sessionSecret(env) { return env.SESSION_SECRET || env.TELEGRAM_BOT_TOKEN || ''; }
async function signSession(env, user) {
  const payload = { sub: user.id, username: user.username || null, first_name: user.first_name || null, last_name: user.last_name || null, photo_url: user.photo_url || null, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS };
  const body = base64Url(enc.encode(JSON.stringify(payload)));
  return body + '.' + await hmacHex(sessionSecret(env), body);
}
async function verifySession(request, env) {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7); const dot = token.lastIndexOf('.'); if (dot < 1) return null;
  const body = token.slice(0, dot); const sig = token.slice(dot + 1);
  if (!timingSafeEqual(sig, await hmacHex(sessionSecret(env), body))) return null;
  try { const p = JSON.parse(dec.decode(base64UrlDecode(body))); if (!p.sub || p.exp < Math.floor(Date.now() / 1000)) return null; return { id: p.sub, username: p.username, first_name: p.first_name, last_name: p.last_name, photo_url: p.photo_url }; } catch { return null; }
}
async function readJson(request) {
  const len = Number(request.headers.get('Content-Length') || 0); if (len > 65536) return null;
  try { return await request.json(); } catch { return null; }
}
/* ---------- KV store helpers ---------- */
const DEFAULT_SETTINGS = { payments_enabled: false, bankak_number: '', bankak_name: '', mycash_number: '', mycash_name: '', ocash_number: '', ocash_name: '', admin_id: null, admin_chat_id: null, webhook_set: false };
async function getSettings(env) { if (!env.STORE_KV) return { ...DEFAULT_SETTINGS }; const s = await env.STORE_KV.get('settings', 'json'); return { ...DEFAULT_SETTINGS, ...(s || {}) }; }
async function putSettings(env, s) { await env.STORE_KV.put('settings', JSON.stringify(s)); }
async function kvList(env, prefix, limit = 100) {
  const out = []; let cursor;
  do { const page = await env.STORE_KV.list({ prefix, limit: 100, cursor }); for (const k of page.keys) { const v = await env.STORE_KV.get(k.name, 'json'); if (v) out.push(v); if (out.length >= limit) return out; } cursor = page.list_complete ? null : page.cursor; } while (cursor);
  return out;
}
async function audit(env, actor, action, target, detail) { try { await env.STORE_KV.put('audit:' + Date.now() + ':' + crypto.randomUUID(), JSON.stringify({ actor, action, target, detail: detail || '', at: nowIso() })); } catch {} }
function methodConfigured(s, m) { return m === 'bankak' ? !!(s.bankak_number && s.bankak_name) : m === 'mycash' ? !!(s.mycash_number && s.mycash_name) : m === 'ocash' ? !!(s.ocash_number && s.ocash_name) : false; }
async function readiness(env, s) {
  const products = env.STORE_KV ? await kvList(env, 'product:') : [];
  const readyProducts = products.filter((p) => p.active && p.file_id && p.price_sdg > 0);
  const checks = { kv_bound: !!env.STORE_KV, admin_bound: !!s.admin_id, admin_chat_linked: !!s.admin_chat_id, bankak_configured: methodConfigured(s, 'bankak'), mycash_configured: methodConfigured(s, 'mycash'), ocash_configured: methodConfigured(s, 'ocash'), webhook_set: !!s.webhook_set, products_ready: readyProducts.length };
  checks.ready_to_enable = checks.kv_bound && checks.admin_bound && checks.admin_chat_linked && checks.webhook_set && (checks.bankak_configured || checks.mycash_configured || checks.ocash_configured) && checks.products_ready > 0;
  checks.enabled = !!s.payments_enabled && checks.ready_to_enable;
  return { checks, products };
}
function publicProduct(p, enabled) { return { slug: p.slug, name: p.name, description: p.description || '', price_sdg: p.price_sdg, has_file: !!p.file_id, purchasable: !!(enabled && p.active && p.file_id && p.price_sdg > 0) }; }
function publicOrder(o, s, forOwner) {
  const out = { id: o.id, product_slug: o.product_slug, product_name: o.product_name, price_sdg: o.price_sdg, method: o.method, status: o.status, txn_ref: o.txn_ref || '', duplicate_txn: !!o.duplicate_txn, review_note: o.review_note || '', created_at: o.created_at, updated_at: o.updated_at, receipt_at: o.receipt_at || null };
  if (forOwner && (o.status === 'awaiting_receipt' || o.status === 'rejected') && s) out.payment_instructions = { method: o.method, number: s[o.method + '_number'] || '', name: s[o.method + '_name'] || '' };
  return out;
}
/* ---------- Telegram API ---------- */
async function tg(env, method, payload) {
  const r = await fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/' + method, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  const d = await r.json().catch(() => null); if (!d || !d.ok) throw new Error('telegram_' + method + '_failed'); return d.result;
}
async function tgUpload(env, method, field, file, fields) {
  const fd = new FormData(); for (const [k, v] of Object.entries(fields)) fd.append(k, typeof v === 'string' ? v : JSON.stringify(v));
  fd.append(field, file, file.name || 'file');
  const r = await fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/' + method, { method: 'POST', body: fd });
  const d = await r.json().catch(() => null); if (!d || !d.ok) throw new Error('telegram_' + method + '_failed'); return d.result;
}
async function tgFileResponse(env, fileId, filename, inline) {
  const info = await tg(env, 'getFile', { file_id: fileId });
  const r = await fetch('https://api.telegram.org/file/bot' + env.TELEGRAM_BOT_TOKEN + '/' + info.file_path);
  if (!r.ok) throw new Error('telegram_file_fetch_failed');
  const safe = String(filename || 'download').replace(/[^\w.\- ]+/g, '_').slice(0, 120) || 'download';
  return new Response(r.body, { headers: { 'Cache-Control': 'no-store', 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream', 'Content-Disposition': (inline ? 'inline' : 'attachment') + '; filename="' + safe + '"', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' } });
}
/* ---------- Admin ---------- */
function adminUsername(env) { return (env.ADMIN_USERNAME || 'HSM_TECHNOLOGY').toLowerCase(); }
async function requireAdmin(request, env) {
  const user = await verifySession(request, env); if (!user) return { error: [401, 'unauthorized', 'سجّل الدخول عبر Telegram أولاً.'] };
  if (!env.STORE_KV) return { error: [503, 'kv_not_bound', 'التخزين غير مربوط بعد.'] };
  const s = await getSettings(env);
  const envIds = (env.ADMIN_IDS || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (envIds.includes(String(user.id)) || (s.admin_id && String(s.admin_id) === String(user.id))) return { user, settings: s };
  if (!s.admin_id && user.username && user.username.toLowerCase() === adminUsername(env)) {
    s.admin_id = user.id; await putSettings(env, s); await audit(env, user.id, 'admin_bound', 'settings', user.username);
    return { user, settings: s };
  }
  return { error: [403, 'admin_only', 'هذه الصفحة للإدارة فقط.'] };
}
function isAdminFrom(env, s, from) {
  if (!from) return false;
  const envIds = (env.ADMIN_IDS || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (envIds.includes(String(from.id))) return true;
  if (s.admin_id) return String(s.admin_id) === String(from.id);
  return !!(from.username && from.username.toLowerCase() === adminUsername(env));
}
async function reviewOrder(env, orderId, approve, reviewerId, note) {
  const o = await env.STORE_KV.get('order:' + orderId, 'json'); if (!o) return { error: 'order_not_found' };
  if (o.status !== 'pending_review') return { error: 'not_pending', order: o };
  o.status = approve ? 'approved' : 'rejected'; o.reviewed_by = reviewerId; o.reviewed_at = nowIso(); o.review_note = String(note || '').slice(0, 300); o.updated_at = nowIso();
  await env.STORE_KV.put('order:' + o.id, JSON.stringify(o));
  await audit(env, reviewerId, approve ? 'order_approved' : 'order_rejected', o.id, o.review_note);
  try { await tg(env, 'sendMessage', { chat_id: o.user_id, text: approve ? ('✅ تم اعتماد دفع طلبك ' + o.id + ' (' + o.product_name + '). يمكنك الآن تنزيل ملفك من صفحة طلباتي في الموقع.') : ('❌ لم يتم اعتماد إيصال طلبك ' + o.id + '. ' + (o.review_note || 'راجع الإيصال وأعد رفعه من صفحة طلباتي.')) }); } catch {}
  return { order: o };
}
/* ---------- Webhook ---------- */
async function handleWebhook(request, env) {
  if (!env.WEBHOOK_SECRET || !timingSafeEqual(request.headers.get('X-Telegram-Bot-Api-Secret-Token') || '', env.WEBHOOK_SECRET)) return new Response('forbidden', { status: 403 });
  if (!env.STORE_KV) return new Response('ok');
  const update = await request.json().catch(() => null); if (!update) return new Response('ok');
  const s = await getSettings(env);
  try {
    if (update.callback_query) {
      const cq = update.callback_query; const [action, orderId] = String(cq.data || '').split(':');
      if (!isAdminFrom(env, s, cq.from)) { await tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: 'للإدارة فقط', show_alert: true }); return new Response('ok'); }
      if (!s.admin_id) { s.admin_id = cq.from.id; s.admin_chat_id = cq.message?.chat?.id || cq.from.id; await putSettings(env, s); }
      if (action === 'approve' || action === 'reject') {
        const res = await reviewOrder(env, orderId, action === 'approve', cq.from.id, '');
        await tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: res.error ? ('تعذر: ' + res.error) : (action === 'approve' ? 'تم الاعتماد ✅' : 'تم الرفض ❌') });
        if (!res.error && cq.message) { try { await tg(env, 'editMessageReplyMarkup', { chat_id: cq.message.chat.id, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [] } }); } catch {} }
      }
      return new Response('ok');
    }
    const msg = update.message; if (!msg || !msg.from) return new Response('ok');
    const text = String(msg.text || '').trim();
    if (text.startsWith('/start')) {
      if (isAdminFrom(env, s, msg.from)) {
        s.admin_id = msg.from.id; s.admin_chat_id = msg.chat.id; await putSettings(env, s); await audit(env, msg.from.id, 'admin_chat_linked', 'settings', '');
        await tg(env, 'sendMessage', { chat_id: msg.chat.id, text: '✅ تم ربط حساب الإدارة. ستصلك هنا إيصالات الدفع مع أزرار الاعتماد والرفض. لرفع ملف منتج: أرسل الملف مع تعليق product:slug' });
      } else {
        await tg(env, 'sendMessage', { chat_id: msg.chat.id, text: 'مرحباً بك في HSM TECHNOLOGY. سجّل دخولك من الموقع، وستصلك هنا إشعارات حالة طلبك بعد مراجعة الإدارة للإيصال.' });
      }
      return new Response('ok');
    }
    const caption = String(msg.caption || '').trim();
    if ((msg.document || msg.photo) && caption.startsWith('product:')) {
      if (!isAdminFrom(env, s, msg.from)) return new Response('ok');
      const slug = caption.slice(8).trim().toLowerCase();
      const p = await env.STORE_KV.get('product:' + slug, 'json');
      if (!p) { await tg(env, 'sendMessage', { chat_id: msg.chat.id, text: '⚠️ لا يوجد منتج بهذا المعرف: ' + slug + ' — أنشئه أولاً من لوحة الإدارة.' }); return new Response('ok'); }
      const doc = msg.document || msg.photo[msg.photo.length - 1];
      p.file_id = doc.file_id; p.file_name = doc.file_name || (slug + '.jpg'); p.file_size = doc.file_size || null; p.updated_at = nowIso();
      await env.STORE_KV.put('product:' + slug, JSON.stringify(p)); await audit(env, msg.from.id, 'product_file_set', slug, p.file_name);
      await tg(env, 'sendMessage', { chat_id: msg.chat.id, text: '✅ تم حفظ ملف المنتج ' + p.name + ' (' + slug + ').' });
    }
  } catch (e) { console.error('webhook', e && e.message); }
  return new Response('ok');
}
/* ---------- Store routes ---------- */
async function storeStatus(request, env) {
  const s = await getSettings(env); const { checks, products } = await readiness(env, s);
  return json(request, env, { ok: true, enabled: checks.enabled, ready_to_enable: checks.ready_to_enable, bankak_available: checks.bankak_configured, mycash_available: checks.mycash_configured, ocash_available: checks.ocash_configured, products_ready: checks.products_ready, products: products.filter((p) => p.active).map((p) => publicProduct(p, checks.enabled)), message: checks.enabled ? '' : 'الدفع والتنزيلات قيد التجهيز ولم تُفعّل بعد.' });
}
async function createOrder(request, env) {
  const user = await verifySession(request, env); if (!user) return err(request, env, 401, 'unauthorized', 'سجّل الدخول عبر Telegram أولاً.');
  if (!env.STORE_KV) return err(request, env, 503, 'kv_not_bound', 'المتجر قيد التجهيز.');
  const s = await getSettings(env); const { checks } = await readiness(env, s);
  if (!checks.enabled) return err(request, env, 503, 'payments_disabled', 'الدفع قيد التجهيز ولم يُفعّل بعد.');
  const body = await readJson(request); if (!body) return err(request, env, 400, 'bad_json', 'طلب غير صالح.');
  const slug = String(body.product_slug || '').toLowerCase(); const method = String(body.method || '');
  if (!['bankak', 'mycash', 'ocash'].includes(method) || !methodConfigured(s, method)) return err(request, env, 400, 'method_unavailable', 'وسيلة الدفع هذه غير متاحة حالياً.');
  const p = await env.STORE_KV.get('product:' + slug, 'json');
  if (!p || !p.active || !p.file_id || !(p.price_sdg > 0)) return err(request, env, 404, 'product_unavailable', 'هذا المنتج غير متاح للشراء حالياً.');
  const day = new Date().toISOString().slice(0, 10); const rlKey = 'rl:' + user.id + ':' + day;
  const count = Number(await env.STORE_KV.get(rlKey) || 0); if (count >= 5) return err(request, env, 429, 'rate_limited', 'بلغت حد الطلبات اليومي. حاول غداً.');
  const mine = await env.STORE_KV.get('user_orders:' + user.id, 'json') || [];
  for (const id of mine.slice(-20)) { const o = await env.STORE_KV.get('order:' + id, 'json'); if (o && o.product_slug === slug && ['awaiting_receipt', 'pending_review', 'approved'].includes(o.status)) return err(request, env, 409, 'duplicate_order', 'لديك طلب قائم لهذا المنتج: ' + o.id); }
  const id = 'HSM-' + day.replace(/-/g, '') + '-' + crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
  const order = { id, user_id: user.id, username: user.username || null, product_slug: slug, product_name: p.name, price_sdg: p.price_sdg, method, status: 'awaiting_receipt', txn_ref: '', duplicate_txn: false, review_note: '', created_at: nowIso(), updated_at: nowIso() };
  await env.STORE_KV.put('order:' + id, JSON.stringify(order));
  mine.push(id); await env.STORE_KV.put('user_orders:' + user.id, JSON.stringify(mine.slice(-100)));
  await env.STORE_KV.put(rlKey, String(count + 1), { expirationTtl: 172800 });
  await audit(env, user.id, 'order_created', id, slug + ' ' + method);
  return json(request, env, { ok: true, order: publicOrder(order, s, true) }, 201);
}
function validReceipt(bytes, type) {
  const b = bytes;
  if (type === 'image/jpeg') return b[0] === 0xFF && b[1] === 0xD8;
  if (type === 'image/png') return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47;
  if (type === 'image/webp') return dec.decode(b.slice(0, 4)) === 'RIFF' && dec.decode(b.slice(8, 12)) === 'WEBP';
  if (type === 'application/pdf') return dec.decode(b.slice(0, 4)) === '%PDF';
  return false;
}
async function uploadReceipt(request, env, orderId) {
  const user = await verifySession(request, env); if (!user) return err(request, env, 401, 'unauthorized', 'سجّل الدخول أولاً.');
  const o = await env.STORE_KV.get('order:' + orderId, 'json');
  if (!o || String(o.user_id) !== String(user.id)) return err(request, env, 404, 'order_not_found', 'الطلب غير موجود.');
  if (!['awaiting_receipt', 'rejected'].includes(o.status)) return err(request, env, 409, 'bad_status', 'لا يمكن رفع إيصال لهذا الطلب في حالته الحالية.');
  const s = await getSettings(env);
  if (!s.admin_chat_id) return err(request, env, 409, 'admin_not_linked', 'الإدارة لم تربط حسابها بعد؛ حاول لاحقاً.');
  const form = await request.formData().catch(() => null); const file = form && form.get('receipt');
  if (!file || typeof file === 'string') return err(request, env, 400, 'no_file', 'اختر صورة الإيصال.');
  if (file.size < 10240 || file.size > 8 * 1024 * 1024) return err(request, env, 400, 'file_size', 'حجم الإيصال يجب أن يكون بين 10KB و8MB.');
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (!validReceipt(head, file.type)) return err(request, env, 400, 'file_type', 'الإيصال يجب أن يكون صورة JPG/PNG/WebP أو PDF صالحاً.');
  const txnRef = String(form.get('txn_ref') || '').trim().slice(0, 64);
  let duplicate = false;
  if (txnRef) { const h = bytesToHex(await sha256Bytes(o.method + ':' + txnRef.toLowerCase())); const prev = await env.STORE_KV.get('txn:' + h); duplicate = !!(prev && prev !== o.id); if (!prev) await env.STORE_KV.put('txn:' + h, o.id); }
  const caption = '🧾 <b>إيصال دفع جديد — يحتاج مراجعة يدوية</b>\nالطلب: <code>' + esc(o.id) + '</code>\nالمنتج: ' + esc(o.product_name) + '\nالمبلغ المطلوب: <b>' + o.price_sdg.toLocaleString('en-US') + ' ج.س</b>\nالوسيلة: ' + ({ bankak: 'Bankak', mycash: 'MyCash', ocash: 'Ocash' }[o.method] || o.method) + '\nالعميل: ' + esc(o.username ? '@' + o.username : String(o.user_id)) + (txnRef ? '\nرقم العملية: <code>' + esc(txnRef) + '</code>' : '') + (duplicate ? '\n⚠️ <b>رقم عملية مكرر في طلب آخر!</b>' : '') + '\nتحقق من وصول المبلغ فعلياً قبل الاعتماد.';
  const keyboard = { inline_keyboard: [[{ text: '✅ اعتماد', callback_data: 'approve:' + o.id }, { text: '❌ رفض', callback_data: 'reject:' + o.id }]] };
  let result;
  try {
    result = file.type.startsWith('image/')
      ? await tgUpload(env, 'sendPhoto', 'photo', file, { chat_id: String(s.admin_chat_id), caption, parse_mode: 'HTML', reply_markup: keyboard })
      : await tgUpload(env, 'sendDocument', 'document', file, { chat_id: String(s.admin_chat_id), caption, parse_mode: 'HTML', reply_markup: keyboard });
  } catch { return err(request, env, 502, 'notify_failed', 'تعذر إرسال الإيصال للإدارة. حاول مجدداً.'); }
  o.receipt_file_id = result.document ? result.document.file_id : result.photo[result.photo.length - 1].file_id;
  o.receipt_name = file.name || 'receipt'; o.receipt_at = nowIso(); o.txn_ref = txnRef; o.duplicate_txn = duplicate;
  o.status = 'pending_review'; o.review_note = ''; o.updated_at = nowIso();
  await env.STORE_KV.put('order:' + o.id, JSON.stringify(o));
  await audit(env, user.id, 'receipt_uploaded', o.id, duplicate ? 'duplicate_txn' : '');
  return json(request, env, { ok: true, order: publicOrder(o, s, true), message: 'تم استلام الإيصال. التنزيل يُفتح فقط بعد اعتماد الإدارة يدوياً.' });
}
async function myOrders(request, env) {
  const user = await verifySession(request, env); if (!user) return err(request, env, 401, 'unauthorized', 'سجّل الدخول أولاً.');
  const s = await getSettings(env); const ids = await env.STORE_KV.get('user_orders:' + user.id, 'json') || [];
  const orders = [];
  for (const id of ids.slice().reverse()) { const o = await env.STORE_KV.get('order:' + id, 'json'); if (o) orders.push(publicOrder(o, s, true)); }
  return json(request, env, { ok: true, orders });
}
async function downloadToken(request, env, orderId) {
  const user = await verifySession(request, env); if (!user) return err(request, env, 401, 'unauthorized', 'سجّل الدخول أولاً.');
  const o = await env.STORE_KV.get('order:' + orderId, 'json');
  if (!o || String(o.user_id) !== String(user.id)) return err(request, env, 404, 'order_not_found', 'الطلب غير موجود.');
  if (o.status !== 'approved') return err(request, env, 403, 'not_approved', 'التنزيل متاح فقط بعد اعتماد الإدارة للدفع.');
  const p = await env.STORE_KV.get('product:' + o.product_slug, 'json');
  if (!p || !p.file_id) return err(request, env, 409, 'file_missing', 'ملف المنتج غير متاح حالياً. تواصل مع الإدارة.');
  const jti = crypto.randomUUID().replace(/-/g, '');
  await env.STORE_KV.put('dl:' + jti, JSON.stringify({ order_id: o.id, user_id: user.id }), { expirationTtl: 600 });
  const sig = await hmacHex(sessionSecret(env), 'dl:' + jti + ':' + o.id + ':' + user.id);
  await audit(env, user.id, 'download_token_issued', o.id, '');
  return json(request, env, { ok: true, download_url: new URL(request.url).origin + '/store/download?token=' + jti + '.' + sig, expires_in_seconds: 600 });
}
async function download(request, env, url) {
  const token = url.searchParams.get('token') || ''; const dot = token.lastIndexOf('.'); if (dot < 1) return new Response('invalid token', { status: 401 });
  const jti = token.slice(0, dot); const sig = token.slice(dot + 1);
  const rec = await env.STORE_KV.get('dl:' + jti, 'json'); if (!rec) return new Response('expired or used token', { status: 401 });
  if (!timingSafeEqual(sig, await hmacHex(sessionSecret(env), 'dl:' + jti + ':' + rec.order_id + ':' + rec.user_id))) return new Response('invalid token', { status: 401 });
  const o = await env.STORE_KV.get('order:' + rec.order_id, 'json');
  if (!o || o.status !== 'approved' || String(o.user_id) !== String(rec.user_id)) return new Response('not approved', { status: 403 });
  const p = await env.STORE_KV.get('product:' + o.product_slug, 'json'); if (!p || !p.file_id) return new Response('file missing', { status: 409 });
  await env.STORE_KV.delete('dl:' + jti);
  await audit(env, rec.user_id, 'download_started', o.id, p.file_name || '');
  try { return await tgFileResponse(env, p.file_id, p.file_name || (p.slug + '.zip'), false); } catch { return new Response('download failed, request a new link', { status: 502 }); }
}
/* ---------- Admin routes ---------- */
async function adminRoute(request, env, url, parts) {
  const auth = await requireAdmin(request, env);
  if (auth.error) return err(request, env, auth.error[0], auth.error[1], auth.error[2]);
  const { user } = auth; let s = auth.settings;
  const sub = parts.slice(1).join('/');
  if (request.method === 'GET' && sub === 'me') { const { checks } = await readiness(env, s); return json(request, env, { ok: true, admin: { id: user.id, username: user.username }, settings: { payments_enabled: s.payments_enabled, bankak_number: s.bankak_number, bankak_name: s.bankak_name, mycash_number: s.mycash_number, mycash_name: s.mycash_name, ocash_number: s.ocash_number, ocash_name: s.ocash_name, admin_id: s.admin_id, admin_chat_linked: !!s.admin_chat_id, webhook_set: !!s.webhook_set }, checks }); }
  if (request.method === 'PUT' && sub === 'settings') {
    const b = await readJson(request); if (!b) return err(request, env, 400, 'bad_json', 'طلب غير صالح.');
    for (const k of ['bankak_number', 'mycash_number', 'ocash_number']) { const v = String(b[k] ?? s[k]).trim(); if (v && !/^[+0-9][0-9 \-]{4,23}$/.test(v)) return err(request, env, 400, 'bad_number', 'رقم الحساب غير صالح: ' + k); s[k] = v; }
    for (const k of ['bankak_name', 'mycash_name', 'ocash_name']) s[k] = String(b[k] ?? s[k]).trim().slice(0, 80);
    await putSettings(env, s); await audit(env, user.id, 'settings_updated', 'settings', '');
    const { checks } = await readiness(env, s); return json(request, env, { ok: true, checks });
  }
  if (request.method === 'POST' && sub === 'setup-webhook') {
    if (!env.WEBHOOK_SECRET) return err(request, env, 503, 'no_webhook_secret', 'سر Webhook غير مضبوط في Cloudflare.');
    try { await tg(env, 'setWebhook', { url: url.origin + '/store/telegram/webhook', secret_token: env.WEBHOOK_SECRET, allowed_updates: ['message', 'callback_query'], drop_pending_updates: false }); }
    catch { return err(request, env, 502, 'webhook_failed', 'تعذر ضبط Webhook.'); }
    s.webhook_set = true; await putSettings(env, s); await audit(env, user.id, 'webhook_set', 'settings', '');
    return json(request, env, { ok: true, message: 'تم ضبط Webhook. أرسل /start إلى البوت من حساب الإدارة لربط المحادثة.' });
  }
  if (request.method === 'POST' && (sub === 'enable' || sub === 'disable')) {
    if (sub === 'enable') { const { checks } = await readiness(env, s); if (!checks.ready_to_enable) return json(request, env, { ok: false, error: 'not_ready', message: 'لا يمكن التفعيل قبل اكتمال كل الشروط.', checks }, 409); s.payments_enabled = true; }
    else s.payments_enabled = false;
    await putSettings(env, s); await audit(env, user.id, sub === 'enable' ? 'payments_enabled' : 'payments_disabled', 'settings', '');
    const { checks } = await readiness(env, s); return json(request, env, { ok: true, checks });
  }
  if (sub === 'products' && request.method === 'GET') { const products = await kvList(env, 'product:'); return json(request, env, { ok: true, products: products.map((p) => ({ slug: p.slug, name: p.name, description: p.description || '', price_sdg: p.price_sdg, active: !!p.active, has_file: !!p.file_id, file_name: p.file_name || '', file_size: p.file_size || null })) }); }
  if (sub === 'products' && request.method === 'POST') {
    const b = await readJson(request); if (!b) return err(request, env, 400, 'bad_json', 'طلب غير صالح.');
    const slug = String(b.slug || '').trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9\-]{1,60}$/.test(slug)) return err(request, env, 400, 'bad_slug', 'المعرف يجب أن يكون حروفاً إنجليزية صغيرة وأرقاماً وشرطات.');
    if (await env.STORE_KV.get('product:' + slug)) return err(request, env, 409, 'slug_exists', 'هذا المعرف مستخدم.');
    const price = Number(b.price_sdg); if (!Number.isInteger(price) || price <= 0 || price > 1000000000) return err(request, env, 400, 'bad_price', 'السعر يجب أن يكون عدداً صحيحاً موجباً بالجنيه.');
    const name = String(b.name || '').trim().slice(0, 120); if (!name) return err(request, env, 400, 'bad_name', 'اسم المنتج مطلوب.');
    const p = { slug, name, description: String(b.description || '').trim().slice(0, 500), price_sdg: price, active: false, file_id: null, file_name: '', file_size: null, created_at: nowIso(), updated_at: nowIso() };
    await env.STORE_KV.put('product:' + slug, JSON.stringify(p)); await audit(env, user.id, 'product_created', slug, name);
    return json(request, env, { ok: true, product: p }, 201);
  }
  const prodMatch = sub.match(/^products\/([a-z0-9\-]+)(\/file)?$/);
  if (prodMatch) {
    const p = await env.STORE_KV.get('product:' + prodMatch[1], 'json'); if (!p) return err(request, env, 404, 'product_not_found', 'المنتج غير موجود.');
    if (request.method === 'PUT' && !prodMatch[2]) {
      const b = await readJson(request); if (!b) return err(request, env, 400, 'bad_json', 'طلب غير صالح.');
      if (b.name !== undefined) p.name = String(b.name).trim().slice(0, 120) || p.name;
      if (b.description !== undefined) p.description = String(b.description).trim().slice(0, 500);
      if (b.price_sdg !== undefined) { const price = Number(b.price_sdg); if (!Number.isInteger(price) || price <= 0) return err(request, env, 400, 'bad_price', 'سعر غير صالح.'); p.price_sdg = price; }
      if (b.active !== undefined) p.active = !!b.active;
      p.updated_at = nowIso(); await env.STORE_KV.put('product:' + p.slug, JSON.stringify(p)); await audit(env, user.id, 'product_updated', p.slug, '');
      return json(request, env, { ok: true, product: { slug: p.slug, name: p.name, price_sdg: p.price_sdg, active: p.active, has_file: !!p.file_id } });
    }
    if (request.method === 'POST' && prodMatch[2]) {
      if (!s.admin_chat_id) return err(request, env, 409, 'admin_not_linked', 'اربط محادثة الإدارة أولاً بإرسال /start إلى البوت.');
      const form = await request.formData().catch(() => null); const file = form && form.get('file');
      if (!file || typeof file === 'string') return err(request, env, 400, 'no_file', 'اختر ملف المنتج.');
      if (file.size <= 0 || file.size > 19 * 1024 * 1024) return err(request, env, 400, 'file_size', 'ملف المنتج يجب أن يكون أقل من 19MB (حد تنزيل Telegram للبوتات).');
      let result; try { result = await tgUpload(env, 'sendDocument', 'document', file, { chat_id: String(s.admin_chat_id), caption: 'product:' + p.slug }); }
      catch { return err(request, env, 502, 'upload_failed', 'تعذر رفع الملف إلى Telegram.'); }
      p.file_id = result.document.file_id; p.file_name = result.document.file_name || file.name; p.file_size = result.document.file_size || file.size; p.updated_at = nowIso();
      await env.STORE_KV.put('product:' + p.slug, JSON.stringify(p)); await audit(env, user.id, 'product_file_set', p.slug, p.file_name);
      return json(request, env, { ok: true, product: { slug: p.slug, has_file: true, file_name: p.file_name, file_size: p.file_size } });
    }
  }
  if (sub === 'orders' && request.method === 'GET') {
    const orders = await kvList(env, 'order:', 200); orders.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    return json(request, env, { ok: true, orders: orders.map((o) => ({ ...publicOrder(o, null, false), username: o.username || null, user_id: o.user_id, has_receipt: !!o.receipt_file_id })) });
  }
  const orderMatch = sub.match(/^orders\/(HSM-[A-Z0-9\-]+)(\/(approve|reject|receipt))?$/);
  if (orderMatch) {
    const o = await env.STORE_KV.get('order:' + orderMatch[1], 'json'); if (!o) return err(request, env, 404, 'order_not_found', 'الطلب غير موجود.');
    if (request.method === 'GET' && orderMatch[3] === 'receipt') {
      if (!o.receipt_file_id) return err(request, env, 404, 'no_receipt', 'لا يوجد إيصال.');
      try { const r = await tgFileResponse(env, o.receipt_file_id, o.receipt_name || 'receipt.jpg', true); const h = new Headers(r.headers); const oh = corsHeaders(request, env); if (oh['Access-Control-Allow-Origin']) h.set('Access-Control-Allow-Origin', oh['Access-Control-Allow-Origin']); return new Response(r.body, { headers: h }); }
      catch { return err(request, env, 502, 'receipt_fetch_failed', 'تعذر جلب الإيصال.'); }
    }
    if (request.method === 'POST' && (orderMatch[3] === 'approve' || orderMatch[3] === 'reject')) {
      const b = await readJson(request).catch(() => null);
      const res = await reviewOrder(env, o.id, orderMatch[3] === 'approve', user.id, b && b.note);
      if (res.error) return err(request, env, 409, res.error, 'هذا الطلب ليس بانتظار المراجعة.');
      return json(request, env, { ok: true, order: publicOrder(res.order, null, false) });
    }
  }
  return err(request, env, 404, 'not_found', 'المسار غير موجود.');
}
/* ---------- Router ---------- */
export default {
  async fetch(request, env) {
    const url = new URL(request.url); const path = url.pathname.replace(/\/+$/, '') || '/';
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    try {
      if (path === '/health' && request.method === 'GET') {
        const s = await getSettings(env); const { checks } = await readiness(env, s);
        return json(request, env, { ok: true, service: 'hsm-telegram-auth', bot: env.BOT_USERNAME || 'HSMTechnologyLoginBot', store: { enabled: checks.enabled, kv_bound: checks.kv_bound, products_ready: checks.products_ready } });
      }
      if (path === '/auth/telegram' && request.method === 'POST') {
        if (!env.TELEGRAM_BOT_TOKEN) return err(request, env, 503, 'not_configured', 'تسجيل الدخول غير مضبوط بعد.');
        const body = await readJson(request); if (!body || !body.id || !body.hash || !body.auth_date) return err(request, env, 400, 'bad_payload', 'بيانات دخول غير صالحة.');
        const age = Math.floor(Date.now() / 1000) - Number(body.auth_date);
        if (!Number.isFinite(age) || age < -60 || age > AUTH_MAX_AGE_SECONDS) return err(request, env, 401, 'stale_auth', 'انتهت صلاحية محاولة الدخول. حاول مجدداً.');
        const dataCheckString = TELEGRAM_FIELDS.filter((f) => body[f] !== undefined && body[f] !== null && body[f] !== '').sort().map((f) => f + '=' + body[f]).join('\n');
        const secret = await sha256Bytes(env.TELEGRAM_BOT_TOKEN);
        const key = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        const expected = bytesToHex(await crypto.subtle.sign('HMAC', key, enc.encode(dataCheckString)));
        if (!timingSafeEqual(String(body.hash).toLowerCase(), expected)) return err(request, env, 401, 'bad_hash', 'تعذر التحقق من حساب Telegram.');
        const user = { id: Number(body.id), first_name: body.first_name || null, last_name: body.last_name || null, username: body.username || null, photo_url: body.photo_url || null };
        if (env.STORE_KV && user.username && user.username.toLowerCase() === adminUsername(env)) { const s = await getSettings(env); if (!s.admin_id) { s.admin_id = user.id; await putSettings(env, s); } }
        return json(request, env, { ok: true, token: await signSession(env, user), user });
      }
      if (path === '/auth/me' && request.method === 'GET') { const user = await verifySession(request, env); if (!user) return err(request, env, 401, 'unauthorized', 'غير مسجل الدخول.'); return json(request, env, { ok: true, user }); }
      if (path === '/store/status' && request.method === 'GET') return storeStatus(request, env);
      if (path === '/store/telegram/webhook' && request.method === 'POST') return handleWebhook(request, env);
      if (path === '/store/orders' && request.method === 'POST') return createOrder(request, env);
      if (path === '/store/orders' && request.method === 'GET') return myOrders(request, env);
      if (path === '/store/download' && request.method === 'GET') return download(request, env, url);
      const receiptMatch = path.match(/^\/store\/orders\/(HSM-[A-Z0-9\-]+)\/receipt$/);
      if (receiptMatch && request.method === 'POST') return uploadReceipt(request, env, receiptMatch[1]);
      const dlMatch = path.match(/^\/store\/orders\/(HSM-[A-Z0-9\-]+)\/download-token$/);
      if (dlMatch && request.method === 'POST') return downloadToken(request, env, dlMatch[1]);
      if (path.startsWith('/admin/')) return adminRoute(request, env, url, path.split('/').filter(Boolean));
      return err(request, env, 404, 'not_found', 'المسار غير موجود.');
    } catch (e) { console.error(e && e.stack || e); return err(request, env, 500, 'server_error', 'حدث خطأ في الخادم.'); }
  }
};
