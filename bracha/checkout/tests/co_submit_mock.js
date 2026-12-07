// The order submission of the checkout page against a STUBBED Store API: nothing is sent to the server, no order is created.
// The cart answers get payment_methods = ['cod'] injected, and POST /checkout is answered by this script, which also checks the request body.
//   CO_URL=https://bracha.unitor.co.il/bp-checkout-preview/ NODE_PATH=$(npm root -g) node tests/co_submit_mock.js
const { chromium } = require('playwright'); const L = require('./cart_lib.js');
const BASE = process.env.CO_URL || 'https://bracha.unitor.co.il/bp-checkout-preview/', PW = 'bp-checkout-2026';
const ok = (name, cond, extra) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + extra : '')); if (!cond) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'he-IL' }); await L.setup(ctx);
  const p = await ctx.newPage(); const errs = []; let posts = []; let next = null;
  p.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource|status of 4/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await L.login(p, BASE, PW); await L.clearCart(p); await L.addItems(p, [85, 86]); await p.evaluate(() => sessionStorage.clear());
  // cart answers: pretend that Cash on delivery is available
  await p.route(/\/wc\/store\/v1\/cart(\/[a-z-]+)?(\?.*)?$/, async route => { const resp = await route.fetch(); let json = null; try { json = await resp.json(); } catch (e) { return route.fulfill({ response: resp }); } if (json) { if (json.items) json.payment_methods = ['cod']; } route.fulfill({ response: resp, json }); });
  // the order itself: never reaches the server
  await p.route(/\/wc\/store\/v1\/checkout(\?.*)?$/, async route => { const rq = route.request(); if (rq.method() !== 'POST') return route.continue(); posts.push(JSON.parse(rq.postData() || '{}')); const r = next || { status: 200, json: { order_id: 4242, order_key: 'wc_order_mock', payment_result: { payment_status: 'success', redirect_url: 'https://bracha.unitor.co.il/?mock-thanks=1' } } }; route.fulfill({ status: r.status, contentType: 'application/json', body: JSON.stringify(r.json) }); });
  await p.route('**/?mock-thanks=1', route => route.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>thanks</body></html>' }));
  await p.goto(BASE, { waitUntil: 'networkidle' }); await p.waitForSelector('.bco-grid');
  ok('cod is the only payment pill and the button is enabled', JSON.stringify(await p.$$eval('.bco-pm input', l => l.map(i => i.value))) === '["cod"]' && !(await p.$eval('.bco-pay', e => e.disabled)));
  await p.fill('#bco-name', 'ישראל ישראלי'); await p.fill('#bco-phone', '050-1234567'); await p.fill('#bco-email', 'test@example.com'); await p.fill('#bco-note', 'להשאיר ליד הדלת');
  await p.fill('#bco-city', 'חיפה'); await p.fill('#bco-street', 'הנביאים'); await p.fill('#bco-house', '7'); await p.fill('#bco-apt', '3');
  // 1) API says: invalid e-mail / phone => inline errors
  next = { status: 400, json: { code: 'rest_invalid_param', message: 'Invalid parameter(s): billing_address', data: { status: 400, details: { billing_address: { code: 'invalid_email', message: 'The provided email address is not valid' }, shipping_address: { code: 'invalid_phone', message: 'x' } } } } };
  await p.click('.bco-pay'); await p.waitForTimeout(700);
  ok('API address errors become inline errors', (await p.textContent('#bco-e-email')).includes('דוא') && (await p.textContent('#bco-e-phone')).includes('טלפון'), (await p.textContent('#bco-e-email')) + ' | ' + (await p.textContent('#bco-e-phone')));
  ok('the pay button is usable again', !(await p.$eval('.bco-pay', e => e.disabled)));
  // 2) payment failure
  await p.fill('#bco-email', 'test@example.com'); await p.fill('#bco-phone', '050-1234567');
  next = { status: 200, json: { order_id: 4243, payment_result: { payment_status: 'failure', payment_details: [{ key: 'errorMessage', value: 'הכרטיס נדחה' }] } } };
  await p.click('.bco-pay'); await p.waitForTimeout(700);
  ok('payment failure message is shown', (await p.textContent('.bk-alert')).includes('הכרטיס נדחה'), await p.textContent('.bk-alert'));
  // 3) payment method disabled
  next = { status: 400, json: { code: 'woocommerce_rest_checkout_payment_method_disabled', message: 'Cash on delivery is not available for this order', data: { status: 400 } } };
  await p.click('.bco-pay'); await p.waitForTimeout(800);
  ok('disabled payment method: Hebrew message', (await p.textContent('.bk-alert')).includes('אמצעי התשלום שנבחר אינו זמין'), await p.textContent('.bk-alert'));
  // 4) success: delivery order
  next = null; posts = [];
  await p.click('.bco-pay'); await p.waitForURL('**/?mock-thanks=1', { timeout: 15000 }).catch(() => {});
  ok('success redirects to the url of the answer', p.url().endsWith('?mock-thanks=1'), p.url());
  const d = posts[0] || {};
  ok('payload: payment method, note, no account', d.payment_method === 'cod' && d.customer_note === 'להשאיר ליד הדלת' && d.create_account === false, JSON.stringify({ pm: d.payment_method, note: d.customer_note, acc: d.create_account }));
  ok('payload: billing address', JSON.stringify(d.billing_address) === JSON.stringify({ first_name: 'ישראל', last_name: 'ישראלי', company: '', address_1: 'הנביאים 7', address_2: 'דירה 3', city: 'חיפה', state: '', postcode: '0000000', country: 'IL', phone: '050-1234567', email: 'test@example.com' }), JSON.stringify(d.billing_address));
  ok('payload: shipping address has no e-mail', d.shipping_address ? d.shipping_address.email === undefined && d.shipping_address.address_1 === 'הנביאים 7' : false, JSON.stringify(d.shipping_address));
  // 5) pickup: placeholders, no address typed
  await p.goto(BASE, { waitUntil: 'networkidle' }); await p.waitForSelector('.bco-grid'); posts = [];
  await p.fill('#bco-name', 'ישראל ישראלי'); await p.fill('#bco-phone', '050-1234567'); await p.fill('#bco-email', 'test@example.com');
  await p.click('label.bk-opt:nth-of-type(2)'); await p.waitForTimeout(1300);
  await p.click('.bco-pay'); await p.waitForURL('**/?mock-thanks=1', { timeout: 15000 }).catch(() => {});
  const q = posts[0] || {};
  ok('pickup payload: placeholders instead of an address', q.billing_address ? q.billing_address.address_1 === 'איסוף עצמי' && q.billing_address.city === 'איסוף עצמי' && q.billing_address.postcode === '0000000' && q.billing_address.address_2 === '' : false, JSON.stringify(q.billing_address));
  // 6) a double click sends one order only
  await p.goto(BASE, { waitUntil: 'networkidle' }); await p.waitForSelector('.bco-grid'); posts = [];
  await p.fill('#bco-name', 'ישראל ישראלי'); await p.fill('#bco-phone', '050-1234567'); await p.fill('#bco-email', 'test@example.com');
  await p.click('label.bk-opt:nth-of-type(1)'); await p.waitForTimeout(1300); await p.fill('#bco-city', 'חיפה'); await p.fill('#bco-street', 'הנביאים'); await p.fill('#bco-house', '7');
  next = { status: 200, json: { order_id: 1, payment_result: { payment_status: 'success', redirect_url: 'https://bracha.unitor.co.il/?mock-thanks=1' } } };
  await p.dblclick('.bco-pay'); await p.waitForTimeout(1500);
  ok('double click sends one request', posts.length === 1, String(posts.length));
  console.log('page errors:', JSON.stringify(errs)); ok('no JS errors', errs.length === 0);
  await L.clearCart(p).catch(() => {}); await b.close();
})();
