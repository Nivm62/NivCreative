#!/usr/bin/env python3
"""WooCommerce settings the Bracha cart page needs (bracha.unitor.co.il).

  store_settings.py            -> dry run: prints the current values and what would change
  store_settings.py --apply    -> backs up the current state to backups/store_settings_before.json, then applies:
        * shipping zone "ישראל" (country IL) with two methods, as in the cart mockup:
              "משלוח"      flat rate, 15 ₪
              "איסוף עצמי"  local pickup, free
        * store country woocommerce_default_country = IL  (the default customer location is the store base, so rates are
          calculated for a visitor who has not typed an address yet; before this it was US:CA)
        * woocommerce_cart_redirect_after_add = yes  ("להזמנה עכשיו" on a product page now opens the cart)
  store_settings.py --revert   -> restores the saved values and deletes the zone created here

The 15 ₪ delivery price and the free pickup come from the mockup: confirm them with the client.
Auth: ~/.claude.json (never printed)."""
import json, os, sys, urllib.request, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__)); BAK = os.path.join(HERE, 'backups', 'store_settings_before.json')
SITE = 'https://bracha.unitor.co.il/wp-json/'
AUTH = list(json.load(open(os.path.expanduser('~/.claude.json')))['mcpServers'].values())[0]['headers']['Authorization']
ZONE_NAME = 'ישראל'
METHODS = [('flat_rate', {'title': 'משלוח', 'cost': '15', 'tax_status': 'none'}), ('local_pickup', {'title': 'איסוף עצמי', 'cost': '0', 'tax_status': 'none'})]
SETTINGS = [('general', 'woocommerce_default_country', 'IL'), ('products', 'woocommerce_cart_redirect_after_add', 'yes')]

def api(method, path, body=None):
    req = urllib.request.Request(SITE + path, json.dumps(body, ensure_ascii=False).encode() if body is not None else None,
                                 {'Authorization': AUTH, 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'}, method=method)
    try: return json.loads(urllib.request.urlopen(req, timeout=120).read())
    except urllib.error.HTTPError as e: sys.exit('HTTP %s %s %s: %s' % (e.code, method, path, e.read().decode()[:400]))

def current():
    return {'settings': {k: api('GET', 'wc/v3/settings/%s/%s' % (g, k))['value'] for g, k, _ in SETTINGS},
            'zones': [{'id': z['id'], 'name': z['name']} for z in api('GET', 'wc/v3/shipping/zones')]}
def zone_id():
    z = [z for z in api('GET', 'wc/v3/shipping/zones') if z['name'] == ZONE_NAME]
    return z[0]['id'] if z else None

cur = current(); print('current:', json.dumps(cur, ensure_ascii=False))
if '--apply' in sys.argv:
    if not os.path.exists(BAK): json.dump(cur, open(BAK, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print('backup written')
    for g, k, v in SETTINGS: api('PUT', 'wc/v3/settings/%s/%s' % (g, k), {'value': v}); print('set', k, '=', v)
    zid = zone_id()
    if zid is None: zid = api('POST', 'wc/v3/shipping/zones', {'name': ZONE_NAME, 'order': 0})['id']; print('zone created', zid)
    api('PUT', 'wc/v3/shipping/zones/%d/locations' % zid, [{'code': 'IL', 'type': 'country'}])
    have = {m['method_id']: m for m in api('GET', 'wc/v3/shipping/zones/%d/methods' % zid)}
    for order, (mid, st) in enumerate(METHODS, 1):
        if mid in have: api('PUT', 'wc/v3/shipping/zones/%d/methods/%d' % (zid, have[mid]['instance_id']), {'order': order, 'enabled': True, 'settings': st}); print('method updated', mid)
        else: r = api('POST', 'wc/v3/shipping/zones/%d/methods' % zid, {'method_id': mid, 'order': order, 'enabled': True, 'settings': st}); print('method added', mid, r.get('instance_id'))
    for m in api('GET', 'wc/v3/shipping/zones/%d/methods' % zid): print('  ', m['order'], m['method_id'], m['title'], m['enabled'], {k: v.get('value') for k, v in m['settings'].items() if k in ('cost', 'title')})
if '--revert' in sys.argv:
    b = json.load(open(BAK, encoding='utf-8'))
    for g, k, _ in SETTINGS: api('PUT', 'wc/v3/settings/%s/%s' % (g, k), {'value': b['settings'][k]}); print('restored', k, '=', b['settings'][k])
    zid = zone_id()
    if zid is not None: api('DELETE', 'wc/v3/shipping/zones/%d?force=true' % zid); print('zone deleted', zid)
