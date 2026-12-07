#!/usr/bin/env python3
"""Bracha checkout page (bracha.unitor.co.il/checkout/), built from the mockup of 2026-12-07.

The WooCommerce Checkout block is replaced by one Custom HTML block (markup + CSS + JS) that renders the order form in Hebrew and places the order through the
WooCommerce Store API (see checkout.js). The cart page's CSS is reused (../cart/cart.css) and extended (checkout.css). The golden header is the shared synced
pattern (../header). Payment methods are whatever WooCommerce reports as available (bit + credit card of the SUMIT plugin, bank transfer): see README.

  build_checkout.py             -> writes checkout.page.html and page-checkout.template.html only (what --live would save)
  build_checkout.py --preview   -> hidden test page /bp-checkout-preview/ (password bp-checkout-2026) with its own template `page-bp-checkout-preview`;
                               the real checkout page is untouched while iterating
  build_checkout.py --live      -> backs up page 11 (title + content) and the `checkout` + `page-checkout` templates to backups/, then saves the new ones
  build_checkout.py --revert    -> puts back the newest backups (the old Checkout block page and the header-only templates)
  build_checkout.py --cleanup   -> deletes the preview page and its template

Auth: ~/.claude.json (never printed)."""
import glob, json, os, re, sys, time, urllib.request, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__)); BAK = os.path.join(HERE, 'backups'); os.makedirs(BAK, exist_ok=True)
SITE = 'https://bracha.unitor.co.il/wp-json/'
AUTH = list(json.load(open(os.path.expanduser('~/.claude.json')))['mcpServers'].values())[0]['headers']['Authorization']
CHECKOUT_PAGE = 11; THEME = 'hostinger-ai-theme'; TITLE = 'תשלום והשלמת הזמנה'
TPL_SLUGS = ['checkout', 'page-checkout']   # WordPress renders the checkout page with `checkout` (resolved by WooCommerce); `page-checkout` is the plugin's alternative, kept in sync
PREVIEW_SLUG = 'bp-checkout-preview'; PREVIEW_PW = 'bp-checkout-2026'

