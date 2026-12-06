(function(){function init(){document.querySelectorAll('.bracha-catalog .bc-card').forEach(function(c){var a=c.querySelector('.bc-title a');if(!a)return;c.style.cursor='pointer';c.addEventListener('click',function(e){if(e.target.closest('a'))return;a.click();});});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();})();
