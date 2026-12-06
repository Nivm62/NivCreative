#!/usr/bin/env python3
"""Bracha pastel product page (mockup of 2026-12-06) as the WooCommerce `single-product` block template of bracha.unitor.co.il.

  build_template_v2.py             -> writes single-product.v2.template.html only
  build_template_v2.py --preview   -> saves it as template `single-product-bp-preview` and (re)creates a hidden, password-protected
                                      test product with slug `bp-preview` - WordPress uses that template ONLY for that product
                                      (password: bp-preview-2026), so real product pages are untouched while iterating
  build_template_v2.py --live      -> saves it as the real `single-product` template (the current one is backed up to backups/ first)
  build_template_v2.py --cleanup   -> deletes the preview template and the test product

Dynamic (from the product): title, short description (mint pill), gallery, price, order button, long description (the "about" card;
hidden when empty), related products. Shared static sections: benefits (6), trust strip (4), footer.
Auth: ~/.claude.json (never printed)."""
import json, os, sys, time, urllib.request, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__)); BAK = os.path.join(HERE, 'backups'); os.makedirs(BAK, exist_ok=True)
SITE = 'https://bracha.unitor.co.il/wp-json/'
AUTH = list(json.load(open(os.path.expanduser('~/.claude.json')))['mcpServers'].values())[0]['headers']['Authorization']
PREVIEW_SLUG, PREVIEW_PW = 'bp-preview', 'bp-preview-2026'