def api(method, path, body=None, ok404=False):
    req = urllib.request.Request(SITE + path, json.dumps(body, ensure_ascii=False).encode() if body is not None else None,
                                 {'Authorization': AUTH, 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'}, method=method)
    try: return json.loads(urllib.request.urlopen(req, timeout=120).read())
    except urllib.error.HTTPError as e:
        if ok404 and e.code in (404, 410): return None
        sys.exit('HTTP %s %s %s: %s' % (e.code, method, path, e.read().decode()[:400]))

# ---- css: every selector gets the "html body" prefix (selectors that already start with .bcart) so theme/WP block styles cannot win ----
def split_sel(s):
    out, depth, cur = [], 0, ''
    for ch in s:
        if ch in '([': depth += 1
        elif ch in ')]': depth -= 1
        if ch == ',' and depth == 0: out.append(cur); cur = ''
        else: cur += ch
    return out + [cur]
def pref(sel):
    sel = sel.strip()
    return 'html body ' + sel if sel.startswith('.bcart') else 'html body .bcart ' + sel
def walk(css):
    out, i = [], 0
    while True:
        j = css.find('{', i)
        if j < 0: break
        head, depth, k = css[i:j].strip(), 1, j + 1
        while depth: depth += (css[k] == '{') - (css[k] == '}'); k += 1
        inner = css[j + 1:k - 1]
        if head.startswith(('@media', '@supports')): out.append(head + '{' + walk(inner) + '}')
        elif head.startswith('@'): out.append(head + '{' + inner + '}')
        else: out.append(','.join(pref(s) for s in split_sel(head)) + '{' + inner + '}')
        i = k
    return '\n'.join(out)
def prefixed_css(css): return walk(re.sub(r'/\*.*?\*/', '', css, flags=re.S))

# WooCommerce prints English notices: "“X” has been added to your cart" after the redirect from a product page (the cart itself is the confirmation) and
# "Checkout is not available whilst your cart is empty" when an empty cart is sent from /checkout/ to /cart/ (the cart says it is empty). Errors stay visible.
NOTICES = ('html body{background:#fdf3f0}'
           'html body main.bcart-main>*{margin-block:0!important}'
           'html body main.bcart-main .woocommerce-message,html body main.bcart-main .woocommerce-info,html body main.bcart-main .wc-block-components-notice-banner.is-success,html body main.bcart-main .wc-block-components-notice-banner.is-info{display:none}'
           'html body main.bcart-main .wc-block-store-notices:not(:has(.wc-block-components-notice-banner:not(.is-success):not(.is-info),.woocommerce-error)){display:none}'
           'html body main.bcart-main .wc-block-store-notices{max-width:1120px;margin-inline:auto!important;padding:12px 14px 0}')

CART_CSS = '../cart/cart.css'
def read(name): return open(os.path.join(HERE, name), encoding='utf-8').read()
def check_ampersands(name, text):
    # WordPress runs wptexturize over the page: a raw "&" between a "<" and the next ">" (also inside <script>) becomes "&#038;" and breaks the code
    bad = [m.start() for m in re.finditer(r'&(?!#?[A-Za-z0-9]+;)', text)]
    if bad: sys.exit('%s has %d raw "&" (first at char %d: %r): avoid && in scripts, WordPress turns it into &#038;' % (name, len(bad), bad[0], text[max(0, bad[0] - 30):bad[0] + 30]))
def page_content():
    check_ampersands('checkout.js', read('checkout.js')); check_ampersands('checkout.css', read('checkout.css')); check_ampersands('cart.css', read(CART_CSS)); check_ampersands('checkout_markup.html', read('checkout_markup.html'))
    return '<!-- wp:html -->\n<style id="bco-css">\n' + prefixed_css(read(CART_CSS)) + '\n' + prefixed_css(read('checkout.css')) + '\n' + NOTICES + '\n</style>\n' + read('checkout_markup.html').strip() + \
           '\n<script id="bco-js">\n' + read('checkout.js') + '\n</script>\n<!-- /wp:html -->\n'
def header_ref():
    f = os.path.join(HERE, '../header/.block_id')   # the golden header, a synced pattern (template parts are not rendered on this site)
    return '<!-- wp:block {"ref":%d} /-->' % int(open(f).read())
def template(preview=False):
    inner = ('<!-- wp:group {"tagName":"main","className":"bcart-main","layout":{"type":"default"}} -->\n<main class="wp-block-group bcart-main">\n'
             + ('' if preview else '\t<!-- wp:woocommerce/store-notices /-->\n') + '\t<!-- wp:post-content {"layout":{"type":"default"}} /-->\n</main>\n<!-- /wp:group -->')
    if not preview: inner = '<!-- wp:woocommerce/page-content-wrapper {"page":"checkout"} -->\n' + inner + '\n<!-- /wp:woocommerce/page-content-wrapper -->'
    return header_ref() + '\n' + inner + '\n<!-- wp:template-part {"slug":"footer","tagName":"footer","theme":"' + THEME + '"} /-->\n'

def save_template(slug, content, desc):
    tid = THEME + '//' + slug
    if api('GET', 'wp/v2/templates/' + tid + '?context=edit', ok404=True) is None:
        r = api('POST', 'wp/v2/templates', {'slug': slug, 'theme': THEME, 'status': 'publish', 'title': slug.replace('-', ' ').title(), 'description': desc, 'content': content})
    else: r = api('POST', 'wp/v2/templates/' + tid, {'content': content})   # existing template: only the content changes
    print('saved template', r['id'], r['source'], r['status'])
def stamp(): return str(int(time.time()))
def latest(pattern):
    f = sorted(glob.glob(os.path.join(BAK, pattern))); return f[-1] if f else None

page, tpl = page_content(), template()
open(os.path.join(HERE, 'checkout.page.html'), 'w', encoding='utf-8').write(page); open(os.path.join(HERE, 'page-checkout.template.html'), 'w', encoding='utf-8').write(tpl)
print('built: page %d bytes, template %d bytes' % (len(page), len(tpl)))

if '--preview' in sys.argv:
    save_template('page-' + PREVIEW_SLUG, template(True), 'Bracha checkout preview (temporary)')
    ex = api('GET', 'wp/v2/pages?slug=%s&status=any&context=edit' % PREVIEW_SLUG)
    body = {'title': 'bp checkout preview', 'slug': PREVIEW_SLUG, 'status': 'publish', 'password': PREVIEW_PW, 'content': page}
    r = api('POST', 'wp/v2/pages/%d' % ex[0]['id'], body) if ex else api('POST', 'wp/v2/pages', body)
    print('preview page', r['id'], r['status'], r['link'], '(password %s)' % PREVIEW_PW)
if '--live' in sys.argv:
    cur = api('GET', 'wp/v2/pages/%d?context=edit' % CHECKOUT_PAGE)
    if 'bco-css' not in cur['content']['raw']:   # keep the very first (Cart block) version; later runs only overwrite our own page
        json.dump({'title': cur['title']['raw'], 'content': cur['content']['raw'], 'status': cur['status']}, open(os.path.join(BAK, 'checkout-page.orig.%s.json' % stamp()), 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print('backed up the Checkout block page')
    for slug in TPL_SLUGS:   # keep the first (pre-checkout) version of each template
        t = api('GET', 'wp/v2/templates/%s//%s?context=edit' % (THEME, slug))
        if 'bcart-main' not in t['content']['raw'] and not latest('template.%s.pre-checkout.*.html' % slug):
            open(os.path.join(BAK, 'template.%s.pre-checkout.%s.html' % (slug, stamp())), 'w', encoding='utf-8').write(t['content']['raw']); print('backed up the %s template' % slug)
    r = api('POST', 'wp/v2/pages/%d' % CHECKOUT_PAGE, {'title': TITLE, 'content': page}); print('checkout page saved', r['id'], r['status'], r['link'])
    for slug in TPL_SLUGS: save_template(slug, tpl, 'Bracha checkout page')
if '--revert' in sys.argv:
    pf = latest('checkout-page.orig.*.json')
    if not pf: sys.exit('no backups found')
    b = json.load(open(pf, encoding='utf-8')); api('POST', 'wp/v2/pages/%d' % CHECKOUT_PAGE, {'title': b['title'], 'content': b['content']}); print('restored the Checkout block page from', os.path.basename(pf))
    for slug in TPL_SLUGS:
        tf = latest('template.%s.pre-checkout.*.html' % slug)
        if tf: save_template(slug, open(tf, encoding='utf-8').read(), 'restored')
        else: print('no backup of the %s template' % slug)
if '--cleanup' in sys.argv:
    for p in api('GET', 'wp/v2/pages?slug=%s&status=any' % PREVIEW_SLUG): api('DELETE', 'wp/v2/pages/%d?force=true' % p['id']); print('preview page deleted:', p['id'])
    print('preview template deleted:', bool(api('DELETE', 'wp/v2/templates/%s//page-%s?force=true' % (THEME, PREVIEW_SLUG), ok404=True)))
