#!/usr/bin/env python3
"""Catalog v2 (pastel cards, mockup of 2026-12-06) for the home page of bracha.unitor.co.il (page 45).

  build_catalog_v2.py              -> builds from the page's CURRENT data (fetched from the site) into out/ (nothing is written to the site)
  build_catalog_v2.py --preview    -> also writes it to a DRAFT copy of the page (id kept in .preview_page_id; created on first use)
  build_catalog_v2.py --live       -> also writes it to the live page 45 (the previous data is saved first to backups/)

Only the catalog section (container with class `bracha-catalog`) and its style/script widget (`bc-assets`) are replaced; the rest of the page is untouched.
Order, tones and icons follow the mockup. Prices/WhatsApp messages come from ../products.he.json. Images: media already on the new site.
Auth: ~/.claude.json (never printed)."""
import json, os, re, sys, time, html as _h, urllib.request, urllib.error
from urllib.parse import quote
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); BAK = os.path.join(HERE, 'backups'); os.makedirs(OUT, exist_ok=True); os.makedirs(BAK, exist_ok=True)
DATA = os.path.join(HERE, '../../migrate-unitor/data')
SITE = 'https://bracha.unitor.co.il/wp-json/'
AUTH = list(json.load(open(os.path.expanduser('~/.claude.json')))['mcpServers'].values())[0]['headers']['Authorization']
P = json.load(open(os.path.join(HERE, '../products.he.json'), encoding='utf-8'))
MEDIA = {k.rsplit('/', 1)[1]: v for k, v in json.load(open(os.path.join(DATA, 'media_map.json'))).items()}
RASTER = json.load(open(os.path.join(DATA, 'raster_map.json')))
WA = P['whatsapp']
HEADING, SUBTITLE = 'קטלוג המוצרים של ברכה', 'כל המוצרים ללמידה אותיות חווייתית ומוצלחת!'
TITLE_FIX = {'פלקט אותיות יחודי': 'פלקט אותיות ייחודי'}   # spelling as in the mockup
# order, title tone and icon exactly as in the mockup (right-to-left, top-to-bottom)
ORDER = [('alphabet-poster', 'mint', 'star'), ('letter-stories', 'lav', 'book'), ('small-letter-cards', 'pink', 'cards'), ('vowels-kit', 'mint', 'drop'),
         ('alphabet-puzzle', 'mint', 'puzzle'), ('memory-cards', 'lav', 'brain'), ('letter-wheels', 'mint', 'target')]

