// shared helpers for the cart tests: password login, add/clear items through the Store API, optional local Heebo.
// Google Fonts can be unreachable (cloud sandbox): `npm i @fontsource/heebo` somewhere and set HEEBO_DIR=<that>/node_modules/@fontsource/heebo/files/ to render with the real font.
const fs = require('fs');
const FD = process.env.HEEBO_DIR || '';
const RANGE = { hebrew: 'U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F', latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD' };
function fontCss() {
  let css = '';
  for (const w of [400, 500, 600, 700, 800]) for (const s of ['hebrew', 'latin']) {
    const f = `heebo-${s}-${w}-normal.woff2`; if (!fs.existsSync(FD + f)) continue;
    css += `@font-face{font-family:'Heebo';font-style:normal;font-weight:${w};font-display:swap;src:url(https://fonts.gstatic.com/__local/${f}) format('woff2');unicode-range:${RANGE[s]}}\n`;
  }
  return css;
}
async function setup(ctx) {
  if (!FD) return;
  const css = fontCss();
  await ctx.route('https://fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: css }));
  await ctx.route('https://fonts.gstatic.com/__local/**', r => { const f = r.request().url().split('/').pop(); r.fulfill({ status: 200, contentType: 'font/woff2', body: fs.readFileSync(FD + f), headers: { 'access-control-allow-origin': '*' } }); });
}
async function login(page, url, pw) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const f = await page.$('input[name=post_password]');
  if (f) { await f.fill(pw); await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded' }), page.keyboard.press('Enter')]); }
}
async function addItems(page, ids) {
  return page.evaluate(async (ids) => {
    const base = '/wp-json/wc/store/v1/';
    let r = await fetch(base + 'cart', { credentials: 'same-origin' }); const nonce = r.headers.get('Nonce'); let j = await r.json();
    for (const id of ids) { r = await fetch(base + 'cart/add-item', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Nonce: nonce }, body: JSON.stringify({ id, quantity: 1 }) }); j = await r.json(); }
    return j.items_count;
  }, ids);
}
async function clearCart(page) {
  return page.evaluate(async () => {
    const base = '/wp-json/wc/store/v1/'; let r = await fetch(base + 'cart', { credentials: 'same-origin' }); const nonce = r.headers.get('Nonce'); const j = await r.json();
    for (const it of j.items) await fetch(base + 'cart/remove-item', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Nonce: nonce }, body: JSON.stringify({ key: it.key }) });
    return j.items.length;
  });
}
module.exports = { setup, login, addItems, clearCart };