def api(method, path, body=None, ok404=False):
    req = urllib.request.Request(SITE + path, json.dumps(body, ensure_ascii=False).encode() if body is not None else None,
                                 {'Authorization': AUTH, 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'}, method=method)
    try: return json.loads(urllib.request.urlopen(req, timeout=120).read())
    except urllib.error.HTTPError as e:
        if ok404 and e.code == 404: return None
        sys.exit('HTTP %s %s %s: %s' % (e.code, method, path, e.read().decode()[:300]))

css = open(os.path.join(HERE, 'product_v2.css'), encoding='utf-8').read(); js = open(os.path.join(HERE, 'product_v2.js'), encoding='utf-8').read()
WA_ICON = '<svg aria-hidden="true" viewBox="0 0 448 512" xmlns="http://www.w3.org/2000/svg"><path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"/></svg>'
FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;600;700;800&family=Assistant:wght@400;600;700&display=swap">'
HEADER = ('<header class="bp2-header"><button class="bp2-burger" type="button" aria-expanded="false" aria-controls="bp2-menu" aria-label="פתיחת תפריט"><span></span><span></span><span></span></button>'
  '<a class="bp2-logo" href="/" aria-label="ברכה ברנס – לעמוד הבית"><strong>ברכה ברנס</strong><small>למידה · קריאה · ביטחון</small></a>'
  '<a class="bp2-wa" href="https://wa.link/2qo7tw" target="_blank" rel="noopener" data-bp-wa>%s<span>דברו איתי בווטסאפ</span></a>'
  '<nav class="bp2-menu" id="bp2-menu" aria-label="תפריט ראשי"><a href="/#top" tabindex="-1">בית</a><a href="/#about" tabindex="-1">עליי</a><a href="/#products-catalog" tabindex="-1">קטלוג מוצרים</a><a href="/#reviews" tabindex="-1">המלצות</a><a href="/#contact" tabindex="-1">צור קשר</a></nav></header>') % WA_ICON
def ico(paths, extra=''): return '<svg viewBox="0 0 24 24" aria-hidden="true"%s>%s</svg>' % (extra, paths)
STAR = '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8L3.5 9.7l5.9-.8Z"/>'
BRAIN = '<path d="M9.5 4.5A3 3 0 0 0 6.6 7 3.2 3.2 0 0 0 4 10.2c0 1 .4 1.8 1.1 2.4A3.3 3.3 0 0 0 6 18a3 3 0 0 0 3.5 1.9V4.5ZM14.5 4.5A3 3 0 0 1 17.4 7 3.2 3.2 0 0 1 20 10.2c0 1-.4 1.8-1.1 2.4A3.3 3.3 0 0 1 18 18a3 3 0 0 1-3.5 1.9V4.5Z"/><path d="M9.5 9.5H8.3M14.5 9.5h1.2M9.5 14H8M14.5 14H16"/>'
PENCIL = '<path d="m4 20 1-4L16.500 4.500a2 2 0 0 1 3 3L8 19l-4 1ZM14 7l3 3"/>'
BOOK = '<path d="M12 6C9 4 5.500 4 3 5v13c2.500-1 6-1 9 1 3-2 6.500-2 9-1V5c-2.500-1-6-1-9 1ZM12 6v13M5.500 8.500c2 0 4 .4 5 1M5.500 12c2 0 4 .4 5 1M18.500 8.500c-2 0-4 .4-5 1M18.500 12c-2 0-4 .4-5 1"/>'
HEART = '<path d="M12 21 3.600 12.600C.500 9.500 1.600 4.500 5.600 3.600 8.400 3 10.600 4.400 12 6.400 13.400 4.400 15.600 3 18.400 3.600c4 .9 5.100 5.900 2 9Z"/>'
SPROUT = '<path d="M12 21v-9M12 13c-4 0-6-2.500-6-6 4 0 6 2 6 6ZM12 11c0-3 2-5 6-5 0 3.500-2 5-6 5Z"/>'
TARGET = '<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="4.500"/><path d="m11 13 8.500-8.500M16 4h4.500v4.500"/>'
NUM = '<text x="12" y="16.500" text-anchor="middle" font-size="11.500" font-weight="800" font-family="Heebo,sans-serif" fill="#17284d" stroke="none">123</text>'
def tile(tone, paths, label): return '<div class="bp2-tile"><span class="bp2-ic bp2-%s">%s</span><b>%s</b></div>' % (tone, ico(paths), label)
GAIN = ('<h2 class="bp2-h2"><span class="bp2-lines" aria-hidden="true"></span><span class="bp2-h2-t">מה תרוויחו מהמוצר?</span></h2><div class="bp2-gain">'
        + tile('blue', STAR, 'ביטחון עצמי') + tile('lav', BRAIN, 'שיפור קשב וריכוז') + tile('mint', PENCIL, 'מוטוריקה עדינה')
        + tile('rose', NUM, 'הבנה מספרית וחשיבה מתמטית') + tile('blue', BOOK, 'היכרות עם אותיות וצלילים') + tile('lav', HEART, 'מוכנות לקריאה') + '</div>')
def trust(color, paths, label): return '<div>%s<span>%s</span></div>' % (ico(paths, ' stroke="%s"' % color), label)
TRUST = ('<div class="bp2-trust">' + trust('#19a58b', TARGET, 'מותאמת אישית לילדים שמתקשים') + trust('#2eb585', SPROUT, 'ליווי מקצועי, חם ותומך')
         + trust('#e8a93a', BOOK, 'מומחית ברכישת קריאה') + trust('#ee5f9c', HEART, 'חיזוק ביטחון, מסוגלות ועצמאות') + '</div>')
MORE_H = '<h2 class="bp2-h2"><span class="bp2-lines" aria-hidden="true"></span><span class="bp2-h2-t">מוצרים נוספים שעשויים לעניין אתכם</span></h2>'
FOOTER = ('<footer class="bp2-foot"><span class="bp2-fbook" aria-hidden="true"></span><p class="bp2-tag">ברכה ברנס • למידה שמקדמת קריאה, ביטחון והצלחה</p>'
          '<p class="bp2-copy">© ברכה ברנס | כל הזכויות שמורות · Designed by <a href="https://nivcreative.com" target="_blank" rel="noopener">NivCreative</a></p></footer>')
COLLECTION = ('<!-- wp:woocommerce/product-collection {"queryId":0,"query":{"perPage":2,"pages":1,"offset":0,"postType":"product","order":"asc","orderBy":"title","search":"","exclude":[],"inherit":false,"taxQuery":[],"isProductCollectionBlock":true,"featured":false,"woocommerceOnSale":false,"woocommerceStockStatus":["instock","onbackorder"],"woocommerceAttributes":[],"woocommerceHandPickedProducts":[],"filterable":false,"relatedBy":{"categories":true,"tags":true}},"tagName":"div","displayLayout":{"type":"flex","columns":2,"shrinkColumns":false},"dimensions":{"widthType":"fill"},"collection":"woocommerce/product-collection/related","hideControls":["inherit"],"queryContextIncludes":["collection"]} -->\n'
              '<div class="wp-block-woocommerce-product-collection">\n<!-- wp:woocommerce/product-template -->\n<!-- wp:woocommerce/product-image {"showSaleBadge":false,"imageSizing":"thumbnail"} /-->\n'
              '<!-- wp:post-title {"level":3,"isLink":true,"__woocommerceNamespace":"woocommerce/product-collection/product-title"} /-->\n<!-- /wp:woocommerce/product-template -->\n</div>\n<!-- /wp:woocommerce/product-collection -->')

def html(s): return '<!-- wp:html -->\n%s\n<!-- /wp:html -->' % s
def group(cls, inner, tag='div'): return '<!-- wp:group {"tagName":"%s","className":"%s"} -->\n<%s class="wp-block-group %s">\n%s\n</%s>\n<!-- /wp:group -->' % (tag, cls, tag, cls, inner, tag)
text = group('bp2-text', '<!-- wp:post-title {"level":1,"isLink":false,"className":"bp2-title"} /-->\n<!-- wp:woocommerce/product-summary {"className":"bp2-sub"} /-->\n'
             + group('bp2-price', '<!-- wp:paragraph {"className":"bp2-price-label"} -->\n<p class="bp2-price-label">מחיר השקה:</p>\n<!-- /wp:paragraph -->\n<!-- wp:woocommerce/product-price /-->')
             + '\n<!-- wp:woocommerce/add-to-cart-form /-->')
hero = group('bp2-hero', text + '\n' + group('bp2-media', '<!-- wp:woocommerce/product-image-gallery /-->'))
about = group('bp2-about', '<!-- wp:post-content /-->')
more = group('bp2-more', html(MORE_H) + '\n' + COLLECTION)
main = group('bp2-main', '\n'.join(['<!-- wp:woocommerce/store-notices /-->', hero, about, html(GAIN), html(TRUST), more]), 'main')
page = group('bp2-page', '\n'.join([html(FONTS + '\n<style id="bp2-css">\n' + css + '\n</style>'), html(HEADER), main, html(FOOTER), html('<script>\n' + js + '\n</script>')]))
out = os.path.join(HERE, 'single-product.v2.template.html'); open(out, 'w', encoding='utf-8').write(page + '\n')
print('built', len(page), 'bytes ->', os.path.relpath(out, HERE))

def save_template(slug):
    tid = 'hostinger-ai-theme//' + slug
    body = {'slug': slug, 'theme': 'hostinger-ai-theme', 'status': 'publish', 'title': slug.replace('-', ' ').title(), 'description': 'Bracha pastel product page', 'content': page}
    if api('GET', 'wp/v2/templates/' + tid + '?context=edit', ok404=True) is None: r = api('POST', 'wp/v2/templates', body)
    else: r = api('POST', 'wp/v2/templates/' + tid, body)
    print('saved template', r['id'], r['source'], r['status'])

if '--preview' in sys.argv:
    save_template('single-product-' + PREVIEW_SLUG)
    ex = api('GET', 'wc/v3/products?slug=%s&status=any' % PREVIEW_SLUG)
    src = api('GET', 'wc/v3/products?slug=alphabet-puzzle')[0]
    body = {'name': src['name'], 'slug': PREVIEW_SLUG, 'status': 'publish', 'catalog_visibility': 'hidden', 'post_password': PREVIEW_PW, 'regular_price': src['regular_price'],
            'short_description': src['short_description'], 'description': '<p>משחק למידה חווייתי שמכיר לילדים את אותיות האלפבית, את הצלילים שלהן ואת המילים, בעזרת תמונות ותומכי זיכרון ברורים ומזמינים.</p>',
            'images': [{'id': src['images'][0]['id']}]}
    r = api('PUT', 'wc/v3/products/%d' % ex[0]['id'], body) if ex else api('POST', 'wc/v3/products', body)
    print('preview product', r['id'], r['status'], r['permalink'])
if '--live' in sys.argv:
    cur = api('GET', 'wp/v2/templates/hostinger-ai-theme//single-product?context=edit')
    bf = os.path.join(BAK, 'single-product.pre-v2.%d.html' % int(time.time())); open(bf, 'w', encoding='utf-8').write(cur['content']['raw']); print('backup:', os.path.relpath(bf, HERE))
    save_template('single-product')
if '--cleanup' in sys.argv:
    t = api('DELETE', 'wp/v2/templates/hostinger-ai-theme//single-product-%s?force=true' % PREVIEW_SLUG, ok404=True); print('preview template deleted:', bool(t))
    for p in api('GET', 'wc/v3/products?slug=%s&status=any' % PREVIEW_SLUG):
        api('DELETE', 'wc/v3/products/%d?force=true' % p['id']); print('preview product deleted:', p['id'])
