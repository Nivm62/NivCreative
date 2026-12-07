#!/usr/bin/env python3
"""Bracha home page (bracha.unitor.co.il/), built from the mockup of 2026-12-07: hero with the portrait, trust strip, "נעים להכיר", the programs (2x2 cards),
a slider with the real testimonials and a closing banner. One Custom HTML block (markup + CSS + JS) in a new page that becomes the front page.
The golden header is the shared synced pattern (../header, id in ../header/.block_id); anchors #top #about #services #reviews #contact match its menu.

  build_home.py                  -> writes home.page.html and front-page.template.html only (what --live would save)
  build_home.py --upload-assets  -> uploads assets/*.webp (made by make_assets.py) to the media library, ids/urls in assets/uploaded.json
  build_home.py --preview        -> hidden test page /bp-home-preview/ (password bp-home-2026) with its own template `page-bp-home-preview`; the real home is untouched
  build_home.py --live           -> backs up (backups/), saves the new page + the `front-page` template, makes it the front page and puts the old Elementor page (45) in draft
  build_home.py --revert         -> front page back to page 45 (published again), `front-page` template back to the theme file, the new page to draft
  build_home.py --cleanup        -> deletes the preview page and its template

Auth: ~/.claude.json (never printed)."""
import glob, html, json, os, re, sys, time, urllib.parse, urllib.request, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__)); BAK = os.path.join(HERE, 'backups'); os.makedirs(BAK, exist_ok=True); ASSETS = os.path.join(HERE, 'assets')
SITE = 'https://bracha.unitor.co.il/wp-json/'
AUTH = list(json.load(open(os.path.expanduser('~/.claude.json')))['mcpServers'].values())[0]['headers']['Authorization']
THEME = 'hostinger-ai-theme'; OLD_FRONT = 45; TITLE = 'ברכה ברנס'; SLUG = 'home'; OLD_SUFFIX = ' (דף בית ישן, Elementor)'
PREVIEW_SLUG = 'bp-home-preview'; PREVIEW_PW = 'bp-home-2026'
WA_NUMBER = '972535264180'
ABOUT_IMAGE = '03_bracha_with_children_illustrative.webp'   # the photo in the blob of "נעים להכיר" (a media-library file name)
WOMAN_FILE = 'bracha-home-woman-v2.webp'   # the cut-out made by make_assets.py (a new name per version: the media library keeps what was uploaded)
VIDEO_URL = ''   # YouTube link or a video file for the "צפו בסרטון קצר" button. Empty: the button scrolls to "נעים להכיר" (no video exists yet)
WA_TEXT = {'cta': 'שלום ברכה, אשמח לשמוע על ההכנה לכיתה א׳ ולהתאים לילד/ה את המסלול המתאים.',
           'training': 'שלום ברכה, אשמח לשמוע על הכשרת צוותי חינוך (סדנאות והשתלמויות).',
           'prep': 'שלום ברכה, אשמח לשמוע על תוכנית ההכנה המיטבית לכיתה א׳.',
           'parents': 'שלום ברכה, אשמח לשמוע על ליווי הורים בתקופת ההכנה לכיתה א׳.'}

