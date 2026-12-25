/* HSM TECHNOLOGY Premium features - free, no dependencies. Edit prices here. */
(function(){
'use strict';
var WA='249925738714';
var PRICES={landing:80,site:180,store:300,bot:120,ai:200,app:450,design:50};
var ADDONS={seo:40,chat:30,payment:60,lang:50,booking:45,analytics:25};
var $=function(s,c){return (c||document).querySelector(s)};
var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
function toast(m){var t=$('#hsm-toast');if(!t){t=document.createElement('div');t.id='hsm-toast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;t.classList.add('show');setTimeout(function(){t.classList.remove('show')},2600)}
/* Theme: saved choice, else system preference */
var savedTheme=null;try{savedTheme=localStorage.getItem('hsm-theme')}catch(e){}
var theme=savedTheme||(window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');
document.documentElement.setAttribute('data-theme',theme);
function setTheme(v){theme=v;document.documentElement.setAttribute('data-theme',v);try{localStorage.setItem('hsm-theme',v)}catch(e){}var b=$('#hsm-theme');if(b){b.textContent=v==='light'?'🌙':'☀️';b.setAttribute('aria-label',v==='light'?'تفعيل الوضع الداكن':'تفعيل الوضع الفاتح')}}
/* Performance + SEO helpers */
$$('img').forEach(function(img,i){if(i>0&&!img.getAttribute('loading'))img.loading='lazy';img.decoding='async';if(!img.alt)img.alt='HSM TECHNOLOGY'});
$$('a[href^="http"]').forEach(function(a){if(a.hostname!==location.hostname){a.rel='noopener noreferrer'}});
var ld=document.createElement('script');ld.type='application/ld+json';ld.textContent=JSON.stringify({'@context':'https://schema.org','@type':'ProfessionalService',name:'HSM TECHNOLOGY',url:location.origin+location.pathname.replace(/[^/]*$/,''),telephone:'+'+WA,sameAs:['https://www.facebook.com/profile.php?id=61592211361246'],areaServed:'Worldwide',description:'تصميم مواقع وبوتات تيليجرام وحلول ذكاء اصطناعي وأتمتة'});document.head.appendChild(ld);
/* Prefetch internal pages on hover/touch for speed */
var prefetched={};document.addEventListener('pointerover',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a||a.hostname!==location.hostname||prefetched[a.href])return;prefetched[a.href]=1;var l=document.createElement('link');l.rel='prefetch';l.href=a.href;document.head.appendChild(l)},{passive:true});
/* Skip link, progress, tools */
var skip=document.createElement('a');skip.className='hsm-skip';skip.href='#hsm-main-anchor';skip.textContent='تخطي إلى المحتوى';document.body.prepend(skip);
var main=$('main')||$('section');if(main&&!main.id)main.id='hsm-main-anchor';
var bar=document.createElement('div');bar.id='hsm-progress';document.body.appendChild(bar);
var tools=document.createElement('div');tools.className='hsm-tools';
tools.innerHTML='<button class="hsm-tool" id="hsm-search-btn" aria-label="بحث في الموقع" title="بحث (Ctrl+K)">🔎</button><button class="hsm-tool" id="hsm-theme" aria-label="تبديل الوضع الفاتح والداكن"></button><button class="hsm-tool" id="hsm-share" aria-label="مشاركة الصفحة" title="مشاركة">↗</button><button class="hsm-tool" id="hsm-top" aria-label="العودة إلى الأعلى" title="الأعلى">↑</button>';
document.body.appendChild(tools);setTheme(theme);
$('#hsm-theme').onclick=function(){setTheme(theme==='light'?'dark':'light');toast(theme==='light'?'تم تفعيل الوضع الفاتح':'تم تفعيل الوضع الداكن')};
$('#hsm-top').onclick=function(){window.scrollTo({top:0,behavior:'smooth'})};
$('#hsm-share').onclick=function(){var data={title:document.title,text:'HSM TECHNOLOGY - حلول تقنية وذكاء اصطناعي',url:location.href};if(navigator.share){navigator.share(data).catch(function(){})}else if(navigator.clipboard){navigator.clipboard.writeText(location.href);toast('تم نسخ رابط الصفحة')}};
window.addEventListener('scroll',function(){var h=document.documentElement;var max=h.scrollHeight-h.clientHeight;bar.style.width=(max>0?(h.scrollTop/max*100):0)+'%';$('#hsm-top').classList.toggle('show',h.scrollTop>600)},{passive:true});
/* Reveal animations */
var revealEls=$$('section,.card,.service-card,.plan,.gallery-item,.feature,.stat,.hsm-panel');revealEls.forEach(function(el){el.classList.add('hsm-reveal')});
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target)}})},{threshold:.08});revealEls.forEach(function(el){io.observe(el)})}else{revealEls.forEach(function(el){el.classList.add('in')})}
/* Search */
var base=location.pathname.replace(/[^/]*$/,'');
var INDEX=[
{t:'الرئيسية',d:'HSM TECHNOLOGY حلول تقنية وذكاء اصطناعي',u:base+'index.html'},
{t:'الخدمات',d:'تصميم مواقع بوتات ذكاء اصطناعي أتمتة هوية بصرية',u:base+'index.html#services'},
{t:'المعرض والأعمال',d:'نماذج أعمال ومشاريع وتصاميم',u:base+'index.html#gallery'},
{t:'حاسبة الأسعار ونموذج الطلب',d:'احسب تكلفة مشروعك واطلب عبر واتساب',u:base+'index.html#calculator'},
{t:'الأسئلة الشائعة',d:'المدة الدفع الدعم الاستضافة التعديلات',u:base+'index.html#faq'},
{t:'آراء العملاء',d:'آراء حقيقية فقط من عملاء فعليين',u:base+'index.html#testimonials'},
{t:'بوتات تيليجرام',d:'بوت طلبات بوت متجر بوت خدمة عملاء أتمتة',u:base+'bots.html'},
{t:'التواصل واتساب',d:'اطلب مشروعك أو استشارة مجانية',u:'https://wa.me/'+WA}];
$$('h2,h3').forEach(function(h){var txt=h.textContent.trim();if(txt.length>2){var sec=h.closest('section');INDEX.push({t:txt,d:(sec?sec.textContent.trim().slice(0,140):''),u:location.pathname+(sec&&sec.id?'#'+sec.id:'')})}});
var search=document.createElement('div');search.id='hsm-search';search.setAttribute('role','dialog');search.setAttribute('aria-modal','true');search.setAttribute('aria-label','بحث في الموقع');
search.innerHTML='<div class="hsm-search-box"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h2 style="margin:0">🔎 بحث في الموقع</h2><button id="hsm-close" class="hsm-tool" aria-label="إغلاق البحث">✕</button></div><p class="hsm-note">اكتب كلمة مثل: موقع، بوت، أسعار، معرض، واتساب</p><input id="hsm-q" type="search" placeholder="ابحث هنا..." autocomplete="off"><div class="hsm-results" id="hsm-results"></div></div>';
document.body.appendChild(search);
function norm(s){return (s||'').toLowerCase().replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي')}
function renderSearch(q){var box=$('#hsm-results');var nq=norm(q);var list=INDEX.filter(function(x){return !nq||norm(x.t+' '+x.d).indexOf(nq)>-1}).slice(0,10);box.innerHTML=list.length?list.map(function(x){return '<a class="hsm-result" href="'+x.u+'"><b>'+x.t+'</b><small>'+x.d+'</small></a>'}).join(''):'<p>لا توجد نتائج مطابقة. جرّب كلمة أخرى أو تواصل عبر واتساب.</p>'}
function openSearch(){search.classList.add('open');renderSearch('');setTimeout(function(){$('#hsm-q').focus()},50)}
function closeSearch(){search.classList.remove('open')}
$('#hsm-search-btn').onclick=openSearch;$('#hsm-close').onclick=closeSearch;
search.addEventListener('click',function(e){if(e.target===search)closeSearch()});
$('#hsm-q').addEventListener('input',function(){renderSearch(this.value)});
document.addEventListener('keydown',function(e){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch()}if(e.key==='Escape')closeSearch()});
/* PWA install + service worker */
if('serviceWorker' in navigator){navigator.serviceWorker.register(base+'sw.js').catch(function(){})}
var deferred=null;window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();deferred=e;var b=$('#hsm-install');if(b)b.classList.add('show')});
var install=document.createElement('div');install.id='hsm-install';install.innerHTML='<span>📲 ثبّت موقع HSM TECHNOLOGY كتطبيق على جهازك</span><span><button id="hsm-install-btn">تثبيت</button> <button id="hsm-install-x" style="background:transparent;color:#fff">لاحقاً</button></span>';document.body.appendChild(install);
$('#hsm-install-x').onclick=function(){install.classList.remove('show')};

