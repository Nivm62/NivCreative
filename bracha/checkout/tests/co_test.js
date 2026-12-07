// Functional test of the checkout page (no order is placed here, see co_order.js).
//   CO_URL=https://bracha.unitor.co.il/checkout/ NODE_PATH=$(npm root -g) node tests/co_test.js     (default: the --preview page)
// The coupon checks need a coupon: create `bp-test10` in WooCommerce (fixed cart discount 10, e-mail restriction test@example.com) before the run and delete it afterwards.
// The payment pills are checked with ?demo=payments (the page shows the designed pills as if the gateways were configured).
const { chromium } = require('playwright'); const L = require('./cart_lib.js');
const BASE = process.env.CO_URL || 'https://bracha.unitor.co.il/bp-checkout-preview/', PW = 'bp-checkout-2026';
const ok = (name, cond, extra) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + extra : '')); if (!cond) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'he-IL' }); await L.setup(ctx);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  const URL = BASE + '?demo=payments';
  await L.login(p, URL, PW); await L.clearCart(p); await L.addItems(p, [85, 86]); await p.evaluate(() => sessionStorage.clear());
  await p.goto(URL, { waitUntil: 'networkidle' }); await p.waitForSelector('.bco-grid');
  const server = () => p.evaluate(async () => { const r = await fetch('/wp-json/wc/store/v1/cart', { credentials: 'same-origin', cache: 'no-store' }); const j = await r.json(); const sel = (j.shipping_rates[0] || { shipping_rates: [] }).shipping_rates.find(x => x.selected); return { items: j.items.map(i => [i.id, i.quantity]), total: j.totals.total_price, disc: j.totals.total_discount, sel: sel ? sel.rate_id : null, coupons: j.coupons.map(c => c.code) }; });
  const txt = s => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, s);
  const vis = s => p.isVisible(s);
  const row = i => `.bk-row:nth-child(${i})`;

  // ---- layout facts
  ok('one h1, title', (await p.$$('h1')).length === 1 && (await p.title()).includes('ברכה ברנס'), await p.title());
  ok('order summary heading shows the count', (await txt('[data-v=count]')) === '(2 מוצרים)', await txt('[data-v=count]'));
  ok('totals 173 = 158 + 15', (await txt('[data-v=total]')).startsWith('173'));
  ok('delivery preselected, address card visible', (await p.$eval('label.bk-opt.is-on .t', e => e.textContent)) === 'משלוח' && await vis('[data-sec=addr]'));
  ok('three payment pills in the designed order, card preselected', JSON.stringify(await p.$$eval('.bco-pm input', l => l.map(i => i.value))) === '["officeguybit","officeguy","bacs"]' && (await p.$eval('.bco-pm.is-on input', e => e.value)) === 'officeguy');
  // ---- items
  await p.click(row(1) + ' [data-act=inc]'); await p.waitForTimeout(1300); let s = await server(); ok('plus: qty 2, total 262', s.items[0][1] === 2 && s.total === '262', JSON.stringify(s));
  ok('count updated', (await txt('[data-v=count]')) === '(3 מוצרים)');
  await p.click(row(1) + ' [data-act=dec]'); await p.waitForTimeout(1300); s = await server(); ok('minus: back to 173', s.items[0][1] === 1 && s.total === '173');
  await p.click(row(2) + ' [data-act=del]'); await p.waitForTimeout(900); s = await server(); ok('delete: one item, toast', s.items.length === 1 && (await vis('.bk-toast.on')), JSON.stringify(s.items));
  await p.click('.bk-toast [data-act=undo]'); await p.waitForTimeout(1500); s = await server(); ok('undo: both items again', s.items.length === 2 && s.total === '173');
  // ---- delivery / pickup
  await p.click('label.bk-opt:nth-of-type(2)'); await p.waitForTimeout(1200); s = await server();
  ok('pickup: server rate, total 158, address card hidden', s.sel === 'local_pickup:2' && s.total === '158' && !(await vis('[data-sec=addr]')), JSON.stringify(s));
  await p.click('label.bk-opt:nth-of-type(1)'); await p.waitForTimeout(1200); ok('delivery again: address card back', await vis('[data-sec=addr]') && (await server()).total === '173');
  // ---- coupon
  await p.fill('#bco-coupon', 'no-such-code'); await p.click('[data-act=coupon]'); await p.waitForTimeout(1200);
  ok('unknown coupon: Hebrew message', (await txt('#bco-cmsg')) === 'קוד הקופון לא נמצא.', await txt('#bco-cmsg'));
  await p.fill('#bco-coupon', 'bp-test10'); await p.click('[data-act=coupon]'); await p.waitForTimeout(1200);
  ok('a coupon limited to an e-mail asks for the e-mail first', (await txt('#bco-cmsg')).includes('דוא'), await txt('#bco-cmsg'));
  await p.fill('#bco-email', 'test@example.com'); await p.fill('#bco-coupon', 'bp-test10'); await p.press('#bco-coupon', 'Enter'); await p.waitForTimeout(1600); s = await server();
  ok('coupon applied: 163, discount row, chip', s.total === '163' && s.coupons.includes('bp-test10') && (await vis('.bk-r.is-disc')) && (await vis('.bco-code')), JSON.stringify(s));
  ok('discount row text', (await txt('.bk-r.is-disc')).startsWith('הנחה (קופון)') && (await txt('.bk-r.is-disc dd')).includes('10'), await txt('.bk-r.is-disc'));
  ok('discount shown in green', (await p.$eval('.bk-r.is-disc dd', e => getComputedStyle(e).color)) === 'rgb(8, 161, 11)');
  await p.reload({ waitUntil: 'networkidle' }); await p.waitForSelector('.bco-grid'); ok('coupon persists after reload', (await txt('[data-v=total]')).startsWith('163'));
  await p.click('.bco-code button'); await p.waitForTimeout(1400); s = await server(); ok('coupon removed: 173', s.total === '173' && s.coupons.length === 0 && !(await vis('.bk-r.is-disc')), JSON.stringify(s));
  // ---- validation
  await p.fill('#bco-email', ''); await p.click('.bco-pay'); await p.waitForTimeout(400);
  const bad = await p.$$eval('.bco-f.bad', l => l.map(e => e.getAttribute('data-f')));
  ok('empty submit marks the required fields', JSON.stringify(bad) === '["name","phone","email","city","street","house"]', JSON.stringify(bad));
  ok('first invalid field is focused', (await p.evaluate(() => document.activeElement.id)) === 'bco-name', await p.evaluate(() => document.activeElement.id));
  ok('error text in Hebrew', (await txt('#bco-e-name')) === 'נא להזין שם מלא', await txt('#bco-e-name'));
  await p.fill('#bco-name', 'ישראל'); await p.fill('#bco-phone', '12345'); await p.fill('#bco-email', 'abc'); await p.fill('#bco-city', 'חיפה'); await p.fill('#bco-street', 'הנביאים'); await p.fill('#bco-house', '7'); await p.fill('#bco-zip', '12');
  await p.click('.bco-pay'); await p.waitForTimeout(300);
  ok('typing clears the error of that field only', !(await p.$eval('[data-f=city]', e => e.classList.contains('bad'))));
  ok('name needs two words', (await txt('#bco-e-name')) === 'נא להזין שם פרטי ושם משפחה', await txt('#bco-e-name'));
  ok('bad phone, bad e-mail, bad zip are flagged', (await txt('#bco-e-phone')).includes('טלפון') && (await txt('#bco-e-email')).includes('דוא') && (await txt('#bco-e-zip')) === 'מיקוד לא תקין');
  await p.fill('#bco-name', 'ישראל ישראלי'); await p.fill('#bco-phone', '050-1234567'); await p.fill('#bco-email', 'test@example.com'); await p.fill('#bco-zip', '');
  await p.click('.bco-pay'); await p.waitForTimeout(500);
  ok('valid form passes validation (demo notice only)', (await p.$$('.bco-f.bad')).length === 0 && (await vis('.bk-alert')) && (await txt('.bk-alert')).includes('תצוגת עיצוב'), await txt('.bk-alert'));
  // ---- persistence + payment pills
  await p.click('.bco-pm:nth-of-type(3)'); ok('selecting bank transfer', (await p.$eval('.bco-pm.is-on input', e => e.value)) === 'bacs');
  await p.reload({ waitUntil: 'networkidle' }); await p.waitForSelector('.bco-grid');
  ok('fields and payment choice survive a reload', (await p.inputValue('#bco-name')) === 'ישראל ישראלי' && (await p.inputValue('#bco-street')) === 'הנביאים' && (await p.$eval('.bco-pm.is-on input', e => e.value)) === 'bacs');
  // ---- empty cart
  await L.clearCart(p); await p.reload({ waitUntil: 'networkidle' }); await p.waitForSelector('.bk-empty');
  ok('empty cart state', await vis('.bk-empty') && (await txt('.bk-empty h2')) === 'העגלה שלך ריקה');
  console.log('page errors:', JSON.stringify(errs)); ok('no JS errors', errs.length === 0);
  await L.clearCart(p).catch(() => {}); await b.close();
})();
