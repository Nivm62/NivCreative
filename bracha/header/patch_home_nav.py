#!/usr/bin/env python3
"""Home page (Elementor page 45): the header's dropdown wrapper (.gh-nav-w, 364x250px under the header on phones) blocked clicks on content under it
even when the menu was closed. Adds the same pointer-events fix as header_site.css to the page's compat <style>. Idempotent; backup first."""
import json, os, sys, time, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); BAK = os.path.join(HERE, 'backups')
AUTH = list(json.load(open(os.path.expanduser('~/.claude.json')))['mcpServers'].values())[0]['headers']['Authorization']
def api(method, path, body=None):
    req = urllib.request.Request('https://bracha.unitor.co.il/wp-json/' + path, json.dumps(body, ensure_ascii=False).encode() if body is not None else None, {'Authorization': AUTH, 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'}, method=method)
    return json.loads(urllib.request.urlopen(req, timeout=120).read())
RULE = '@media(max-width:1023px){html body .bracha-landing .bracha-golden-header .gh-nav-w{pointer-events:none}html body .bracha-landing .bracha-golden-header.open .gh-nav-w .gh-menu{pointer-events:auto}}\n'
page = api('GET', 'wp/v2/pages/45?context=edit'); raw = page['meta']['_elementor_data']; data = json.loads(raw); hit = [0]
def walk(x):
    if isinstance(x, dict):
        h = x.get('settings', {}).get('html') if x.get('widgetType') == 'html' else None
        if h and '<style id="bracha-compat">' in h and RULE not in h:
            i = h.index('</style>', h.index('<style id="bracha-compat">')); x['settings']['html'] = h[:i] + RULE + h[i:]; hit[0] += 1
        for v in x.values(): walk(v)
    elif isinstance(x, list):
        for i in x: walk(i)
walk(data)
if not hit[0]: sys.exit('nothing to patch (already applied, or the compat style was not found)')
os.makedirs(BAK, exist_ok=True); bf = os.path.join(BAK, 'page45.pre-nav-fix.%d.elementor.json' % int(time.time())); open(bf, 'w', encoding='utf-8').write(raw); print('backup:', os.path.relpath(bf, HERE))
r = api('POST', 'wp/v2/pages/45', {'meta': {'_elementor_data': json.dumps(data, ensure_ascii=False)}}); print('patched page', r['id'], r['status'])