/* HSM Premium v3 + SEO for Bing/Yandex/DuckDuckGo (keeps login, gallery, chat untouched) */
(function(){'use strict';if(window.__hsmV3)return;window.__hsmV3=1;var base='https://hashim0925738714-maker.github.io/hsm-technology-site/';function meta(attr,key,val){if(document.querySelector('meta['+attr+'="'+key+'"]'))return;var m=document.createElement('meta');m.setAttribute(attr,key);m.content=val;document.head.appendChild(m)}
meta('property','og:image',base+'hero.webp');meta('property','og:image:alt','HSM TECHNOLOGY');meta('name','twitter:image',base+'hero.webp');meta('name','twitter:title',document.title);meta('name','author','HSM TECHNOLOGY');meta('name','publisher','HSM TECHNOLOGY');meta('name','geo.region','SD');meta('name','rating','general');meta('name','revisit-after','7 days');
[['ar',base],['x-default',base]].forEach(function(p){if(!document.querySelector('link[hreflang="'+p[0]+'"]')){var l=document.createElement('link');l.rel='alternate';l.hreflang=p[0];l.href=p[1];document.head.appendChild(l)}});
if(!document.querySelector('link[rel="sitemap"]')){var s=document.createElement('link');s.rel='sitemap';s.type='application/xml';s.href=base+'sitemap.xml';document.head.appendChild(s)}
var qa=[];document.querySelectorAll('#faq details,.faq details').forEach(function(d){var q=d.querySelector('summary'),a=d.querySelector('p,div');if(q&&a)qa.push({'@type':'Question',name:q.textContent.trim(),acceptedAnswer:{'@type':'Answer',text:a.textContent.trim()}})});
var graph=[{'@type':'WebSite',name:'HSM TECHNOLOGY',url:base,inLanguage:'ar'},{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'HSM TECHNOLOGY',item:base}]}];if(qa.length)graph.push({'@type':'FAQPage',mainEntity:qa});
var ld=document.createElement('script');ld.type='application/ld+json';ld.textContent=JSON.stringify({'@context':'https://schema.org','@graph':graph});document.head.appendChild(ld);
var foot=document.querySelector('footer');if(foot&&!document.querySelector('.hsm-clock')){var c=document.createElement('div');c.className='hsm-clock';c.setAttribute('aria-label','توقيت الخرطوم');foot.appendChild(c);var tick=function(){try{c.textContent='🕐 الخرطوم: '+new Intl.DateTimeFormat('ar-SD',{timeZone:'Africa/Khartoum',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(new Date())}catch(e){c.textContent=''}};tick();setInterval(tick,1000)}
document.querySelectorAll('img').forEach(function(img){if(!img.title&&img.alt)img.title=img.alt});
})();

