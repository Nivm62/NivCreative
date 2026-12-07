// NOT RUN YET: enabling a payment method on the live store was blocked by the permission check, so this was written but never executed.
// Places REAL test orders through the checkout page. Needs an enabled gateway (the test enables WooCommerce "Cash on delivery" for a few minutes)
// and the coupon bp-test10 (limited to test@example.com). Afterwards delete the orders (the node script prints their ids) and disable the gateway.
//   CO_URL=https://bracha.unitor.co.il/bp-checkout-preview/ NODE_PATH=$(npm root -g) node tests/co_order.js
const { chromium } = require('playwright'); const L = require('./cart_lib.js');
const BASE = process.env.CO_URL || 'https://bracha.unitor.co.il/bp-checkout-preview/', PW = 'bp-checkout-2026';
const ok = (name, cond, extra) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + extra : '')); if (!cond) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(); const orders = [];
  async function flow(label, pickup) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'he-IL' }); await L.setup(ctx);
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 160)); });
    await L.login(p, BASE, PW); await L.clearCart(p); await L.addItems(p, [85, 86]); await p.evaluate(() => sessionStorage.clear());
    await p.goto(BASE, { waitUntil: 'networkidle' }); await p.waitForSelector('.bco-grid');
    const pills = await p.$$eval('.bco-pm input', l => l.map(i => i.value + (i.disabled ? ':off' : '')));
    ok(label + ': the enabled gateway is the only pill', JSON.stringify(pills) === '["cod"]', JSON.stringify(pills));
    ok(label + ': the pay button is enabled', !(await p.$eval('.bco-pay', e => e.disabled)));
    const email = pickup ? 'pickup-test@example.com' : 'test@example.com';
    await p.fill('#bco-name', 'בדיקה אוטומטית'); await p.fill('#bco-phone', '050-1234567'); await p.fill('#bco-email', email);
    if (pickup) { await p.click('label.bk-opt:nth-of-type(2)'); await p.waitForTimeout(1300); ok(label + ': address card hidden for pickup', !(await p.isVisible('[data-sec=addr]'))); }
    else {
      await p.fill('#bco-city', 'חיפה'); await p.fill('#bco-street', 'הנביאים'); await p.fill('#bco-house', '7'); await p.fill('#bco-apt', '3'); await p.fill('#bco-zip', '3303301');
      await p.fill('#bco-coupon', 'bp-test10'); await p.click('[data-act=coupon]'); await p.waitForTimeout(1500);
      ok(label + ': coupon applied (total 163)', (await p.textContent('[data-v=total]')).replace(/\s/g, '').startsWith('163'), await p.textContent('[data-v=total]'));
    }
    await p.fill('#bco-note', 'הערה לבדיקה: ' + label);
    await p.click('.bco-pay');
    await p.waitForURL('**/order-received/**', { timeout: 30000 }).catch(() => {});
    const url = p.url(); const m = /order-received\/(\d+)\//.exec(url);
    ok(label + ': redirected to the order-received page', !!m, url.replace(/key=.*/, 'key=…'));
    if (!m) { console.log('alert:', await p.evaluate(() => (document.querySelector('.bk-alert') || {}).textContent), '| errors:', JSON.stringify(await p.$$eval('.bco-err', l => l.map(e => e.id + ':' + e.textContent).filter(t => !t.endsWith(':'))))); }
    else { orders.push(Number(m[1])); await p.waitForTimeout(1500); await p.screenshot({ path: `${process.env.TMPDIR || '/tmp'}/co-thanks-${label}.png`, fullPage: true }); console.log('thank-you page title:', await p.title(), '| h1/h2:', await p.$$eval('h1,h2', l => l.map(e => e.textContent.trim()).slice(0, 4))); }
    const left = await p.evaluate(async () => { const r = await fetch('/wp-json/wc/store/v1/cart', { credentials: 'same-origin' }); return (await r.json()).items_count; });
    ok(label + ': the cart is empty after the order', left === 0, String(left));
    ok(label + ': no JS errors', errs.length === 0, JSON.stringify(errs));
    await ctx.close();
  }
  await flow('delivery', false); await flow('pickup', true);
  console.log('ORDERS ' + JSON.stringify(orders)); await b.close();
})();
