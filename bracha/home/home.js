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
})();