def api(method, path, body=None, ok404=False):
    req = urllib.request.Request(SITE + path, json.dumps(body, ensure_ascii=False).encode() if body is not None else None,
                                 {'Authorization': AUTH, 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'}, method=method)
    try: return json.loads(urllib.request.urlopen(req, timeout=120).read())
    except urllib.error.HTTPError as e:
        if ok404 and e.code in (404, 410): return None
        sys.exit('HTTP %s %s %s: %s' % (e.code, method, path, e.read().decode()[:400]))

# ---- css: every selector gets the "html body" prefix (selectors that already start with .bhome get it without the extra .bhome) ----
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
    return 'html body ' + sel if sel.startswith('.bhome') else 'html body .bhome ' + sel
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

# page frame: the fixed golden header is 100px (124px from 1024px) and the pattern adds a spacer of that height; the hero's sky goes under the header instead
PAGE_RULES = ('html body{background:#fdeaf1}'
              'html body main.bhome-main{margin-top:-100px!important;padding:0!important}'
              '@media(min-width:1024px){html body main.bhome-main{margin-top:-124px!important}}'
              '@media(max-width:700px){html.gh-cart-on body main.bhome-main{margin-top:-134px!important}}'   # the spacer is 34px taller there (floating cart button, header_site.css)
              'html body main.bhome-main>*{margin-block:0!important}'
              '@media(prefers-reduced-motion:no-preference){html:has(.bhome){scroll-behavior:smooth}}')

def read(name): return open(os.path.join(HERE, name), encoding='utf-8').read()
def check_ampersands(name, text):
    # WordPress runs wptexturize over the page: a raw "&" between a "<" and the next ">" (also inside <script>) becomes "&#038;" and breaks the code
    bad = [m.start() for m in re.finditer(r'&(?!#?[A-Za-z0-9]+;)', text)]
    if bad: sys.exit('%s has %d raw "&" (first at char %d: %r): avoid && in scripts, WordPress turns it into &#038;' % (name, len(bad), bad[0], text[max(0, bad[0] - 30):bad[0] + 30]))
def check_js(name, text):
    # wptexturize turns every "<...>" span inside the script into a "tag" and replaces its newlines by spaces: a // comment would then swallow the next line
    if '<' in text: sys.exit('%s contains "<" (use >, Math.min/max or forEach)' % name)
    if re.search(r'(^|[^:\w"\'/])//', text, flags=re.M): sys.exit('%s has a // comment' % name)

MEDIA = {k.rsplit('/', 1)[1]: v['url'] for k, v in json.load(open(os.path.join(HERE, '../migrate-unitor/data/media_map.json'))).items()}
def uploaded():
    f = os.path.join(ASSETS, 'uploaded.json')
    return json.load(open(f)) if os.path.exists(f) else {}
def img_url(name):
    if name in MEDIA: return MEDIA[name]
    u = uploaded()
    if name in u: return u[name]['url']
    sys.exit('image %s is neither in media_map.json nor uploaded (run: build_home.py --upload-assets)' % name)

def wa(key): return 'https://wa.me/%s?text=%s' % (WA_NUMBER, urllib.parse.quote(WA_TEXT[key]))
def heb(t):
    # geresh / gershayim instead of ' and " inside Hebrew words (WordPress would curl the straight ones)
    t = re.sub(r"(?<=[א-ת])'", '׳', t); return re.sub(r'(?<=[א-ת])"(?=[א-ת])', '״', t)
def slides_and_dots():
    revs = json.load(open(os.path.join(HERE, 'reviews.json'), encoding='utf-8')); n = len(revs); sl, dt = [], []
    for i, r in enumerate(revs):
        sl.append('<figure class="bh-slide" role="group" aria-roledescription="שקופית" aria-label="%d מתוך %d"><div class="bh-qcard"><svg class="bh-qmark" aria-hidden="true" focusable="false"><use href="#bh-i-quote"/></svg>'
                  '<blockquote><p class="bh-qtext">%s</p></blockquote><button type="button" class="bh-qmore" aria-expanded="false" hidden>קראו עוד</button>'
                  '<figcaption><span class="bh-av" aria-hidden="true">%s</span><span class="bh-by">%s</span></figcaption></div></figure>'
                  % (i + 1, n, html.escape(heb(r['text']), quote=False), html.escape(r['initial']), html.escape(r['by'], quote=False)))
        dt.append('<button type="button" class="bh-dot" aria-label="המלצה %d מתוך %d" aria-current="%s"></button>' % (i + 1, n, 'true' if i == 0 else 'false'))
    return '\n'.join(sl), ''.join(dt)

def fill(text, sky=False):
    text = text.replace('{{SKY}}', img_url('02_hero_sky_background.webp'))
    if sky: return text
    s, d = slides_and_dots()
    text = text.replace('{{WOMAN}}', img_url(WOMAN_FILE)).replace('{{ABOUT}}', img_url(ABOUT_IMAGE))
    text = text.replace('{{WA_PATH}}', open(os.path.join(HERE, 'wa_path.txt')).read().strip()).replace('{{VIDEO}}', html.escape(VIDEO_URL, quote=True))
    text = text.replace('{{SLIDES}}', s).replace('{{DOTS}}', d)
    return re.sub(r'\{\{WA:(\w+)\}\}', lambda m: wa(m.group(1)), text)

def page_content():
    css, markup, js = fill(read('home.css'), sky=True), fill(read('home_markup.html')), read('home.js')
    for n, t in (('home.css', css), ('home_markup.html', markup), ('home.js', js)): check_ampersands(n, t)
    check_js('home.js', js)
    if '{{' in markup + css: sys.exit('unresolved placeholder: %s' % re.findall(r'\{\{[^}]*\}\}', markup + css)[:3])
    return '<!-- wp:html -->\n<style id="bh-css">\n' + prefixed_css(css) + '\n' + PAGE_RULES + '\n</style>\n' + markup.strip() + '\n<script id="bh-js">\n' + js + '\n</script>\n<!-- /wp:html -->\n'
def header_ref():
    f = os.path.join(HERE, '../header/.block_id')   # the golden header, a synced pattern (template parts are not rendered on this site)
    return '<!-- wp:block {"ref":%d} /-->' % int(open(f).read())
def template():
    return (header_ref() + '\n<!-- wp:group {"tagName":"main","className":"bhome-main","layout":{"type":"default"}} -->\n<main class="wp-block-group bhome-main">\n'
            '\t<!-- wp:post-content {"layout":{"type":"default"}} /-->\n</main>\n<!-- /wp:group -->\n<!-- wp:template-part {"slug":"footer","tagName":"footer","theme":"' + THEME + '"} /-->\n')

def save_template(slug, content, desc):
    tid = THEME + '//' + slug
    if api('GET', 'wp/v2/templates/' + tid + '?context=edit', ok404=True) is None:
        r = api('POST', 'wp/v2/templates', {'slug': slug, 'theme': THEME, 'status': 'publish', 'title': slug.replace('-', ' ').title(), 'description': desc, 'content': content})
    else: r = api('POST', 'wp/v2/templates/' + tid, {'content': content})   # existing template (a theme file gets a custom copy): only the content changes
    print('saved template', r['id'], r['source'], r['status'])
def stamp(): return str(int(time.time()))
def latest(pattern):
    f = sorted(glob.glob(os.path.join(BAK, pattern))); return f[-1] if f else None
def page_id():
    f = os.path.join(HERE, '.page_id')
    if os.path.exists(f): return int(open(f).read())
    ex = api('GET', 'wp/v2/pages?slug=%s&status=any&context=edit' % SLUG)
    return ex[0]['id'] if ex else None

if '--upload-assets' in sys.argv:
    ALT = {WOMAN_FILE: 'ברכה ברנס, מנטורית לגיל הרך'}; CT = {'.webp': 'image/webp', '.png': 'image/png'}; res = uploaded()
    for f in sorted(os.listdir(ASSETS)):
        ext = os.path.splitext(f)[1]
        if f.startswith(('src-', 'uploaded')) or ext not in CT: continue
        if f in res: print('already uploaded:', f, res[f]['url']); continue
        req = urllib.request.Request(SITE + 'wp/v2/media', open(os.path.join(ASSETS, f), 'rb').read(), {'Authorization': AUTH, 'Content-Type': CT[ext], 'User-Agent': 'Mozilla/5.0',
                                     'Content-Disposition': 'attachment; filename="%s"' % f}, method='POST')
        m = json.loads(urllib.request.urlopen(req, timeout=180).read()); res[f] = {'id': m['id'], 'url': m['source_url']}
        if f in ALT: api('POST', 'wp/v2/media/%d' % m['id'], {'alt_text': ALT[f]})
        print('uploaded', f, m['id'], m['source_url'])
    json.dump(res, open(os.path.join(ASSETS, 'uploaded.json'), 'w'), indent=1); sys.exit(0)

page, tpl = page_content(), template()
open(os.path.join(HERE, 'home.page.html'), 'w', encoding='utf-8').write(page); open(os.path.join(HERE, 'front-page.template.html'), 'w', encoding='utf-8').write(tpl)
print('built: page %d bytes, template %d bytes' % (len(page), len(tpl)))

if '--preview' in sys.argv:
    save_template('page-' + PREVIEW_SLUG, tpl, 'Bracha home preview (temporary)')
    ex = api('GET', 'wp/v2/pages?slug=%s&status=any&context=edit' % PREVIEW_SLUG)
    body = {'title': 'bp home preview', 'slug': PREVIEW_SLUG, 'status': 'publish', 'password': PREVIEW_PW, 'content': page}
    r = api('POST', 'wp/v2/pages/%d' % ex[0]['id'], body) if ex else api('POST', 'wp/v2/pages', body)
    print('preview page', r['id'], r['status'], r['link'], '(password %s)' % PREVIEW_PW)
if '--live' in sys.argv:
    st = api('GET', 'wp/v2/settings'); old = api('GET', 'wp/v2/pages/%d?context=edit' % OLD_FRONT)
    if not latest('settings.before.*.json'):
        json.dump({'show_on_front': st['show_on_front'], 'page_on_front': st['page_on_front'], 'old_page_status': old['status'], 'old_page_template': old.get('template'), 'old_page_title': old['title']['raw']},
                  open(os.path.join(BAK, 'settings.before.%s.json' % stamp()), 'w'), indent=1); print('backed up the front page settings')
    t = api('GET', 'wp/v2/templates/%s//front-page?context=edit' % THEME)
    if t['source'] == 'theme' and not latest('template.front-page.orig.*.html'):
        open(os.path.join(BAK, 'template.front-page.orig.%s.html' % stamp()), 'w', encoding='utf-8').write(t['content']['raw']); print('backed up the front-page template')
    pid = page_id(); body = {'title': TITLE, 'slug': SLUG, 'status': 'publish', 'content': page}
    r = api('POST', 'wp/v2/pages/%d' % pid, body) if pid else api('POST', 'wp/v2/pages', body)
    open(os.path.join(HERE, '.page_id'), 'w').write(str(r['id'])); print('home page saved', r['id'], r['status'], r['link'])
    save_template('front-page', tpl, 'Bracha home page')
    api('POST', 'wp/v2/settings', {'show_on_front': 'page', 'page_on_front': r['id']})
    bk = json.load(open(latest('settings.before.*.json'))); api('POST', 'wp/v2/pages/%d' % OLD_FRONT, {'status': 'draft', 'title': bk['old_page_title'].split(OLD_SUFFIX)[0] + OLD_SUFFIX})
    print('front page is now', r['id'], '; the old Elementor page', OLD_FRONT, 'is a draft')
if '--revert' in sys.argv:
    sf = latest('settings.before.*.json')
    if not sf: sys.exit('no backups found')
    b = json.load(open(sf)); api('POST', 'wp/v2/pages/%d' % OLD_FRONT, {'status': b.get('old_page_status', 'publish'), 'title': b.get('old_page_title', TITLE)})
    api('POST', 'wp/v2/settings', {'show_on_front': b['show_on_front'], 'page_on_front': b['page_on_front']}); print('front page is page', b['page_on_front'], 'again')
    print('front-page template reset to the theme file:', bool(api('DELETE', 'wp/v2/templates/%s//front-page?force=true' % THEME, ok404=True)))
    pid = page_id()
    if pid: api('POST', 'wp/v2/pages/%d' % pid, {'status': 'draft'}); print('new home page', pid, 'is a draft')
if '--cleanup' in sys.argv:
    for p in api('GET', 'wp/v2/pages?slug=%s&status=any' % PREVIEW_SLUG): api('DELETE', 'wp/v2/pages/%d?force=true' % p['id']); print('preview page deleted:', p['id'])
    print('preview template deleted:', bool(api('DELETE', 'wp/v2/templates/%s//page-%s?force=true' % (THEME, PREVIEW_SLUG), ok404=True)))
