#!/usr/bin/env python3
"""Builds the Bracha product-catalog section (native Elementor containers/widgets) and inserts it after the
guides section of the current page build (../template/bracha_template_upgraded.json).

  build_catalog.py            -> publish-safe: neutral heading, no prices ("לקבלת מחיר"), generic WhatsApp text
  build_catalog.py --active   -> launch prices + subtitle + price-question message (ONLY after the owner confirms the offer)
  build_catalog.py --preview  -> adds a draft banner (preview page only)
Output: catalog_page.json (full page content)."""
import json, os, sys, html as _h
from urllib.parse import quote

HERE = os.path.dirname(os.path.abspath(__file__))
ACTIVE = '--active' in sys.argv
PREVIEW = '--preview' in sys.argv
P = json.load(open(os.path.join(HERE, 'products.he.json'), encoding='utf-8'))
AS = json.load(open(os.path.join(HERE, 'assets.json')))
PAGE = json.load(open(os.path.join(HERE, '../template/bracha_template_upgraded.json'), encoding='utf-8'))
WA = P['whatsapp']

_n = [0]
def rid():
    _n[0] += 1
    return '%08x' % (0xca7a0000 + _n[0])
def A(k): return AS[k]
def W(wt, **s): return {"id": rid(), "elType": "widget", "widgetType": wt, "isInner": False, "settings": s, "elements": []}
Z = {"unit": "px", "top": "0", "right": "0", "bottom": "0", "left": "0", "isLinked": True}
def BOX(children, cls='', direction='column', eid=None, **s):
    st = {"content_width": "full", "flex_direction": direction, "padding": Z, "css_classes": cls, "flex_gap": {"unit": "px", "column": "0", "row": "0", "isLinked": True}}
    if eid: st['_element_id'] = eid
    st.update(s); return {"id": rid(), "elType": "container", "isInner": True, "settings": st, "elements": children}
def IMG(key, cls, alt='', deco=True, link=None, **kw):
    a = A(key); s = {"image": {"url": a['url'], "id": a['id'], "size": "", "alt": alt}, "image_size": "full", "_css_classes": cls}
    if deco: s["_attributes"] = "aria-hidden|true"
    if link: s.update(link_to='custom', open_lightbox='no', link=link)
    s.update(kw); return W('image', **s)
def H(text, tag, cls): return W('heading', title=text, header_size=tag, _css_classes=cls)
def T(html, cls=''): return W('text-editor', editor=html, _css_classes=cls)
def BTN(text, url, cls, icon='fab fa-whatsapp'):
    return W('button', text=text, link={"url": url, "is_external": "on", "nofollow": "on"}, _css_classes=cls, selected_icon={"value": icon, "library": "fa-brands"}, icon_align='row')
def ANIM(b): b['settings'].update(animation='fadeInUp', animation_duration='slow'); return b
def wa_link(msg): return WA + '?text=' + quote(msg, safe='')

# ---------------------------------------------------------------- product cards
def card(p):
    t = p['title']
    if ACTIVE:
        msg = p['whatsapp_message']
        price = T('<p><span class="bc-price-l">%s</span><strong class="bc-price-n"><bdi>%s ₪</bdi></strong></p>' % (P['price_label'], p['launch_price_ils']), 'bc-price')
    else:
        msg = 'שלום ברכה, אשמח לקבל פרטים ולהזמין את המוצר: %s.' % t
        price = T('<p><span class="bc-price-ask">לקבלת מחיר</span></p>', 'bc-price')
    img = IMG('products/%s.webp' % p['id'], 'bc-img', alt=t + ' – תמונת המוצר', deco=False,
              link={"url": A('products/%s.webp' % p['id'])['url'], "is_external": "", "nofollow": "", "custom_attributes": "aria-label|הגדלת התמונה: " + t})
    return ANIM(BOX([H(t, 'h3', 'bc-title'), img, T('<p>%s</p>' % _h.escape(p['description']), 'bc-desc'), price,
                     BTN('להזמנה בוואטסאפ', wa_link(msg), 'bc-btn')], 'bc-card'))

# ---------------------------------------------------------------- heading
head_children = [IMG('deco/books-pencils.webp', 'bc-deco bc-books'), IMG('svg/gold-sparkles.svg', 'bc-deco bc-spark'),
                 BOX([H(P['heading'], 'h2', 'bc-h2')], 'bc-ribbon')]
