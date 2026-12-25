/* HSM TECHNOLOGY store frontend helpers. Payments are manual Bankak/MyCash
 * with admin-only receipt review; nothing here can approve a payment. */
(function () {
  var API = 'https://hsm-telegram-auth.stars-249bot.workers.dev';
  function token() { return localStorage.getItem('hsm_session_token'); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function money(n) { return Number(n || 0).toLocaleString('en-US') + ' ج.س'; }
  var STATUS = { awaiting_receipt: 'بانتظار رفع الإيصال', pending_review: 'الإيصال قيد مراجعة الإدارة', approved: 'تم الاعتماد — التنزيل متاح', rejected: 'مرفوض — أعد رفع إيصال صحيح' };
  async function api(path, options) {
    options = options || {}; options.headers = options.headers || {};
    if (token()) options.headers.Authorization = 'Bearer ' + token();
    if (options.body && !(options.body instanceof FormData)) { options.headers['Content-Type'] = 'application/json'; if (typeof options.body !== 'string') options.body = JSON.stringify(options.body); }
    var r = await fetch(API + path, options);
    var d = await r.json().catch(function () { return null; });
    if (!r.ok || !d || d.ok === false) throw new Error((d && d.message) || ('خطأ ' + r.status));
    return d;
  }
  function requireLogin(next) {
    if (!token()) { location.href = 'login.html?next=' + encodeURIComponent(next || location.pathname.split('/').pop()); return false; }
    return true;
  }
  function banner(el, status) {
    if (!el) return;
    if (status && status.enabled) { el.className = 'store-banner ok'; el.textContent = 'الدفع اليدوي عبر Bankak/MyCash مفعّل. يُفتح التنزيل فقط بعد اعتماد الإدارة للإيصال.'; }
    else { el.className = 'store-banner ok'; el.innerHTML = '✈️ <b>اطلب عبر تيليجرام:</b> ادفع النصف مقدماً عند تأكيد الطلب، والنصف الثاني عند التسليم. <a href="https://t.me/HSM_TECHNOLOGY" target="_blank" rel="noopener">راسلنا في تيليجرام</a>'; }
  }
  window.HSMStore = { API: API, api: api, esc: esc, money: money, STATUS: STATUS, token: token, requireLogin: requireLogin, banner: banner };
})();
