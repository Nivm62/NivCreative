(function(){
  var root = document.querySelector('.bp-page');
  if (!root) return;
  function init(){
    /* golden header: burger menu + scrolled state (adapted from the landing page; links go to the home page sections) */
    var h = root.querySelector('.bracha-golden-header');
    if (h && !h.dataset.gh) {
      h.dataset.gh = '1';
      var b = h.querySelector('.gh-burger'), m = h.querySelector('.gh-menu');
      var f = function(){ h.classList.toggle('scrolled', window.scrollY > 30); };
      f(); window.addEventListener('scroll', f, {passive: true});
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
    }
    /* order button label (the store language is still English) */
    var btn = root.querySelector('.single_add_to_cart_button');
    if (btn) btn.textContent = 'להזמנה עכשיו';
    /* WhatsApp question/order message with this product and its price */
    var wa = root.querySelector('[data-bp-wa]');
    if (wa) {
      var t = ((root.querySelector('.bp-title') || {}).textContent || document.title).trim();
      var amounts = root.querySelectorAll('.bp-price .woocommerce-Price-amount');
      var n = amounts.length ? amounts[amounts.length - 1].textContent.replace(/[^\d.,]/g, '') : '';
      var msg = 'שלום ברכה, אשמח לקבל פרטים ולהזמין את המוצר: ' + t + '.' + (n ? ' האם מחיר ההשקה ' + n + ' ₪ עדיין בתוקף?' : '');
      wa.href = 'https://wa.me/972535264180?text=' + encodeURIComponent(msg);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