def api(method, path, body=None):
    req = urllib.request.Request(SITE + path, json.dumps(body, ensure_ascii=False).encode() if body is not None else None,
                                 {'Authorization': AUTH, 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'}, method=method)
    try: return json.loads(urllib.request.urlopen(req, timeout=120).read())
    except urllib.error.HTTPError as e: sys.exit('HTTP %s %s %s: %s' % (e.code, method, path, e.read().decode()[:300]))

_n = [0]
def rid(): _n[0] += 1; return '%08x' % (0xca7a0000 + _n[0])
def W(wt, **s): return {"id": rid(), "elType": "widget", "widgetType": wt, "isInner": False, "settings": s, "elements": []}
Z = {"unit": "px", "top": "0", "right": "0", "bottom": "0", "left": "0", "isLinked": True}
def BOX(children, cls='', direction='column', eid=None, **s):
    st = {"content_width": "full", "flex_direction": direction, "padding": Z, "css_classes": cls, "flex_gap": {"unit": "px", "column": "0", "row": "0", "isLinked": True}}
    if eid: st['_element_id'] = eid
    st.update(s); return {"id": rid(), "elType": "container", "isInner": True, "settings": st, "elements": children}
def IMG(url, mid, cls, alt='', deco=True, link=None):
    s = {"image": {"url": url, "id": mid, "size": "", "alt": alt}, "image_size": "full", "_css_classes": cls}
    if deco: s["_attributes"] = "aria-hidden|true"
    if link: s.update(link_to='custom', open_lightbox='no', link=link)
    return W('image', **s)
def H(text, tag, cls): return W('heading', title=text, header_size=tag, _css_classes=cls)
def T(h, cls=''): return W('text-editor', editor=h, _css_classes=cls)
def BTN(text, url, cls, icon, lib):
    return W('button', text=text, link={"url": url, "is_external": "on", "nofollow": "on"}, _css_classes=cls, selected_icon={"value": icon, "library": lib}, icon_align='row')
def ANIM(b): b['settings'].update(animation='fadeInUp', animation_duration='slow'); return b
def wa_link(msg): return WA + '?text=' + quote(msg, safe='')

products = {p['id']: p for p in P['products']}
def card(pid, tone, icon):
    p = products[pid]; t = TITLE_FIX.get(p['title'], p['title']); m = MEDIA['catalog-%s.webp' % pid]
    msg = p['whatsapp_message'].replace(p['title'], t)
    img = IMG(m['url'], m['id'], 'bc-img' + (' bc-img-cover' if pid == 'letter-stories' else ''), alt=t + ' – תמונת המוצר', deco=False,
              link={"url": m['url'], "is_external": "", "nofollow": "", "custom_attributes": "aria-label|הגדלת התמונה: " + t})
    price = T('<p><span class="bc-price-l">מחיר:</span><strong class="bc-price-n"><bdi>%s ₪</bdi></strong></p>' % p['launch_price_ils'], 'bc-price')
    return ANIM(BOX([H(t, 'h3', 'bc-title bc-t-%s bc-i-%s' % (tone, icon)), T('<p>%s</p>' % re.sub(r'(\d+×\d+)', r'<bdi dir="ltr">\1</bdi>', _h.escape(p['description'])), 'bc-desc'), img, price,
                     BTN('להזמנה', wa_link(msg), 'bc-btn', 'fas fa-shopping-cart', 'fa-solid')], 'bc-card'))

head = BOX([BOX([H(HEADING, 'h2', 'bc-h2')], 'bc-ribbon'), BOX([T('<p>%s</p>' % SUBTITLE)], 'bc-pill')], 'bc-head')
def term(icon, text): return BOX([IMG(RASTER['catalog-%s.svg' % icon]['url'], RASTER['catalog-%s.svg' % icon]['id'], 'bc-term-ic'), T('<p>%s</p>' % _h.escape(text), 'bc-term-t')], 'bc-term', 'row')
terms = BOX([term('payment', P['payment']), term('receipt', P['terms'][0]), term('delivery', P['terms'][1]), term('receipt', P['terms'][2])], 'bc-terms')
contact = ANIM(BOX([H('ברכה ברנס', 'h3', 'bc-brand'), T('<p>מנטורית לגיל הרך ומומחית ברכישת הקריאה</p>', 'bc-tag'), H('לפרטים ולהזמנות בוואטסאפ', 'h4', 'bc-ask'),
                    BTN(P['contact_phone'], WA + '?text=' + quote('שלום ברכה, אשמח לקבל פרטים על המוצרים.', safe=''), 'bc-call', 'fab fa-whatsapp', 'fa-brands'), terms], 'bc-contact'))
lightbox = W('html', html='<dialog class="bc-lightbox" aria-label="הגדלת תמונה"><div class="bc-lb-in"><button type="button" class="bc-lb-close" aria-label="סגירת התמונה המוגדלת">×</button>'
                           '<img class="bc-lb-img" alt="" decoding="async"><p class="bc-lb-cap"></p></div></dialog>', _css_classes='bc-lb-w')
section = BOX([BOX([head, BOX([card(*o) for o in ORDER], 'bc-grid'), contact, lightbox], 'bc-inner')], 'bracha-catalog', eid='products-catalog')
css = open(os.path.join(HERE, 'catalog_v2.css'), encoding='utf-8').read(); js = open(os.path.join(HERE, '../catalog.js'), encoding='utf-8').read()
assets = W('html', html='<style>%s</style><script>%s</script>' % (css, js), _css_classes='bc-assets')

def cls(e): return (e['settings'].get('css_classes') or e['settings'].get('_css_classes') or '').split()
def patch(data):
    done = {'section': 0, 'assets': 0}
    def walk(e):
        kids = e.get('elements', [])
        for i, k in enumerate(kids):
            if 'bracha-catalog' in cls(k) and k['elType'] == 'container': kids[i] = section; done['section'] += 1
            elif 'bc-assets' in cls(k) and k.get('widgetType') == 'html': kids[i] = assets; done['assets'] += 1
            else: walk(k)
    for e in data: walk(e)
    assert done == {'section': 1, 'assets': 1}, done
    return data

live = api('GET', 'wp/v2/pages/45?context=edit'); base = json.loads(live['meta']['_elementor_data'])
new = patch(json.loads(json.dumps(base)))
json.dump(new, open(os.path.join(OUT, 'page45_catalog_v2.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print('built page data:', len(json.dumps(new, ensure_ascii=False)), 'bytes | live page modified', live['modified'])

def write(pid): r = api('POST', 'wp/v2/pages/%s' % pid, {'meta': {'_elementor_data': json.dumps(new, ensure_ascii=False)}}); print('wrote page', r['id'], r['status'])
if '--preview' in sys.argv:
    f = os.path.join(HERE, '.preview_page_id')
    if not os.path.exists(f):
        r = api('POST', 'wp/v2/pages', {'title': 'Catalog v2 preview', 'slug': 'catalog-v2-preview', 'status': 'draft', 'template': 'elementor_canvas',
                                        'meta': {'_elementor_edit_mode': 'builder', '_elementor_template_type': 'wp-page', '_elementor_data': json.dumps(new, ensure_ascii=False)}})
        open(f, 'w').write(str(r['id'])); print('created draft preview page', r['id'])
    else: write(open(f).read().strip())
if '--live' in sys.argv:
    bf = os.path.join(BAK, 'page45.pre-catalog-v2.%d.elementor.json' % int(time.time())); json.dump(base, open(bf, 'w', encoding='utf-8'), ensure_ascii=False); print('backup:', os.path.relpath(bf, HERE))
    write(45)
