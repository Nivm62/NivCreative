/* Bracha home page: reviews slider (native scroll-snap + buttons, dots, keyboard), "read more" on long reviews, optional video dialog.
   Written for WordPress (see README): no double ampersand, no less-than sign, no double-slash comments. */
(function () {
  var root = document.getElementById('bhome');
  if (!root) return;
  if (root.getAttribute('data-bh-ready')) return;
  root.setAttribute('data-bh-ready', '1');
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;
  var behavior = reduce ? 'auto' : 'smooth';

  /* ---- reviews slider ---- */
  var track = root.querySelector('.bh-track');
  var slides = [].slice.call(root.querySelectorAll('.bh-slide'));
  var dots = [].slice.call(root.querySelectorAll('.bh-dot'));
  var prev = root.querySelector('.bh-prev');
  var next = root.querySelector('.bh-next');
  var live = root.querySelector('.bh-live');
  var cur = 0;
  var last = slides.length - 1;

  function show(i, announce) {
    cur = Math.max(0, Math.min(last, i));
    dots.forEach(function (d, k) { d.setAttribute('aria-current', k === cur ? 'true' : 'false'); });
    if (prev) prev.disabled = cur === 0;
    if (next) next.disabled = cur === last;
    if (announce) { if (live) live.textContent = 'המלצה ' + (cur + 1) + ' מתוך ' + slides.length; }
  }
  function go(i) {
    var k = Math.max(0, Math.min(last, i));
    show(k, true);
    slides[k].scrollIntoView({ behavior: behavior, inline: 'center', block: 'nearest' });
  }
  if (track) {
    if (slides.length > 0) {
      if (prev) prev.addEventListener('click', function () { go(cur - 1); });
      if (next) next.addEventListener('click', function () { go(cur + 1); });
      dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); }); });
      track.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur + 1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); go(cur - 1); }
      });
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) { if (en.isIntersecting) show(slides.indexOf(en.target), false); });
        }, { root: track, threshold: 0.6 });
        slides.forEach(function (s) { io.observe(s); });
      }
      show(0, false);
    }
  }

  /* ---- "read more" on the long reviews ---- */
  var cards = [].slice.call(root.querySelectorAll('.bh-qcard'));
  function measure() {
    cards.forEach(function (c) {
      var t = c.querySelector('.bh-qtext');
      var b = c.querySelector('.bh-qmore');
      if (!t) return;
      if (!b) return;
      if (c.classList.contains('is-open')) { b.hidden = false; return; }
      b.hidden = !(t.scrollHeight - t.clientHeight > 2);
    });
  }
  cards.forEach(function (c) {
    var t = c.querySelector('.bh-qtext');
    var b = c.querySelector('.bh-qmore');
    if (!b) return;
    b.addEventListener('click', function () {
      var open = !c.classList.contains('is-open');
      c.classList.toggle('is-open', open);
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.textContent = open ? 'הציגו פחות' : 'קראו עוד';
      if (!open) { if (t) t.scrollTop = 0; }
    });
  });
  measure();
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  if (document.fonts) { if (document.fonts.ready) document.fonts.ready.then(measure); }

  /* ---- video button: opens a dialog when the build gives it a video URL (YouTube or a video file); otherwise it scrolls to the introduction ---- */
  var vbtn = root.querySelector('[data-bh-video]');
  function youtubeId(u) {
    var m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/.exec(u);
    return m ? m[1] : '';
  }
  function openVideo(src) {
    if (!window.HTMLDialogElement) { window.open(src, '_blank', 'noopener'); return; }
    var dlg = document.createElement('dialog');
    dlg.className = 'bh-video';
    dlg.setAttribute('aria-label', 'סרטון קצר');
    var box = document.createElement('div');
    box.className = 'bh-video-box';
    var yt = youtubeId(src);
    if (yt) {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + yt + '?autoplay=1\x26rel=0';
      f.title = 'סרטון קצר';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.setAttribute('allowfullscreen', '');
      box.appendChild(f);
    } else {
      var v = document.createElement('video');
      v.src = src;
      v.controls = true;
      v.autoplay = true;
      v.setAttribute('playsinline', '');
      box.appendChild(v);
    }
    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'bh-video-x';
    x.setAttribute('aria-label', 'סגירת הסרטון');
    x.textContent = '×';
    x.addEventListener('click', function () { dlg.close(); });
    dlg.appendChild(x);
    dlg.appendChild(box);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { dlg.remove(); if (vbtn) vbtn.focus(); });
    root.appendChild(dlg);
    dlg.showModal();
  }
  if (vbtn) {
    vbtn.addEventListener('click', function () {
      var src = vbtn.getAttribute('data-bh-video');
      if (src) { openVideo(src); return; }
      var a = document.getElementById('about');
      if (a) a.scrollIntoView({ behavior: behavior, block: 'start' });
    });
  }

  /* ---- products slider: the cards are built from the WooCommerce Store API (public, read-only); the slider is native scroll-snap with arrows, page dots and the keyboard.
     Pages = what is visible at once (1 card on a phone, 2, 3), so there are 7, 4 or 3 dots for 7 products. Loaded when the section is near the screen. ---- */
  var ps = root.querySelector('.bh-ps');
  if (ps) {
    var ptrack = ps.querySelector('.bh-ps-track');
    var pdots = root.querySelector('.bh-ps-dots');
    var pprev = ps.querySelector('.bh-ps-prev');
    var pnext = ps.querySelector('.bh-ps-next');
    var plive = root.querySelector('.bh-ps-live');
    var PORDER = ['alphabet-poster', 'letter-stories', 'small-letter-cards', 'vowels-kit', 'alphabet-puzzle', 'memory-cards', 'letter-wheels'];
    var SVGNS = 'http://www.w3.org/2000/svg';
    var pstarted = false, pticking = false, ppages = 0, pnow = 0;
    var pmk = function (tag, cls, text) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text) e.textContent = text;
      return e;
    };
    var pico = function (id, cls) {
      var s = document.createElementNS(SVGNS, 'svg');
      s.setAttribute('class', cls);
      s.setAttribute('aria-hidden', 'true');
      var u = document.createElementNS(SVGNS, 'use');
      u.setAttribute('href', '#bh-i-' + id);
      s.appendChild(u);
      return s;
    };
    var pplain = function (html) {
      return (new DOMParser().parseFromString(html || '', 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim();
    };
    var pmoney = function (p) {
      var minor = Number(p.prices.currency_minor_unit) || 0;
      var n = Number(p.prices.price) / Math.pow(10, minor);
      return n.toLocaleString('he-IL', { maximumFractionDigits: 2 }) + ' ₪';
    };
    var pcard = function (p, i) {
      var name = pplain(p.name);
      var out = p.is_in_stock === false;
      var c = pmk('article', 'bh-pc' + (out ? ' is-out' : ''));
      var t = pmk('h3', 'bh-pc-t');
      var a = pmk('a', 'bh-pc-tl', name);
      a.href = p.permalink;
      t.appendChild(a);
      c.appendChild(t);
      var im = p.images ? p.images[0] : null;
      if (im) {
        var box = pmk('div', 'bh-pc-img');
        var img = document.createElement('img');
        img.src = im.src;
        if (im.srcset) { img.srcset = im.srcset; img.sizes = '(min-width: 1000px) 340px, (min-width: 640px) 44vw, 76vw'; }
        img.alt = '';
        img.width = 400;
        img.height = 300;
        img.decoding = 'async';
        if (i > 2) img.loading = 'lazy';
        var tall = function () { if (img.naturalHeight > 0) { if (img.naturalWidth / img.naturalHeight > 0) { if (img.naturalWidth / img.naturalHeight - 1.15 > 0) return; box.classList.add('is-tall'); } } };
        img.addEventListener('load', tall);
        if (img.complete) tall();
        box.appendChild(img);
        c.appendChild(box);
      }
      var parts = pplain(p.short_description).split('|').map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 0; });
      var d = pmk('p', 'bh-pc-d');
      parts.forEach(function (x) { d.appendChild(pmk('span', 'bh-pc-dl', x)); });
      c.appendChild(d);
      var pr = pmk('p', 'bh-pc-p');
      pr.appendChild(pmk('span', 'l', out ? 'אזל מהמלאי' : 'מחיר השקה'));
      var s = pmk('strong');
      var bdi = pmk('bdi', '', pmoney(p));
      bdi.dir = 'rtl';
      s.appendChild(bdi);
      if (!out) pr.appendChild(s);
      if (!out) { pr.appendChild(pico('spark2', 'bh-pk bh-pk-r')); pr.appendChild(pico('spark2', 'bh-pk bh-pk-l')); }
      c.appendChild(pr);
      return c;
    };
    var pmetrics = function () {
      var first = ptrack.querySelector('.bh-pc');
      if (!first) return null;
      var gap = parseFloat(getComputedStyle(ptrack).columnGap) || 0;
      var step = first.getBoundingClientRect().width + gap;
      var per = Math.max(1, Math.floor((ptrack.clientWidth + gap) / step + 0.02));
      var max = Math.max(0, ptrack.scrollWidth - ptrack.clientWidth);
      var pageStep = per * step;
      return { max: max, pageStep: pageStep, pages: max > 3 ? Math.ceil(max / pageStep - 0.02) + 1 : 1 };
    };
    var pcurrent = function (m) {
      var pos = Math.abs(ptrack.scrollLeft);
      if (pos > m.max - 3) return m.pages - 1;
      return Math.min(m.pages - 1, Math.round(pos / m.pageStep));
    };
    var pshow = function (k, announce) {
      pnow = k;
      [].forEach.call(pdots.children, function (d, j) { d.setAttribute('aria-current', j === k ? 'true' : 'false'); });
      if (pprev) pprev.disabled = k === 0;
      if (pnext) pnext.disabled = k === ppages - 1;
      if (announce) { if (plive) plive.textContent = 'עמוד ' + (k + 1) + ' מתוך ' + ppages; }
    };
    var pgo = function (i) {
      var m = pmetrics();
      if (!m) return;
      var k = Math.max(0, Math.min(m.pages - 1, i));
      ptrack.scrollTo({ left: -Math.min(m.max, k * m.pageStep), behavior: behavior });
      pshow(k, true);
    };
    var pdotsFor = function (n) {
      pdots.textContent = '';
      ppages = n;
      for (var i = 0; i !== n; i++) {
        var b = pmk('button', 'bh-dot');
        b.type = 'button';
        b.setAttribute('aria-label', 'עמוד ' + (i + 1) + ' מתוך ' + n);
        b.setAttribute('aria-current', 'false');
        b.addEventListener('click', (function (k) { return function () { pgo(k); }; })(i));
        pdots.appendChild(b);
      }
      pdots.hidden = n === 1;
    };
    var psync = function () {
      var m = pmetrics();
      if (!m) return;
      if (m.pages !== ppages) pdotsFor(m.pages);
      pshow(pcurrent(m), false);
    };
    var pqueue = function () {
      if (pticking) return;
      pticking = true;
      requestAnimationFrame(function () { pticking = false; psync(); });
    };
    var prender = function (list) {
      var items = list.map(function (p, i) { var k = PORDER.indexOf(p.slug); return { p: p, k: (k === -1 ? 100 : k) * 1000 + i }; });
      items.sort(function (x, y) { return x.k - y.k; });
      ptrack.textContent = '';
      items.forEach(function (it, i) { ptrack.appendChild(pcard(it.p, i)); });
      ptrack.setAttribute('aria-busy', 'false');
      ptrack.scrollLeft = 0;
      psync();
    };
    var pfail = function () {
      ptrack.textContent = '';
      ptrack.setAttribute('aria-busy', 'false');
      var n = pmk('p', 'bh-ps-note');
      n.appendChild(document.createTextNode('לא הצלחנו לטעון את המוצרים כאן. '));
      var a = pmk('a', '', 'לכל המוצרים');
      a.href = '/shop/';
      n.appendChild(a);
      ptrack.appendChild(n);
      pdots.hidden = true;
    };
    var pstart = function () {
      if (pstarted) return;
      pstarted = true;
      fetch('/wp-json/wc/store/v1/products?per_page=100', { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
        .then(function (list) { if (list.length > 0) prender(list); else pfail(); })
        .catch(pfail);
    };
    if (pprev) pprev.addEventListener('click', function () { pgo(pnow - 1); });
    if (pnext) pnext.addEventListener('click', function () { pgo(pnow + 1); });
    ptrack.addEventListener('scroll', pqueue, { passive: true });
    window.addEventListener('resize', pqueue);
    ptrack.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); pgo(pnow + 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); pgo(pnow - 1); }
    });
    if ('IntersectionObserver' in window) {
      var pio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { pio.disconnect(); pstart(); } });
      }, { rootMargin: '700px 0px' });
      pio.observe(ps);
    } else { pstart(); }
  }
})();
