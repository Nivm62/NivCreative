#!/usr/bin/env python3
"""Offline-ish preview of the product template while the store is in WooCommerce 'Coming soon' mode (store pages are hidden from visitors).

  preview_replica.py <product_id> <out.html>

Renders the template's dynamic WooCommerce blocks with the real server output (REST block-renderer, as admin), keeps the static markup
as saved, and wraps it in the <head> (theme + WooCommerce styles) of a public store page. Open the result with Playwright to compare
against the mockup. It is a replica: the real page is the one on the site (visible to a logged-in admin / once the store is live)."""
import json, os, re, sys, urllib.error, urllib.parse, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
pid, out = sys.argv[1], sys.argv[2]
AUTH = list(json.load(open(os.path.expanduser('~/.claude.json')))['mcpServers'].values())[0]['headers']['Authorization']
SITE = 'https://bracha.unitor.co.il'
def get(url, auth=True):
    h = {'User-Agent': 'Mozilla/5.0'}
    if auth: h['Authorization'] = AUTH
    return urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=90).read().decode()
prod = json.loads(get('%s/wp-json/wc/v3/products/%s' % (SITE, pid)))
tpl = open(os.path.join(HERE, 'single-product.template.html'), encoding='utf-8').read()

def render(m):
    name, attrs = m.group(1), json.loads(m.group(2) or '{}')
    if '/' not in name: name = 'core/' + name   # core blocks are written without the namespace in block markup
    if name == 'core/post-title':
        lvl = attrs.get('level', 2); tag = 'p' if lvl == 0 else 'h%d' % lvl
        return '<%s class="wp-block-post-title %s">%s</%s>' % (tag, attrs.get('className', ''), prod['name'], tag)
    q = 'context=edit&post_id=%s' % pid
    for k, v in attrs.items(): q += '&attributes[%s]=%s' % (k, urllib.parse.quote(str(v)))
    try: r = json.loads(get('%s/wp-json/wp/v2/block-renderer/%s?%s' % (SITE, name, q)))['rendered']
    except urllib.error.HTTPError as e: print('  (not renderable here: %s -> HTTP %s, left empty)' % (name, e.code)); return ''
    cls = attrs.get('className')
    if cls and 'class="wp-block-' in r and cls not in r.split('>')[0]: r = r.replace('class="wp-block-', 'class="%s wp-block-' % cls, 1)
    return r
body = re.sub(r'<!-- wp:([\w/-]+)( \{.*?\})? /-->', render, tpl)
body = re.sub(r'<!-- /?wp:[^>]*-->\n?', '', body)
body = body.replace('class="wp-block-group ', 'class="wp-block-group is-layout-flow wp-block-group-is-layout-flow ')   # classes WordPress adds when rendering groups
# head + body tag of a public store page (theme + WooCommerce styles); drop its scripts, keep my inline script from the template
page = get('%s/product/%s/' % (SITE, prod['slug']), auth=False)
head = re.search(r'<head>.*?</head>', page, re.S).group(0)
head = re.sub(r'<script\b.*?</script>', '', head, flags=re.S)
body_tag = re.search(r'<body[^>]*>', page).group(0)
open(out, 'w', encoding='utf-8').write('<!DOCTYPE html><html lang="en-US">%s%s<div class="wp-site-blocks">%s</div></body></html>' % (head, body_tag, body))
print('replica for product', pid, prod['name'], '->', out)
