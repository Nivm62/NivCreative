#!/usr/bin/env python3
"""Builds the WooCommerce single-product block template for bracha.unitor.co.il (golden Bracha design, like the mockup).

  build_template.py            -> writes single-product.template.html (block markup, dynamic WooCommerce blocks inside)
  build_template.py --push     -> also saves it as the site's `single-product` template (a DB override of the plugin default;
                                  delete that override in Appearance > Editor > Templates to go back to the default)

The page is dynamic: title, subtitle (short description), gallery, price and the order button come from the product.
The 3-item features strip is the product *description* written as a list (<ul><li>..</li></ul>); products without a list simply don't show it.
Assets: media already uploaded to the new site (bracha/migrate-unitor/data). Auth for --push: ~/.claude.json (never printed)."""
import json, os, sys, urllib.parse, urllib.request, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, '../migrate-unitor/data')
MEDIA = {k.rsplit('/', 1)[1]: v for k, v in json.load(open(os.path.join(DATA, 'media_map.json'))).items()}
RASTER = json.load(open(os.path.join(DATA, 'raster_map.json')))
KIT = os.path.join(HERE, '../catalog/kit/assets')

def u(name): return MEDIA[name]['url']
css = open(os.path.join(HERE, 'product.css'), encoding='utf-8').read() + '\n' + open(os.path.join(HERE, 'header.css'), encoding='utf-8').read()
wave_svg = open(os.path.join(KIT, 'decorations/footer-wave.svg'), encoding='utf-8').read().strip().replace('<svg ', '<svg preserveAspectRatio="none" ', 1)   # stretch full width
wave = 'data:image/svg+xml,' + urllib.parse.quote(wave_svg)
for k, v in {'__RIBBON__': RASTER['catalog-gold-title-ribbon.svg']['url'], '__BG_M__': RASTER['catalog-catalog-mobile.svg']['url'],
             '__BG_D__': RASTER['catalog-catalog-desktop.svg']['url'], '__HEART__': RASTER['catalog-gold-heart.svg']['url'], '__WAVE__': wave}.items():
    css = css.replace(k, v)
js = open(os.path.join(HERE, 'product.js'), encoding='utf-8').read()

WA_ICON = '<svg aria-hidden="true" viewBox="0 0 448 512" xmlns="http://www.w3.org/2000/svg"><path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"/></svg>'
HEADER = ('<header class="elementor-element e-con-full b-header bracha-golden-header e-flex e-con e-child">'
  '<div class="elementor-element e-con-full gh-clip e-flex e-con e-child"><div class="elementor-element gh-corner elementor-widget elementor-widget-image"><img src="%s" width="520" height="222" alt="" decoding="async"></div></div>'
  '<div class="elementor-element e-con-full b-header-logo gh-logo e-flex e-con e-child"><div class="elementor-element b-logo-img elementor-widget elementor-widget-image"><a href="/" aria-label="ברכה ברנס – לעמוד הבית"><img src="%s" width="360" height="271" alt="ברכה ברנס" decoding="async"></a></div></div>'
  '<div class="elementor-element gh-burger-w elementor-widget elementor-widget-html"><button class="gh-burger" type="button" aria-expanded="false" aria-controls="gh-menu" aria-label="פתיחת תפריט"><span></span><span></span><span></span></button></div>'
  '<div class="elementor-element gh-nav-w elementor-widget elementor-widget-html"><nav class="gh-menu" id="gh-menu" aria-label="תפריט ראשי"><a href="/#top" tabindex="-1">בית</a><a href="/#about" tabindex="-1">עליי</a><a href="/#services" tabindex="-1">תוכניות ומוצרים</a><a href="/#reviews" tabindex="-1">המלצות</a><a href="/#contact" tabindex="-1">צור קשר</a></nav></div>'
  '<div class="elementor-element gh-wa elementor-widget elementor-widget-button"><a class="elementor-button elementor-button-link elementor-size-sm" href="https://wa.link/2qo7tw" target="_blank" rel="nofollow noopener" aria-label="צור קשר בוואטסאפ"><span class="elementor-button-content-wrapper"><span class="elementor-button-icon">%s</span><span class="elementor-button-text">צור קשר</span></span></a></div>'
  '</header>') % (u('bracha-gold-corner.webp'), u('bracha-n-logo.webp'), WA_ICON.replace('<svg ', '<svg class="e-font-icon-svg e-fab-whatsapp" '))
FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700;800&family=Assistant:wght@400;600;700&display=swap">'
WA_LINK = '<a class="bp-wa" href="https://wa.me/972535264180" target="_blank" rel="noopener" data-bp-wa><span>שאלות והזמנות בוואטסאפ</span>%s</a>' % WA_ICON
FOOTER = ('<footer class="bp-foot"><div class="bp-wave" aria-hidden="true"></div><div class="bp-copy"><p>© ברכה ברנס | כל הזכויות שמורות</p><p>Designed by <a href="https://nivcreative.com" target="_blank" rel="noopener">NivCreative</a></p></div></footer>')

def html(s): return '<!-- wp:html -->\n%s\n<!-- /wp:html -->' % s
def group(cls, inner, tag='div'):
    return '<!-- wp:group {"tagName":"%s","className":"%s"} -->\n<%s class="wp-block-group %s">\n%s\n</%s>\n<!-- /wp:group -->' % (tag, cls, tag, cls, inner, tag)

crumbs = group('bp-crumbs', html('<a href="/">דף הבית</a><span class="bp-sep" aria-hidden="true"></span><a href="/#products-catalog">קטלוג מוצרים</a><span class="bp-sep" aria-hidden="true"></span>')
               + '\n<!-- wp:post-title {"level":0,"isLink":false,"className":"bp-crumb-current"} /-->', 'nav').replace('<nav class="wp-block-group bp-crumbs">', '<nav class="wp-block-group bp-crumbs" aria-label="פירורי לחם">')
head = group('bp-head', '<!-- wp:post-title {"level":1,"isLink":false,"className":"bp-title"} /-->\n<!-- wp:woocommerce/product-summary {"className":"bp-sub"} /-->')
media = group('bp-media', '<!-- wp:woocommerce/product-image-gallery /-->')
features = group('bp-features', '<!-- wp:post-content /-->')
price = group('bp-price', '<!-- wp:paragraph {"className":"bp-price-label"} -->\n<p class="bp-price-label">מחיר השקה</p>\n<!-- /wp:paragraph -->\n<!-- wp:woocommerce/product-price /-->')
buy = group('bp-buy', price + '\n<!-- wp:woocommerce/add-to-cart-form /-->\n' + html(WA_LINK))
layout = group('bp-layout', '\n'.join([head, media, features, buy]))
main = group('bp-main', '<!-- wp:woocommerce/store-notices /-->\n' + crumbs + '\n' + layout, 'main')
page = group('bp-page bracha-landing', '\n'.join([html(FONTS + '\n<style id="bp-css">\n' + css + '\n</style>'), html(HEADER), main, html(FOOTER), html('<script>\n' + js + '\n</script>')]))
out = os.path.join(HERE, 'single-product.template.html'); open(out, 'w', encoding='utf-8').write(page + '\n')
print('built', len(page), 'bytes ->', os.path.relpath(out))

if '--push' in sys.argv:
    auth = list(json.load(open(os.path.expanduser('~/.claude.json')))['mcpServers'].values())[0]['headers']['Authorization']
    body = {'slug': 'single-product', 'theme': 'hostinger-ai-theme', 'status': 'publish', 'title': 'Single Product', 'description': 'Bracha golden product page', 'content': page}
    req = urllib.request.Request('https://bracha.unitor.co.il/wp-json/wp/v2/templates/hostinger-ai-theme//single-product', json.dumps(body, ensure_ascii=False).encode(),
                                 {'Authorization': auth, 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'}, method='POST')
    try:
        r = json.loads(urllib.request.urlopen(req, timeout=120).read()); print('saved template:', r['id'], r['source'], r['status'])
    except urllib.error.HTTPError as e: sys.exit('HTTP %s: %s' % (e.code, e.read().decode()[:400]))
