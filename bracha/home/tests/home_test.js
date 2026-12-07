// Layout + behaviour test of the home page.
//   HOME_URL=https://bracha.unitor.co.il/ NODE_PATH=$(npm root -g) node tests/home_test.js        (default: the --preview page)
// Optional: HEEBO_DIR (local fonts when Google Fonts is blocked), AXE_JS=<path to axe-core/axe.min.js> for the accessibility scan.
const { chromium } = require('playwright'); const fs = require('fs'); const L = require('./home_lib.js');
const BASE = process.env.HOME_URL || 'https://bracha.unitor.co.il/bp-home-preview/', PW = process.env.HOME_PW || 'bp-home-2026';
const ok = (name, cond, extra) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined && extra !== '' ? '  ' + extra : '')); if (!cond) process.exitCode = 1; };
const WIDTHS = [320, 360, 375, 390, 412, 480, 600, 768, 900, 1024, 1280, 1440, 1920];
async function open(b, w, opts) {
  const ctx = await b.newContext(Object.assign({ viewport: { width: w, height: w < 700 ? 844 : 900 }, deviceScaleFactor: 1, locale: 'he-IL' }, opts || {})); await L.setup(ctx);
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) p.errs.push(m.text().slice(0, 160)); });
  await L.login(p, BASE, PW); await p.waitForLoadState('networkidle'); await p.waitForSelector('#bhome');
  await p.evaluate(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } window.scrollTo(0, 0); });
  await p.waitForTimeout(300); return [ctx, p];
}
(async () => {
  const b = await chromium.launch();

  // ---- 1. every width: no horizontal scroll, nothing clipped or overlapping, images loaded, no console errors
  for (const w of WIDTHS) {
    const [ctx, p] = await open(b, w);
    const m = await p.evaluate(() => {
      const R = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top + scrollY, b: r.bottom + scrollY, w: r.width, h: r.height }; };
      const hit = (a, c) => a && c && a.l < c.r - 1 && a.r > c.l + 1 && a.t < c.b - 1 && a.b > c.t + 1;
      const woman = R('.bh-woman'), col = R('.bh-hero-text'), doodle = R('.bh-doodle');
      // the visible part of her starts a bit inside her image (transparent margin left of the shoulder): allow 7% of her width
      const womanBody = woman && { l: woman.l + woman.w * 0.07, r: woman.r, t: woman.t, b: woman.b };
      const T = s => { const e = document.querySelector(s); if (!e) return null; const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top + scrollY, b: r.bottom + scrollY }; };
      const lines = ['.bh-h1', '.bh-role', '.bh-tag', '.bh-sub'].map(s => [s, T(s)]).concat(['.bh-cta .bh-btn-p', '.bh-cta .bh-btn-g'].map(s => [s, R(s)]));
      const clip = [...document.querySelectorAll('.bh-ttx,.bh-card h3,.bh-card p,.bh-btn,.bh-wa,.bh-final-txt h2,.bh-by')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className + ':' + e.textContent.trim().slice(0, 20));
      const imgs = [...document.querySelectorAll('#bhome img:not(.emoji)')].filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src.split('/').pop());
      const secs = ['.bh-hero', '.bh-trust', '.bh-about', '.bh-prog', '.bh-rev', '.bh-final'].map(s => R(s).t);
      const tiles = [...document.querySelectorAll('.bh-trust li')].map(e => e.getBoundingClientRect().width);
      const cards = [...document.querySelectorAll('.bh-card')].map(e => Math.round(e.getBoundingClientRect().height));
      return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, h1: document.querySelectorAll('h1').length, rtl: getComputedStyle(document.getElementById('bhome')).direction,
        overlapWoman: lines.filter(([s, r]) => hit(r, womanBody)).map(([s]) => s), doodleHit: lines.filter(([s, r]) => hit(r, doodle)).map(([s]) => s), colRight: col && col.r, womanLeft: woman && woman.l,
        clip, imgs, ordered: secs.every((t, i) => i === 0 || t >= secs[i - 1]), minTile: Math.min(...tiles), cards, heroH: R('.bh-hero').h, trust: R('.bh-trust'), woman };
    });
    ok(w + 'px: no horizontal scroll', m.sw <= m.cw, 'sw=' + m.sw + ' cw=' + m.cw);
    ok(w + 'px: one h1, RTL, sections in order', m.h1 === 1 && m.rtl === 'rtl' && m.ordered);
    ok(w + 'px: hero text does not run into the portrait', m.overlapWoman.length === 0, m.overlapWoman.join(',') + ' colRight=' + Math.round(m.colRight) + ' womanLeft=' + Math.round(m.womanLeft));
    ok(w + 'px: heart doodle does not sit on text', m.doodleHit.length === 0, m.doodleHit.join(','));
    ok(w + 'px: no clipped text', m.clip.length === 0, m.clip.join(' | '));
    ok(w + 'px: images loaded, no console errors', m.imgs.length === 0 && p.errs.length === 0, m.imgs.join(',') + ' ' + p.errs.join(' | '));
    await ctx.close();
  }

  // ---- 2. behaviour at 390px
  let [ctx, p] = await open(b, 390, { deviceScaleFactor: 2 });
  const txt = s => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, s);
  const cur = () => p.$$eval('.bh-rev .bh-dot', d => d.findIndex(x => x.getAttribute('aria-current') === 'true'));
  const settle = () => p.waitForTimeout(900);
  const nSlides = await p.$$eval('.bh-slide', s => s.length);
  ok('5 real testimonials, same number of dots', nSlides === 5 && (await p.$$('.bh-rev .bh-dot')).length === 5);
  ok('first slide current, previous disabled', (await cur()) === 0 && await p.$eval('.bh-prev', e => e.disabled) && !(await p.$eval('.bh-next', e => e.disabled)));
  const visibleSlide = () => p.evaluate(() => { const t = document.querySelector('.bh-track').getBoundingClientRect(); const c = t.left + t.width / 2; let best = -1, d = 1e9; [...document.querySelectorAll('.bh-slide')].forEach((s, i) => { const r = s.getBoundingClientRect(); const dd = Math.abs((r.left + r.width / 2) - c); if (dd < d) { d = dd; best = i; } }); return best; });
  await p.click('.bh-next'); await settle(); ok('next (the left arrow) shows slide 2', (await cur()) === 1 && (await visibleSlide()) === 1, 'cur=' + (await cur()) + ' visible=' + (await visibleSlide()));
  await p.click('.bh-rev .bh-dot:nth-child(4)'); await settle(); ok('dot 4 shows slide 4', (await cur()) === 3 && (await visibleSlide()) === 3);
  await p.click('.bh-prev'); await settle(); ok('previous shows slide 3', (await cur()) === 2 && (await visibleSlide()) === 2);
  await p.focus('.bh-track'); await p.keyboard.press('ArrowLeft'); await settle(); ok('ArrowLeft = next (RTL)', (await cur()) === 3);
  await p.keyboard.press('ArrowRight'); await settle(); ok('ArrowRight = previous (RTL)', (await cur()) === 2);
  await p.click('.bh-rev .bh-dot:nth-child(5)'); await settle(); ok('last slide: next disabled', await p.$eval('.bh-next', e => e.disabled));
  await p.click('.bh-rev .bh-dot:nth-child(1)'); await settle();
  const said = await txt('.bh-live'); ok('screen-reader status announces the slide', /^המלצה \d מתוך 5$/.test(said), said);
  // touch swipe: scroll the track by its width (the way a swipe does)
  await p.evaluate(() => { const t = document.querySelector('.bh-track'); t.scrollBy({ left: -t.clientWidth, behavior: 'auto' }); }); await settle();
  ok('swipe (native scroll-snap) updates the dots', (await cur()) === 1, 'cur=' + (await cur()));
  await p.click('.bh-rev .bh-dot:nth-child(1)'); await settle();
  // read more on the long review
  const more = await p.$$eval('.bh-qmore', b => b.map(x => !x.hidden));
  ok('"read more" only where the text is cut (long reviews)', more[0] === true && more[1] === false, JSON.stringify(more));
  const h0 = await p.$eval('.bh-qcard', e => e.getBoundingClientRect().height);
  await p.click('.bh-slide:nth-child(1) .bh-qmore'); await p.waitForTimeout(200);
  const h1 = await p.$eval('.bh-qcard', e => e.getBoundingClientRect().height); const exp = await p.$eval('.bh-slide:nth-child(1) .bh-qmore', e => e.getAttribute('aria-expanded') + '|' + e.textContent);
  ok('"read more" opens the whole review (card grows, aria-expanded)', h1 > h0 + 40 && exp === 'true|הציגו פחות', h0 + ' -> ' + h1 + ' ' + exp);
  await p.click('.bh-slide:nth-child(1) .bh-qmore'); await p.waitForTimeout(200);
  ok('and closes again', Math.abs((await p.$eval('.bh-qcard', e => e.getBoundingClientRect().height)) - h0) < 2);
  // about: details
  ok('about "read more" is closed at first', !(await p.$eval('.bh-more', e => e.open)));
  await p.click('.bh-more summary'); await p.waitForTimeout(150);
  ok('about "read more" opens the long text and the label flips', (await p.$eval('.bh-more', e => e.open)) && await p.isVisible('.bh-more-body') && await p.isVisible('.bh-t-less') && !(await p.isVisible('.bh-t-more')));
  await p.click('.bh-more summary'); await p.waitForTimeout(100);
  // anchors: header menu items and the hero button land on their section, just under the fixed header
  const under = async id => p.evaluate(id => { const e = document.getElementById(id), r = e.getBoundingClientRect(), h = document.querySelector('.bracha-golden-header').getBoundingClientRect(); const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 2; return { top: end ? Math.round(h.bottom) + 2 : Math.round(r.top), hb: Math.round(h.bottom), atPageEnd: end }; }, id);   /* the last sections cannot reach the top: the page ends first */
  await p.click('.bh-hero .bh-btn-p'); await p.waitForTimeout(1200); let u = await under('services'); ok('hero button scrolls to the programs, below the header', u.top >= u.hb - 20 && u.top <= u.hb + 40, JSON.stringify(u));
  const live = new URL(BASE).pathname === '/';
  const navHrefs = await p.$$eval('.gh-menu a', a => a.map(x => x.getAttribute('href')).filter(h => /^\/#/.test(h)));
  ok('header menu links are /#top /#about /#services /#reviews /#contact', JSON.stringify(navHrefs) === JSON.stringify(['/#top', '/#about', '/#services', '/#reviews', '/#contact']), navHrefs.join(' '));
  ok('every menu anchor exists on the page', await p.evaluate(() => ['top', 'about', 'services', 'reviews', 'contact'].every(id => document.getElementById(id))));
  for (const [href, id] of [['/#about', 'about'], ['/#reviews', 'reviews'], ['/#contact', 'contact']]) {
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300);
    if (live) { await p.click('.gh-burger'); await p.waitForTimeout(250); await p.click('.gh-menu a[href$="' + href.slice(1) + '"]'); } else await p.evaluate(h => { location.hash = h; }, '#' + id);
    await p.waitForTimeout(1300);
    u = await under(id); ok((live ? 'menu ' : 'hash ') + href + ' scrolls to #' + id + ' below the header', u.top >= u.hb - 20 && u.top <= u.hb + 60, JSON.stringify(u));
  }
  // links
  const links = await p.$$eval('.bh-card, .bh-wa, .bh-btn-p', a => a.map(x => x.getAttribute('href')));
  ok('programs: three WhatsApp chats with a message + the shop', links.filter(h => /^https:\/\/wa\.me\/972535264180\?text=/.test(h || '')).length === 4 && links.includes('/shop/'), links.map(h => (h || '').slice(0, 30)).join(' , '));
  ok('WhatsApp message is readable Hebrew', decodeURIComponent(links.find(h => /wa\.me/.test(h)).split('text=')[1]).includes('שלום ברכה'));
  // video button: no URL yet -> it scrolls to the introduction; with a URL the dialog opens and closes
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300);
  await p.click('[data-bh-video]'); await p.waitForTimeout(1200); u = await under('about'); ok('video button without a video scrolls to the introduction', u.top >= u.hb - 20 && u.top <= u.hb + 60 && (await p.$$('dialog')).length === 0, JSON.stringify(u));
  await p.evaluate(() => { document.querySelector('[data-bh-video]').setAttribute('data-bh-video', 'https://youtu.be/dQw4w9WgXcQ'); window.scrollTo(0, 0); }); await p.waitForTimeout(200);
  await p.click('[data-bh-video]'); await p.waitForTimeout(400);
  ok('with a YouTube URL a dialog with the player opens', (await p.$$('dialog[open] iframe[src^="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1"]')).length === 1);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); ok('Escape closes it and removes the player', (await p.$$('dialog')).length === 0 && (await p.evaluate(() => document.activeElement.hasAttribute('data-bh-video'))));
  ok('no console errors during the interactions', p.errs.length === 0, p.errs.join(' | '));
  await ctx.close();

  // ---- 2b. products slider: cards from the Store API, equal plates, dots per width, arrows from 640px, swipe/keyboard, links, no clipping
  for (const w of [320, 390, 768, 1024, 1440]) {
    const [c2, q] = await open(b, w);
    await q.evaluate(() => document.getElementById('products').scrollIntoView()); await q.waitForSelector('.bh-pc', { timeout: 15000 }); await q.waitForTimeout(600);
    const m = await q.evaluate(() => {
      const cards = [...document.querySelectorAll('.bh-pc')], T = [...document.querySelectorAll('.bh-pc-t')];
      const clip = e => { const b = e.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(e.querySelector('a,bdi,.l') ? e : e); const r = rg.getBoundingClientRect(); return r.top < b.top - 1 || r.bottom > b.bottom + 1 || r.left < b.left - 1 || r.right > b.right + 1; };
      const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).display !== 'none'; };
      return { n: cards.length, dots: document.querySelectorAll('.bh-ps-dots .bh-dot').length, plateH: [...new Set(T.map(t => Math.round(t.getBoundingClientRect().height)))],
        clipped: T.filter(clip).length + [...document.querySelectorAll('.bh-pc-p')].filter(pp => { const a = pp.getBoundingClientRect(); return [...pp.querySelectorAll('strong,.l')].some(x => { const r = x.getBoundingClientRect(); return r.left < a.left || r.right > a.right || r.top < a.top || r.bottom > a.bottom; }); }).length, arrows: [...document.querySelectorAll('.bh-psb')].filter(vis).length,
        hrefs: cards.map(c => c.querySelector('.bh-pc-tl').getAttribute('href')), all: document.querySelector('.bh-all').getAttribute('href'), sw: document.documentElement.scrollWidth,
        prices: [...document.querySelectorAll('.bh-pc-p strong')].every(s => /\d/.test(s.textContent) && s.textContent.includes('₪')) };
    });
    ok(`products ${w}px: 7 cards, plates equal height, nothing clipped, no overflow`, m.n === 7 && m.plateH.length === 1 && m.clipped === 0 && m.sw === w, JSON.stringify(m.plateH) + ' clipped=' + m.clipped + ' sw=' + m.sw);
    ok(`products ${w}px: dots ${w < 640 ? 7 : w < 1000 ? 4 : 3}, arrows ${w < 640 ? 'hidden' : 'shown'}`, m.dots === (w < 640 ? 7 : w < 1000 ? 4 : 3) && m.arrows === (w < 640 ? 0 : 2), 'dots=' + m.dots + ' arrows=' + m.arrows);
    ok(`products ${w}px: card links go to /product/<slug>/, CTA to /shop/, prices show ₪`, m.hrefs.every(h => /\/product\/[^/]+\/$/.test(h)) && m.all === '/shop/' && m.prices);
    if (w === 390 || w === 1440) {
      const before = await q.evaluate(() => document.querySelector('.bh-ps-dots .bh-dot[aria-current=true]') && [...document.querySelectorAll('.bh-ps-dots .bh-dot')].findIndex(d => d.getAttribute('aria-current') === 'true'));
      await q.focus('.bh-ps-track'); await q.keyboard.press('ArrowLeft'); await q.waitForTimeout(900);
      const after = await q.evaluate(() => [...document.querySelectorAll('.bh-ps-dots .bh-dot')].findIndex(d => d.getAttribute('aria-current') === 'true'));
      ok(`products ${w}px: ArrowLeft goes to the next page, ArrowRight back`, before === 0 && after === 1, before + '->' + after);
      await q.keyboard.press('ArrowRight'); await q.waitForTimeout(900);
      ok(`products ${w}px: back on the first page`, await q.evaluate(() => document.querySelector('.bh-ps-dots .bh-dot').getAttribute('aria-current') === 'true'));
      await q.evaluate(() => { const d = document.querySelectorAll('.bh-ps-dots .bh-dot'); d[d.length - 1].click(); }); await q.waitForTimeout(1000);
      ok(`products ${w}px: last dot reaches the end of the track`, await q.evaluate(() => { const t = document.querySelector('.bh-ps-track'); return Math.abs(t.scrollLeft) >= t.scrollWidth - t.clientWidth - 3; }));
    }
    ok(`products ${w}px: no console errors`, q.errs.length === 0, q.errs.join(' | '));
    await c2.close();
  }
  {
    const [c3, q] = await open(b, 390);
    await q.route('**/wp-json/wc/store/v1/products**', r => r.fulfill({ status: 500, body: '{}' }));
    await q.reload({ waitUntil: 'domcontentloaded' }); await q.evaluate(() => document.getElementById('products').scrollIntoView()); await q.waitForSelector('.bh-ps-note', { timeout: 15000 });
    ok('products: API failure shows a note with a link to /shop/', await q.evaluate(() => document.querySelector('.bh-ps-note a').getAttribute('href') === '/shop/' && document.querySelectorAll('.bh-pc').length === 0));
    await c3.close();
  }

  // ---- 3. keyboard: every control reachable, visible focus, header first
  [ctx, p] = await open(b, 390);
  const order = []; for (let i = 0; i < 40; i++) { await p.keyboard.press('Tab'); order.push(await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return 'body'; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return (e.className || e.tagName).toString().split(' ')[0] + (r.width > 0 && r.height > 0 ? '' : '(hidden)') + (cs.outlineStyle !== 'none' ? '' : '(no-outline)'); })); }
  console.log('tab order:', order.slice(0, 40).join(' > '));
  ok('tab stops are all visible', !order.some(o => /hidden/.test(o)));
  await ctx.close();

  // ---- 4. reduced motion: no smooth scrolling, no errors
  [ctx, p] = await open(b, 390, { reducedMotion: 'reduce' });
  ok('reduced motion: page scrolls instantly', await p.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior === 'auto'));
  await ctx.close();

  // ---- 5. accessibility scan (axe-core), phone and desktop
  if (process.env.AXE_JS && fs.existsSync(process.env.AXE_JS)) {
    const AXE = fs.readFileSync(process.env.AXE_JS, 'utf8');
    for (const w of [390, 1440]) {
      [ctx, p] = await open(b, w); await p.evaluate(AXE);
      const res = await p.evaluate(async () => { const r = await axe.run('#bhome', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } }); return r.violations.map(v => v.id + ' (' + v.impact + '): ' + v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' ; ')); });
      ok('axe ' + w + 'px: no violations', res.length === 0, res.join(' || ')); await ctx.close();
    }
  } else console.log('SKIP axe (set AXE_JS)');
  await b.close();
})();
