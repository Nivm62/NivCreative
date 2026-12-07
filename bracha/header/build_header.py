#!/usr/bin/env python3
"""The golden floating header of the home page (bracha.unitor.co.il) for every non-Elementor page (product pages, shop, cart, checkout,
my account, order confirmation, posts, 404), so the header looks the same everywhere.

Template parts are NOT rendered on this site's front end (no header/footer part shows on any non-Elementor page, theme or custom), so the header
is stored once as a *synced pattern* (wp_block "Bracha golden header") and referenced from each template with <!-- wp:block {"ref":ID} /-->.

  build_header.py              -> writes header.part.html only
  build_header.py --preview    -> creates/updates the synced pattern (nothing references it yet; ../product/v2 --preview uses it on the test product only)
  build_header.py --live       -> inserts the reference into the templates listed in TEMPLATES (in place of their header part); originals backed up to backups/
  build_header.py --restore-pattern -> puts the newest backup of the pattern (backups/pattern.before.*.html, saved before every change) back
  build_header.py --revert     -> deletes those template overrides (back to the originals)
  build_header.py --cleanup    -> (after --revert) deletes the pattern

The markup/CSS/JS are those of the Elementor header on the home page (rules extracted into ../product/header.css), with links to /#sections.
A spacer under the fixed header keeps content from sliding under it. On product pages the header's WhatsApp button opens a chat about that product.
Auth: ~/.claude.json (never printed)."""
import glob, json, os, re, sys, time, urllib.request, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__)); BAK = os.path.join(HERE, 'backups'); os.makedirs(BAK, exist_ok=True)
DATA = os.path.join(HERE, '../migrate-unitor/data')
SITE = 'https://bracha.unitor.co.il/wp-json/'
AUTH = list(json.load(open(os.path.expanduser('~/.claude.json')))['mcpServers'].values())[0]['headers']['Authorization']
MEDIA = {k.rsplit('/', 1)[1]: v for k, v in json.load(open(os.path.join(DATA, 'media_map.json'))).items()}

