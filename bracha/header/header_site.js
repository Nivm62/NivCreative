(function(){
  /* pages that show the floating cart button get a little more room under the fixed header on phones (class read by header_site.css and home.css); set at once, before the page content is parsed */
  var bcl = document.body ? document.body.classList : null;
  if (bcl) { if (!(bcl.contains('woocommerce-cart') || bcl.contains('woocommerce-checkout'))) document.documentElement.classList.add('gh-cart-on'); }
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
    /* floating cart button: total of the items from the WooCommerce Store API (public, read-only; the cart cookie identifies the visitor's cart).
       It is hidden on the cart and checkout pages themselves. Cached in sessionStorage so the number is there at once on the next page. */
    var c = h.querySelector('[data-gh-cart]');
    if (c) {
      var bc = document.body.classList;
      if (bc.contains('woocommerce-cart') || bc.contains('woocommerce-checkout') || document.getElementById('bcart')) { c.hidden = true; document.documentElement.classList.remove('gh-cart-on'); }
      else {
        var sr = c.querySelector('.gh-cart-sr'), nEl = c.querySelector('.gh-cart-n'), tWrap = c.querySelector('.gh-cart-t'), tEl = tWrap.querySelector('bdi'), KEY = 'gh-cart-v1', last = 0;
        var paint = function(n, amount){
          c.classList.toggle('has', n > 0);
          nEl.hidden = !(n > 0);
          nEl.textContent = n > 99 ? '99+' : String(n);
          tEl.textContent = amount;
          tWrap.hidden = false;
          sr.textContent = n > 0 ? 'עגלת הקניות: ' + n + (n === 1 ? ' מוצר' : ' מוצרים') + ', ' + amount : 'עגלת הקניות, ריקה';
        };
        var money = function(j){
          var t = j.totals || {}, minor = Number(t.currency_minor_unit);
          if (isNaN(minor)) minor = 0;
          var v = (Number(t.total_items) - Number(t.total_discount || 0)) / Math.pow(10, minor);
          return v.toLocaleString('he-IL', {maximumFractionDigits: 2}) + '\u00a0' + (t.currency_symbol || '\u20aa');
        };
        var load = function(){
          last = Date.now();
          fetch('/wp-json/wc/store/v1/cart', {credentials: 'same-origin', cache: 'no-store'})
            .then(function(r){ return r.ok ? r.json() : null; })
            .then(function(j){
              if (!j) return;
              var n = Number(j.items_count) || 0, a = money(j);
              try { sessionStorage.setItem(KEY, JSON.stringify({n: n, a: a})); } catch (e) {}
              paint(n, a);
            })
            .catch(function(){});
        };
        try { var s = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (s) paint(s.n, s.a); } catch (e) {}
        window.addEventListener('pageshow', function(e){ if (e.persisted) load(); });
        document.addEventListener('visibilitychange', function(){ if (document.visibilityState === 'visible') { if (Date.now() - last > 4000) load(); } });
        document.addEventListener('gh-cart-refresh', load);
        document.addEventListener('prerenderingchange', load);
        load();
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
