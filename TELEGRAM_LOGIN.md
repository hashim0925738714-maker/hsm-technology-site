# تسجيل دخول Telegram — HSM TECHNOLOGY

تسجيل دخول مجاني بنفس حساب Telegram، دون كلمة مرور جديدة.

## البنية

- الموقع: `https://hashim0925738714-maker.github.io/hsm-technology-site/` على GitHub Pages.
- صفحة الدخول: `login.html`، وصفحة الحساب بعد الدخول: `account.html`.
- واجهة الدخول: `auth.js` (يحمل اسم البوت العام فقط).
- التحقق الآمن: Cloudflare Worker باسم `hsm-telegram-auth` على الخطة المجانية.
- كود Worker: `worker/telegram-auth.js` وإعداداته `worker/wrangler.toml`.
- يتحقق Worker من توقيع Telegram Login Widget (HMAC-SHA256) ومن حداثة `auth_date` (5 دقائق)، ثم يصدر جلسة موقعة لمدة 7 أيام.
- يقبل Worker طلبات المتصفح من أصل الموقع فقط: `https://hashim0925738714-maker.github.io`.

## قاعدة التوكن

- توكن البوت سر. لا يُرسل في المحادثة، ولا يوضع في GitHub، ولا يصل إلى المتصفح.
- مكانه الوحيد: سر Worker في Cloudflare باسم `TELEGRAM_BOT_TOKEN`، ويلصقه المالك بنفسه مباشرة في لوحة Cloudflare.
- اسم مستخدم البوت عام، ويوضع في `BOT_USERNAME` داخل `auth.js` بعد إنشاء البوت.

## التفعيل (مرة واحدة، بيد المالك)

1. في BotFather أنشئ بوتاً مخصصاً للدخول: `/newbot`، الاسم `HSM TECHNOLOGY Login`، واسم مستخدم ينتهي بـ `bot` مثل `HSMTechnologyLoginBot` إن كان متاحاً.
2. في BotFather نفّذ `/setdomain`، اختر البوت، وأدخل الدومين فقط: `hashim0925738714-maker.github.io`.
3. انسخ التوكن من BotFather والصقه بنفسك في Cloudflare: Workers & Pages ← `hsm-telegram-auth` ← Settings ← Variables and Secrets ← Add ← Secret، الاسم `TELEGRAM_BOT_TOKEN`.
4. ضع اسم مستخدم البوت العام (دون @) في `BOT_USERNAME` داخل `auth.js`.
5. تحقق: افتح `https://hsm-telegram-auth.stars-249bot.workers.dev/health` ويجب أن يظهر `configured: true`، ثم جرّب الدخول من `login.html`.

## تدوير التوكن عند الاشتباه بتسربه

1. في BotFather نفّذ `/revoke` للبوت للحصول على توكن جديد.
2. حدّث سر `TELEGRAM_BOT_TOKEN` في Cloudflare بالقيمة الجديدة مباشرة.
3. الجلسات القديمة تنتهي تلقائياً لأن مفتاح توقيعها مشتق من التوكن.
