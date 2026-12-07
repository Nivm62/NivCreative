// NOT RUN YET: placing an order on the live store was blocked by the permission check, so this was written but never executed.
// Places a REAL order that needs no payment: a 100% coupon (bp-free100, limited to pickup-test@example.com) + local pickup => total 0, so no gateway is needed.
// It verifies the whole order path (payload, validation, redirect, empty cart) without enabling any payment method.
// The script prints the order id: delete the order and the coupon afterwards (see README).
//   CO_URL=https://bracha.unitor.co.il/bp-checkout-preview/ NODE_PATH=$(npm root -g) node tests/co_free_order.js
const { chromium } = require('playwright'); const L = require('./cart_lib.js');
const BASE = process.env.CO_URL || 'https://bracha.unitor.co.il/bp-checkout-preview/', PW = 'bp-checkout-2026';
const ok = (name, cond, extra) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + extra : '')); if (!cond) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'he-IL' }); await L.setup(ctx);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await L.login(p, BASE, PW); await L.clearCart(p); await L.addItems(p, [85, 86]); await p.evaluate(() => sessionStorage.clear());
  await p.goto(BASE, { waitUntil: 'networkidle' }); await p.waitForSelector('.bco-grid');
  ok('no gateway: the pay button is disabled and the pills are off', (await p.$eval('.bco-pay', e => e.disabled)) && (await p.$$eval('.bco-pm input:disabled', l => l.length)) === 3);
  await p.fill('#bco-name', 'בדיקה אוטומטית'); await p.fill('#bco-phone', '050-1234567'); await p.fill('#bco-email', 'pickup-test@example.com'); await p.fill('#bco-note', 'הזמנת בדיקה ללא תשלום (תימחק)');
  await p.click('label.bk-opt:nth-of-type(2)'); await p.waitForTimeout(1300);
  await p.fill('#bco-coupon', 'bp-free100'); await p.click('[data-act=coupon]'); await p.waitForTimeout(1800);
  ok('100% coupon: total 0, payment card hidden, button enabled', (await p.textContent('[data-v=total]')).replace(/\s/g, '').startsWith('0') && !(await p.isVisible('[data-sec=pay]')) && !(await p.$eval('.bco-pay', e => e.disabled)), await p.textContent('[data-v=total]'));
  await p.click('.bco-pay');
  await p.waitForURL('**/order-received/**', { timeout: 30000 }).catch(() => {});
  const url = p.url(), m = /order-received\/(\d+)\//.exec(url);
  ok('redirected to the order-received page', !!m, url.replace(/key=.*/, 'key=…'));
  if (!m) { console.log('alert:', await p.evaluate(() => (document.querySelector('.bk-alert') || {}).textContent), '| field errors:', JSON.stringify(await p.$$eval('.bco-err', l => l.map(e => e.id + ':' + e.textContent).filter(t => !t.endsWith(':'))))); }
  else {
    console.log('ORDER ' + m[1]); await p.waitForTimeout(1500);
    await p.screenshot({ path: (process.env.TMPDIR || '/tmp') + '/co-thanks.png', fullPage: true });
    console.log('thank-you page: title=', await p.title(), '| headings=', JSON.stringify(await p.$$eval('h1,h2', l => l.map(e => e.textContent.trim()).slice(0, 5))));
  }
  const left = await p.evaluate(async () => { const r = await fetch('/wp-json/wc/store/v1/cart', { credentials: 'same-origin' }); return (await r.json()).items_count; });
  ok('the cart is empty after the order', left === 0, String(left));
  console.log('page errors:', JSON.stringify(errs)); await b.close();
})();
