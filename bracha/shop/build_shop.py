#!/usr/bin/env python3
"""Bracha shop page (bracha.unitor.co.il/shop/): the catalog as pastel cards (the look of the catalog that used to be on the home page), rendered in the browser from the
WooCommerce Store API (shop.js), with the WhatsApp / payment / delivery block under the cards. The golden header is the shared synced pattern (../header).

The shop is rendered by WooCommerce with the `archive-product` template (the shop page, id 9, has no content of its own there), so the page block lives in that template.

  build_shop.py             -> writes shop.block.html and archive-product.template.html only (what --live would save)
  build_shop.py --preview   -> hidden test page /bp-shop-preview/ (password bp-shop-2026), its own template `page-bp-shop-preview`; the real shop is untouched
  build_shop.py --live      -> backs up the `archive-product` template and the shop page title (backups/), then saves the new template and the title "קטלוג המוצרים"
  build_shop.py --revert    -> puts the backups back
  build_shop.py --cleanup   -> deletes the preview page and its template

Auth: ~/.claude.json (never printed)."""
import glob, json, os, re, sys, time, urllib.parse, urllib.request, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__)); BAK = os.path.join(HERE, 'backups'); os.makedirs(BAK, exist_ok=True)
SITE = 'https://bracha.unitor.co.il/wp-json/'
AUTH = list(json.load(open(os.path.expanduser('~/.claude.json')))['mcpServers'].values())[0]['headers']['Authorization']
THEME = 'hostinger-ai-theme'; SHOP_PAGE = 9; TPL_SLUG = 'archive-product'; TITLE = 'קטלוג המוצרים'
PREVIEW_SLUG = 'bp-shop-preview'; PREVIEW_PW = 'bp-shop-2026'
WA_NUMBER = '972535264180'; WA_TEXT = {'order': 'שלום ברכה, אשמח לקבל פרטים ולהזמין מוצרים מהקטלוג.'}

