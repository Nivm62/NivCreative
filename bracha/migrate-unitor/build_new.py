#!/usr/bin/env python3
"""Copy the live Bracha page (nivcreative.com/bracha, page 3691) to bracha.unitor.co.il as a DRAFT.

Source of truth: data/src_elementor_data.json (pulled from the live page).
  - media: data/media_map.json (webp, uploaded to the new site) + data/raster_map.json (SVG -> WebP, because the new
    site blocks SVG uploads) -> every image URL/id is remapped by file name.
  - AOS fix: the new site's Hostinger plugin wraps every Elementor element in `transform` (scroll animations),
    which makes each one a containing block and collapses the absolutely-positioned hero. Neutralised inside
    .bracha-landing, keeping the page's own transforms.
Auth: Basic header read from ~/.claude.json (mcpServers.bracha-elementor) - never printed.
usage: build_new.py [--push]   (without --push only writes data/new_elementor_data.json)"""
import json, os, re, sys, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); D = lambda f: os.path.join(HERE, 'data', f)
SITE = 'https://bracha.unitor.co.il'
MAP, RM, OLD = (json.load(open(D(f), encoding='utf-8')) for f in ('media_map.json', 'raster_map.json', 'old_media.json'))
by_name = {k.rsplit('/', 1)[1]: v for k, v in MAP.items()}
def resolve(url):
    n = url.rsplit('/', 1)[1]; return RM[n] if n.endswith('.svg') else by_name[n]
data = json.load(open(D('src_elementor_data.json'), encoding='utf-8'))
UP = re.compile(r'https://nivcreative\.com/wp-content/uploads/\d{4}/\d{2}/[^\s"\'\\)<>,]+')
def real(x): i = str(x.get('id', '')); return OLD[i]['url'] if i in OLD else x['url']
def walk(x):
    if isinstance(x, dict):
        if isinstance(x.get('url'), str) and 'nivcreative.com/wp-content/uploads' in x['url']:
            r = resolve(real(x)); x['url'], x['id'] = r['url'], r['id']
        for k, v in list(x.items()):
            if isinstance(v, (dict, list)): walk(v)
            elif isinstance(v, str) and 'nivcreative.com/wp-content/uploads' in v: x[k] = UP.sub(lambda m: resolve(m.group(0))['url'], v)
    elif isinstance(x, list):
        for i in x: walk(i)
walk(data)

AOS = """<style id="bracha-compat">
/* Hostinger AOS wraps elements in transform+opacity; neutralise inside the landing (page's own transforms restored below) */
html body .bracha-landing .hostinger-elementor-aos[data-aos][data-aos][data-aos]{transform:none;opacity:1}
html body .bracha-landing .hostinger-elementor-aos[data-aos][data-aos][data-aos].b-header.bracha-golden-header{transform:translateX(-50%)}
html body .bracha-landing .hostinger-elementor-aos[data-aos][data-aos][data-aos].b-hero-kicker{transform:rotate(-2deg)}
html body .bracha-landing .hostinger-elementor-aos[data-aos][data-aos][data-aos].b-hero-kicker2{transform:rotate(-1.5deg)}
html body .bracha-landing .hostinger-elementor-aos[data-aos][data-aos][data-aos]:is(.b-value-card,.b-service-card,.b-guide-card,.bc-card):hover{transform:translateY(-4px)}
/* Baseline of the original site's theme/kit (Astra 17px / 16px / 14.592px at >921 / <=921 / <=544, line-height 1.7; kit button style; no paragraph margin).
   :where() = zero specificity, so every rule of the page itself still wins. */
html body .bracha-landing{font-size:17px;line-height:1.7}
@media(max-width:921px){html body .bracha-landing{font-size:16px}}
@media(max-width:544px){html body .bracha-landing{font-size:14.592px}}
/* Hostinger AI theme zeroes the horizontal padding of every nested full-width container inside <main>; restore Elementor's behaviour
   (explicit padding of the page wins, otherwise the 10px kit default). */
:where(.bracha-landing) .e-con-full.e-child{--padding-left:var(--container-default-padding-left,10px);--padding-right:var(--container-default-padding-right,10px)}
html body .bracha-landing .e-con-full.e-child{--padding-inline-start:var(--padding-left);--padding-inline-end:var(--padding-right)}
/* Elementor 4 applies a widget's _margin to the widget element itself (no .elementor-widget-container any more), which beats the page's own margin-top on the two hero kickers */
html body .bracha-landing .elementor-element.b-hero-kicker,html body .bracha-landing .elementor-element.b-hero-kicker2{margin-top:6px}
@media(max-width:767px){html body .bracha-landing .elementor-element.b-hero-kicker,html body .bracha-landing .elementor-element.b-hero-kicker2{margin-top:4px}}
:where(.bracha-landing) p{margin-block:0}
:where(.bracha-landing) .elementor-widget-text-editor{color:#858d68}
:where(.bracha-landing) button{font-family:inherit;font-size:inherit;line-height:1;letter-spacing:3px;text-transform:uppercase;font-weight:400;color:#fff}
</style>"""
def holder(x):
    if isinstance(x, dict):
        if 'b-style-holder' in (x.get('settings', {}).get('css_classes') or ''): return x
        for v in x.values():
            r = holder(v)
            if r: return r
    elif isinstance(x, list):
        for i in x:
            r = holder(i)
            if r: return r
h = holder(data); w = [e for e in h['elements'] if e.get('widgetType') == 'html'][0]
assert 'bracha-compat' not in w['settings']['html']; w['settings']['html'] += AOS
out = json.dumps(data, ensure_ascii=False)
assert 'nivcreative.com/wp-content' not in out and out.count('data:image') == 1
json.dump(data, open(D('new_elementor_data.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print('built', len(out), 'bytes')
if '--push' in sys.argv:
    AUTH = json.load(open(os.path.expanduser('~/.claude.json')))['mcpServers']['bracha-elementor']['headers']['Authorization']
    pid = open(D('new_page_id')).read().strip()
    req = urllib.request.Request('%s/wp-json/wp/v2/pages/%s' % (SITE, pid), json.dumps({'meta': {'_elementor_data': out}}, ensure_ascii=False).encode(),
                                 {'Authorization': AUTH, 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'}, method='POST')
    r = json.loads(urllib.request.urlopen(req, timeout=120).read()); print('pushed page', r['id'], r['status'])
