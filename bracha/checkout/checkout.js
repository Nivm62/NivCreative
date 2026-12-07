/* Bracha checkout page: the whole order form (summary with editable products, customer and shipping details, delivery choice, payment method, notes,
   coupon, totals, pay button) on top of the WooCommerce Store API. Reads GET cart; writes cart/update-item, remove-item, add-item (undo), select-shipping-rate,
   apply-coupon, remove-coupon and finally POST checkout (the order). Same session cookie and Nonce handling as the cart page (see ../cart/cart.js).
   Payment methods are the gateways WooCommerce reports as available for the cart (payment_methods): bit and credit card of the SUMIT plugin,
   bank transfer. Gateways that redirect to a hosted payment page work as they are (the checkout answer carries the redirect url); a gateway that needs card
   fields on this page needs an adapter. SUMIT must be set to "External page (Redirect)".
   NOTE: WordPress runs wptexturize over the page, which rewrites an ampersand that sits between a less-than and the next greater-than sign into
   &#038; even inside a script. This file therefore never uses the logical-and operator and writes the ampersand as \x26 (build_checkout.py refuses to build
   when a raw ampersand is present). */
(function () {
  'use strict';
  var root = document.getElementById('bco');
  if (!root) return;
  if (root.getAttribute('data-bk')) return;
  root.setAttribute('data-bk', '1');

  var $ = function (s, r) { return (r || root).querySelector(s); };
  var $$ = function (s, r) { return (r || root).querySelectorAll(s); };
  var body = $('.bk-body'), live = $('.bk-live'), alertBox = $('.bk-alert'), toast = $('.bk-toast');
  var link = document.querySelector('link[rel="https://api.w.org/"]');
  var API = ((link ? link.href : '') || (location.origin + '/wp-json/')).replace(/\/?$/, '/') + 'wc/store/v1/';
  var WA = '972535264180', CATALOG = '/#products-catalog', KEY = 'bk-checkout-v1';
  var REDUCE = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;
  var DEMO = location.search.indexOf('demo=payments') > -1;
  var NBSP = String.fromCharCode(160), HEB = new RegExp('[' + String.fromCharCode(0x590) + '-' + String.fromCharCode(0x5FF) + ']');

  /* ---------- icons (24px grid, drawn with currentColor) ---------- */
  var IC = {
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', check: '<path d="m6 12.5 4 4 8-8.5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
    arrow: '<path d="M20 12H5M11 6l-6 6 6 6"/>',
    cart: '<path d="M2.5 3.5h2.6l2.1 10.2a1.8 1.8 0 0 0 1.8 1.4h8.4a1.8 1.8 0 0 0 1.75-1.35L21 7H6"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
    bag: '<path d="M5.5 8.5h13l1 12h-15zM9 8.5V7a3 3 0 0 1 6 0v1.5"/><path fill="#d11f78" stroke="#d11f78" stroke-width="1" d="M12 18s-3-1.9-3-3.9a1.7 1.7 0 0 1 3-1.1 1.7 1.7 0 0 1 3 1.1c0 2-3 3.9-3 3.9z"/>',
    truck: '<rect x="1.5" y="5.5" width="13" height="10.5" rx="1.5"/><path d="M14.5 9h4l3.5 3.5V16h-7.5z"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    store: '<path d="M3.5 9.5 5 4h14l1.5 5.5M3.5 9.5c0 1.4 1.1 2.5 2.5 2.5s2.5-1.1 2.5-2.5c0 1.4 1.1 2.5 2.5 2.5s2.5-1.1 2.5-2.5c0 1.4 1.1 2.5 2.5 2.5s2.5-1.1 2.5-2.5M5 12v8h14v-8M10 20v-5h4v5"/>',
    shield: '<path d="M12 3 4.5 6v5.5c0 4.4 3.1 8.2 7.5 9.5 4.4-1.3 7.5-5.1 7.5-9.5V6z"/><path d="m8.7 12 2.3 2.3 4.4-4.6"/>',
    headset: '<path d="M4.5 13v-1.5a7.5 7.5 0 0 1 15 0V13"/><rect x="3" y="12.5" width="3.8" height="6" rx="1.6"/><rect x="17.2" y="12.5" width="3.8" height="6" rx="1.6"/><path d="M19 18.5c0 1.8-1.7 3-4 3h-2"/>',
    fast: '<rect x="7" y="5.5" width="9" height="10" rx="1.3"/><path d="M16 9h3l2.5 3v3.5H16z"/><circle cx="10.5" cy="18" r="1.8"/><circle cx="18" cy="18" r="1.8"/><path d="M1.5 8.5h4M3 11.5h3M1.5 14.5h4"/>',
    wa: '<path d="M3 21l1.65-4.95A9 9 0 1 1 8.1 19.4L3 21z"/><path d="M9.2 8.2c.3-.6.7-.6 1-.5l.6 1.8-.8 1a5.2 5.2 0 0 0 2.7 2.7l1-.8 1.8.6c.1.3-.1 1-.9 1.5-1 .5-2.7.1-4.6-1.6-1.8-1.7-2.3-3.2-1.8-4.7z"/>',
    heart: '<path d="M12 20.3C6.8 16.9 3.2 13.7 3.2 9.7 3.2 7.1 5.2 5.2 7.5 5.2c1.9 0 3.6 1.1 4.5 2.8.9-1.7 2.6-2.8 4.5-2.8 2.300 0 4.300 1.900 4.300 4.500 0 4-3.600 7.200-8.800 10.600Z"/>',
    star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8L3.5 9.7l5.9-.8Z"/>',
    book: '<path d="M12 6C9 4 5.5 4 3 5v13c2.5-1 6-1 9 1 3-2 6.5-2 9-1V5c-2.5-1-6-1-9 1ZM12 6v13"/>',
    cards: '<rect x="9" y="3.5" width="11" height="14" rx="2" transform="rotate(9 14.5 10.5)"/><rect x="4" y="6" width="11" height="14" rx="2" transform="rotate(-7 9.5 13)"/>',
    drop: '<path d="M12 3.5s6 6.2 6 10.6a6 6 0 0 1-12 0C6 9.7 12 3.5 12 3.5Z"/>',
    puzzle: '<path d="M9 4.5a2 2 0 1 1 4 0V6h3.5A1.5 1.5 0 0 1 18 7.5V11h1.5a2 2 0 1 1 0 4H18v3.5a1.5 1.5 0 0 1-1.5 1.5H13v-1.5a2 2 0 1 0-4 0V20H5.5A1.5 1.5 0 0 1 4 18.5V15h1.5a2 2 0 1 0 0-4H4V7.5A1.5 1.5 0 0 1 5.5 6H9Z"/>',
    brain: '<path d="M9.5 4.5A3 3 0 0 0 6.6 7 3.2 3.2 0 0 0 4 10.2c0 1 .4 1.8 1.1 2.4A3.3 3.3 0 0 0 6 18a3 3 0 0 0 3.5 1.9V4.5ZM14.5 4.5A3 3 0 0 1 17.4 7 3.2 3.2 0 0 1 20 10.2c0 1-.4 1.8-1.1 2.4A3.3 3.3 0 0 1 18 18a3 3 0 0 1-3.5 1.9V4.5Z"/>',
    target: '<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="4.5"/><path d="m11 13 8.5-8.5M16 4h4.5v4.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7 8.5 6.5L20.5 7"/>',
    pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    street: '<path d="M8 3 5 21M16 3l3 18M12 4v3M12 10.5v3M12 17v3"/>',
    house: '<path d="M3.5 11 12 4l8.5 7M5.5 9.5V20h13V9.5M10 20v-5.5h4V20"/>',
    building: '<rect x="6" y="3" width="12" height="18" rx="1.5"/><path d="M9.5 7h1.5M13 7h1.5M9.5 11h1.5M13 11h1.5M9.5 15h1.5M13 15h1.5M11 21v-3h2v3"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>',
    bank: '<path d="M3 9.5 12 4l9 5.5zM5.5 10.5v7M9.8 10.5v7M14.2 10.5v7M18.5 10.5v7M3.5 20h17"/>',
    cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>',
    note: '<path d="M17 13v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M8 11h4M8 15h3"/><path d="m16.5 3.5 4 4L13 15l-4.5 1L9.500 11.500z"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.2"/>'
  };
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
  var scrollTo = function (el) { try { el.scrollIntoView({ block: 'center', behavior: REDUCE ? 'auto' : 'smooth' }); } catch (e) { el.scrollIntoView(); } };

  /* ---------- state ---------- */
  var S = { cart: null, nonce: '', pending: 0, chain: Promise.resolve(), t: {}, built: false, sigItems: '', sigShip: '', sigPay: '', undo: null, toastT: 0, keepAlert: false,
    pay: '', submitting: false, form: { name: '', phone: '', email: '', city: '', street: '', house: '', apt: '', zip: '', note: '' } };
  var timersPending = function () { return Object.keys(S.t).length > 0; };
  function saveForm() { try { sessionStorage.setItem(KEY, JSON.stringify({ form: S.form, pay: S.pay })); } catch (e) { /* private mode */ } }
  function loadForm() {
    try {
      var j = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (j) {
        if (j.form) { Object.keys(S.form).forEach(function (k) { if (typeof j.form[k] === 'string') S.form[k] = j.form[k]; }); }
        if (j.pay) S.pay = j.pay;
      }
    } catch (e) { /* ignore a broken saved value */ }
  }

  /* ---------- requests ---------- */
  function req(path, method, data, retried) {
    var h = { Accept: 'application/json' };
    if (S.nonce) { h.Nonce = S.nonce; h['X-WC-Store-API-Nonce'] = S.nonce; }
    if (data) h['Content-Type'] = 'application/json';
    return fetch(API + path, { method: method || 'GET', credentials: 'same-origin', cache: 'no-store', headers: h, body: data ? JSON.stringify(data) : undefined }).then(function (r) {
      var n = r.headers.get('Nonce') || r.headers.get('X-WC-Store-API-Nonce'); if (n) S.nonce = n;
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok) return j;
        if (r.status === 403) { if (!retried) return req('cart', 'GET', null, true).then(function () { return req(path, method, data, true); }); }
        var e = new Error((j ? j.message : '') || ('HTTP ' + r.status)); e.status = r.status; e.code = j ? j.code : ''; e.data = j ? j.data : null; throw e;
      });
    });
  }
  var settled = function () { return S.pending <= 1 ? !timersPending() : false; };
  /* queue one write; onErr (optional) replaces the generic "could not update" alert */
  function run(fn, onErr) {
    S.pending++; root.classList.add('is-busy'); body.setAttribute('aria-busy', 'true');
    S.chain = S.chain.then(fn).then(function (c) { if (settled()) apply(c); return c; }, function (e) { return onErr ? onErr(e) : fail(e); }).then(function (c) {
      S.pending--; if (!S.pending) { root.classList.remove('is-busy'); body.setAttribute('aria-busy', 'false'); }
      return c;
    });
    return S.chain;
  }
  function fail(e) {
    var msg = 'לא הצלחנו לעדכן את ההזמנה. אפשר לנסות שוב.';
    if (e.status) { if (e.status < 500) { if (HEB.test(e.message)) msg = plain(e.message); } }
    showAlert(msg); return load(true);
  }
  function showAlert(msg, retry, code) {
    alertBox.innerHTML = '<span>' + esc(msg) + (code ? ' <small>(' + esc(code) + ')</small>' : '') + '</span>' + (retry ? '<button type="button" data-act="retry">נסו שוב</button>' : '');
    alertBox.hidden = false;
  }
  function hideAlert() { alertBox.hidden = true; alertBox.innerHTML = ''; }

  /* ---------- derived data ---------- */
  var pkg = function (c) { return (c.shipping_rates ? c.shipping_rates[0] : null) || null; };
  var rates = function (c) { var p = pkg(c); return p ? (p.shipping_rates || []) : []; };
  var chosen = function (c) { var r = rates(c); for (var i = 0; i < r.length; i++) { if (r[i].selected) return r[i]; } return null; };
  var isPickup = function (c) { var r = chosen(c); if (!r) return false; return r.method_id === 'local_pickup' ? true : r.method_id === 'pickup_location'; };
  var unit = function (it) { return Number(it.totals.line_total) / Math.max(1, it.quantity); };
  var find = function (key) { var l = S.cart ? S.cart.items : []; for (var i = 0; i < l.length; i++) { if (l[i].key === key) return l[i]; } return null; };
  var step = function (it) { return (it.quantity_limits || {}).multiple_of || 1; };
  var needsAddr = function (c) { return c.needs_shipping ? !isPickup(c) : false; };
  function recalc(c) {
    var sub = 0; c.items.forEach(function (i) { sub += Number(i.totals.line_total); });
    var r = chosen(c), ship = r ? Number(r.price) : 0, disc = Number(c.totals.total_discount || 0);
    c.totals.total_items = String(sub); if (r) c.totals.total_shipping = String(ship); c.totals.total_price = String(Math.max(0, sub + ship - disc));
    c.items_count = c.items.reduce(function (a, i) { return a + i.quantity; }, 0);
  }
  function shipText(c) {
    var r = chosen(c); if (!r) return 'יחושב בהמשך';
    return Number(r.price) === 0 ? 'חינם' : '';
  }
  function countText(c) { var n = c.items_count || 0; return n === 1 ? '(מוצר אחד)' : '(' + n + ' מוצרים)'; }

  /* ---------- payment methods ---------- */
  var PAY = { officeguybit: { label: 'bit', brand: true, ord: 1 }, officeguy: { label: 'כרטיס אשראי', icon: 'card', ord: 2 }, bacs: { label: 'העברה בנקאית', icon: 'bank', ord: 3 }, cod: { label: 'תשלום במזומן', icon: 'cash', ord: 4 }, cheque: { label: 'המחאה', icon: 'cash', ord: 5 } };
  var DESIGN_IDS = ['officeguybit', 'officeguy', 'bacs'];
  var payInfo = function (id) { return PAY[id] || { label: id, icon: 'card', ord: 9 }; };
  var byOrd = function (a, b) { return payInfo(a).ord - payInfo(b).ord; };
  /* ids: methods the customer can use; off: none is configured yet, the designed pills are shown disabled (or enabled but not submittable with ?demo=payments) */
  function payState(c) {
    var ids = (c.payment_methods || []).slice().sort(byOrd), off = false, demo = false;
    if (!ids.length) { off = true; ids = DESIGN_IDS.slice(); if (DEMO) { demo = true; off = false; } }
    if (!c.needs_payment) { ids = []; off = false; }
    var sel = S.pay;
    if (ids.indexOf(sel) < 0) { sel = ids.indexOf('officeguy') > -1 ? 'officeguy' : (ids[0] || ''); S.pay = sel; }
    return { ids: ids, off: off, demo: demo, sel: sel };
  }

  /* ---------- markup ---------- */
  function rowHTML(it) {
    var img = it.images ? it.images[0] : null, name = plain(it.name), chip = plain(it.short_description), ico = ITEM_ICON[slugOf(it)] || 'heart';
    var min = (it.quantity_limits || {}).minimum || 1;
    return '<li class="bk-row" data-key="' + esc(it.key) + '"><article class="bco-it" aria-label="' + esc(name) + '">' +
      '<a class="bk-img" href="' + esc(it.permalink) + '" tabindex="-1" aria-hidden="true">' + (img ? '\x3Cimg src="' + esc(img.src || img.thumbnail) + '" width="300" height="225" alt="" decoding="async">' : '') + '</a>' +
      '<div class="bco-nm"><h3 class="bk-name"><a href="' + esc(it.permalink) + '">' + esc(name) + '</a></h3>' + (chip ? '<p class="bk-chip"><span>' + esc(chip) + '</span>' + svg(ico) + '</p>' : '') + '</div>' +
      '<div class="bk-qty" role="group" aria-label="כמות: ' + esc(name) + '">' +
      '<button type="button" class="bk-q" data-act="inc" aria-label="הוספת יחידה: ' + esc(name) + '">' + svg('plus') + '</button>' +
      '<input class="bk-qin" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="4" value="' + it.quantity + '" aria-label="כמות: ' + esc(name) + '">' +
      '<button type="button" class="bk-q" data-act="dec" aria-label="הפחתת יחידה: ' + esc(name) + '"' + (it.quantity <= min ? ' aria-disabled="true"' : '') + '>' + svg('minus') + '</button></div>' +
      '<div class="bco-pr"><div class="bk-price"><span class="bk-rib" data-v="line">' + moneyH(it.totals.line_total) + '</span><span class="bk-unit" data-v="unit"' + (it.quantity > 1 ? '' : ' hidden') + '>' + (it.quantity > 1 ? esc(money(unit(it))) + ' ליחידה' : '') + '</span></div></div>' +
      '<button type="button" class="bk-del" data-act="del" aria-label="הסרת ' + esc(name) + ' מההזמנה">' + svg('trash') + '</button>' +
      '</article></li>';
  }
  function field(id, o) {
    var v = S.form[id];
    return '<div class="bco-f' + (o.sm ? ' sm' : '') + (v ? ' has-v' : '') + '" data-f="' + id + '"><input id="bco-' + id + '" name="' + id + '" type="' + (o.type || 'text') + '"' + (o.mode ? ' inputmode="' + o.mode + '"' : '') +
      ' autocomplete="' + (o.ac || 'off') + '"' + (o.cap ? ' autocapitalize="' + o.cap + '"' : '') + (o.max ? ' maxlength="' + o.max + '"' : '') + (o.req ? ' aria-required="true"' : '') + ' aria-describedby="bco-e-' + id + '" value="' + esc(v) + '">' +
      (o.icon ? svg(o.icon) : '') + '<label class="bco-ph" for="bco-' + id + '">' + (o.short ? '<span class="lf">' + o.label + '</span><span class="ls">' + o.short + '</span>' : o.label) + (o.req ? ' <b aria-hidden="true">*</b>' : '') + '</label><span class="bco-err" id="bco-e-' + id + '"></span></div>';
  }
  function shipHTML(c) {
    var r = rates(c); if (!r.length) return '<p class="bk-nodeliv">אין כרגע אפשרויות משלוח. אפשר לשלוח לנו הודעה בוואטסאפ ונמצא פתרון.</p>';
    return '<fieldset class="bk-ship' + (r.length === 1 ? ' one' : '') + '"><legend class="sr-only">אופן קבלת ההזמנה</legend>' + r.map(function (x) {
      var ic = (x.method_id === 'local_pickup' || x.method_id === 'pickup_location') ? 'store' : 'truck';
      return '<label class="bk-opt' + (x.selected ? ' is-on' : '') + '"><input type="radio" name="bk-ship" value="' + esc(x.rate_id) + '"' + (x.selected ? ' checked' : '') +
        ' aria-label="' + esc(plain(x.name)) + ', ' + (Number(x.price) ? esc(money(x.price)) : 'ללא תשלום') + '"><span class="bk-radio">' + svg('check') + '</span>' + svg(ic, 'ic') + '<span class="t">' + esc(plain(x.name)) + '</span></label>';
    }).join('') + '</fieldset>';
  }
  function payHTML(ps) {
    return ps.ids.map(function (id) {
      var m = payInfo(id), on = !ps.off ? id === ps.sel : false;
      return '<label class="bco-pm' + (on ? ' is-on' : '') + (ps.off ? ' is-off' : '') + '"><input type="radio" name="bco-pay" value="' + esc(id) + '"' + (on ? ' checked' : '') + (ps.off ? ' disabled' : '') + ' aria-label="' + esc(m.label) + (ps.off ? ' (עדיין לא פעיל)' : '') + '">' +
        '<span class="bk-radio">' + svg('check') + '</span>' + (m.brand ? '<span class="bco-bit" aria-hidden="true">bit<i>.</i></span>' : svg(m.icon || 'card', 'ic') + '<span class="t">' + esc(m.label) + '</span>') + '</label>';
    }).join('');
  }
  function rowsHTML(c) {
    var st = shipText(c), disc = Number(c.totals.total_discount || 0);
    return '<div class="bk-r"><dt>סכום ביניים</dt><dd data-v="sub">' + moneyH(c.totals.total_items) + '</dd></div>' +
      (c.needs_shipping ? '<div class="bk-r"><dt>משלוח</dt><dd data-v="ship">' + (st ? esc(st) : moneyH(c.totals.total_shipping)) + '</dd></div>' : '') +
      (disc > 0 ? '<div class="bk-r is-disc"><dt>הנחה (קופון)</dt><dd data-v="disc">' + moneyH(disc) + '<span class="m">-</span></dd></div>' : '');
  }
  function codesHTML(c) {
    return (c.coupons || []).map(function (k) {
      return '<span class="bco-code"><span>' + esc(plain(k.code)) + ' הופעל</span><button type="button" data-act="rmcoupon" data-code="' + esc(k.code) + '" aria-label="הסרת הקופון ' + esc(plain(k.code)) + '">' + svg('x') + '</button></span>';
    }).join('');
  }
  function buildHTML(c) {
    var H = function (ic, t) { return '<h2 class="bco-h">' + svg(ic) + '<span>' + t + '</span></h2>'; };
    return '<form class="bk-grid bco-grid" id="bco-form" novalidate aria-label="פרטי ההזמנה"><div class="bk-main">' +
      '<section class="bco-card" aria-labelledby="bco-t-items"><h2 class="bco-ih" id="bco-t-items">' + svg('cart') + '<span>סיכום ההזמנה</span> <span class="n" data-v="count"></span></h2><ul class="bco-list bk-list" role="list"></ul></section>' +
      '<section class="bco-card">' + H('user', 'פרטי לקוח') + '<div class="bco-row bco-cust">' +
        field('name', { label: 'שם מלא', req: true, icon: 'user', ac: 'name', max: 60 }) + field('phone', { label: 'טלפון נייד', req: true, icon: 'phone', type: 'tel', mode: 'tel', ac: 'tel', max: 20 }) +
        field('email', { label: 'דוא״ל', req: true, icon: 'mail', type: 'email', mode: 'email', ac: 'email', cap: 'off', max: 80 }) + '</div></section>' +
      '<section class="bco-card" data-sec="deliv">' + H('truck', 'אופן קבלת ההזמנה') + '<div data-r="ship"></div></section>' +
      '<section class="bco-card" data-sec="addr">' + H('pin', 'פרטי משלוח') +
        '<div class="bco-row bco-a1">' + field('city', { label: 'עיר', req: true, icon: 'pin', sm: true, ac: 'address-level2', max: 40 }) + field('street', { label: 'רחוב', req: true, icon: 'street', sm: true, ac: 'address-line1', max: 60 }) + '</div>' +
        '<div class="bco-row bco-a2" style="margin-top:10px">' + field('house', { label: 'מספר בית', short: 'מס׳ בית', req: true, icon: 'house', sm: true, max: 10 }) + field('apt', { label: 'מספר דירה', short: 'מס׳ דירה', icon: 'building', sm: true, max: 10 }) +
        field('zip', { label: 'מיקוד', icon: 'mail', sm: true, mode: 'numeric', ac: 'postal-code', max: 7 }) + '</div></section>' +
      '<section class="bco-card" data-sec="pay">' + H('card', 'אמצעי תשלום') + '<div class="bco-pays" role="radiogroup" aria-label="אמצעי תשלום" data-r="pay"></div><p class="bco-soon" data-r="soon" hidden></p><span class="bco-err" id="bco-e-pay"></span></section>' +
      '<section class="bco-card bco-line"><h2 class="bco-h">' + svg('note') + '<span>הערות להזמנה <small>(אופציונלי)</small></span></h2>' + field('note', { label: 'למשל: הערות למשלוח, תיאום איסוף וכדומה...', ac: 'off', max: 300 }) + '</section>' +
      '</div><div class="bk-side">' +
      '<section class="bco-card bco-line bco-cp"><h2 class="bco-h">' + svg('tag') + '<span>יש לך קופון הנחה?</span></h2>' +
        '<div class="bco-f"><input id="bco-coupon" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="bco-cmsg" value=""><label class="bco-ph" for="bco-coupon">הזיני קוד קופון</label></div>' +
        '<button type="button" class="bco-apply" data-act="coupon"><span>מימוש קופון</span>' + svg('arrow') + '</button><div class="bco-applied" data-r="codes"></div><span class="bco-cmsg" id="bco-cmsg" role="status" data-r="cmsg"></span></section>' +
      '<section class="bk-sum" aria-label="סיכום תשלום"><dl class="bk-rows" data-r="rows"></dl><div class="bk-total"><span class="l">סה״כ לתשלום</span><strong class="v" data-v="total"></strong></div></section>' +
      '<button type="submit" class="bk-cta bco-pay" data-act="pay">' + svg('cart') + '<span>לתשלום</span></button><p class="bco-paynote" data-r="paynote" hidden></p></div>' +
      '<div class="bk-trust bco-trust"><div class="bk-tr">' + svg('shield') + '<span>תשלום<br>מאובטח</span></div><div class="bk-tr">' + svg('headset') + '<span>שירות<br>אישי ומקצועי</span></div><div class="bk-tr">' + svg('fast') + '<span>משלוח /<br>איסוף עצמי</span></div></div></form>';
  }
  function emptyHTML() {
    return '<div class="bk-empty"><span class="bk-eic" aria-hidden="true">' + svg('bag') + '</span><h2>העגלה שלך ריקה</h2><p>אין עדיין מוצרים להזמנה. אפשר לעבור לקטלוג ולבחור משהו כיפי ללמידה.</p><a class="bk-cta" href="' + CATALOG + '"><span>לקטלוג המוצרים</span>' + svg('arrow') + '</a></div>';
  }
  function waHref(c) {
    var f = S.form, items = c.items.map(function (i) { return plain(i.name) + ' ×' + i.quantity; }).join(', ');
    var msg = 'שלום ברכה, אשמח להשלים הזמנה: ' + items + '. סה״כ ' + money(c.totals.total_price) + '.' + (f.name.trim() ? ' שם: ' + f.name.trim() + '.' : '') + (f.phone.trim() ? ' טלפון: ' + f.phone.trim() + '.' : '');
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
  }

  /* ---------- render / patch ---------- */
  function apply(c) {
    S.cart = c;
    if (c.totals) { CUR.sym = c.totals.currency_symbol || CUR.sym; if (c.totals.currency_minor_unit != null) CUR.minor = c.totals.currency_minor_unit; }
    var first = c.errors ? c.errors[0] : null;
    if (first) showAlert(plain(first.message)); else if (!S.keepAlert) hideAlert();
    S.keepAlert = false;
    if (!c.items.length) { S.built = false; body.innerHTML = emptyHTML(); body.setAttribute('aria-busy', 'false'); return; }
    if (!S.built) {
      loadForm(); prefill(c);
      body.innerHTML = buildHTML(c); S.built = true; S.sigItems = ''; S.sigShip = ''; S.sigPay = '';
    }
    patchAll(c); body.setAttribute('aria-busy', 'false');
  }
  /* the name, phone and e-mail WooCommerce already knows (a logged-in customer) */
  function prefill(c) {
    var b = c.billing_address || {};
    if (!S.form.name) S.form.name = ((b.first_name || '') + ' ' + (b.last_name || '')).trim();
    if (!S.form.phone) S.form.phone = b.phone || '';
    if (!S.form.email) S.form.email = b.email || '';
  }
  function patchItems(c) {
    c.items.forEach(function (it) {
      var row = $('[data-key="' + it.key + '"]'); if (!row) return;
      var inp = $('.bk-qin', row); if (inp) { if (document.activeElement !== inp) inp.value = it.quantity; }
      var dec = $('[data-act="dec"]', row);
      if (dec) dec.setAttribute('aria-disabled', it.quantity <= ((it.quantity_limits || {}).minimum || 1) ? 'true' : 'false');
      $('[data-v="line"]', row).innerHTML = moneyH(it.totals.line_total);
      var u = $('[data-v="unit"]', row); u.hidden = it.quantity <= 1; u.textContent = it.quantity > 1 ? money(unit(it)) + ' ליחידה' : '';
    });
  }
  function patchAll(c) {
    var si = c.items.map(function (i) { return i.key; }).join('|');
    if (si !== S.sigItems) { $('.bco-list').innerHTML = c.items.map(rowHTML).join(''); S.sigItems = si; } else patchItems(c);
    $('[data-v="count"]').textContent = countText(c);
    var needs = !!c.needs_shipping;
    $('[data-sec="deliv"]').hidden = !needs;
    var ss = needs ? rates(c).map(function (r) { return r.rate_id; }).join(',') : '-';
    if (ss !== S.sigShip) { $('[data-r="ship"]').innerHTML = needs ? shipHTML(c) : ''; S.sigShip = ss; }
    var cur = chosen(c);
    $$('.bk-opt').forEach(function (o) { var inp = $('input', o), on = cur ? inp.value === cur.rate_id : false; o.classList.toggle('is-on', on); inp.checked = on; });
    $('[data-sec="addr"]').hidden = !needsAddr(c);
    var ps = payState(c), sp = ps.ids.join(',') + '#' + (ps.off ? 'off' : '') + (ps.demo ? 'demo' : '') + '#' + ps.sel;
    $('[data-sec="pay"]').hidden = !c.needs_payment;
    if (sp !== S.sigPay) { $('[data-r="pay"]').innerHTML = payHTML(ps); S.sigPay = sp; saveForm(); }
    var soon = $('[data-r="soon"]');
    soon.hidden = !ps.off; if (ps.off) soon.textContent = 'אמצעי התשלום יופעלו בקרוב.';
    $('[data-r="rows"]').innerHTML = rowsHTML(c);
    $('[data-v="total"]').innerHTML = moneyH(c.totals.total_price);
    $('[data-r="codes"]').innerHTML = codesHTML(c);
    var pay = $('.bco-pay'), blocked = c.needs_payment ? ps.off : false;
    if (!S.submitting) pay.disabled = blocked;
    var note = $('[data-r="paynote"]'); note.hidden = !blocked;
    if (blocked) note.innerHTML = 'התשלום המקוון עדיין לא פעיל באתר. <a href="' + waHref(c) + '" target="_blank" rel="noopener">שלחו לנו את ההזמנה בוואטסאפ</a> ונסגור אותה יחד.';
  }

  /* ---------- cart actions (same as the cart page) ---------- */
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
    var u = unit(it); it.quantity = q; it.totals.line_total = String(Math.round(u * q)); recalc(S.cart); patchAll(S.cart);
    if (inp) inp.value = q;
    queueQty(key, q); announce(plain(it.name) + ': כמות ' + q + ', סה״כ לתשלום ' + money(S.cart.totals.total_price));
  }
  function removeItem(key) {
    var it = find(key); if (!it) return;
    var c = S.cart, idx = c.items.indexOf(it);
    clearTimeout(S.t[key]); delete S.t[key];
    S.undo = { id: it.id, quantity: it.quantity, name: plain(it.name) };
    c.items.splice(idx, 1); recalc(c);
    var row = $('[data-key="' + key + '"]');
    var after = function () {
      if (!c.items.length) { S.built = false; body.innerHTML = emptyHTML(); var h = $('.bk-title'); if (h) h.focus({ preventScroll: true }); return; }
      patchAll(c);
      var rows = $$('.bk-row'), nxt = rows[Math.min(idx, rows.length - 1)], b = nxt ? $('[data-act="del"]', nxt) : null;
      if (b) b.focus({ preventScroll: true });
    };
    var canAnim = false; if (row) { if (!REDUCE) { if (row.animate) canAnim = true; } }
    if (canAnim) {
      row.style.overflow = 'hidden';
      var a = row.animate([{ height: row.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 200, easing: 'ease-out', fill: 'forwards' });
      a.onfinish = after; a.oncancel = after;
    } else after();
    announce('המוצר ' + S.undo.name + ' הוסר מההזמנה'); showToast('המוצר הוסר מההזמנה', 'ביטול', 'undo');
    run(function () { return req('cart/remove-item', 'POST', { key: key }); });
  }
  function undo() {
    var u = S.undo; if (!u) return;
    S.undo = null; hideToast();
    run(function () { return req('cart/add-item', 'POST', { id: u.id, quantity: u.quantity }); }).then(function () { announce(u.name + ' חזר להזמנה'); });
  }
  function pickRate(id) {
    var c = S.cart, p = pkg(c); if (!p) return;
    rates(c).forEach(function (r) { r.selected = r.rate_id === id; }); recalc(c); patchAll(c);
    run(function () { return req('cart/select-shipping-rate', 'POST', { package_id: p.package_id || 0, rate_id: id }); }).then(function () { if (S.cart) announce('סה״כ לתשלום ' + money(S.cart.totals.total_price)); });
  }
  function pickPay(id) {
    S.pay = id; saveForm();
    $$('.bco-pm').forEach(function (o) { var inp = $('input', o); o.classList.toggle('is-on', inp.value === id); inp.checked = inp.value === id; });
    S.sigPay = ''; var e = $('#bco-e-pay'); if (e) e.textContent = '';
  }
  function showToast(msg, label, act) {
    clearTimeout(S.toastT); toast.innerHTML = '<span>' + esc(msg) + '</span><button type="button" data-act="' + act + '">' + esc(label) + '</button>'; toast.hidden = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { toast.classList.add('on'); }); });
    S.toastT = setTimeout(hideToast, 7000);
  }
  function hideToast() { clearTimeout(S.toastT); toast.classList.remove('on'); setTimeout(function () { if (!toast.classList.contains('on')) toast.hidden = true; }, 240); }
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

  /* ---------- coupon ---------- */
  function cmsg(text, ok) { var e = $('#bco-cmsg'); if (!e) return; e.textContent = text; e.className = 'bco-cmsg' + (ok ? ' ok' : ''); }
  function couponError(e) {
    var m = (e.message || '').toLowerCase();
    if (m.indexOf('does not exist') > -1) return 'קוד הקופון לא נמצא.';
    if (m.indexOf('valid email') > -1) return 'כדי להשתמש בקופון הזה צריך קודם להזין כתובת דוא״ל תקינה בפרטי הלקוח.';
    if (m.indexOf('already') > -1) return 'הקופון כבר הופעל.';
    if (m.indexOf('expired') > -1) return 'תוקף הקופון פג.';
    if (m.indexOf('usage limit') > -1) return 'הקופון מוצה ואי אפשר להשתמש בו שוב.';
    if (m.indexOf('minimum') > -1) return 'הקופון דורש סכום הזמנה גבוה יותר.';
    return 'הקופון לא תקף להזמנה הזו.';
  }
  function applyCoupon() {
    var inp = $('#bco-coupon'), btn = $('.bco-apply'), code = inp.value.trim();
    if (!code) { cmsg('נא להזין קוד קופון.', false); inp.focus(); return; }
    cmsg('', false); btn.disabled = true;
    run(function () {
      /* coupons limited to certain e-mail addresses need the customer e-mail in the cart first */
      var mail = S.form.email.trim(), pre = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail) ? req('cart/update-customer', 'POST', { billing_address: { email: mail } }).catch(function () { return null; }) : Promise.resolve(null);
      return pre.then(function () { return req('cart/apply-coupon', 'POST', { code: code }); });
    }, function (e) { cmsg(couponError(e), false); return null; }).then(function (c) {
      btn.disabled = false;
      if (c) { inp.value = ''; inp.parentNode.classList.remove('has-v'); cmsg('הקופון הופעל.', true); announce('הקופון הופעל, סה״כ לתשלום ' + money(c.totals.total_price)); }
    });
  }
  function removeCoupon(code) {
    cmsg('', false);
    run(function () { return req('cart/remove-coupon', 'POST', { code: code }); }, function (e) { cmsg('לא הצלחנו להסיר את הקופון.', false); return null; }).then(function (c) { if (c) announce('הקופון הוסר, סה״כ לתשלום ' + money(c.totals.total_price)); });
  }

  /* ---------- validation + the order ---------- */
  var MSG = { name: 'נא להזין שם פרטי ושם משפחה', phone: 'נא להזין מספר טלפון נייד תקין', email: 'נא להזין כתובת דוא״ל תקינה', city: 'נא להזין עיר', street: 'נא להזין רחוב', house: 'נא להזין מספר בית', zip: 'מיקוד לא תקין' };
  function validate(c) {
    var f = S.form, errs = {}, ph = f.phone.replace(/[\s\-().]/g, '');
    if (f.name.trim().split(/\s+/).length < 2) errs.name = f.name.trim() ? MSG.name : 'נא להזין שם מלא';
    if (!/^(\+?972|0)5\d{8}$/.test(ph)) errs.phone = ph ? MSG.phone : 'נא להזין מספר טלפון';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) errs.email = f.email.trim() ? MSG.email : 'נא להזין כתובת דוא״ל';
    if (needsAddr(c)) {
      if (!f.city.trim()) errs.city = MSG.city;
      if (!f.street.trim()) errs.street = MSG.street;
      if (!f.house.trim()) errs.house = MSG.house;
      if (f.zip.trim()) { if (!/^\d{5}(\d{2})?$/.test(f.zip.trim())) errs.zip = MSG.zip; }
    }
    return errs;
  }
  function showErrors(errs) {
    $$('.bco-f[data-f]').forEach(function (box) {
      var id = box.getAttribute('data-f'), m = errs[id] || '', inp = $('input', box), er = $('.bco-err', box);
      box.classList.toggle('bad', !!m); if (inp) { if (m) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); } if (er) er.textContent = m;
    });
    var first = Object.keys(errs).filter(function (k) { return k !== 'pay'; })[0];
    if (first) { var el = $('#bco-' + first); if (el) { scrollTo(el); el.focus({ preventScroll: true }); } }
  }
  /* WooCommerce requires address 1, city and postcode (Israel: postcode too) on every order. The mockup has no postcode requirement and pickup has no address, so the
     missing values are filled with a readable placeholder instead of failing the order: PICKUP_TXT for address and city, ZIP_NONE for a postcode nobody typed. */
  var PICKUP_TXT = 'איסוף עצמי', ZIP_NONE = '0000000';
  function address(c, withEmail) {
    var f = S.form, parts = f.name.trim().split(/\s+/), firstName = parts.shift(), a;
    var home = needsAddr(c);
    a = { first_name: firstName, last_name: parts.join(' '), company: '', address_1: home ? (f.street.trim() + ' ' + f.house.trim()).trim() : PICKUP_TXT, address_2: (home ? (f.apt.trim() ? 'דירה ' + f.apt.trim() : '') : ''),
      city: home ? f.city.trim() : PICKUP_TXT, state: '', postcode: (home ? f.zip.trim() : '') || ZIP_NONE, country: 'IL', phone: f.phone.trim() };
    if (withEmail) a.email = f.email.trim();
    return a;
  }
  var CODES = {
    woocommerce_rest_checkout_payment_method_disabled: 'אמצעי התשלום שנבחר אינו זמין כרגע. אפשר לבחור אמצעי אחר.',
    woocommerce_rest_checkout_missing_payment_method: 'יש לבחור אמצעי תשלום.',
    woocommerce_rest_cart_empty: 'העגלה ריקה.'
  };
  var FIELD_OF = { billing_first_name: 'name', billing_last_name: 'name', shipping_first_name: 'name', shipping_last_name: 'name', billing_phone: 'phone', shipping_phone: 'phone', billing_email: 'email',
    billing_address_1: 'street', shipping_address_1: 'street', billing_city: 'city', shipping_city: 'city', billing_postcode: 'zip', shipping_postcode: 'zip' };
  function orderError(e) {
    var errs = {}, det = (e.data ? e.data.details : null) || {};
    Object.keys(det).forEach(function (k) { var id = FIELD_OF[k]; if (id) errs[id] = MSG[id] || 'ערך לא תקין'; });
    /* the Store API reports address problems per address object: details.billing_address = { code: 'invalid_email' | 'invalid_phone' | ... } */
    ['billing_address', 'shipping_address'].forEach(function (k) {
      var d = det[k]; if (!d) return;
      if (d.code === 'invalid_email') errs.email = MSG.email; else if (d.code === 'invalid_phone') errs.phone = MSG.phone; else if (d.code === 'invalid_postcode') errs.zip = MSG.zip;
    });
    if (Object.keys(errs).length) { showErrors(errs); showAlert('יש לתקן כמה שדות לפני שממשיכים.'); return; }
    var msg = CODES[e.code];
    if (!msg) msg = HEB.test(e.message || '') ? plain(e.message) : 'לא הצלחנו להשלים את ההזמנה. אפשר לנסות שוב או לשלוח לנו אותה בוואטסאפ.';
    showAlert(msg, false, CODES[e.code] ? '' : (e.code || '')); scrollTo(alertBox);
    if (e.code === 'woocommerce_rest_checkout_payment_method_disabled') { load(true); }
  }
  function setSubmitting(on) {
    S.submitting = on; var b = $('.bco-pay'); if (!b) return;
    b.classList.toggle('is-loading', on); b.disabled = on; b.setAttribute('aria-busy', on ? 'true' : 'false');
    $('span', b).textContent = on ? 'מעבדים את ההזמנה...' : 'לתשלום';
  }
  function placeOrder() {
    var c = S.cart; if (!c) return;
    if (S.submitting) return;
    hideAlert();
    var ps = payState(c);
    if (c.needs_payment) {
      if (ps.off) { return; }
      if (!ps.sel) { var pe = $('#bco-e-pay'); if (pe) pe.textContent = 'יש לבחור אמצעי תשלום'; return; }
    }
    var errs = validate(c); showErrors(errs);
    if (Object.keys(errs).length) { announce('יש שדות שצריך להשלים'); return; }
    if (ps.demo) { showAlert('זו תצוגת עיצוב: אמצעי התשלום עדיין לא מחוברים, ולכן אי אפשר להשלים הזמנה.'); return; }
    setSubmitting(true);
    var done = function () { setSubmitting(false); };
    new Promise(function (ok) { flush(); whenIdle(ok); }).then(function () {
      var data = { billing_address: address(c, true), shipping_address: address(c, false), customer_note: S.form.note.trim(), create_account: false, payment_data: [] };
      if (c.needs_payment) data.payment_method = ps.sel;
      return req('checkout', 'POST', data);
    }).then(function (r) {
      var res = r.payment_result || {};
      if (res.payment_status === 'failure' || res.payment_status === 'error') {
        var det = res.payment_details || [], msg = '';
        det.forEach(function (d) { if (d.key === 'errorMessage') msg = plain(d.value); });
        showAlert(HEB.test(msg) ? msg : 'התשלום לא הושלם. אפשר לנסות שוב או לבחור אמצעי תשלום אחר.'); scrollTo(alertBox); done(); return;
      }
      try { sessionStorage.removeItem(KEY); } catch (e) { /* ignore */ }
      var url = res.redirect_url || (location.origin + '/checkout/order-received/' + r.order_id + '/?key=' + encodeURIComponent(r.order_key || ''));
      location.assign(url);
    }, function (e) { orderError(e); done(); });
  }

  /* ---------- events ---------- */
  root.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!b) return;
    var act = b.getAttribute('data-act'), row = b.closest('[data-key]'), key = row ? row.getAttribute('data-key') : '', it = key ? find(key) : null;
    if (act === 'inc') { if (it) setQty(key, it.quantity + step(it)); }
    else if (act === 'dec') { if (it) { if (b.getAttribute('aria-disabled') !== 'true') setQty(key, it.quantity - step(it)); } }
    else if (act === 'del') { if (key) removeItem(key); }
    else if (act === 'undo') undo();
    else if (act === 'retry') { hideAlert(); load(); }
    else if (act === 'coupon') applyCoupon();
    else if (act === 'rmcoupon') removeCoupon(b.getAttribute('data-code'));
  });
  root.addEventListener('submit', function (e) { e.preventDefault(); placeOrder(); });
  root.addEventListener('input', function (e) {
    var t = e.target;
    if (isQin(t)) { t.value = t.value.replace(/\D+/g, ''); return; }
    var box = t.closest ? t.closest('.bco-f') : null;
    if (!box) return;
    box.classList.toggle('has-v', t.value.length > 0);
    var id = box.getAttribute('data-f');
    if (id) {
      S.form[id] = t.value; saveForm();
      if (box.classList.contains('bad')) { box.classList.remove('bad'); t.removeAttribute('aria-invalid'); var er = $('.bco-err', box); if (er) er.textContent = ''; }
    }
  });
  root.addEventListener('change', function (e) {
    var t = e.target;
    if (isQin(t)) {
      var row = t.closest('[data-key]'), key = row.getAttribute('data-key'), it = find(key), q = parseInt(t.value, 10);
      if (!it) return;
      if (!q) { t.value = it.quantity; return; }
      setQty(key, q); t.value = find(key).quantity;
    } else if (t.name === 'bk-ship') pickRate(t.value);
    else if (t.name === 'bco-pay') pickPay(t.value);
    else if (t.closest ? t.closest('.bco-f') : null) { var bx = t.closest('.bco-f'); bx.classList.toggle('has-v', t.value.length > 0); }
  });
  root.addEventListener('keydown', function (e) {
    var t = e.target;
    if (isQin(t)) {
      if (e.key === 'Enter') { e.preventDefault(); t.blur(); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault(); var key = t.closest('[data-key]').getAttribute('data-key'), it = find(key);
        if (it) setQty(key, it.quantity + (e.key === 'ArrowUp' ? 1 : -1));
      }
    } else if (t.id === 'bco-coupon') { if (e.key === 'Enter') { e.preventDefault(); applyCoupon(); } }
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) load(true); });

  /* ---------- start ---------- */
  function load(quiet) {
    return req('cart').then(function (c) { S.keepAlert = quiet ? !alertBox.hidden : false; apply(c); }, function () {
      body.innerHTML = ''; body.setAttribute('aria-busy', 'false'); showAlert('לא הצלחנו לטעון את ההזמנה. בדקו את החיבור ונסו שוב.', true);
    });
  }
  load();
})();