/* Telegram login: load the public auth UI on every page. */
(function(){var s=document.createElement('script');s.src=location.pathname.replace(/[^/]*$/,'')+'auth.js';s.defer=true;document.head.appendChild(s);})();
$('#hsm-install-btn').onclick=function(){if(deferred){deferred.prompt();deferred.userChoice.then(function(){install.classList.remove('show');deferred=null})}};
/* Homepage premium sections */
var isHome=/(index\.html$|\/$)/.test(location.pathname);
if(isHome&&!$('#calculator')){
var wrap=document.createElement('div');
wrap.innerHTML=
'<section id="calculator" class="hsm-wrap"><div class="hsm-kicker">💰 تقدير فوري مجاني</div><h2 class="hsm-title">حاسبة الأسعار ونموذج الطلب</h2><p class="hsm-sub">اختر نوع المشروع والإضافات لتحصل على تقدير مبدئي، ثم أرسل الطلب مباشرة عبر واتساب. السعر النهائي يُؤكَّد بعد مناقشة التفاصيل.</p><div class="hsm-grid">'
+'<div class="hsm-panel"><h3>🧮 احسب تكلفة مشروعك</h3><label class="hsm-field">نوع المشروع<select id="hsm-service"><option value="landing">صفحة هبوط احترافية</option><option value="site" selected>موقع شركة / أعمال</option><option value="store">متجر إلكتروني</option><option value="bot">بوت تيليجرام</option><option value="ai">مساعد ذكاء اصطناعي</option><option value="app">تطبيق ويب / جوال</option><option value="design">هوية وتصميم بصري</option></select></label>'
+'<label class="hsm-field">عدد الصفحات أو الشاشات الإضافية<input id="hsm-pages" type="number" min="0" max="50" value="0"></label>'
+'<label class="hsm-check"><input type="checkbox" class="hsm-addon" value="seo"> تحسين محركات البحث SEO</label>'
+'<label class="hsm-check"><input type="checkbox" class="hsm-addon" value="chat"> دردشة مباشرة / مساعد ذكي</label>'
+'<label class="hsm-check"><input type="checkbox" class="hsm-addon" value="payment"> بوابة دفع إلكتروني</label>'
+'<label class="hsm-check"><input type="checkbox" class="hsm-addon" value="lang"> تعدد اللغات</label>'
+'<label class="hsm-check"><input type="checkbox" class="hsm-addon" value="booking"> نظام حجز ومواعيد</label>'
+'<label class="hsm-check"><input type="checkbox" class="hsm-addon" value="analytics"> تحليلات وتقارير</label>'
+'<label class="hsm-check"><input type="checkbox" id="hsm-urgent"> تنفيذ عاجل (+30%)</label>'
+'<div class="hsm-total" id="hsm-total"></div><p class="hsm-note">تقدير مبدئي بالدولار الأمريكي، لا يشمل الاستضافة أو الدومين أو رسوم الخدمات الخارجية إن وُجدت.</p><button class="hsm-cta" id="hsm-copy-quote" type="button">نسخ ملخص التقدير</button></div>'
+'<form class="hsm-panel" id="hsm-order"><h3>📝 اطلب مشروعك الآن</h3>'
+'<label class="hsm-field">الاسم الكريم *<input id="hsm-name" required autocomplete="name" placeholder="مثال: أحمد محمد"></label>'
+'<label class="hsm-field">رقم واتساب أو البريد<input id="hsm-contact" autocomplete="tel" placeholder="+249... أو example@mail.com"></label>'
+'<label class="hsm-field">نوع المشروع<select id="hsm-order-service"><option>موقع إلكتروني</option><option>متجر إلكتروني</option><option>بوت تيليجرام</option><option>مساعد ذكاء اصطناعي</option><option>تطبيق</option><option>هوية وتصميم</option><option>أخرى</option></select></label>'
+'<label class="hsm-field">الميزانية التقريبية<select id="hsm-budget"><option>أقل من 100$</option><option selected>100$ - 300$</option><option>300$ - 700$</option><option>أكثر من 700$</option><option>أحتاج استشارة</option></select></label>'
+'<label class="hsm-field">تفاصيل المشروع *<textarea id="hsm-details" required rows="4" placeholder="اكتب فكرة مشروعك والخدمات التي تحتاجها والموعد المطلوب..."></textarea></label>'
+'<button class="hsm-cta" type="submit">إرسال الطلب عبر واتساب 💬</button><p class="hsm-note">لن تُرسل بياناتك إلا عند الضغط على الزر، وستفتح رسالة واتساب جاهزة للمراجعة قبل الإرسال. تُحفظ مسودة النموذج على جهازك فقط.</p></form></div></section>'
+'<section id="testimonials" class="hsm-wrap"><div class="hsm-kicker">⭐ ثقة تُبنى بالحقيقة</div><h2 class="hsm-title">آراء العملاء</h2><p class="hsm-sub">ننشر هنا آراء حقيقية فقط من عملاء فعليين بعد إتمام مشاريعهم، ولا نستخدم آراء وهمية.</p><div class="hsm-grid"><div class="hsm-panel" style="text-align:center"><div style="font-size:44px">💬</div><h3>رأيك الحقيقي يهمنا</h3><p>إذا تعاملت مع HSM TECHNOLOGY، شاركنا رأيك الصادق ليظهر هنا باسمك أو باسم مشروعك بعد مراجعته.</p><a class="hsm-cta" target="_blank" rel="noopener" href="https://wa.me/'+WA+'?text='+encodeURIComponent('مرحباً HSM TECHNOLOGY، أود مشاركة رأيي الحقيقي عن تجربتي معكم:')+'">شارك رأيك عبر واتساب</a></div><div class="hsm-panel" style="text-align:center"><div style="font-size:44px">🤝</div><h3>كن من أوائل العملاء المميزين</h3><p>ابدأ مشروعك اليوم، واحصل على متابعة واضحة من الفكرة حتى الإطلاق، ثم شارك تجربتك الحقيقية معنا.</p><a class="hsm-cta" href="#calculator">ابدأ طلب مشروعك</a></div></div></section>'
+'<section id="faq" class="hsm-wrap"><div class="hsm-kicker">❓ كل ما تريد معرفته</div><h2 class="hsm-title">الأسئلة الشائعة</h2><p class="hsm-sub">إجابات سريعة قبل بدء مشروعك، ولأي سؤال آخر تواصل معنا مباشرة.</p><div class="hsm-faq">'
+'<details><summary>كم تستغرق مدة تنفيذ المشروع؟</summary><p>تعتمد المدة على حجم المشروع. صفحات الهبوط والبوتات البسيطة قد تُنجز خلال أيام، بينما المواقع والمتاجر والتطبيقات الأكبر تحتاج وقتاً أطول يُتفق عليه قبل البدء.</p></details>'
+'<details><summary>كيف أبدأ طلب مشروعي؟</summary><p>استخدم حاسبة الأسعار ونموذج الطلب في هذه الصفحة، أو تواصل مباشرة عبر واتساب. سنناقش الفكرة والمتطلبات ثم نرسل عرضاً واضحاً بالسعر والمدة.</p></details>'
+'<details><summary>هل السعر في الحاسبة نهائي؟</summary><p>الحاسبة تعطي تقديراً مبدئياً فورياً. السعر النهائي يعتمد على التفاصيل الدقيقة والخدمات الخارجية، ويُؤكَّد كتابياً قبل بدء التنفيذ.</p></details>'
+'<details><summary>هل يمكن تعديل التصميم بعد التسليم؟</summary><p>نعم، يمكن طلب التعديلات والتحسينات. تُحدد التعديلات المشمولة في العرض، وأي إضافات جديدة تُسعَّر بوضوح قبل تنفيذها.</p></details>'
+'<details><summary>هل تدعمون المواقع والبوتات بعد الإطلاق؟</summary><p>نوفر متابعة ودعماً بعد الإطلاق حسب الاتفاق، ويمكن ترتيب صيانة دورية وتحديثات وتحسينات مستمرة.</p></details>'
+'<details><summary>هل يمكن ربط الدفع والحجز والدردشة؟</summary><p>نعم، يمكن إضافة بوابات دفع وأنظمة حجز ودردشة ومساعد ذكاء اصطناعي وربط واتساب وتيليجرام بحسب توفر الخدمة في بلد العميل.</p></details>'
+'</div></section>';
var footer=$('footer');if(footer&&footer.parentNode){footer.parentNode.insertBefore(wrap,footer)}else{document.body.appendChild(wrap)}
function calc(){var s=$('#hsm-service').value;var total=PRICES[s]||0;var pages=Math.max(0,parseInt($('#hsm-pages').value||'0',10));total+=pages*15;var names=[];$$('.hsm-addon:checked').forEach(function(c){total+=ADDONS[c.value]||0;names.push(c.parentNode.textContent.trim())});if($('#hsm-urgent').checked)total=Math.round(total*1.3);$('#hsm-total').textContent='التقدير: '+total+'$ تقريباً';return {total:total,service:$('#hsm-service').selectedOptions[0].textContent,pages:pages,addons:names,urgent:$('#hsm-urgent').checked}}
['hsm-service','hsm-pages','hsm-urgent'].forEach(function(id){$('#'+id).addEventListener('input',calc)});$$('.hsm-addon').forEach(function(c){c.addEventListener('change',calc)});calc();
$('#hsm-copy-quote').onclick=function(){var q=calc();var txt='تقدير مشروع HSM TECHNOLOGY\nالنوع: '+q.service+'\nصفحات إضافية: '+q.pages+'\nالإضافات: '+(q.addons.join('، ')||'لا يوجد')+'\nعاجل: '+(q.urgent?'نعم':'لا')+'\nالتقدير المبدئي: '+q.total+'$';if(navigator.clipboard)navigator.clipboard.writeText(txt);toast('تم نسخ ملخص التقدير')};
/* Order draft autosave (device only) */
var fields=['hsm-name','hsm-contact','hsm-details'];fields.forEach(function(id){try{var v=localStorage.getItem('hsm-'+id);if(v)$('#'+id).value=v}catch(e){}$('#'+id).addEventListener('input',function(){try{localStorage.setItem('hsm-'+id,this.value)}catch(e){}})});
$('#hsm-order').addEventListener('submit',function(e){e.preventDefault();var q=calc();var msg='طلب مشروع جديد - HSM TECHNOLOGY\nالاسم: '+$('#hsm-name').value+'\nالتواصل: '+($('#hsm-contact').value||'غير مذكور')+'\nنوع المشروع: '+$('#hsm-order-service').value+'\nالميزانية: '+$('#hsm-budget').value+'\nتقدير الحاسبة: '+q.total+'$ ('+q.service+')\nالتفاصيل: '+$('#hsm-details').value;window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(msg),'_blank','noopener');toast('تم تجهيز طلبك في واتساب')});
/* Animate injected sections too */
$$('#calculator .hsm-panel,#testimonials .hsm-panel,#faq details').forEach(function(el){el.classList.add('hsm-reveal','in')});
}
})();
