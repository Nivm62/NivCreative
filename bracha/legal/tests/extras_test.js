// Accessibility menu / privacy notice / legal links test.
//   BASE=https://bracha.unitor.co.il NODE_PATH=$(npm root -g) node legal/tests/extras_test.js
// PRE=1 injects header.part.html's css+js into the live pages (pre-deploy check, nothing is written to the site).
// Optional: AXE_JS=<axe.min.js>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const BASE = process.env.BASE || 'https://bracha.unitor.co.il';
const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  ' + x : '')); if (!c) process.exitCode = 1; };
const part = fs.readFileSync(path.join(__dirname, '../../header/header.part.html'), 'utf8');
const CSS = part.match(/<style id="gh-site-css">([\s\S]*?)<\/style>/)[1];
const JS = part.match(/<script>\n([\s\S]*?)\n<\/script>/)[1];
async function inject(p) { if (process.env.PRE) { await p.evaluate(() => { document.getElementById('a11y-root') && document.getElementById('a11y-root').remove(); }); await p.addStyleTag({ content: CSS }); await p.addScriptTag({ content: JS }); } }
async function open(b, url, w, opts) {
  const ctx = await b.newContext(Object.assign({ viewport: { width: w, height: w < 700 ? 844 : 900 }, locale: 'he-IL' }, opts || {}));
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(BASE + url, { waitUntil: 'networkidle' });
  if (process.env.PRE) { await p.evaluate(() => { document.getElementById('a11y-root') && document.getElementById('a11y-root').remove(); }); await p.addStyleTag({ content: CSS }); await p.addScriptTag({ content: JS }); }
  await p.waitForSelector('#a11y-btn'); return [ctx, p];
}
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1440]) for (const url of ['/', '/shop/', '/cart/', '/accessibility/', '/privacy-policy/']) {
    const [ctx, p] = await open(b, url, w);
    const m = await p.evaluate(() => {
      const f = document.getElementById('a11y-btn').getBoundingClientRect(), bar = document.getElementById('pv-bar');
      const links = [...document.querySelectorAll('.gh-legal a')].map(a => a.getAttribute('href'));
      return { fab: [f.left, f.bottom, f.width], sw: document.documentElement.scrollWidth, links, bar: !!bar, barTop: bar ? bar.getBoundingClientRect().top : 0, fabBottomLimit: bar ? bar.getBoundingClientRect().top : innerHeight };
    });
    ok(`${url} ${w}px: button visible bottom-left, no overflow`, m.fab[2] >= 52 && m.fab[0] >= 8 && m.sw === w, JSON.stringify(m.fab) + ' sw=' + m.sw);
    ok(`${url} ${w}px: footer links to both pages`, m.links.includes('/accessibility/') && m.links.includes('/privacy-policy/'), m.links.join(','));
    ok(`${url} ${w}px: privacy notice shown and does not overlap the button`, m.bar && m.fab[1] <= m.barTop + 1, `fabBottom=${m.fab[1]} barTop=${m.barTop}`);
    ok(`${url} ${w}px: no JS errors`, p.errs.length === 0, p.errs.join('|'));
    await ctx.close();
  }
  // behaviour on one page, phone + desktop
  for (const w of [390, 1440]) {
    const [ctx, p] = await open(b, '/shop/', w);
    await p.click('#a11y-btn'); await p.waitForTimeout(150);
    ok(`menu ${w}px: opens, aria-expanded, focus inside, fits the viewport`, await p.evaluate(() => { const pn = document.getElementById('a11y-panel'), r = pn.getBoundingClientRect(); return !pn.hidden && document.getElementById('a11y-btn').getAttribute('aria-expanded') === 'true' && pn.contains(document.activeElement) && r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
    const fs0 = await p.evaluate(() => parseFloat(getComputedStyle(document.body).zoom) || 1);
    await p.click('.a11y-z[aria-label="הגדלת טקסט"]'); await p.click('.a11y-z[aria-label="הגדלת טקסט"]');
    ok(`menu ${w}px: text size up (zoom 1.2) without horizontal scroll`, await p.evaluate(z0 => parseFloat(getComputedStyle(document.body).zoom) > z0 + 0.15 && document.documentElement.scrollWidth <= innerWidth + 1, fs0));
    for (const id of ['contrast', 'invert', 'gray', 'links', 'head', 'font', 'space', 'noanim', 'cursor']) {
      const cls = 'a11y-' + id; const btn = (await p.$$('.a11y-opt'))[['contrast', 'invert', 'gray', 'links', 'head', 'font', 'space', 'noanim', 'cursor'].indexOf(id)];
      await btn.click();
      ok(`menu ${w}px: ${id} on/off`, (await p.evaluate(c => document.documentElement.classList.contains(c), cls)) && (await btn.getAttribute('aria-pressed')) === 'true');
      await btn.click(); ok(`menu ${w}px: ${id} off`, !(await p.evaluate(c => document.documentElement.classList.contains(c), cls)));
    }
    await (await p.$$('.a11y-opt'))[0].click();
    await p.reload({ waitUntil: 'networkidle' }); await inject(p); await p.waitForSelector('#a11y-btn');
    ok(`menu ${w}px: settings survive a reload`, await p.evaluate(() => document.documentElement.classList.contains('a11y-contrast') && document.documentElement.classList.contains('a11y-zoom')));
    await p.click('#a11y-btn'); await p.click('.a11y-reset');
    ok(`menu ${w}px: reset clears everything`, await p.evaluate(() => !document.documentElement.className.split(' ').some(c => /^a11y-/.test(c))));
    await p.keyboard.press('Escape'); ok(`menu ${w}px: Escape closes and returns focus to the button`, await p.evaluate(() => document.getElementById('a11y-panel').hidden && document.activeElement.id === 'a11y-btn'));
    await p.click('#pv-bar .pv-ok'); ok(`privacy ${w}px: "הבנתי" hides the notice and it stays hidden`, (await p.$('#pv-bar')) === null);
    await p.reload({ waitUntil: 'networkidle' }); await inject(p); await p.waitForSelector('#a11y-btn'); ok(`privacy ${w}px: stays hidden after reload`, (await p.$('#pv-bar')) === null);
    ok(`menu ${w}px: no JS errors`, p.errs.length === 0, p.errs.join('|'));
    await ctx.close();
  }
  // reduced motion + axe with the menu open
  if (process.env.AXE_JS && fs.existsSync(process.env.AXE_JS)) {
    const AXE = fs.readFileSync(process.env.AXE_JS, 'utf8');
    for (const w of [390, 1440]) for (const url of ['/shop/', '/accessibility/', '/privacy-policy/']) {
      const [ctx, p] = await open(b, url, w); await p.click('#a11y-btn'); await p.evaluate(AXE);
      const res = await p.evaluate(async () => { const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } }); return r.violations.filter(v => v.nodes.some(n => n.target.join(' ').match(/a11y|pv-|gh-legal/))).map(v => v.id + ': ' + v.nodes.filter(n => n.target.join(' ').match(/a11y|pv-|gh-legal/)).slice(0, 3).map(n => n.target.join(' ')).join(' ; ')); });
      ok(`axe ${url} ${w}px: menu, notice and links clean`, res.length === 0, res.join(' || ')); await ctx.close();
    }
  }
  await b.close();
})();
