// Layout + behaviour test of the shop page (the catalog rendered from the WooCommerce Store API).
//   SHOP_URL=https://bracha.unitor.co.il/shop/ NODE_PATH=$(npm root -g) node tests/shop_test.js        (default: the --preview page)
// Optional: HEEBO_DIR (local fonts when Google Fonts is blocked), AXE_JS=<path to axe-core/axe.min.js> for the accessibility scan.
const { chromium } = require('playwright'); const fs = require('fs'); const L = require('./shop_lib.js');
const BASE = process.env.SHOP_URL || 'https://bracha.unitor.co.il/bp-shop-preview/', PW = process.env.SHOP_PW || 'bp-shop-2026';
const ok = (name, cond, extra) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined && extra !== '' ? '  ' + extra : '')); if (!cond) process.exitCode = 1; };
const ORDER = ['alphabet-poster', 'letter-stories', 'small-letter-cards', 'vowels-kit', 'alphabet-puzzle', 'memory-cards', 'letter-wheels'];
async function open(b, w, opts, route) {
  const ctx = await b.newContext(Object.assign({ viewport: { width: w, height: w < 700 ? 844 : 900 }, deviceScaleFactor: 1, locale: 'he-IL' }, opts || {})); await L.setup(ctx);
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) p.errs.push(m.text().slice(0, 160)); });
  if (route) await route(p);
  await L.login(p, BASE, PW); await p.waitForLoadState('networkidle'); await p.waitForSelector('#bshop');
  await p.evaluate(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } window.scrollTo(0, 0); });
  await p.waitForTimeout(300); return [ctx, p];
}
(async () => {
  const b = await chromium.launch();
  const api = await (async () => { const [c, p] = await open(b, 390); const j = await p.evaluate(async () => (await fetch('/wp-json/wc/store/v1/products?per_page=100')).json()); await c.close(); return j; })();
  ok('the Store API lists the 7 catalog products', api.length === 7, api.map(x => x.slug).join(','));
  const price = s => { const a = api.find(x => x.slug === s); return String(Math.round(a.prices.price / Math.pow(10, a.prices.currency_minor_unit))); };

  // ---- 1. every width
  for (const w of [320, 360, 390, 480, 640, 768, 1000, 1280, 1440, 1920]) {
    const [ctx, p] = await open(b, w);
    const m = await p.evaluate(() => {
      const cards = [...document.querySelectorAll('.bs-card')];
      const tops = cards.map(c => Math.round(c.getBoundingClientRect().top + scrollY));
      const clip = [...document.querySelectorAll('.bs-t h3,.bs-b,.bs-p,.bs-call,.bs-pill span,.bs-h1')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className + ':' + e.textContent.trim().slice(0, 20));
      const imgs = [...document.querySelectorAll('.bs-img img')].filter(i => !i.complete || i.naturalWidth === 0).length;
      return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, h1: document.querySelectorAll('h1').length, n: cards.length, sk: document.querySelectorAll('.bs-sk').length,
        perRow: tops.filter(t => t === tops[0]).length, slugs: cards.map(c => c.querySelector('.bs-tl').getAttribute('href').split('/').filter(Boolean).pop()), prices: cards.map(c => c.querySelector('.bs-p strong').textContent.replace(/\D/g, '')),
        clip, imgs, busy: document.querySelector('.bs-grid').getAttribute('aria-busy'),
        links: cards.every(c => c.querySelector('.bs-b').getAttribute('href') === c.querySelector('.bs-tl').getAttribute('href') && c.querySelector('.bs-img').getAttribute('href') === c.querySelector('.bs-tl').getAttribute('href')) };
    });
    const cols = w < 640 ? 2 : w < 1000 ? 3 : 4;
    ok(w + 'px: no horizontal scroll, one h1', m.sw <= m.cw && m.h1 === 1, 'sw=' + m.sw + ' cw=' + m.cw);
    ok(w + 'px: 7 cards, no skeletons left, ' + cols + ' per row', m.n === 7 && m.sk === 0 && m.busy === 'false' && m.perRow === cols, 'n=' + m.n + ' perRow=' + m.perRow);
    ok(w + 'px: order and prices follow the catalog', JSON.stringify(m.slugs) === JSON.stringify(ORDER) && JSON.stringify(m.prices) === JSON.stringify(ORDER.map(price)), m.slugs.join(',') + ' ' + m.prices.join(','));
    ok(w + 'px: title, picture and button all go to the product page', m.links);
    ok(w + 'px: no clipped text, images loaded, no console errors', m.clip.length === 0 && m.imgs === 0 && p.errs.length === 0, m.clip.join(' | ') + ' imgs=' + m.imgs + ' ' + p.errs.join(' | '));
    // the mockup: pink ribbon + mint pill centred, sparkles inside the screen, the page colour is the cream of the mockup (no band under the header), pictures in equal 3:2 boxes,
    // and on phones the last card of an odd count is wide with the picture on the left of the price and the button
    const g = await p.evaluate(() => {
      const R = e => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
      const cards = [...document.querySelectorAll('.bs-card')], last = cards[cards.length - 1], grid = R(document.querySelector('.bs-grid')), vw = innerWidth;
      const rib = R(document.querySelector('.bs-ribbon')), pill = R(document.querySelector('.bs-pill')), sp = [...document.querySelectorAll('.bs-sp')].map(R);
      const wide = vw < 640 && cards.length % 2 === 1;
      const boxes = cards.filter(c => c !== (wide ? last : null)).map(c => R(c.querySelector('.bs-img'))).map(b => b.w / b.h);
      const out = { rib: (rib.l + rib.r) / 2 - vw / 2, pill: (pill.l + pill.r) / 2 - vw / 2, sp: sp.every(s => s.l >= 0 && s.r <= vw), bg: getComputedStyle(document.body).backgroundColor, ratios: [Math.min(...boxes), Math.max(...boxes)], wide, pillOne: pill.h < 80 };
      if (wide) { const i = R(last.querySelector('.bs-img')), c = R(last.querySelector('.bs-p')), bt = R(last.querySelector('.bs-b')), t = R(last.querySelector('.bs-t')); out.lastW = R(last).w / grid.w; out.imgLeft = i.r <= Math.min(c.l, bt.l) + 1; out.sameRow = i.t < bt.b && i.b > c.t; out.titleC = Math.abs((t.l + t.r) / 2 - (R(last).l + R(last).r) / 2) < 4; }
      return out;
    });
    ok(w + 'px: ribbon and subtitle centred, sparkles inside the screen, cream page colour', Math.abs(g.rib) < 3 && Math.abs(g.pill) < 3 && g.sp && g.bg === 'rgb(254, 247, 244)', JSON.stringify([Math.round(g.rib), Math.round(g.pill), g.sp, g.bg]));
    ok(w + 'px: pictures sit in equal 3:2 boxes', g.ratios[0] > 1.45 && g.ratios[1] < 1.55, g.ratios.map(x => x.toFixed(2)).join('-'));
    if (g.wide) ok(w + 'px: last card is wide (about 78%), picture left of price and button, title centred', g.lastW > 0.7 && g.lastW < 0.85 && g.imgLeft && g.sameRow && g.titleC, JSON.stringify([g.lastW.toFixed(2), g.imgLeft, g.sameRow, g.titleC]));
    await ctx.close();
  }

  // ---- 2. behaviour at 390px
  let [ctx, p] = await open(b, 390, { deviceScaleFactor: 2 });
  const said = await p.$eval('.bs-live', e => e.textContent); ok('screen-reader status: 7 products shown', said === 'מוצגים 7 מוצרים', said);
  ok('the picture link is out of the tab order (the title link carries the card)', await p.$$eval('.bs-img', a => a.every(x => x.tabIndex === -1 && x.getAttribute('aria-hidden') === 'true')));
  ok('buttons have a name that includes the product', (await p.$$eval('.bs-b', a => a.map(x => x.getAttribute('aria-label')))).every(t => t.startsWith('להזמנה: ') && t.length > 12));
  ok('WhatsApp number button opens a chat with a message', /^https:\/\/wa\.me\/972535264180\?text=/.test(await p.$eval('.bs-call', e => e.getAttribute('href'))));
  await p.click('.bs-card:nth-child(3) .bs-d', { force: true }); await p.waitForURL(/\/product\//, { timeout: 15000 }); ok('clicking anywhere on a card opens its product page', /\/product\/small-letter-cards\/$/.test(p.url()), p.url());
  await ctx.close();

  // ---- 3. API failure, out of stock, a new product
  [ctx, p] = await open(b, 390, {}, async pg => { await pg.route('**/wp-json/wc/store/v1/products*', r => r.fulfill({ status: 500, body: 'x' })); });
  ok('API failure: friendly message with a WhatsApp link, no skeletons', (await p.$$('.bs-card')).length === 0 && (await p.$$('.bs-sk')).length === 0 && /wa\.me/.test(await p.$eval('.bs-grid .bs-note a', e => e.href)) && (await p.$eval('.bs-grid', e => e.getAttribute('aria-busy'))) === 'false');
  await ctx.close();
  const mod = JSON.parse(JSON.stringify(api)); mod[0].is_in_stock = false;
  mod.push(Object.assign(JSON.parse(JSON.stringify(api[1])), { id: 999, slug: 'new-thing', name: 'מוצר חדש &amp; מיוחד', short_description: '<p>א | ב</p>', permalink: 'https://bracha.unitor.co.il/product/new-thing/' }));
  [ctx, p] = await open(b, 390, {}, async pg => { await pg.route('**/wp-json/wc/store/v1/products*', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mod) })); });
  const names = await p.$$eval('.bs-card', c => c.map(x => x.querySelector('.bs-tl').textContent)); const out = await p.$$eval('.bs-card.is-out .bs-b span', a => a.map(x => x.textContent));
  ok('out of stock: the button says so; a new product is added after the known ones', JSON.stringify(out) === '["אזל מהמלאי"]' && names.length === 8 && names[7] === 'מוצר חדש & מיוחד', out.join() + ' | ' + names[7]);
  ok('a description with | is shown on two lines', (await p.$$eval('.bs-card:last-child .bs-dl', a => a.map(x => x.textContent))).join('/') === 'א/ב');
  await ctx.close();

  // ---- 4. accessibility scan
  if (process.env.AXE_JS && fs.existsSync(process.env.AXE_JS)) {
    const AXE = fs.readFileSync(process.env.AXE_JS, 'utf8');
    for (const w of [390, 1440]) {
      [ctx, p] = await open(b, w); await p.evaluate(AXE);
      const res = await p.evaluate(async () => { const r = await axe.run('#bshop', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } }); return r.violations.map(v => v.id + ' (' + v.impact + '): ' + v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' ; ')); });
      ok('axe ' + w + 'px: no violations', res.length === 0, res.join(' || ')); await ctx.close();
    }
  } else console.log('SKIP axe (set AXE_JS)');
  await b.close();
})();
