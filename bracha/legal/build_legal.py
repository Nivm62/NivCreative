#!/usr/bin/env python3
"""Accessibility statement (/accessibility/, new page) and privacy policy (/privacy-policy/, WordPress's draft page 3) of bracha.unitor.co.il.
The site-wide parts (accessibility menu, privacy notice, footer links) live in site_extras.js/.css and ship inside the golden header pattern: ../header/build_header.py --live.

  build_legal.py          -> writes accessibility.page.html / privacy.page.html only
  build_legal.py --live   -> backs up page 3 to backups/, publishes both pages
  build_legal.py --revert -> page 3 back to its backup, the accessibility page back to draft
Auth: ~/.claude.json (never printed)."""
import glob, json, os, re, sys, time, urllib.request, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__)); BAK = os.path.join(HERE, 'backups'); os.makedirs(BAK, exist_ok=True)
SITE = 'https://bracha.unitor.co.il/wp-json/'
AUTH = list(json.load(open(os.path.expanduser('~/.claude.json')))['mcpServers'].values())[0]['headers']['Authorization']
def api(method, path, body=None):
    req = urllib.request.Request(SITE + path, json.dumps(body, ensure_ascii=False).encode() if body is not None else None, {'Authorization': AUTH, 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'}, method=method)
    try: return json.loads(urllib.request.urlopen(req, timeout=120).read())
    except urllib.error.HTTPError as e: sys.exit('HTTP %s %s %s: %s' % (e.code, method, path, e.read().decode()[:400]))
css = open(os.path.join(HERE, 'legal.css'), encoding='utf-8').read()
def page(name):
    html = open(os.path.join(HERE, name + '.html'), encoding='utf-8').read().strip()
    if re.search(r'&(?!#?[A-Za-z0-9]+;)', html) or '\n\n' in html: sys.exit(name + ': raw & or a blank line (WordPress would rewrite it)')
    return '<!-- wp:html -->\n<style>\n%s\n</style>\n%s\n<!-- /wp:html -->\n' % (css, html)
PAGES = {'accessibility': ('הצהרת נגישות', 'accessibility', None), 'privacy': ('מדיניות פרטיות', 'privacy-policy', 3)}
built = {k: page(k) for k in PAGES}
for k, v in built.items(): open(os.path.join(HERE, k + '.page.html'), 'w', encoding='utf-8').write(v); print('built', k, len(v), 'bytes')
if '--live' in sys.argv:
    cur = api('GET', 'wp/v2/pages/3?context=edit')
    json.dump({'title': cur['title']['raw'], 'content': cur['content']['raw'], 'status': cur['status'], 'slug': cur['slug']}, open(os.path.join(BAK, 'page3.before.%d.json' % int(time.time())), 'w'), ensure_ascii=False)
    r = api('POST', 'wp/v2/pages/3', {'title': PAGES['privacy'][0], 'slug': 'privacy-policy', 'content': built['privacy'], 'status': 'publish'}); print('privacy', r['id'], r['status'], r['link'])
    ex = api('GET', 'wp/v2/pages?slug=accessibility&status=any&context=edit&_fields=id')
    body = {'title': PAGES['accessibility'][0], 'slug': 'accessibility', 'content': built['accessibility'], 'status': 'publish'}
    r = api('POST', 'wp/v2/pages' + ('/%d' % ex[0]['id'] if ex else ''), body); open(os.path.join(HERE, '.accessibility_id'), 'w').write(str(r['id'])); print('accessibility', r['id'], r['status'], r['link'])
if '--revert' in sys.argv:
    fs = sorted(glob.glob(os.path.join(BAK, 'page3.before.*.json')))
    if fs:
        b = json.load(open(fs[0])); api('POST', 'wp/v2/pages/3', {'title': b['title'], 'content': b['content'], 'status': b['status']}); print('page 3 restored')
    f = os.path.join(HERE, '.accessibility_id')
    if os.path.exists(f): api('POST', 'wp/v2/pages/' + open(f).read(), {'status': 'draft'}); print('accessibility page -> draft')
