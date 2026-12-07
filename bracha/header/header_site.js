(function(){
  function init(){
    var h = document.querySelector('.gh-site .bracha-golden-header');
    if (!h || h.dataset.gh) return;
    h.dataset.gh = '1';
    var f = function(){ h.classList.toggle('scrolled', window.scrollY > 30); };
    f(); window.addEventListener('scroll', f, {passive: true});
    var b = h.querySelector('.gh-burger'), m = h.querySelector('.gh-menu');
    if (b && m) {
      var mq = window.matchMedia('(max-width:1023px)');
      var set = function(o){ h.classList.toggle('open', o); b.setAttribute('aria-expanded', o); b.setAttribute('aria-label', o ? 'סגירת תפריט' : 'פתיחת תפריט'); };
      var sync = function(){ if (!mq.matches) set(false); [].forEach.call(m.querySelectorAll('a'), function(a){ a.tabIndex = (mq.matches && !h.classList.contains('open')) ? -1 : 0; }); };
      b.addEventListener('click', function(){ set(!h.classList.contains('open')); sync(); });
      m.addEventListener('click', function(e){ if (e.target.closest('a')) { set(false); sync(); } });
      document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && h.classList.contains('open')) { set(false); sync(); b.focus(); } });
      document.addEventListener('click', function(e){ if (h.classList.contains('open') && !h.contains(e.target)) { set(false); sync(); } });
      if (mq.addEventListener) mq.addEventListener('change', sync);
      sync();
    }
    /* on a product page the WhatsApp button opens a chat about that product (same look, different message) */
    var wa = h.querySelector('[data-gh-wa]'), t = document.querySelector('.bp2-title, .bp-title');
    if (wa && t) {
      var amounts = document.querySelectorAll('.bp2-price .woocommerce-Price-amount, .bp-price .woocommerce-Price-amount');
      var n = amounts.length ? amounts[amounts.length - 1].textContent.replace(/[^\d.,]/g, '') : '';
      var msg = 'שלום ברכה, אשמח לקבל פרטים על המוצר: ' + t.textContent.trim() + '.' + (n ? ' מחיר ' + n + ' ₪. האם הוא עדיין בתוקף?' : '');
      wa.href = 'https://wa.me/972535264180?text=' + encodeURIComponent(msg);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
