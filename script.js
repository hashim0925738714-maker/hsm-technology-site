let ar=true;
document.getElementById('lang').onclick=()=>{
  ar=!ar;
  document.documentElement.lang=ar?'ar':'en';
  document.documentElement.dir=ar?'rtl':'ltr';
  document.querySelectorAll('[data-ar]').forEach(e=>e.textContent=ar?e.dataset.ar:e.dataset.en);
  document.getElementById('lang').textContent=ar?'English':'العربية';
};
