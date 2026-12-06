(function(){
  var root = document.querySelector('.bp2-page');
  if (!root) return;
  function init(){
    /* header: burger menu (tablet/phone) */
    var h = root.querySelector('.bp2-header');
    if (h && !h.dataset.bp) {
      h.dataset.bp = '1';
      var b = h.querySelector('.bp2-burger'), m = h.querySelector('.bp2-menu');
      if (b && m) {
        var mq = window.matchMedia('(max-width:899px)');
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
    /* header WhatsApp: opens a chat about this product, with its price */
    var wa = root.querySelector('[data-bp-wa]');
    if (wa) {
      var t = ((root.querySelector('.bp2-title') || {}).textContent || document.title).trim();
      var amounts = root.querySelectorAll('.bp2-price .woocommerce-Price-amount');
      var n = amounts.length ? amounts[amounts.length - 1].textContent.replace(/[^\d.,]/g, '') : '';
      var msg = 'שלום ברכה, אשמח לקבל פרטים על המוצר: ' + t + '.' + (n ? ' מחיר ' + n + ' ₪. האם הוא עדיין בתוקף?' : '');
      wa.href = 'https://wa.me/972535264180?text=' + encodeURIComponent(msg);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
