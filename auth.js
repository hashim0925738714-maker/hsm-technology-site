/* HSM TECHNOLOGY - Telegram login (no password).
 * Only the public bot username belongs here. The bot token must stay
 * in the Cloudflare Worker secret and must never be added to GitHub.
 */
(function () {
  'use strict';

  var BOT_USERNAME = 'HSMTechnologyLoginBot';
  var WORKER_URL = 'https://hsm-telegram-auth.stars-249bot.workers.dev';
  var TOKEN_KEY = 'hsm-telegram-session';
  var PROFILE_KEY = 'hsm-telegram-profile';
  var base = location.pathname.replace(/[^/]*$/, '');

  function storedProfile() {
    try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch (e) { return null; }
  }
  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(PROFILE_KEY);
  }
  function setStatus(text, isError) {
    var el = document.getElementById('hsm-auth-status');
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('is-error', Boolean(isError));
  }

  function addHeaderLink() {
    var header = document.querySelector('.site-header');
    if (!header || document.querySelector('.hsm-auth-link')) return;
    var style = document.createElement('style');
    style.textContent = '.hsm-auth-link{display:inline-flex;align-items:center;gap:7px;padding:9px 15px;border:1px solid rgba(212,175,55,.65);border-radius:999px;color:#f5d67b!important;text-decoration:none;font-weight:800;white-space:nowrap;background:rgba(212,175,55,.08)}.hsm-auth-link:hover{background:rgba(212,175,55,.18)}@media(max-width:640px){.hsm-auth-link{padding:7px 10px;font-size:13px}}';
    document.head.appendChild(style);
    var profile = storedProfile();
    var link = document.createElement('a');
    link.className = 'hsm-auth-link';
    if (profile && localStorage.getItem(TOKEN_KEY)) {
      link.href = base + 'account.html';
      link.textContent = 'حسابي: ' + String(profile.name || 'Telegram').split(' ')[0];
    } else {
      link.href = base + 'login.html';
      link.textContent = 'دخول Telegram';
    }
    header.appendChild(link);
  }

  async function fetchMe() {
    var token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    var response = await fetch(WORKER_URL + '/auth/me', {
      headers: { 'Authorization': 'Bearer ' + token },
      cache: 'no-store'
    });
    if (!response.ok) { clearSession(); return null; }
    var data = await response.json();
    localStorage.setItem(PROFILE_KEY, JSON.stringify(data.profile));
    return data.profile;
  }

  async function completeTelegramAuth(user) {
    setStatus('جارٍ التحقق الآمن من حساب Telegram...');
    try {
      var response = await fetch(WORKER_URL + '/auth/telegram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user),
        cache: 'no-store'
      });
      var data = await response.json().catch(function () { return {}; });
      if (!response.ok || !data.token) throw new Error(data.error || 'login_failed');
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(PROFILE_KEY, JSON.stringify(data.profile));
      location.href = base + 'account.html';
    } catch (error) {
      setStatus('تعذر إتمام تسجيل الدخول. حاول مرة أخرى بعد لحظات.', true);
    }
  }

  async function initLoginPage() {
    var root = document.getElementById('hsm-auth-root');
    if (!root || root.dataset.page !== 'login') return;
    var params = new URLSearchParams(location.search);
    if (params.get('hash') && params.get('id')) {
      var user = {};
      ['id', 'first_name', 'last_name', 'username', 'photo_url', 'auth_date', 'hash'].forEach(function (key) {
        if (params.get(key)) user[key] = params.get(key);
      });
      history.replaceState(null, '', location.pathname);
      await completeTelegramAuth(user);
      return;
    }
    try {
      var profile = await fetchMe();
      if (profile) { location.replace(base + 'account.html'); return; }
    } catch (error) { /* Show the widget below. */ }
    var mount = document.getElementById('telegram-login-widget');
    if (!BOT_USERNAME) {
      setStatus('تسجيل الدخول عبر Telegram قيد التفعيل النهائي. عد قريباً.');
      return;
    }
    setStatus('اضغط الزر التالي واختر نفس حساب Telegram. لن نطلب كلمة مرور أبداً.');
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://telegram.org/js/telegram-widget.js?22';
    script.setAttribute('data-telegram-login', BOT_USERNAME);
    script.setAttribute('data-size', 'large');
    script.setAttribute('data-radius', '12');
    script.setAttribute('data-userpic', 'true');
    script.setAttribute('data-lang', 'ar');
    script.setAttribute('data-auth-url', location.origin + base + 'login.html');
    mount.appendChild(script);
  }

  async function initAccountPage() {
    var root = document.getElementById('hsm-auth-root');
    if (!root || root.dataset.page !== 'account') return;
    setStatus('جارٍ التحقق من الجلسة...');
    var profile = null;
    try { profile = await fetchMe(); } catch (error) { profile = null; }
    if (!profile) { location.replace(base + 'login.html'); return; }
    setStatus('تم تسجيل الدخول بنفس حساب Telegram، دون كلمة مرور.');
    var card = document.getElementById('hsm-profile-card');
    card.hidden = false;
    var photo = document.getElementById('hsm-profile-photo');
    if (profile.photo_url) { photo.src = profile.photo_url; photo.hidden = false; }
    document.getElementById('hsm-profile-name').textContent = profile.name || 'Telegram';
    document.getElementById('hsm-profile-username').textContent = profile.username ? '@' + profile.username : 'بدون اسم مستخدم عام';
    document.getElementById('hsm-profile-id').textContent = 'Telegram ID: ' + profile.id;
    document.getElementById('hsm-logout').addEventListener('click', async function () {
      try {
        await fetch(WORKER_URL + '/auth/logout', { method: 'POST', cache: 'no-store' });
      } catch (error) { /* Local logout still applies. */ }
      clearSession();
      location.href = base + 'login.html';
    });
  }

  function init() {
    addHeaderLink();
    initLoginPage();
    initAccountPage();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