def api(method, path, body=None, ok404=False):
    req = urllib.request.Request(SITE + path, json.dumps(body, ensure_ascii=False).encode() if body is not None else None,
                                 {'Authorization': AUTH, 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'}, method=method)
    try: return json.loads(urllib.request.urlopen(req, timeout=120).read())
    except urllib.error.HTTPError as e:
        if ok404 and e.code in (404, 410): return None
        sys.exit('HTTP %s %s %s: %s' % (e.code, method, path, e.read().decode()[:400]))

# ---- css: every selector gets the "html body" prefix ----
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
    return 'html body ' + sel if sel.startswith('.bshop') else 'html body .bshop ' + sel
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

PAGE_RULES = ('html body{background:#fef7f4}'
              'html body main.bshop-main{margin-block:0!important;padding:0!important}'
              'html body main.bshop-main>*{margin-block:0!important}')

def read(name): return open(os.path.join(HERE, name), encoding='utf-8').read()
def check(name, text, js=False):
    # WordPress runs wptexturize over the page: a raw "&" between a "<" and the next ">" (also inside <script>) becomes "&#038;"; a // comment inside such a span swallows the next line
    bad = [m.start() for m in re.finditer(r'&(?!#?[A-Za-z0-9]+;)', text)]
    if bad: sys.exit('%s has %d raw "&" (first at char %d: %r)' % (name, len(bad), bad[0], text[max(0, bad[0] - 30):bad[0] + 30]))
    if js and re.search(r'(^|[^:\w"\'/])//', text, flags=re.M): sys.exit('%s has a // comment' % name)
def wa(key): return 'https://wa.me/%s?text=%s' % (WA_NUMBER, urllib.parse.quote(WA_TEXT[key]))
def block():
    css, markup, js = read('shop.css'), read('shop_markup.html'), read('shop.js')
    markup = markup.replace('{{WA_PATH}}', read('wa_path.txt').strip()); markup = re.sub(r'\{\{WA:(\w+)\}\}', lambda m: wa(m.group(1)), markup)
    for n, t, j in (('shop.css', css, False), ('shop_markup.html', markup, False), ('shop.js', js, True)): check(n, t, j)
    if '{{' in markup: sys.exit('unresolved placeholder')
    return '<!-- wp:html -->\n<style id="bs-css">\n' + prefixed_css(css) + '\n' + PAGE_RULES + '\n</style>\n' + markup.strip() + '\n<script id="bs-js">\n' + js + '\n</script>\n<!-- /wp:html -->\n'
def header_ref(): return '<!-- wp:block {"ref":%d} /-->' % int(open(os.path.join(HERE, '../header/.block_id')).read())
FOOTER = '<!-- wp:template-part {"slug":"footer","tagName":"footer","theme":"' + THEME + '"} /-->\n'
def template(blk=None, preview=False):
    inner = '\t<!-- wp:post-content {"layout":{"type":"default"}} /-->' if preview else '\t' + blk.replace('\n', '\n\t').rstrip('\t')
    return header_ref() + '\n<!-- wp:group {"tagName":"main","className":"bshop-main","layout":{"type":"default"}} -->\n<main class="wp-block-group bshop-main">\n' + inner + '\n</main>\n<!-- /wp:group -->\n' + FOOTER

def save_template(slug, content, desc):
    tid = THEME + '//' + slug
    if api('GET', 'wp/v2/templates/' + tid + '?context=edit', ok404=True) is None:
        r = api('POST', 'wp/v2/templates', {'slug': slug, 'theme': THEME, 'status': 'publish', 'title': slug.replace('-', ' ').title(), 'description': desc, 'content': content})
    else: r = api('POST', 'wp/v2/templates/' + tid, {'content': content})
    print('saved template', r['id'], r['source'], r['status'])
def stamp(): return str(int(time.time()))
def latest(pattern):
    f = sorted(glob.glob(os.path.join(BAK, pattern))); return f[-1] if f else None

blk = block(); tpl = template(blk)
open(os.path.join(HERE, 'shop.block.html'), 'w', encoding='utf-8').write(blk); open(os.path.join(HERE, 'archive-product.template.html'), 'w', encoding='utf-8').write(tpl)
print('built: block %d bytes, template %d bytes' % (len(blk), len(tpl)))

if '--preview' in sys.argv:
    save_template('page-' + PREVIEW_SLUG, template(preview=True), 'Bracha shop preview (temporary)')
    ex = api('GET', 'wp/v2/pages?slug=%s&status=any&context=edit' % PREVIEW_SLUG)
    body = {'title': 'bp shop preview', 'slug': PREVIEW_SLUG, 'status': 'publish', 'password': PREVIEW_PW, 'content': blk}
    r = api('POST', 'wp/v2/pages/%d' % ex[0]['id'], body) if ex else api('POST', 'wp/v2/pages', body)
    print('preview page', r['id'], r['status'], r['link'], '(password %s)' % PREVIEW_PW)
if '--live' in sys.argv:
    t = api('GET', 'wp/v2/templates/%s//%s?context=edit' % (THEME, TPL_SLUG))
    if 'bshop-main' not in t['content']['raw'] and not latest('template.archive-product.pre-shop.*.html'):
        open(os.path.join(BAK, 'template.archive-product.pre-shop.%s.html' % stamp()), 'w', encoding='utf-8').write(t['content']['raw']); print('backed up the archive-product template')
    pg = api('GET', 'wp/v2/pages/%d?context=edit' % SHOP_PAGE)
    if not latest('shop-page.before.*.json'):
        json.dump({'title': pg['title']['raw']}, open(os.path.join(BAK, 'shop-page.before.%s.json' % stamp()), 'w', encoding='utf-8'), ensure_ascii=False); print('backed up the shop page title')
    save_template(TPL_SLUG, tpl, 'Bracha shop')
    api('POST', 'wp/v2/pages/%d' % SHOP_PAGE, {'title': TITLE}); print('shop page title:', TITLE)
if '--revert' in sys.argv:
    tf = latest('template.archive-product.pre-shop.*.html')
    if not tf: sys.exit('no backups found')
    save_template(TPL_SLUG, open(tf, encoding='utf-8').read(), 'restored')
    pf = latest('shop-page.before.*.json')
    if pf: api('POST', 'wp/v2/pages/%d' % SHOP_PAGE, {'title': json.load(open(pf, encoding='utf-8'))['title']}); print('shop page title restored')
if '--cleanup' in sys.argv:
    for p in api('GET', 'wp/v2/pages?slug=%s&status=any' % PREVIEW_SLUG): api('DELETE', 'wp/v2/pages/%d?force=true' % p['id']); print('preview page deleted:', p['id'])
    print('preview template deleted:', bool(api('DELETE', 'wp/v2/templates/%s//page-%s?force=true' % (THEME, PREVIEW_SLUG), ok404=True)))