if ACTIVE:
    head_children.append(BOX([T('<p>%s</p>' % P['subtitle'])], 'bc-pill'))
head_children.append(IMG('svg/gold-wave-divider.svg', 'bc-divider') if False else IMG('svg/gold-heart.svg', 'bc-divider'))
head = BOX(head_children, 'bc-head')

# ---------------------------------------------------------------- contact + terms
def term(icon, text): return BOX([IMG('svg/%s.svg' % icon, 'bc-term-ic'), T('<p>%s</p>' % _h.escape(text), 'bc-term-t')], 'bc-term', 'row')
terms = BOX([term('payment', P['payment']), term('receipt', P['terms'][0]), term('delivery', P['terms'][1]), term('receipt', P['terms'][2])], 'bc-terms')
contact_url = WA + '?text=' + quote('שלום ברכה, אשמח לקבל פרטים על המוצרים.', safe='')
contact = ANIM(BOX([H('ברכה ברנס', 'h3', 'bc-brand'), T('<p>מנטורית לגיל הרך ומומחית ברכישת הקריאה</p>', 'bc-tag'),
                    H('לפרטים ולהזמנות בוואטסאפ', 'h4', 'bc-ask'), BTN(P['contact_phone'], contact_url, 'bc-call'), terms], 'bc-contact'))

lightbox = W('html', html='<dialog class="bc-lightbox" aria-label="הגדלת תמונה"><div class="bc-lb-in"><button type="button" class="bc-lb-close" aria-label="סגירת התמונה המוגדלת">×</button>'
                           '<img class="bc-lb-img" alt="" decoding="async"><p class="bc-lb-cap"></p></div></dialog>', _css_classes='bc-lb-w')

inner = [head]
if PREVIEW:
    inner.insert(0, BOX([T('<p>תצוגה מקדימה לאישור: המחירים, מבצע ההשקה והתאריכים טרם אומתו מול ברכה.</p>')], 'bc-draft'))
inner += [BOX([card(p) for p in P['products']], 'bc-grid'), contact, lightbox]

def bgs():
    d, m = A('svg/catalog-desktop.svg'), A('svg/catalog-mobile.svg')
    return {"background_background": "classic", "background_color": "#fff7f1",
            "background_image": {"url": d['url'], "id": d['id'], "size": ""}, "background_position": "center center", "background_repeat": "no-repeat", "background_size": "cover",
            "background_image_mobile": {"url": m['url'], "id": m['id'], "size": ""}, "background_position_mobile": "center top", "background_repeat_mobile": "no-repeat", "background_size_mobile": "cover"}
section = BOX([BOX(inner, 'bc-inner')], 'bracha-catalog', eid='products-catalog', **bgs())

css = open(os.path.join(HERE, 'catalog.css'), encoding='utf-8').read().replace('__RIBBON__', A('svg/gold-title-ribbon.svg')['url'])
js = open(os.path.join(HERE, 'catalog.js'), encoding='utf-8').read()
assets_w = W('html', html='<style>%s</style><script>%s</script>' % (css, js), _css_classes='bc-assets')

# ---------------------------------------------------------------- insert after the guides section
def walk(e, f):
    f(e)
    for c in e.get('elements', []): walk(c, f)
root = PAGE['content'][0]
def cls(e): return (e['settings'].get('css_classes') or e['settings'].get('_css_classes') or '').split()
parent = None
def find_main(e):
    global parent
    if 'b-main' in cls(e): parent = e
walk(root, find_main)
assert parent is not None
anchor = 'b-guides' if any('b-guides' in cls(e) for e in parent['elements']) else 'b-services'
gi = [i for i, e in enumerate(parent['elements']) if anchor in cls(e)][0]
parent['elements'].insert(gi + 1, section)
holder = [e for e in root['elements'] if 'b-style-holder' in cls(e)][0]
holder['elements'].append(assets_w)

out = os.path.join(HERE, 'catalog_page.json')
json.dump(PAGE, open(out, 'w', encoding='utf-8'), ensure_ascii=False)
print('built', os.path.getsize(out), '| active =', ACTIVE, '| preview =', PREVIEW, '| products =', len(P['products']))
