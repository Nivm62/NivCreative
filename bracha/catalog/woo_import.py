#!/usr/bin/env python3
"""Import the Bracha catalog (products.he.json) into WooCommerce on bracha.unitor.co.il as DRAFT products.

  woo_import.py --settings   # store prices in ILS ("99 ₪", no decimals); previous values saved to woo_settings_before.json
  woo_import.py              # create/update the 7 products as drafts (idempotent: matched by slug = product id)
  woo_import.py --publish    # ONLY after the owner approved: publish the drafts

Images are the WebP files already in the new site's media library (bracha/migrate-unitor/data/media_map.json).
Auth: Basic header from ~/.claude.json (first mcpServers entry) - never printed.
Prices are the confirmed launch prices (no sale price: the original price is unknown)."""
import json, os, sys, urllib.request, urllib.error, html
HERE = os.path.dirname(os.path.abspath(__file__))
SITE = 'https://bracha.unitor.co.il/wp-json/wc/v3/'
AUTH = list(json.load(open(os.path.expanduser('~/.claude.json')))['mcpServers'].values())[0]['headers']['Authorization']
H = {'Authorization': AUTH, 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'}
P = json.load(open(os.path.join(HERE, 'products.he.json'), encoding='utf-8'))
MEDIA = json.load(open(os.path.join(HERE, '../migrate-unitor/data/media_map.json')))
media_by_name = {k.rsplit('/', 1)[1]: v for k, v in MEDIA.items()}

def api(method, path, body=None):
    req = urllib.request.Request(SITE + path, json.dumps(body, ensure_ascii=False).encode() if body is not None else None, H, method=method)
    try: return json.loads(urllib.request.urlopen(req, timeout=120).read())
    except urllib.error.HTTPError as e: sys.exit('HTTP %s on %s %s: %s' % (e.code, method, path, e.read().decode()[:300]))

def settings():
    want = [('general', 'woocommerce_currency', 'ILS'), ('general', 'woocommerce_currency_pos', 'right_space'), ('general', 'woocommerce_price_num_decimals', '0')]
    before = {k: api('GET', 'settings/%s/%s' % (g, k))['value'] for g, k, _ in want}
    path = os.path.join(HERE, 'woo_settings_before.json')
    if not os.path.exists(path): json.dump(before, open(path, 'w'), indent=1)
    for g, k, v in want: print(k, before[k], '->', api('PUT', 'settings/%s/%s' % (g, k), {'value': v})['value'])

def import_products():
    existing = {p['slug']: p for p in api('GET', 'products?status=any&per_page=100')}
    for i, p in enumerate(P['products']):
        img = media_by_name['catalog-%s.webp' % p['id']]
        body = {'name': p['title'], 'slug': p['id'], 'type': 'simple', 'status': 'draft', 'regular_price': str(p['launch_price_ils']),
                'short_description': '<p>%s</p>' % html.escape(p['description']), 'description': '<p>%s</p>' % html.escape(p['description']),
                'catalog_visibility': 'visible', 'menu_order': i,
                'images': [{'id': img['id'], 'alt': p['title'] + ' – תמונת המוצר'}]}
        if p['id'] in existing: r = api('PUT', 'products/%d' % existing[p['id']]['id'], body); act = 'updated'
        else: r = api('POST', 'products', body); act = 'created'
        print(act, r['id'], r['status'], r['slug'], r['price'], '|', r['name'], '| image', r['images'][0]['id'] if r['images'] else None)

def publish():
    for p in api('GET', 'products?status=draft&per_page=100'):
        r = api('PUT', 'products/%d' % p['id'], {'status': 'publish'}); print('published', r['id'], r['name'], r['permalink'])

if '--settings' in sys.argv: settings()
elif '--publish' in sys.argv: publish()
else: import_products()