def api(method, path, body=None, ok404=False):
    req = urllib.request.Request(SITE + path, json.dumps(body, ensure_ascii=False).encode() if body is not None else None,
                                 {'Authorization': AUTH, 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'}, method=method)
    try: return json.loads(urllib.request.urlopen(req, timeout=120).read())
    except urllib.error.HTTPError as e:
        if ok404 and e.code == 404: return None
        sys.exit('HTTP %s %s %s: %s' % (e.code, method, path, e.read().decode()[:300]))

css = open(os.path.join(HERE, 'header_site.css'), encoding='utf-8').read() + '\n' + open(os.path.join(HERE, '../product/header.css'), encoding='utf-8').read()
js = open(os.path.join(HERE, 'header_site.js'), encoding='utf-8').read()
css += '\n' + open(os.path.join(HERE, '../legal/site_extras.css'), encoding='utf-8').read()   # accessibility menu, privacy notice, legal footer links (../legal)
js += '\n' + open(os.path.join(HERE, '../legal/site_extras.js'), encoding='utf-8').read()
WA_ICON = '<svg aria-hidden="true" class="e-font-icon-svg e-fab-whatsapp" viewBox="0 0 448 512" xmlns="http://www.w3.org/2000/svg"><path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"/></svg>'
FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;600;700;800&family=Assistant:wght@400;600;700&display=swap">'
CART = ('<a class="gh-cart" href="/cart/" data-gh-cart><span class="gh-cart-sr">עגלת הקניות</span><span class="gh-cart-ic" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M2.5 3.5h2.6l2.3 11.2a1.5 1.5 0 0 0 1.5 1.2h8.7a1.5 1.5 0 0 0 1.5-1.1l1.6-6.7H6"/>'
        '<circle cx="9.5" cy="20" r="1.5"/><circle cx="17.5" cy="20" r="1.5"/></svg><b class="gh-cart-n" hidden></b></span><span class="gh-cart-t" aria-hidden="true" hidden><bdi></bdi></span></a>')   # floating cart button (see header_site.css/js)
HEADER = ('<div class="bracha-landing gh-site"><header class="elementor-element e-con-full b-header bracha-golden-header e-flex e-con e-child">'
  '<div class="elementor-element e-con-full gh-clip e-flex e-con e-child"><div class="elementor-element gh-corner elementor-widget elementor-widget-image"><img src="%s" width="520" height="222" alt="" decoding="async"></div></div>'
  '<div class="elementor-element e-con-full b-header-logo gh-logo e-flex e-con e-child"><div class="elementor-element b-logo-img elementor-widget elementor-widget-image"><a href="/" aria-label="ברכה ברנס – לעמוד הבית"><img src="%s" width="360" height="271" alt="ברכה ברנס" decoding="async"></a></div></div>'
  '<div class="elementor-element gh-burger-w elementor-widget elementor-widget-html"><button class="gh-burger" type="button" aria-expanded="false" aria-controls="gh-menu" aria-label="פתיחת תפריט"><span></span><span></span><span></span></button></div>'
  '<div class="elementor-element gh-nav-w elementor-widget elementor-widget-html"><nav class="gh-menu" id="gh-menu" aria-label="תפריט ראשי"><a href="/#top" tabindex="-1">בית</a><a href="/#about" tabindex="-1">עליי</a><a href="/#services" tabindex="-1">תוכניות ומוצרים</a><a href="/#reviews" tabindex="-1">המלצות</a><a href="/#contact" tabindex="-1">צור קשר</a></nav></div>'
  '<div class="elementor-element gh-wa elementor-widget elementor-widget-button"><a class="elementor-button elementor-button-link elementor-size-sm" href="https://wa.link/2qo7tw" target="_blank" rel="nofollow noopener" data-gh-wa><span class="elementor-button-content-wrapper"><span class="elementor-button-icon">%s</span><span class="elementor-button-text">צור קשר</span></span></a></div>'
  '%s</header></div><div class="gh-space" aria-hidden="true"></div>') % (MEDIA['bracha-gold-corner.webp']['url'], MEDIA['bracha-n-logo.webp']['url'], WA_ICON, CART)
part = '<!-- wp:html -->\n%s\n<style id="gh-site-css">\n%s\n</style>\n%s\n<script>\n%s\n</script>\n<!-- /wp:html -->\n' % (FONTS, css, HEADER, js)
out = os.path.join(HERE, 'header.part.html'); open(out, 'w', encoding='utf-8').write(part); print('built', len(part), 'bytes ->', os.path.relpath(out, HERE))

TITLE = 'Bracha golden header'
TEMPLATES = ['archive-product', 'cart', 'page-cart', 'page', 'checkout', 'page-checkout', 'order-confirmation', 'single', 'index', '404', 'no-title', 'product-search-results', 'taxonomy-product_attribute']
def find_block():
    for b in api('GET', 'wp/v2/blocks?per_page=100&status=any&context=edit'):
        if (b.get('title') or {}).get('raw') == TITLE: return b['id']
def save_block():
    bid = find_block(); body = {'title': TITLE, 'content': part, 'status': 'publish'}
    if bid is not None:   # keep what is live before it is replaced (every page shows this pattern, so a bad edit must be reversible: --restore-pattern)
        cur = api('GET', 'wp/v2/blocks/%d?context=edit' % bid)['content']['raw']
        if cur != part and cur not in [open(f, encoding='utf-8').read() for f in glob.glob(os.path.join(BAK, 'pattern.before.*.html'))]:
            bf = os.path.join(BAK, 'pattern.before.%d.html' % int(time.time())); open(bf, 'w', encoding='utf-8').write(cur); print('backed up the live pattern ->', os.path.relpath(bf, HERE))
    r = api('POST', 'wp/v2/blocks' + ('' if bid is None else '/%d' % bid), body); open(os.path.join(HERE, '.block_id'), 'w').write(str(r['id'])); print('synced pattern', r['id'], r['status']); return r['id']
def templates():
    return {t['slug']: t for t in api('GET', 'wp/v2/templates?per_page=100')}
def patch_templates(bid):
    ref = '<!-- wp:block {"ref":%d} /-->' % bid
    for slug in TEMPLATES:
        t = templates().get(slug)
        if not t: print(slug, ': not found'); continue
        raw = api('GET', 'wp/v2/templates/' + t['id'] + '?context=edit')['content']['raw']
        new, n = re.subn(r'<!-- wp:template-part \{[^}]*"slug":"(?:header|checkout-header)"[^}]*\} /-->', ref, raw, count=1)
        if not n: print(slug, ': no header part (left alone)' if ref not in raw else ': already patched'); continue
        bf = os.path.join(BAK, 'template.%s.orig.%d.html' % (slug, int(time.time()))); open(bf, 'w', encoding='utf-8').write(raw)
        r = api('POST', 'wp/v2/templates/' + t['id'], {'content': new}); print(slug, ': header inserted', r['source'])

if '--preview' in sys.argv or '--live' in sys.argv: bid = save_block()
if '--live' in sys.argv: patch_templates(bid)
if '--restore-pattern' in sys.argv:   # put the newest backup of the pattern back (the header of every page)
    fs = sorted(glob.glob(os.path.join(BAK, 'pattern.before.*.html')))
    if not fs: sys.exit('no pattern backups')
    bid = find_block(); r = api('POST', 'wp/v2/blocks/%d' % bid, {'content': open(fs[-1], encoding='utf-8').read()}); print('pattern restored from', os.path.basename(fs[-1]), r['id'])
if '--revert' in sys.argv:
    for slug in TEMPLATES:
        t = templates().get(slug)
        if t and t['source'] == 'custom': print(slug, 'override deleted:', bool(api('DELETE', 'wp/v2/templates/' + t['id'] + '?force=true', ok404=True)))
if '--cleanup' in sys.argv:
    bid = find_block()
    if bid: api('DELETE', 'wp/v2/blocks/%d?force=true' % bid); print('pattern deleted:', bid)
