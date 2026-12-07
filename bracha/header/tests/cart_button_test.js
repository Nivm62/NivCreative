// Test of the floating cart button under the golden header (header/header_site.css + header_site.js).
//   NODE_PATH=$(npm root -g) node tests/cart_button_test.js                    -> the live pages
//   HDR_PART=../header.part.html node tests/cart_button_test.js                -> BEFORE deploying: the live pages are rewritten on the way to the browser so that the new header part
//                                                                                 (built by build_header.py into header.part.html) replaces the live one; nothing is written to the site
// Optional: HEEBO_DIR (local fonts when Google Fonts is blocked), AXE_JS=<path to axe-core/axe.min.js>, HOME_CSS=<home.page.html> (also swap the home page's CSS: pre-deploy of both).
// The cart of the test browser is filled and emptied through the Store API (no order is created).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const L = require('./header_lib.js');
const SITE = 'https://bracha.unitor.co.il';
const ok = (name, cond, extra) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined && extra !== '' ? '  ' + extra : '')); if (!cond) process.exitCode = 1; };
const PART = process.env.HDR_PART ? fs.readFileSync(path.resolve(process.env.HDR_PART), 'utf8').replace(/<!-- \/?wp:html -->\n?/g, '') : null;
const pick = re => { const m = PART.match(re); if (!m) throw new Error('part not found: ' + re); return m[0]; };
const HOME = process.env.HOME_CSS ? (fs.readFileSync(path.resolve(process.env.HOME_CSS), 'utf8').match(/<style id="bh-css">[\s\S]*?<\/style>/) || [''])[0] : '';
const HDR_JS = /<script>(?:(?!<\/script>)[\s\S])*?querySelector\('\.gh-site \.bracha-golden-header'\)[\s\S]*?<\/script>/;   /* the header's script, old or new text */
function swap(body) {
  if (HOME) body = body.replace(/<style id="bh-css">[\s\S]*?<\/style>/, () => HOME);
  if (!PART) return body;
  return body.replace(/<style id="gh-site-css">[\s\S]*?<\/style>/, () => pick(/<style id="gh-site-css">[\s\S]*?<\/style>/))
    .replace(/<div class="bracha-landing gh-site">[\s\S]*?<div class="gh-space" aria-hidden="true"><\/div>/, () => pick(/<div class="bracha-landing gh-site">[\s\S]*?<div class="gh-space" aria-hidden="true"><\/div>/))
    .replace(HDR_JS, () => pick(HDR_JS));
}
async function open(b, url, w, opts, pre) {
  const ctx = await b.newContext(Object.assign({ viewport: { width: w, height: w < 700 ? 844 : 900 }, deviceScaleFactor: 1, locale: 'he-IL' }, opts || {})); await L.setup(ctx);
  if (PART || HOME) await ctx.route(SITE + '/**', async route => {
    if (!['document', 'other', 'fetch'].includes(route.request().resourceType())) return route.continue();   /* the site prefetches links: that copy is what the next navigation shows, so it is rewritten too */
    const res = await route.fetch(); if (!/text\/html/.test(res.headers()['content-type'] || '')) return route.fulfill({ response: res });
    const out = swap(await res.text()); await route.fulfill({ response: res, body: out, headers: Object.assign({}, res.headers(), { 'content-length': String(Buffer.byteLength(out)) }) });
  });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) p.errs.push(m.text().slice(0, 160)); });
  if (pre) await pre(p);
  await p.goto(SITE + url, { waitUntil: 'networkidle' }); await p.waitForTimeout(500); return [ctx, p];
}
const geo = p => p.evaluate(() => { const c = document.querySelector('.gh-cart'), h = document.querySelector('.bracha-golden-header'); if (!c) return null; const r = e => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
  const g = document.createRange(); const hero = ['.bh-h1', '.bh-role', '.bh-tag'].map(s => document.querySelector(s)).filter(Boolean).map(e => { g.selectNodeContents(e); const b = g.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; });
  return { c: r(c), h: r(h), hidden: getComputedStyle(c).display === 'none', vw: innerWidth, hero, label: c.querySelector('.gh-cart-sr').textContent, cls: c.className, badge: c.querySelector('.gh-cart-n').hidden ? '' : c.querySelector('.gh-cart-n').textContent, text: c.querySelector('.gh-cart-t').hidden ? '' : c.querySelector('.gh-cart-t').textContent.trim(), href: c.getAttribute('href') }; });
