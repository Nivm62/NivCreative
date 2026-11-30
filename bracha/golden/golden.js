(function(){
function ready(f){if(document.readyState!=='loading')f();else document.addEventListener('DOMContentLoaded',f);}
ready(function(){
  var root=document.querySelector('.bracha-golden');if(!root)return;
  document.documentElement.lang='he-IL';
  var h=root.querySelector('.g-header'),b=root.querySelector('.g-burger');
  if(h&&b){
    var set=function(o){h.classList.toggle('open',o);b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'סגירת תפריט':'פתיחת תפריט');};
    b.addEventListener('click',function(){set(!h.classList.contains('open'));});
    h.querySelectorAll('.g-menu a').forEach(function(a){a.addEventListener('click',function(){set(false);});});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&h.classList.contains('open')){set(false);b.focus();}});
    document.addEventListener('click',function(e){if(h.classList.contains('open')&&!h.contains(e.target))set(false);});
    var sc=function(){h.classList.toggle('scrolled',window.scrollY>20);};sc();window.addEventListener('scroll',sc,{passive:true});
    var links=[].slice.call(h.querySelectorAll('.g-menu a'));
    var map=links.map(function(a){return document.querySelector(a.getAttribute('href'));});
    var first=links[0];if(first)first.classList.add('active');
    if('IntersectionObserver' in window){
      var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){var i=map.indexOf(en.target);if(i>-1){links.forEach(function(l){l.classList.remove('active');});links[i].classList.add('active');}}});},{rootMargin:'-45% 0px -50% 0px'});
      map.forEach(function(s){if(s)io.observe(s);});
    }
  }
  window.addEventListener('load',function(){
    root.querySelectorAll('.g-quote').forEach(function(c){
      var t=c.querySelector('.g-q-text');if(!t||t.scrollHeight<=t.clientHeight+4)return;
      t.classList.add('long');
      var bt=document.createElement('button');bt.type='button';bt.className='g-q-more';bt.textContent='המשך קריאה';bt.setAttribute('aria-expanded','false');
      bt.addEventListener('click',function(){var o=t.classList.toggle('open');bt.setAttribute('aria-expanded',o);bt.textContent=o?'הצג פחות':'המשך קריאה';});
      t.insertAdjacentElement('afterend',bt);
    });
  });
});
})();
