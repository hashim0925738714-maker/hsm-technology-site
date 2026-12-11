let ar=true;
document.getElementById('lang').onclick=()=>{
  ar=!ar;
  document.documentElement.lang=ar?'ar':'en';
  document.documentElement.dir=ar?'rtl':'ltr';
  document.querySelectorAll('[data-ar]').forEach(e=>e.textContent=ar?e.dataset.ar:e.dataset.en);
  document.getElementById('lang').textContent=ar?'English':'العربية';
};

document.getElementById('order').onsubmit=e=>{
 e.preventDefault();
 const text=`طلب خدمة جديد%0Aالاسم: ${encodeURIComponent(name.value)}%0Aالخدمة: ${encodeURIComponent(service.value)}%0Aالباقة: ${encodeURIComponent(document.getElementById('package').value || 'ما اختار باقة')}%0Aالتفاصيل: ${encodeURIComponent(details.value)}`;
 location.href=`https://t.me/HSM_TECHNOLOGY?text=${text}`;
};

function choose(serviceName){
 document.getElementById('service').value=serviceName;
 document.getElementById('order').scrollIntoView({behavior:'smooth'});
}

function choosePackage(packageName){
 document.getElementById('package').value=packageName;
 document.getElementById('order').scrollIntoView({behavior:'smooth'});
}
