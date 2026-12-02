(function(){
function init(){
 var root=document.querySelector('.bracha-catalog');if(!root||root.dataset.bcInit)return;root.dataset.bcInit='1';
 var dlg=root.querySelector('.bc-lightbox');if(!dlg||typeof dlg.showModal!=='function')return; /* no <dialog>: links open the full-size file */
 var img=dlg.querySelector('.bc-lb-img'),cap=dlg.querySelector('.bc-lb-cap'),close=dlg.querySelector('.bc-lb-close'),last=null;
 root.querySelectorAll('.bc-img a').forEach(function(a){
  a.addEventListener('click',function(e){
   e.preventDefault();last=a;var im=a.querySelector('img'),card=a.closest('.bc-card'),t=card&&card.querySelector('.bc-title .elementor-heading-title');
   img.src=a.href;img.alt=im?im.alt:'';cap.textContent=t?t.textContent.trim():'';dlg.setAttribute('aria-label','הגדלת תמונה: '+cap.textContent);
   dlg.showModal();document.documentElement.style.overflow='hidden';
  });
 });
 close.addEventListener('click',function(){dlg.close();});
 dlg.addEventListener('click',function(e){if(e.target===dlg)dlg.close();});
 dlg.addEventListener('close',function(){document.documentElement.style.overflow='';img.removeAttribute('src');if(last)last.focus();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
