// Functional test of the cart page: CART_URL=https://bracha.unitor.co.il/cart/ NODE_PATH=$(npm root -g) node tests/cart_test.js  (default: the --preview page)
const { chromium } = require('playwright'); const L = require('./cart_lib.js');
const URL = process.env.CART_URL || 'https://bracha.unitor.co.il/bp-cart-preview/', PW = 'bp-cart-2026';
const ok = (name, cond, extra) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + extra : '')); if (!cond) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'he-IL' }); await L.setup(ctx);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await L.login(p, URL, PW); await L.clearCart(p); await L.addItems(p, [85, 86]);
  await p.goto(URL, { waitUntil: 'networkidle' }); await p.waitForSelector('.bk-grid');
  const server = () => p.evaluate(async () => { const r = await fetch('/wp-json/wc/store/v1/cart', { credentials: 'same-origin', cache: 'no-store' }); const j = await r.json(); const sel = (j.shipping_rates[0] || { shipping_rates: [] }).shipping_rates.find(x => x.selected); return { items: j.items.map(i => [i.id, i.quantity]), total: j.totals.total_price, sub: j.totals.total_items, ship: j.totals.total_shipping, sel: sel ? sel.rate_id : null }; });
  const txt = s => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, s);
  const row = i => `.bk-row:nth-child(${i})`;
  // initial
  let s0 = await server(); ok('initial server cart', JSON.stringify(s0.items) === '[[85,1],[86,1]]' && s0.total === '173', JSON.stringify(s0));
  ok('initial UI total', (await txt('[data-v=total]')).startsWith('173'), await txt('[data-v=total]'));
  ok('shipping preselected = delivery', (await p.$eval('.bk-opt.is-on .t', e => e.textContent)) === 'משלוח');
  ok('minus disabled at 1', (await p.getAttribute(row(1) + ' [data-act=dec]', 'aria-disabled')) === 'true');
  // A: plus
  await p.click(row(1) + ' [data-act=inc]');
  ok('plus: qty 2 instantly', (await p.inputValue(row(1) + ' .bk-qin')) === '2');
  ok('plus: line total 178 instantly', (await txt(row(1) + ' [data-v=line]')).startsWith('178'), await txt(row(1) + ' [data-v=line]'));
  ok('plus: unit caption shown', (await txt(row(1) + ' [data-v=unit]')).startsWith('89'), await txt(row(1) + ' [data-v=unit]'));
  ok('plus: total 262 instantly', (await txt('[data-v=total]')).startsWith('262'), await txt('[data-v=total]'));
  await p.waitForTimeout(1400); let s = await server();
  ok('plus: server has qty 2, total 262', s.items[0][1] === 2 && s.total === '262', JSON.stringify(s));
  ok('plus: minus enabled', (await p.getAttribute(row(1) + ' [data-act=dec]', 'aria-disabled')) === 'false');
  // rapid taps: 3 more -> 5, only the final state matters
  for (let i = 0; i < 3; i++) await p.click(row(1) + ' [data-act=inc]');
  await p.waitForTimeout(1600); s = await server(); ok('rapid +3 -> server qty 5', s.items[0][1] === 5, JSON.stringify(s)); ok('UI shows 5 / total 529', (await p.inputValue(row(1) + ' .bk-qin')) === '5' && (await txt('[data-v=total]')).startsWith('529'), await txt('[data-v=total]'));
  // typed quantity
  await p.fill(row(1) + ' .bk-qin', '3'); await p.press(row(1) + ' .bk-qin', 'Enter'); await p.waitForTimeout(1400); s = await server();
  ok('typed 3 + Enter', s.items[0][1] === 3 && (await p.inputValue(row(1) + ' .bk-qin')) === '3', JSON.stringify(s));
  await p.fill(row(1) + ' .bk-qin', 'abc'); await p.press(row(1) + ' .bk-qin', 'Enter'); ok('non-numeric input reverts', (await p.inputValue(row(1) + ' .bk-qin')) === '3');
  // minus back to 1
  await p.click(row(1) + ' [data-act=dec]'); await p.click(row(1) + ' [data-act=dec]'); await p.waitForTimeout(1400); s = await server(); ok('minus x2 -> qty 1', s.items[0][1] === 1 && s.total === '173', JSON.stringify(s));
  await p.click(row(1) + ' [data-act=dec]', { force: true }); await p.waitForTimeout(700); s = await server(); ok('minus at 1 does nothing', s.items[0][1] === 1);
  // D: shipping
  await p.click('label.bk-opt:nth-of-type(2)'); ok('pickup: UI total 158, row says free', (await txt('[data-v=total]')).startsWith('158') && (await txt('[data-v=ship]')) === 'חינם', (await txt('[data-v=total]')) + ' | ' + (await txt('[data-v=ship]')));
  await p.waitForTimeout(1200); s = await server(); ok('pickup: server selected local_pickup, total 158', s.sel === 'local_pickup:2' && s.total === '158', JSON.stringify(s));
  await p.reload({ waitUntil: 'networkidle' }); await p.waitForSelector('.bk-grid'); ok('pickup persists after reload', (await p.$eval('.bk-opt.is-on .t', e => e.textContent)) === 'איסוף עצמי');
  await p.click('label.bk-opt:nth-of-type(1)'); await p.waitForTimeout(1200); s = await server(); ok('delivery again: 173', s.sel === 'flat_rate:1' && s.total === '173', JSON.stringify(s));
  // keyboard on radios
  await p.focus('label.bk-opt:nth-of-type(1) input'); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(1200); s = await server(); ok('radio arrow key switches option', s.sel === 'local_pickup:2', s.sel);
  await p.click('label.bk-opt:nth-of-type(1)'); await p.waitForTimeout(1000);
  // E: delete with undo
  await p.click(row(2) + ' [data-act=del]'); await p.waitForTimeout(450);
  ok('delete: one row left', (await p.$$('.bk-row')).length === 1); ok('delete: toast visible', await p.isVisible('.bk-toast.on'), await txt('.bk-toast'));
  ok('delete: total 104 in UI', (await txt('[data-v=total]')).startsWith('104'), await txt('[data-v=total]'));
  await p.waitForTimeout(900); s = await server(); ok('delete: server has only item 85', JSON.stringify(s.items) === '[[85,1]]', JSON.stringify(s));
  await p.click('.bk-toast [data-act=undo]'); await p.waitForTimeout(1500); s = await server(); ok('undo: item 86 back', s.items.length === 2 && s.total === '173', JSON.stringify(s)); ok('undo: UI has 2 rows', (await p.$$('.bk-row')).length === 2);
  // F: empty cart
  await p.click(row(1) + ' [data-act=del]'); await p.waitForTimeout(500); await p.click(row(1) + ' [data-act=del]'); await p.waitForTimeout(900);
  ok('empty state shown', await p.isVisible('.bk-empty'), await txt('.bk-empty h2')); ok('empty CTA points to catalog', (await p.getAttribute('.bk-empty .bk-cta', 'href')) === '/#products-catalog');
  await p.screenshot({ path: require('os').tmpdir() + '/cart-empty-390.png', fullPage: true });
  await p.click('.bk-toast [data-act=undo]'); await p.waitForTimeout(1500); s = await server(); ok('undo after emptying restores one item', s.items.length === 1, JSON.stringify(s));
  await L.clearCart(p); await L.addItems(p, [86]); await p.reload({ waitUntil: 'networkidle' }); await p.waitForSelector('.bk-grid');
  // H: whatsapp
  const wa = await p.getAttribute('.bk-wa', 'href'); const msg = decodeURIComponent(wa.split('text=')[1]); ok('whatsapp link', wa.startsWith('https://wa.me/972535264180?text=') && msg.includes('×1'), msg);
  // G: CTA right after a tap flushes the update
  await p.click(row(1) + ' [data-act=inc]'); await p.click('.bk-cta'); await p.waitForURL('**/checkout/**', { timeout: 15000 }); s = await server(); ok('CTA after tap: navigates to checkout with qty saved', p.url().includes('/checkout') && s.items[0][1] === 2, p.url() + ' ' + JSON.stringify(s.items));
  console.log('page errors:', JSON.stringify(errs)); ok('no JS errors', errs.length === 0);
  await L.clearCart(p).catch(() => {}); await b.close();
})();
