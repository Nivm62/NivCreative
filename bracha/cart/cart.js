/* Bracha cart page: renders the WooCommerce cart (Store API, same session cookie as the rest of the shop) in the Hebrew pastel design.
   Reads GET wc/store/v1/cart; writes with update-item / remove-item / add-item (undo) / select-shipping-rate and a Nonce header (taken from the
   previous response; refreshed once if WooCommerce rejects it). No dependencies.
   NOTE: WordPress runs wptexturize over the page, which rewrites an ampersand that sits between a less-than and the next greater-than sign into
   &#038; even inside a script. That is why this file never uses the logical-and operator and writes the ampersand as \x26 (build_cart.py
   refuses to build when a raw ampersand is present). */
(function () {
  'use strict';
  var root = document.getElementById('bcart');
  if (!root) return;
  if (root.getAttribute('data-bk')) return;
  root.setAttribute('data-bk', '1');

  var $ = function (s, r) { return (r || root).querySelector(s); };
  var body = $('.bk-body'), live = $('.bk-live'), alertBox = $('.bk-alert'), toast = $('.bk-toast');
  var link = document.querySelector('link[rel="https://api.w.org/"]');
  var API = ((link ? link.href : '') || (location.origin + '/wp-json/')).replace(/\/?$/, '/') + 'wc/store/v1/';
  var WA = '972535264180', CATALOG = '/#products-catalog', CHECKOUT = '/checkout/';
  var REDUCE = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;
  var NBSP = String.fromCharCode(160), HEB = new RegExp('[' + String.fromCharCode(0x590) + '-' + String.fromCharCode(0x5FF) + ']');

  /* ---------- icons (24px grid, drawn with currentColor) ---------- */
  var IC = {
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', check: '<path d="m6 12.5 4 4 8-8.5"/>',
    arrow: '<path d="M20 12H5M11 6l-6 6 6 6"/>',
    cart: '<path d="M2.5 3.5h2.6l2.1 10.2a1.8 1.8 0 0 0 1.8 1.4h8.4a1.8 1.8 0 0 0 1.75-1.35L21 7H6"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
    bag: '<path d="M5.5 8.5h13l1 12h-15zM9 8.5V7a3 3 0 0 1 6 0v1.5"/><path fill="#d11f78" stroke="#d11f78" stroke-width="1" d="M12 18s-3-1.9-3-3.9a1.7 1.7 0 0 1 3-1.1 1.7 1.7 0 0 1 3 1.1c0 2-3 3.9-3 3.9z"/>',
    truck: '<rect x="1.5" y="5.5" width="13" height="10.5" rx="1.5"/><path d="M14.5 9h4l3.5 3.5V16h-7.5z"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    store: '<path d="M3.5 9.5 5 4h14l1.5 5.5M3.5 9.5c0 1.4 1.1 2.5 2.5 2.5s2.5-1.1 2.5-2.5c0 1.4 1.1 2.5 2.5 2.5s2.5-1.1 2.5-2.5c0 1.4 1.1 2.5 2.5 2.5s2.5-1.1 2.5-2.5M5 12v8h14v-8M10 20v-5h4v5"/>',
    shield: '<path d="M12 3 4.5 6v5.5c0 4.4 3.1 8.2 7.5 9.5 4.4-1.3 7.5-5.1 7.5-9.5V6z"/><path d="m8.7 12 2.3 2.3 4.4-4.6"/>',
    headset: '<path d="M4.5 13v-1.5a7.5 7.5 0 0 1 15 0V13"/><rect x="3" y="12.5" width="3.8" height="6" rx="1.6"/><rect x="17.2" y="12.5" width="3.8" height="6" rx="1.6"/><path d="M19 18.5c0 1.8-1.7 3-4 3h-2"/>',
    fast: '<rect x="7" y="5.5" width="9" height="10" rx="1.3"/><path d="M16 9h3l2.5 3v3.5H16z"/><circle cx="10.5" cy="18" r="1.8"/><circle cx="18" cy="18" r="1.8"/><path d="M1.5 8.5h4M3 11.5h3M1.5 14.5h4"/>',
    wa: '<path d="M3 21l1.65-4.95A9 9 0 1 1 8.1 19.4L3 21z"/><path d="M9.2 8.2c.3-.6.7-.6 1-.5l.6 1.8-.8 1a5.2 5.2 0 0 0 2.7 2.7l1-.8 1.8.6c.1.3-.1 1-.9 1.5-1 .5-2.7.1-4.6-1.6-1.8-1.7-2.3-3.2-1.8-4.7z"/>',
    heart: '<path d="M12 20.3C6.8 16.9 3.2 13.7 3.2 9.7 3.2 7.1 5.2 5.2 7.5 5.2c1.9 0 3.6 1.1 4.5 2.8.9-1.7 2.6-2.8 4.5-2.8 2.3 0 4.3 1.9 4.3 4.5 0 4-3.6 7.2-8.8 10.6Z"/>',
    star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8L3.5 9.7l5.9-.8Z"/>',
    book: '<path d="M12 6C9 4 5.5 4 3 5v13c2.5-1 6-1 9 1 3-2 6.5-2 9-1V5c-2.5-1-6-1-9 1ZM12 6v13"/>',
    cards: '<rect x="9" y="3.5" width="11" height="14" rx="2" transform="rotate(9 14.5 10.5)"/><rect x="4" y="6" width="11" height="14" rx="2" transform="rotate(-7 9.5 13)"/>',
    drop: '<path d="M12 3.5s6 6.2 6 10.6a6 6 0 0 1-12 0C6 9.7 12 3.5 12 3.5Z"/>',
    puzzle: '<path d="M9 4.5a2 2 0 1 1 4 0V6h3.5A1.5 1.5 0 0 1 18 7.5V11h1.5a2 2 0 1 1 0 4H18v3.5a1.5 1.5 0 0 1-1.5 1.5H13v-1.5a2 2 0 1 0-4 0V20H5.5A1.5 1.5 0 0 1 4 18.5V15h1.5a2 2 0 1 0 0-4H4V7.5A1.5 1.5 0 0 1 5.5 6H9Z"/>',
    brain: '<path d="M9.5 4.5A3 3 0 0 0 6.6 7 3.2 3.2 0 0 0 4 10.2c0 1 .4 1.8 1.1 2.4A3.3 3.3 0 0 0 6 18a3 3 0 0 0 3.5 1.9V4.5ZM14.5 4.5A3 3 0 0 1 17.4 7 3.2 3.2 0 0 1 20 10.2c0 1-.4 1.8-1.1 2.4A3.3 3.3 0 0 1 18 18a3 3 0 0 1-3.5 1.9V4.5Z"/>',
    target: '<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="4.5"/><path d="m11 13 8.5-8.5M16 4h4.5v4.5"/>'
  };
  /* icon of the chip under a product name: the two products of the mockup first, then the catalog icons */
  var ITEM_ICON = { 'alphabet-puzzle': 'brain', 'memory-cards': 'cards', 'alphabet-poster': 'star', 'letter-stories': 'book', 'small-letter-cards': 'cards', 'vowels-kit': 'drop', 'letter-wheels': 'target' };
  var svg = function (n, cls) { return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + IC[n] + '</svg>'; };

  /* ---------- helpers ---------- */
  var ENT = { '\x26': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[\x26<>"']/g, function (c) { return ENT[c]; }); };
  var plain = function (html) { try { return (new DOMParser().parseFromString(html || '', 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim(); } catch (e) { return ''; } };
  var CUR = { sym: '₪', minor: 0 };
  var num = function (v) { var u = CUR.minor; return (Number(v || 0) / Math.pow(10, u)).toLocaleString('en-US', { minimumFractionDigits: u, maximumFractionDigits: u }); };
  var money = function (v) { return num(v) + NBSP + CUR.sym; };
  var moneyH = function (v) { return '<span class="n">' + num(v) + '</span><span class="u">' + esc(CUR.sym) + '</span>'; };
  var slugOf = function (it) { var m = /\/product\/([^/]+)\//.exec(it.permalink || ''); return m ? decodeURIComponent(m[1]) : ''; };
  var isQin = function (el) { return el.classList ? el.classList.contains('bk-qin') : false; };
  var announce = function (msg) { live.textContent = ''; setTimeout(function () { live.textContent = msg; }, 40); };

  /* ---------- state + requests ---------- */
  var S = { cart: null, nonce: '', pending: 0, chain: Promise.resolve(), t: {}, sig: '', undo: null, toastT: 0, keepAlert: false };
  var timersPending = function () { return Object.keys(S.t).length > 0; };

  function req(path, method, data, retried) {
    var h = { Accept: 'application/json' };
    if (S.nonce) { h.Nonce = S.nonce; h['X-WC-Store-API-Nonce'] = S.nonce; }
    if (data) h['Content-Type'] = 'application/json';
    return fetch(API + path, { method: method || 'GET', credentials: 'same-origin', cache: 'no-store', headers: h, body: data ? JSON.stringify(data) : undefined }).then(function (r) {
      var n = r.headers.get('Nonce') || r.headers.get('X-WC-Store-API-Nonce'); if (n) S.nonce = n;
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok) return j;
        if (r.status === 403) { if (!retried) return req('cart', 'GET', null, true).then(function () { return req(path, method, data, true); }); }
        var e = new Error((j ? j.message : '') || ('HTTP ' + r.status)); e.status = r.status; e.code = j ? j.code : ''; throw e;
      });
    });
  }
  var settled = function () { return S.pending <= 1 ? !timersPending() : false; };
  function run(fn) {
    S.pending++; root.classList.add('is-busy'); body.setAttribute('aria-busy', 'true');
    S.chain = S.chain.then(fn).then(function (c) { if (settled()) apply(c); }, function (e) { return fail(e); }).then(function () {
      S.pending--; if (!S.pending) { root.classList.remove('is-busy'); body.setAttribute('aria-busy', 'false'); }
    });
    return S.chain;
  }
  function fail(e) {
    var msg = 'לא הצלחנו לעדכן את העגלה. אפשר לנסות שוב.';
    if (e.status) { if (e.status < 500) { if (HEB.test(e.message)) msg = plain(e.message); } }
    showAlert(msg); return load(true);
  }
  function showAlert(msg, retry) {
    alertBox.innerHTML = '<span>' + esc(msg) + '</span>' + (retry ? '<button type="button" data-act="retry">נסו שוב</button>' : '');
    alertBox.hidden = false;
  }
  function hideAlert() { alertBox.hidden = true; alertBox.innerHTML = ''; }

  /* ---------- derived data ---------- */
  var pkg = function (c) { return (c.shipping_rates ? c.shipping_rates[0] : null) || null; };
  var rates = function (c) { var p = pkg(c); return p ? (p.shipping_rates || []) : []; };
  var chosen = function (c) { var r = rates(c); for (var i = 0; i < r.length; i++) { if (r[i].selected) return r[i]; } return null; };
  var unit = function (it) { return Number(it.totals.line_total) / Math.max(1, it.quantity); };
  var find = function (key) { var l = S.cart ? S.cart.items : []; for (var i = 0; i < l.length; i++) { if (l[i].key === key) return l[i]; } return null; };
  var step = function (it) { return (it.quantity_limits || {}).multiple_of || 1; };
  function recalc(c) {
    var sub = 0; c.items.forEach(function (i) { sub += Number(i.totals.line_total); });
    var r = chosen(c), ship = r ? Number(r.price) : 0;
    c.totals.total_items = String(sub); if (r) c.totals.total_shipping = String(ship); c.totals.total_price = String(sub + ship);
    c.items_count = c.items.reduce(function (a, i) { return a + i.quantity; }, 0);
  }
  function waHref(c) {
    var msg = c.items.length ? 'שלום ברכה, יש לי שאלה לגבי ההזמנה שלי: ' + c.items.map(function (i) { return plain(i.name) + ' ×' + i.quantity; }).join(', ') + '. סה״כ ' + money(c.totals.total_price) + '.' : 'שלום ברכה, אשמח לקבל פרטים על המוצרים שלך.';
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
  }
  /* text shown instead of the amount on the shipping row, or '' when the amount is shown */
  function shipText(c) {
    var r = chosen(c); if (!r) return 'יחושב בקופה';
    return Number(r.price) === 0 ? 'חינם' : '';
  }

  /* ---------- markup ---------- */
  function itemHTML(it) {
    var img = it.images ? it.images[0] : null, name = plain(it.name), chip = plain(it.short_description), ico = ITEM_ICON[slugOf(it)] || 'heart';
    var min = (it.quantity_limits || {}).minimum || 1;
    return '<li class="bk-row" data-key="' + esc(it.key) + '"><article class="bk-item" aria-label="' + esc(name) + '">' +
      '<a class="bk-img" href="' + esc(it.permalink) + '" tabindex="-1" aria-hidden="true">' + (img ? '\x3Cimg src="' + esc(img.src || img.thumbnail) + '" width="300" height="225" alt="" decoding="async">' : '') + '</a>' +
      '<div class="bk-info"><h2 class="bk-name"><a href="' + esc(it.permalink) + '">' + esc(name) + '</a></h2>' +
      (chip ? '<p class="bk-chip"><span>' + esc(chip) + '</span>' + svg(ico) + '</p>' : '') +
      '<div class="bk-qty" role="group" aria-label="כמות: ' + esc(name) + '">' +
      '<button type="button" class="bk-q" data-act="inc" aria-label="הוספת יחידה: ' + esc(name) + '">' + svg('plus') + '</button>' +
      '<input class="bk-qin" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="4" value="' + it.quantity + '" aria-label="כמות: ' + esc(name) + '">' +
      '<button type="button" class="bk-q" data-act="dec" aria-label="הפחתת יחידה: ' + esc(name) + '"' + (it.quantity <= min ? ' aria-disabled="true"' : '') + '>' + svg('minus') + '</button></div></div>' +
      '<div class="bk-sc"><button type="button" class="bk-del" data-act="del" aria-label="הסרת ' + esc(name) + ' מהעגלה">' + svg('trash') + '</button>' +
      '<div class="bk-price"><span class="bk-rib" data-v="line">' + moneyH(it.totals.line_total) + '</span><span class="bk-unit" data-v="unit"' + (it.quantity > 1 ? '' : ' hidden') + '>' + (it.quantity > 1 ? esc(money(unit(it))) + ' ליחידה' : '') + '</span></div></div>' +
      '</article></li>';
  }
  function shipHTML(c) {
    if (!c.needs_shipping) return '';
    var r = rates(c); if (!r.length) return '<p class="bk-nodeliv">אין כרגע אפשרויות משלוח לכתובת שלך. אפשר לשלוח לנו הודעה בוואטסאפ ונמצא פתרון.</p>';
    return '<fieldset class="bk-ship' + (r.length === 1 ? ' one' : '') + '"><legend class="sr-only">אופן קבלת ההזמנה</legend>' + r.map(function (x) {
      var ic = (x.method_id === 'local_pickup' || x.method_id === 'pickup_location') ? 'store' : 'truck';
      return '<label class="bk-opt' + (x.selected ? ' is-on' : '') + '"><input type="radio" name="bk-ship" value="' + esc(x.rate_id) + '"' + (x.selected ? ' checked' : '') +
        ' aria-label="' + esc(plain(x.name)) + ', ' + (Number(x.price) ? esc(money(x.price)) : 'ללא תשלום') + '"><span class="bk-radio">' + svg('check') + '</span>' + svg(ic, 'ic') + '<span class="t">' + esc(plain(x.name)) + '</span></label>';
    }).join('') + '</fieldset>';
  }
  function rowsHTML(c) {
    var st = shipText(c), disc = Number(c.totals.total_discount || 0);
    return '<div class="bk-r"><dt>סכום ביניים</dt><dd data-v="sub">' + moneyH(c.totals.total_items) + '</dd></div>' +
      (disc > 0 ? '<div class="bk-r is-disc"><dt>הנחה</dt><dd data-v="disc">−' + moneyH(disc) + '</dd></div>' : '') +
      (c.needs_shipping ? '<div class="bk-r"><dt>משלוח</dt><dd data-v="ship">' + (st ? esc(st) : moneyH(c.totals.total_shipping)) + '</dd></div>' : '');
  }
  function sig(c) { return c.items.map(function (i) { return i.key; }).join('|') + '#' + (c.needs_shipping ? rates(c).map(function (r) { return r.rate_id; }).join(',') : '-') + '#' + (Number(c.totals.total_discount || 0) > 0 ? 'd' : ''); }
  function buildHTML(c) {
    return '<div class="bk-grid"><div class="bk-main"><ul class="bk-list" role="list">' + c.items.map(itemHTML).join('') + '</ul>' +
      '<div class="bk-more"><span class="bk-bag" aria-hidden="true">' + svg('bag') + '</span><div class="bk-more-t"><strong>רוצה להוסיף מוצר נוסף?</strong><span>תוכלי להמשיך לקטלוג המוצרים</span></div><a class="bk-back" href="' + CATALOG + '"><span>חזרה לקטלוג</span>' + svg('arrow') + '</a></div></div>' +
      '<div class="bk-side"><section class="bk-sum" aria-label="סיכום הזמנה"><dl class="bk-rows">' + rowsHTML(c) + '</dl><div class="bk-total"><span class="l">סה״כ לתשלום</span><strong class="v" data-v="total">' + moneyH(c.totals.total_price) + '</strong></div></section>' +
      '<div class="bk-shipw">' + shipHTML(c) + '</div>' +
      '<a class="bk-cta" href="' + CHECKOUT + '">' + svg('cart') + '<span>המשך לתשלום</span>' + svg('arrow') + '</a>' +
      '<a class="bk-wa" href="' + waHref(c) + '" target="_blank" rel="noopener">' + svg('wa') + '<span>שאלות? דברו איתי בוואטסאפ</span></a></div>' +
      '<div class="bk-trust"><div class="bk-tr">' + svg('shield') + '<span>תשלום<br>מאובטח</span></div><div class="bk-tr">' + svg('headset') + '<span>מענה<br>אישי</span></div><div class="bk-tr">' + svg('fast') + '<span>משלוח /<br>איסוף</span></div></div></div>';
  }
  function emptyHTML() {
    return '<div class="bk-empty"><span class="bk-eic" aria-hidden="true">' + svg('bag') + '</span><h2>העגלה שלך ריקה</h2><p>עוד לא הוספת מוצרים. אפשר לעבור לקטלוג ולבחור משהו כיפי ללמידה.</p><a class="bk-cta" href="' + CATALOG + '"><span>לקטלוג המוצרים</span>' + svg('arrow') + '</a></div>';
  }

  /* ---------- render / patch ---------- */
  function focusInfo() {
    var a = document.activeElement; if (!a) return null; if (!a.closest) return null;
    var row = a.closest('[data-key]'); if (!row) return null;
    return { k: row.getAttribute('data-key'), act: a.getAttribute('data-act'), inp: isQin(a) };
  }
  function apply(c) {
    S.cart = c;
    if (c.totals) { CUR.sym = c.totals.currency_symbol || CUR.sym; if (c.totals.currency_minor_unit != null) CUR.minor = c.totals.currency_minor_unit; }
    var first = c.errors ? c.errors[0] : null;
    if (first) showAlert(plain(first.message)); else if (!S.keepAlert) hideAlert();
    S.keepAlert = false;
    if (!c.items.length) { S.sig = ''; body.innerHTML = emptyHTML(); body.setAttribute('aria-busy', 'false'); return; }
    var s = sig(c);
    if (s !== S.sig || !$('.bk-grid')) {
      var keep = focusInfo();
      S.sig = s; body.innerHTML = buildHTML(c); body.setAttribute('aria-busy', 'false');
      if (keep) {
        var row = $('[data-key="' + keep.k + '"]'), el = null;
        if (row) el = keep.inp ? $('.bk-qin', row) : $('[data-act="' + keep.act + '"]', row);
        if (el) el.focus({ preventScroll: true });
      }
    } else patch(c);
  }
  function patch(c) {
    c.items.forEach(function (it) {
      var row = $('[data-key="' + it.key + '"]'); if (!row) return;
      var inp = $('.bk-qin', row); if (inp) { if (document.activeElement !== inp) inp.value = it.quantity; }
      var dec = $('[data-act="dec"]', row);
      if (dec) dec.setAttribute('aria-disabled', it.quantity <= ((it.quantity_limits || {}).minimum || 1) ? 'true' : 'false');
      $('[data-v="line"]', row).innerHTML = moneyH(it.totals.line_total);
      var u = $('[data-v="unit"]', row); u.hidden = it.quantity <= 1; u.textContent = it.quantity > 1 ? money(unit(it)) + ' ליחידה' : '';
    });
    var set = function (k, html) { var e = $('[data-v="' + k + '"]'); if (e) e.innerHTML = html; };
    set('sub', moneyH(c.totals.total_items)); set('total', moneyH(c.totals.total_price));
    var st = shipText(c); set('ship', st ? esc(st) : moneyH(c.totals.total_shipping));
    var cur = chosen(c);
    root.querySelectorAll('.bk-opt').forEach(function (o) { var inp = $('input', o), on = cur ? inp.value === cur.rate_id : false; o.classList.toggle('is-on', on); inp.checked = on; });
    var wa = $('.bk-wa'); if (wa) wa.href = waHref(c);
  }

  /* ---------- actions ---------- */
  function queueQty(key, q) {
    clearTimeout(S.t[key]);
    S.t[key] = setTimeout(function () { delete S.t[key]; run(function () { return req('cart/update-item', 'POST', { key: key, quantity: q }); }); }, 320);
  }
  function setQty(key, q) {
    var it = find(key); if (!it) return;
    var lim = it.quantity_limits || {}, min = lim.minimum || 1, max = lim.maximum || 9999, mul = lim.multiple_of || 1;
    q = Math.max(min, Math.min(max, Math.round(q / mul) * mul)); if (!isFinite(q)) q = it.quantity;
    var row = $('[data-key="' + key + '"]'), inp = row ? $('.bk-qin', row) : null;
    if (q === it.quantity) { if (inp) inp.value = q; return; }
    var u = unit(it); it.quantity = q; it.totals.line_total = String(Math.round(u * q)); recalc(S.cart); patch(S.cart);
    if (inp) inp.value = q;
    queueQty(key, q); announce(plain(it.name) + ': כמות ' + q + ', סה״כ לתשלום ' + money(S.cart.totals.total_price));
  }
  function remove(key) {
    var it = find(key); if (!it) return;
    var c = S.cart, idx = c.items.indexOf(it);
    clearTimeout(S.t[key]); delete S.t[key];
    S.undo = { id: it.id, quantity: it.quantity, name: plain(it.name) };
    c.items.splice(idx, 1); recalc(c);
    var row = $('[data-key="' + key + '"]');
    var after = function () {
      if (!c.items.length) { S.sig = ''; body.innerHTML = emptyHTML(); var h = $('.bk-title'); if (h) h.focus({ preventScroll: true }); return; }
      if (row) { if (row.parentNode) row.parentNode.removeChild(row); }
      S.sig = sig(c); patch(c);
      var rows = root.querySelectorAll('.bk-row'), nxt = rows[Math.min(idx, rows.length - 1)], b = nxt ? $('[data-act="del"]', nxt) : null;
      if (b) b.focus({ preventScroll: true });
    };
    var canAnim = false; if (row) { if (!REDUCE) { if (row.animate) canAnim = true; } }
    if (canAnim) {
      row.style.overflow = 'hidden'; row.classList.add('is-out');
      var a = row.animate([{ height: row.offsetHeight + 'px', opacity: 1, marginBottom: '0px' }, { height: '0px', opacity: 0, marginBottom: '-12px' }], { duration: 220, easing: 'ease-out', fill: 'forwards' });
      a.onfinish = after; a.oncancel = after;
    } else after();
    announce('המוצר ' + S.undo.name + ' הוסר מהעגלה'); showToast('המוצר הוסר מהעגלה', 'ביטול', 'undo');
    run(function () { return req('cart/remove-item', 'POST', { key: key }); });
  }
  function undo() {
    var u = S.undo; if (!u) return;
    S.undo = null; hideToast();
    run(function () { return req('cart/add-item', 'POST', { id: u.id, quantity: u.quantity }); }).then(function () { announce(u.name + ' חזר לעגלה'); });
  }
  function pickRate(id) {
    var c = S.cart, p = pkg(c); if (!p) return;
    rates(c).forEach(function (r) { r.selected = r.rate_id === id; }); recalc(c); patch(c);
    run(function () { return req('cart/select-shipping-rate', 'POST', { package_id: p.package_id || 0, rate_id: id }); }).then(function () { if (S.cart) announce('סה״כ לתשלום ' + money(S.cart.totals.total_price)); });
  }
  function showToast(msg, label, act) {
    clearTimeout(S.toastT); toast.innerHTML = '<span>' + esc(msg) + '</span><button type="button" data-act="' + act + '">' + esc(label) + '</button>'; toast.hidden = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { toast.classList.add('on'); }); });
    S.toastT = setTimeout(hideToast, 7000);
  }
  function hideToast() { clearTimeout(S.toastT); toast.classList.remove('on'); setTimeout(function () { if (!toast.classList.contains('on')) toast.hidden = true; }, 240); }
  /* fire the pending (debounced) quantity updates now, e.g. when the customer taps "continue to payment" right after tapping + */
  function flush() {
    Object.keys(S.t).forEach(function (k) {
      clearTimeout(S.t[k]); delete S.t[k]; var it = find(k);
      if (it) run(function () { return req('cart/update-item', 'POST', { key: k, quantity: it.quantity }); });
    });
  }
  function whenIdle(cb) {
    var n = 0;
    (function w() {
      if (S.pending === 0) { if (!timersPending()) { cb(); return; } }
      if (n++ < 100) setTimeout(w, 80); else cb();
    })();
  }

  /* ---------- events ---------- */
  root.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-act]') : null;
    if (b) {
      var act = b.getAttribute('data-act'), row = b.closest('[data-key]'), key = row ? row.getAttribute('data-key') : '', it = key ? find(key) : null;
      if (act === 'inc') { if (it) setQty(key, it.quantity + step(it)); }
      else if (act === 'dec') { if (it) { if (b.getAttribute('aria-disabled') !== 'true') setQty(key, it.quantity - step(it)); } }
      else if (act === 'del') { if (key) remove(key); }
      else if (act === 'undo') undo();
      else if (act === 'retry') { hideAlert(); load(); }
      return;
    }
    var cta = e.target.closest ? e.target.closest('.bk-cta') : null;
    if (cta) { if (cta.getAttribute('href') === CHECKOUT) { if (S.pending > 0 || timersPending()) { e.preventDefault(); flush(); whenIdle(function () { location.href = CHECKOUT; }); } } }
  });
  root.addEventListener('input', function (e) { if (isQin(e.target)) e.target.value = e.target.value.replace(/\D+/g, ''); });
  root.addEventListener('change', function (e) {
    var t = e.target;
    if (isQin(t)) {
      var row = t.closest('[data-key]'), key = row.getAttribute('data-key'), it = find(key), q = parseInt(t.value, 10);
      if (!it) return;
      if (!q) { t.value = it.quantity; return; }
      setQty(key, q); t.value = find(key).quantity;
    } else if (t.name === 'bk-ship') pickRate(t.value);
  });
  root.addEventListener('keydown', function (e) {
    var t = e.target; if (!isQin(t)) return;
    if (e.key === 'Enter') { e.preventDefault(); t.blur(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault(); var key = t.closest('[data-key]').getAttribute('data-key'), it = find(key);
      if (it) setQty(key, it.quantity + (e.key === 'ArrowUp' ? 1 : -1));
    }
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) load(true); });

  /* ---------- start ---------- */
  function load(quiet) {
    return req('cart').then(function (c) { S.keepAlert = quiet ? !alertBox.hidden : false; apply(c); }, function () {
      body.innerHTML = ''; body.setAttribute('aria-busy', 'false'); showAlert('לא הצלחנו לטעון את העגלה. בדקו את החיבור ונסו שוב.', true);
    });
  }
  load();
})();