(async () => {
  const b = await chromium.launch();

  // ---- 1. placement on every kind of page and width (empty cart)
  const PAGES = [['/', 'home'], ['/shop/', 'shop'], ['/product/alphabet-puzzle/', 'product'], ['/no-such-page-xyz/', '404']];
  for (const [url, name] of PAGES) for (const w of [320, 390, 768, 1024, 1440]) {
    const [ctx, p] = await open(b, url, w); const g = await geo(p);
    const hit = g.hero.some(t => g.c.l < t.r - 1 && g.c.r > t.l + 1 && g.c.t < t.b - 1 && g.c.b > t.t + 1);
    ok(`${name} ${w}px: button hangs 4-14px under the header, inside the screen, tap target >= 40px`, !g.hidden && g.c.t - g.h.b >= 4 && g.c.t - g.h.b <= 14 && g.c.l >= 0 && g.c.r <= g.vw && g.c.h >= 40 && g.c.l >= g.h.l, `gap=${Math.round(g.c.t - g.h.b)} l=${Math.round(g.c.l)} r=${Math.round(g.c.r)} h=${Math.round(g.c.h)}`);
    if (name === 'home') ok(`home ${w}px: it does not cover the hero title`, !hit);
    const under = await p.evaluate(() => { const c = document.querySelector('.gh-cart').getBoundingClientRect(); const out = []; const wk = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT);
      for (let n = wk.nextNode(); n; n = wk.nextNode()) { if (!n.textContent.trim()) continue; const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(); if (r.width === 0 || r.height === 0) continue;
        if (c.left < r.right - 1 && c.right > r.left + 1 && c.top < r.bottom - 1 && c.bottom > r.top + 1) out.push((n.parentElement.className || n.parentElement.tagName).toString().slice(0, 30) + ':' + n.textContent.trim().slice(0, 12)); } return out; });
    ok(`${name} ${w}px: no text of the page sits under the button`, under.length === 0, under.join(' | '));
    ok(`${name} ${w}px: empty cart shows "0 ₪", no badge, accessible name`, g.text === '0 ₪' && g.badge === '' && !/has/.test(g.cls) && g.label === 'עגלת הקניות, ריקה' && g.href === '/cart/' && p.errs.length === 0, `text=${JSON.stringify(g.text)} label=${g.label} ${p.errs.join(' | ')}`);
    await ctx.close();
  }

  // ---- 2. with items
  let [ctx, p] = await open(b, '/', 390);
  await L.addItems(p, [85, 86]); await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(500);
  let g = await geo(p);
  ok('2 items (89 + 69): amount 158 ₪, badge 2, magenta state, name says so', g.text === '158 ₪' && g.badge === '2' && /has/.test(g.cls) && g.label === 'עגלת הקניות: 2 מוצרים, 158 ₪', JSON.stringify([g.text, g.badge, g.cls, g.label]));
  const cache = await p.evaluate(() => sessionStorage.getItem('gh-cart-v1')); ok('the number is cached for the next page (sessionStorage)', /"n":2/.test(cache), cache);
  // other pages of the same visit show it at once
  await p.goto(SITE + '/shop/', { waitUntil: 'domcontentloaded' }); const early = await p.evaluate(() => { const t = document.querySelector('.gh-cart-t'); return t && !t.hidden ? t.textContent.trim() : ''; }); await p.waitForTimeout(800);
  g = await geo(p); ok('on the shop page it shows the same amount', g.text === '158 ₪' && g.badge === '2', g.text);
  // the cart changes in another place (back/forward cache, another tab): pageshow(persisted) and a refresh event update it
  await L.clearCart(p); await p.evaluate(() => window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))); await p.waitForTimeout(900);
  g = await geo(p); ok('after the cart was emptied, pageshow (bfcache) refreshes it to 0 ₪', g.text === '0 ₪' && !/has/.test(g.cls) && g.badge === '', JSON.stringify([g.text, g.cls]));
  await L.addItems(p, [87]); await p.evaluate(() => document.dispatchEvent(new Event('gh-cart-refresh'))); await p.waitForTimeout(900);
  g = await geo(p); ok('the gh-cart-refresh event updates it (1 item: 69 ₪, "מוצר" singular)', g.text === '69 ₪' && g.badge === '1' && g.label === 'עגלת הקניות: 1 מוצר, 69 ₪', JSON.stringify([g.text, g.badge, g.label]));
  // click goes to the cart page
  if (PART) { /* the site prerenders links (speculation rules): that copy would be the un-rewritten live page, so the click itself is only tested on the live pages */
    ok('it links to the cart page', (await geo(p)).href === '/cart/'); await p.goto(SITE + '/cart/', { waitUntil: 'networkidle' }); await p.waitForTimeout(400);
  } else { await p.click('.gh-cart'); await p.waitForURL(/\/cart\/$/, { timeout: 15000 }); await p.waitForLoadState('networkidle'); ok('clicking it opens the cart page', /\/cart\/$/.test(p.url()), p.url()); }
  g = await geo(p); ok('on the cart page itself the button is hidden', g.hidden);
  await p.goto(SITE + '/checkout/', { waitUntil: 'networkidle' }); await p.waitForTimeout(500); g = await geo(p); ok('and on the checkout page too', g.hidden, p.url());
  await L.clearCart(p); await ctx.close();

  // ---- 3. scrolling, mobile menu, keyboard
  [ctx, p] = await open(b, '/', 390); await L.addItems(p, [85]); await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(400);
  const g0 = await geo(p); await p.evaluate(() => window.scrollTo(0, 700)); await p.waitForTimeout(700); const g1 = await geo(p);
  ok('after scrolling the header gets shorter and the button follows it (same 4-14px gap, still visible)', g1.c.t - g1.h.b >= 4 && g1.c.t - g1.h.b <= 14 && g1.c.t > 0 && !g1.hidden, `header ${Math.round(g0.h.b)} -> ${Math.round(g1.h.b)}, gap ${Math.round(g1.c.t - g1.h.b)}`);
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(500);
  await p.click('.gh-burger'); await p.waitForTimeout(400);
  const covered = await p.evaluate(() => { const c = document.querySelector('.gh-cart').getBoundingClientRect(); const e = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2); return e ? (e.closest('.gh-menu') ? 'menu' : e.className) : null; });
  ok('with the mobile menu open, the menu is above the button (no clash)', covered === 'menu', covered);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  const order = []; for (let i = 0; i < 6; i++) { await p.keyboard.press('Tab'); order.push(await p.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return (e.className || e.tagName).toString().split(' ')[0] + (e.classList.contains('gh-cart') ? (cs.outlineStyle !== 'none' ? '' : '(no-outline)') : ''); })); }
  console.log('tab order:', order.join(' > ')); ok('the button is reachable with Tab and shows a focus ring', order.includes('gh-cart'));
  await L.clearCart(p); await ctx.close();

  // ---- 4. API failure and cached value
  [ctx, p] = await open(b, '/', 390, {}, async pg => { await pg.route('**/wp-json/wc/store/v1/cart*', r => r.fulfill({ status: 500, body: 'x' })); });
  g = await geo(p); ok('API failure with no cache: just the cart icon (no amount), no console errors', g.text === '' && !g.hidden && p.errs.length === 0, JSON.stringify(g.text) + ' ' + p.errs.join(' | '));
  await p.evaluate(() => sessionStorage.setItem('gh-cart-v1', JSON.stringify({ n: 3, a: '240 ₪' }))); await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(400);
  g = await geo(p); ok('API failure with a cached value: the cached amount is shown', g.text === '240 ₪' && g.badge === '3', JSON.stringify([g.text, g.badge])); await ctx.close();

  // ---- 5. accessibility scan with items (axe)
  if (process.env.AXE_JS && fs.existsSync(process.env.AXE_JS)) {
    const AXE = fs.readFileSync(process.env.AXE_JS, 'utf8');
    for (const [url, w] of [['/', 390], ['/', 1440], ['/shop/', 390]]) {
      [ctx, p] = await open(b, url, w); await L.addItems(p, [85, 86]); await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(500); await p.evaluate(AXE);
      const res = await p.evaluate(async () => { const r = await axe.run('.gh-site', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } }); return r.violations.map(v => v.id + ' (' + v.impact + '): ' + v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' ; ')); });
      ok(`axe ${url} ${w}px (header + button, cart with items): no violations`, res.length === 0, res.join(' || ')); await L.clearCart(p); await ctx.close();
    }
  } else console.log('SKIP axe (set AXE_JS)');
  await b.close();
})();
