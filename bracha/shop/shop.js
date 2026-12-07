/* Bracha shop page: the catalog cards are rendered from the WooCommerce Store API (public, read-only): name, short description, image, price, link. Cards are built
   with DOM calls (no HTML strings to escape). Written for WordPress (see README): no double ampersand, no double-slash comments. */
(function () {
  var root = document.getElementById('bshop');
  if (!root) return;
  if (root.getAttribute('data-bs-ready')) return;
  root.setAttribute('data-bs-ready', '1');
  var grid = root.querySelector('.bs-grid');
  var live = root.querySelector('.bs-live');
  var WA = 'https://wa.me/972535264180?text=' + encodeURIComponent('שלום ברכה, אשמח לקבל פרטים ולהזמין מוצרים מהקטלוג.');
  var ORDER = ['alphabet-poster', 'letter-stories', 'small-letter-cards', 'vowels-kit', 'alphabet-puzzle', 'memory-cards', 'letter-wheels'];
  var LOOK = { 'alphabet-poster': ['mint', 'star'], 'letter-stories': ['lav', 'book'], 'small-letter-cards': ['pink', 'cards'], 'vowels-kit': ['mint', 'drop'],
               'alphabet-puzzle': ['mint', 'puzzle'], 'memory-cards': ['lav', 'brain'], 'letter-wheels': ['mint', 'target'] };
  var SPARE = [['mint', 'star'], ['lav', 'book'], ['pink', 'cards']];
  var NS = 'http://www.w3.org/2000/svg';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function icon(id, cls) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', cls || 'bs-ic');
    s.setAttribute('aria-hidden', 'true');
    var u = document.createElementNS(NS, 'use');
    u.setAttribute('href', '#bs-i-' + id);
    s.appendChild(u);
    return s;
  }
  function plain(html) {
    return (new DOMParser().parseFromString(html || '', 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function money(p) {
    var minor = Number(p.prices.currency_minor_unit) || 0;
    var n = Number(p.prices.price) / Math.pow(10, minor);
    return n.toLocaleString('he-IL', { maximumFractionDigits: 2 }) + ' ₪';
  }
  function card(p, i) {
    var look = LOOK[p.slug] || SPARE[i % SPARE.length];
    var name = plain(p.name);
    var out = p.is_in_stock === false;
    var c = el('article', 'bs-card bs-' + look[0] + (out ? ' is-out' : ''));
    var t = el('div', 'bs-t');
    var h = el('h3');
    var a = el('a', 'bs-tl', name);
    a.href = p.permalink;
    h.appendChild(a);
    var ic = el('span', 'bs-ico');
    ic.appendChild(icon(look[1]));
    t.appendChild(h);
    t.appendChild(ic);
    c.appendChild(t);
    var parts = plain(p.short_description).split('|').map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 0; });
    if (parts.length > 0) {
      var d = el('p', 'bs-d');
      parts.forEach(function (x) { d.appendChild(el('span', 'bs-dl', x)); });
      c.appendChild(d);
    }
    var im = p.images ? p.images[0] : null;
    if (im) {
      var box = el('a', 'bs-img');
      box.href = p.permalink;
      box.tabIndex = -1;
      box.setAttribute('aria-hidden', 'true');
      var img = document.createElement('img');
      img.src = im.src;
      if (im.srcset) { img.srcset = im.srcset; img.sizes = '(min-width: 1000px) 260px, (min-width: 640px) 33vw, 50vw'; }
      img.alt = '';
      img.width = 400;
      img.height = 300;
      img.decoding = 'async';
      if (i > 3) img.loading = 'lazy';
      var wide = function () { if (img.naturalHeight > 0) { if (img.naturalWidth / img.naturalHeight < 1.15) box.classList.add('is-tall'); } };
      img.addEventListener('load', wide);
      if (img.complete) wide();
      box.appendChild(img);
      box.appendChild(icon('spark', 'bs-spark'));
      c.appendChild(box);
    }
    var pr = el('p', 'bs-p');
    pr.appendChild(el('span', 'l', 'מחיר:'));
    var s = el('strong');
    var bdi = el('bdi', '', money(p));
    bdi.dir = 'rtl';
    s.appendChild(bdi);
    pr.appendChild(s);
    c.appendChild(pr);
    var b = el('a', 'bs-b');
    b.href = p.permalink;
    b.setAttribute('aria-label', (out ? 'אזל מהמלאי: ' : 'להזמנה: ') + name);
    b.appendChild(el('span', '', out ? 'אזל מהמלאי' : 'להזמנה'));
    if (!out) b.appendChild(icon('cart'));
    c.appendChild(b);
    return c;
  }
  function sortKey(p, i) {
    var k = ORDER.indexOf(p.slug);
    return (k === -1 ? 100 : k) * 1000 + i;
  }
  function render(list) {
    var items = list.map(function (p, i) { return { p: p, k: sortKey(p, i) }; });
    items.sort(function (x, y) { return x.k - y.k; });
    grid.textContent = '';
    items.forEach(function (it, i) { grid.appendChild(card(it.p, i)); });
    grid.setAttribute('aria-busy', 'false');
    if (live) live.textContent = 'מוצגים ' + items.length + ' מוצרים';
  }
  function fail() {
    grid.textContent = '';
    grid.setAttribute('aria-busy', 'false');
    var n = el('p', 'bs-note');
    n.appendChild(document.createTextNode('לא הצלחנו לטעון את המוצרים. אפשר להזמין ישירות בוואטסאפ: '));
    var a = el('a', '', '053-5264180');
    a.href = WA;
    n.appendChild(a);
    grid.appendChild(n);
  }
  fetch('/wp-json/wc/store/v1/products?per_page=100', { credentials: 'same-origin' })
    .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
    .then(function (list) { if (list.length > 0) render(list); else fail(); })
    .catch(fail);
})();
