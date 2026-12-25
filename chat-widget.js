/* HSM TECHNOLOGY - free self-hosted AI chat agent. No API key, no paid service, no data leaves the browser. */
(function () {
  'use strict';
  if (window.__hsmChatLoaded) return;
  window.__hsmChatLoaded = true;
  var WHATSAPP = 'https://wa.me/249923686136?text=' + encodeURIComponent('مرحباً HSM TECHNOLOGY، أرغب في الاستفسار عن خدماتكم.');
  var launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'hsm-chat-launcher';
  launcher.setAttribute('aria-label', 'فتح مساعد HSM الذكي');
  launcher.setAttribute('aria-expanded', 'false');
  launcher.innerHTML = '<img src="favicon.svg" alt="" width="26" height="26"> مساعد HSM الذكي';
  var panel = document.createElement('section');
  panel.className = 'hsm-chat-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'محادثة مساعد HSM الذكي');
  panel.innerHTML =
    '<div class="hsm-chat-head"><img src="favicon.svg" alt="HSM TECHNOLOGY"><div><strong>مساعد HSM الذكي</strong><small>متاح الآن • رد فوري مجاني</small></div>' +
    '<button type="button" class="hsm-chat-close" aria-label="إغلاق المحادثة">×</button></div>' +
    '<div class="hsm-chat-log" aria-live="polite"></div>' +
    '<div class="hsm-quick"></div>' +
    '<form class="hsm-chat-form"><input type="text" autocomplete="off" maxlength="500" placeholder="اكتب سؤالك هنا..." aria-label="اكتب سؤالك"><button type="submit">إرسال</button></form>';
  document.body.appendChild(launcher);
  document.body.appendChild(panel);
  var log = panel.querySelector('.hsm-chat-log');
  var quick = panel.querySelector('.hsm-quick');
  var form = panel.querySelector('.hsm-chat-form');
  var input = form.querySelector('input');
  var greeted = false;
  function add(text, who, html) {
    var el = document.createElement('div');
    el.className = 'hsm-msg ' + who;
    if (html) el.innerHTML = text; else el.textContent = text;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }
  function normalize(s) {
    return String(s).toLowerCase().replace(/[إأآا]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ٰٟ]/g, '');
  }
  function has(t, words) { return words.some(function (w) { return t.indexOf(normalize(w)) !== -1; }); }
  function reply(q) {
    var t = normalize(q);
    if (has(t, ['سلام', 'مرحبا', 'اهلا', 'هلا', 'صباح', 'مساء', 'hello', 'hi']))
      return 'أهلاً بك في HSM TECHNOLOGY 👋 كيف أقدر أساعدك؟ اسألني عن الخدمات، الأسعار، بوتات تيليغرام، أو طريقة الطلب.';
    if (has(t, ['بوت', 'تيليغرام', 'تليجرام', 'telegram', 'bot']))
      return 'نطوّر بوتات تيليغرام مخصصة للأعمال: متاجر، حجز، خدمة عملاء، إشعارات، وربط بقواعد بيانات ولوحات تحكم. شاهد أمثلة من صفحة <a href="bots.html">بوتاتنا</a>، أو أخبرني بفكرة البوت وسأقترح عليك المزايا المناسبة.';
    if (has(t, ['سعر', 'اسعار', 'تكلفه', 'كم', 'price', 'cost']))
      return 'السعر يعتمد على نوع المشروع ومزاياه ومدة التنفيذ، لذلك لا نعطي رقماً ثابتاً قبل فهم المطلوب. اكتب لي نوع المشروع (موقع / تطبيق / بوت / متجر) وأهم المزايا، أو اطلب عرض سعر دقيق عبر <a target="_blank" rel="noopener" href="' + WHATSAPP + '">واتساب</a>.';
    if (has(t, ['موقع', 'ويب', 'website', 'متجر', 'تجاره', 'ecommerce']))
      return 'نصمم ونطوّر مواقع ومتاجر إلكترونية سريعة ومتجاوبة مع الجوال، مع تحسين محركات البحث وربط واتساب ووسائل الدفع المناسبة. ما نوع موقعك: تعريفي، متجر، أم منصة خدمات؟';
    if (has(t, ['تطبيق', 'جوال', 'موبايل', 'اندرويد', 'ايفون', 'app']))
      return 'نطوّر تطبيقات جوال وحلولاً سحابية قابلة للتوسع. أخبرني بفكرة التطبيق والمنصة المطلوبة (أندرويد / آيفون / كلاهما) وسأرشدك للخطوة التالية.';
    if (has(t, ['ذكاء', 'ai', 'شات', 'مساعد', 'chat']))
      return 'نوفر حلول ذكاء اصطناعي وأتمتة: مساعدات محادثة للمواقع، أتمتة خدمة العملاء، وتحليل بيانات. هذه الأداة نفسها مثال مجاني يعمل داخل موقعك دون خدمة مدفوعة.';
    if (has(t, ['طلب', 'اطلب', 'ابدأ', 'مشروع', 'تنفيذ', 'مده', 'وقت']))
      return 'لبدء مشروعك: ١) صف الفكرة والمزايا الأساسية، ٢) نرسل لك عرضاً بالسعر والمدة، ٣) نبدأ التنفيذ مع تحديثات مرحلية. أرسل تفاصيلك الآن عبر <a target="_blank" rel="noopener" href="' + WHATSAPP + '">واتساب HSM TECHNOLOGY</a>.';
    if (has(t, ['تواصل', 'اتصال', 'واتساب', 'رقم', 'هاتف', 'ايميل', 'بريد', 'contact', 'whatsapp']))
      return 'يمكنك التواصل مباشرة عبر <a target="_blank" rel="noopener" href="' + WHATSAPP + '">واتساب: +249 923 686 136</a>. اكتب نوع مشروعك وسيرد عليك الفريق.';
    if (has(t, ['دفع', 'تحويل', 'payment']))
      return 'طرق الدفع وتفاصيلها تُؤكَّد مع الفريق عند اعتماد عرض السعر، حتى تصلك بيانات صحيحة وآمنة. تواصل عبر <a target="_blank" rel="noopener" href="' + WHATSAPP + '">واتساب</a> لتأكيد الطريقة المناسبة لك.';
    if (has(t, ['دعم', 'مشكله', 'عطل', 'صيانه', 'support']))
      return 'للدعم الفني، صف المشكلة ومتى ظهرت، وأرسل لقطة شاشة إن أمكن عبر <a target="_blank" rel="noopener" href="' + WHATSAPP + '">واتساب</a> حتى يتم فحصها بسرعة.';
    if (has(t, ['خدمات', 'خدمه', 'تقدمون', 'ماذا', 'services']))
      return 'خدمات HSM TECHNOLOGY تشمل:\n• تطوير المواقع والمتاجر الإلكترونية\n• تطبيقات الجوال\n• بوتات تيليغرام\n• حلول الذكاء الاصطناعي والأتمتة\n• الحوسبة السحابية والأمن السيبراني\nما الخدمة التي تهمك؟';
    if (has(t, ['شكرا', 'مشكور', 'تمام', 'ممتاز']))
      return 'العفو، سعيد بمساعدتك 🌟 إذا احتجت عرض سعر أو استشارة، راسلنا عبر واتساب في أي وقت.';
    if (has(t, ['موظف', 'انسان', 'بشري', 'human']))
      return 'بالتأكيد، يمكنك التحدث مع الفريق مباشرة عبر <a target="_blank" rel="noopener" href="' + WHATSAPP + '">واتساب</a>.';
    return 'فهمت سؤالك. أقدر أساعدك في: الخدمات، الأسعار، المواقع والمتاجر، التطبيقات، بوتات تيليغرام، والذكاء الاصطناعي. جرّب كتابة كلمة مثل «الأسعار» أو «بوت تيليغرام»، أو تواصل مع الفريق عبر <a target="_blank" rel="noopener" href="' + WHATSAPP + '">واتساب</a>.';
  }
  function ask(q) {
    if (!q.trim()) return;
    add(q, 'user');
    var typing = add('جارٍ الكتابة…', 'bot');
    typing.classList.add('hsm-typing');
    setTimeout(function () { typing.innerHTML = reply(q); typing.classList.remove('hsm-typing'); log.scrollTop = log.scrollHeight; }, 450);
  }
  ['ما هي خدماتكم؟', 'كم الأسعار؟', 'أريد بوت تيليغرام', 'كيف أطلب مشروعاً؟', 'تواصل واتساب'].forEach(function (label) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.addEventListener('click', function () { ask(label); });
    quick.appendChild(b);
  });
  function toggle(open) {
    panel.classList.toggle('open', open);
    launcher.setAttribute('aria-expanded', String(open));
    if (open && !greeted) { greeted = true; add('مرحباً بك في HSM TECHNOLOGY 👋 أنا مساعدك الذكي المجاني. اسألني عن خدماتنا أو اختر أحد الأسئلة السريعة بالأسفل.', 'bot'); }
    if (open) input.focus();
  }
  launcher.addEventListener('click', function () { toggle(!panel.classList.contains('open')); });
  panel.querySelector('.hsm-chat-close').addEventListener('click', function () { toggle(false); launcher.focus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('open')) toggle(false); });
  form.addEventListener('submit', function (e) { e.preventDefault(); var q = input.value; input.value = ''; ask(q); });
})();
