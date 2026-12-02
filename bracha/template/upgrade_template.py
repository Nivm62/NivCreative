#!/usr/bin/env python3
"""Upgrade the supplied Elementor template (fixed copy) with the uploaded asset package:
SVG icons, native backgrounds (desktop + mobile), waves, logo, service thumbnails, animations,
a11y fixes. Output: bracha_template_upgraded.json. Structure/classes of the supplied template are kept."""
import copy, json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(HERE, 'bracha_elementor_template.fixed.json')))
root = d['content'][0]
U = 'https://nivcreative.com/wp-content/uploads/2026/11/'
M = {  # id, file
 'sky': (3671, '02_hero_sky_background.webp'), 'wave12': (3681, '12_pastel_wave_mint.webp'), 'bokeh': (3682, '13_soft_cream_bokeh.webp'),
 'wave14': (3683, '14_pastel_wave_gold.webp'), 'm7': (3685, 'bracha-bg-m7.webp'), 'm8': (3686, 'bracha-bg-m8.webp'), 'm9': (3687, 'bracha-bg-m9.webp'),
 'm10': (3688, 'bracha-bg-m10.webp'), 'm11': (3689, 'bracha-bg-m11.webp'), 'logo': (3690, 'bracha-logo-3.webp'), 'mark': (3650, '15_logo_symbol_without_text.webp'),
 'nhero': (3712, 'bracha-n-hero4.webp'), 'nlogo': (3695, 'bracha-n-logo.webp'), 's_about': (3696, 'bracha-n-s_about.webp'), 's_services': (3697, 'bracha-n-s_services.webp'), 's_final': (3698, 'bracha-n-s_final.webp'),
 'svc1': (3673, '04_child_writing.webp'), 'svc2': (3674, '05_blank_wooden_blocks.webp'), 'svc3': (3675, '06_open_educational_books.webp')}
ICON = {'fas fa-bullseye': (3664, 'icon_target.svg'), 'fas fa-book-open': (3658, 'icon_open_book.svg'), 'fas fa-seedling': (3662, 'icon_sprout.svg'),
        'far fa-heart': (3656, 'icon_heart.svg'), 'fas fa-graduation-cap': (3654, 'icon_graduation_cap.svg'), 'fas fa-trophy': (3666, 'icon_trophy.svg'),
        'far fa-calendar-alt': (3652, 'icon_calendar.svg'), 'fas fa-users': (3660, 'icon_people.svg')}
_n = [0]
def rid():
    _n[0] += 1; return 'c0%06x' % (0xa00000 + _n[0])
def url(k): return U + M[k][1]
def img(k, cls='', hidden=True, **kw):
    s = {"image": {"url": url(k), "id": M[k][0], "size": "", "alt": ""}, "image_size": "full", "_css_classes": cls}
    if hidden: s["_attributes"] = "aria-hidden|true"
    s.update(kw); return {"id": rid(), "elType": "widget", "widgetType": "image", "isInner": False, "settings": s, "elements": []}
def bg(k, mk=None, overlay=None):
    s = {"background_background": "classic"}
    if k: s.update({"background_image": {"url": url(k), "id": M[k][0], "size": ""}, "background_position": "center center", "background_repeat": "no-repeat", "background_size": "cover"})
    if mk: s.update({"background_image_mobile": {"url": url(mk), "id": M[mk][0], "size": ""}, "background_position_mobile": "center top", "background_size_mobile": "100% 100%", "background_repeat_mobile": "no-repeat"})
    if overlay: s.update({"background_overlay_background": "classic", "background_overlay_color": overlay})
    return s
def box(children, cls, gap=0, inner=True):
    z = {"unit": "px", "top": "0", "right": "0", "bottom": "0", "left": "0", "isLinked": True}
    return {"id": rid(), "elType": "container", "isInner": inner, "elements": children, "settings": {"content_width": "full", "flex_direction": "column", "padding": z,
            "flex_gap": {"unit": "px", "column": str(gap), "row": str(gap), "isLinked": True}, "css_classes": cls}}
def mbg(k, color):
    return {"background_background": "classic", "background_color": color, "background_image_mobile": {"url": url(k), "id": M[k][0], "size": ""},
            "background_position_mobile": "top center", "background_repeat_mobile": "no-repeat", "background_size_mobile": "initial",
            "background_bg_width_mobile": {"unit": "%", "size": 100, "sizes": []}}
def cls_of(e): return e['settings'].get('css_classes') or e['settings'].get('_css_classes') or ''
def walk(e, f, parent=None):
    f(e, parent)
    for c in list(e.get('elements', [])): walk(c, f, e)
def find(cls):
    out = []
    walk(root, lambda e, p: out.append(e) if cls in cls_of(e).split() else None); return out
def anim(e): e['settings'].update(animation='fadeInUp', animation_duration='slow')

# --- icons -> uploaded SVG image widgets, decorative
def swap_icons(e, p):
    for i, c in enumerate(e.get('elements', [])):
        if c['elType'] == 'widget' and c['widgetType'] == 'icon':
            v = c['settings']['selected_icon']['value']
            mid, f = ICON[v]
            e['elements'][i] = {"id": rid(), "elType": "widget", "widgetType": "image", "isInner": False, "elements": [],
              "settings": {"image": {"url": U + f, "id": mid, "size": "", "alt": ""}, "image_size": "full", "_css_classes": "b-ic", "_attributes": "aria-hidden|true"}}
walk(root, swap_icons)

# --- header: logo image instead of text
hl = find('b-header-logo')[0]
hl['elements'] = [{"id": rid(), "elType": "widget", "widgetType": "image", "isInner": False, "elements": [],
   "settings": {"image": {"url": url('nlogo'), "id": M['nlogo'][0], "size": "", "alt": ""}, "image_size": "full", "_css_classes": "b-logo-img"}}]
menu = [c for c in find('b-header')[0]['elements'] if c.get('widgetType') == 'html'][0]

menu['settings']['html'] = menu['settings']['html'].replace('<a href="#reviews">', '<a href="#guides">חוברות ומדריכים</a><a href="#reviews">',1)

# --- elegant golden floating header (bracha-golden-header): ribbon + logo + burger + nav + WhatsApp, all separate editable elements
CORNER = {"id": 4067, "url": U + "bracha-gold-corner.webp"}
NAVL = [('בית', '#top'), ('עליי', '#about'), ('תוכניות ומוצרים', '#services'), ('המלצות', '#reviews'), ('צור קשר', '#contact')]
hdr = find('b-header')[0]
hdr['settings']['css_classes'] = 'b-header bracha-golden-header'
corner_w = {"id": rid(), "elType": "widget", "widgetType": "image", "isInner": False, "elements": [], "settings": {"image": {"url": CORNER['url'], "id": CORNER['id'], "size": "", "alt": ""}, "image_size": "full", "_css_classes": "gh-corner", "_attributes": "aria-hidden|true"}}
ribbon_clip = box([corner_w], 'gh-clip', 0)
hl['settings']['css_classes'] = 'b-header-logo gh-logo'
hl['elements'][0]['settings']['link'] = {"url": "#top", "is_external": "", "nofollow": ""}
burger_w = {"id": rid(), "elType": "widget", "widgetType": "html", "isInner": False, "elements": [], "settings": {"_css_classes": "gh-burger-w",
   "html": '<button class="gh-burger" type="button" aria-expanded="false" aria-controls="gh-menu" aria-label="פתיחת תפריט"><span></span><span></span><span></span></button>'}}
nav_w = {"id": rid(), "elType": "widget", "widgetType": "html", "isInner": False, "elements": [], "settings": {"_css_classes": "gh-nav-w",
   "html": '<nav class="gh-menu" id="gh-menu" aria-label="תפריט ראשי">' + ''.join('<a href="%s">%s</a>' % (h, t) for t, h in NAVL) + '</nav>'}}
wa_w = {"id": rid(), "elType": "widget", "widgetType": "button", "isInner": False, "elements": [], "settings": {"text": "צור קשר", "link": {"url": "https://wa.link/2qo7tw", "is_external": "on", "nofollow": "on"},
   "_css_classes": "gh-wa", "selected_icon": {"value": "fab fa-whatsapp", "library": "fa-brands"}, "icon_align": "row"}}
hdr['elements'] = [ribbon_clip, hl, burger_w, nav_w, wa_w]

# --- hero
hero = find('b-hero')[0]; hero['settings'].update(bg('sky', 'nhero')); hero['settings']['_element_id'] = 'top'
hero['elements'].append(img('wave12', 'b-hero-wave'))
for w in hero['elements'][0]['elements'][0]['elements']:  # hero copy widgets
    if w.get('widgetType') == 'button' and 'וואטסאפ' in w['settings']['text']:
        w['settings']['background_color'] = '#00766E'
    t = w['settings'].get('title')
    if t == 'קצת עליי': w['settings']['_css_classes'] = 'b-hero-kicker2'
    if t == 'מנטורית לגיל הרך': w['settings']['title_color'] = '#00756D'

copy = hero['elements'][0]['elements'][0]
byt = {w['settings'].get('title'): w for w in copy['elements'] if w.get('widgetType') == 'heading'}
order = [byt['ברכה ברנס'], byt['מנטורית לגיל הרך'], byt['נעים להכיר'], byt['קצת עליי']]
rest = [w for w in copy['elements'] if w not in order]
lead = [w for w in rest if w.get('widgetType') == 'text-editor']; btns = [w for w in rest if w.get('widgetType') == 'button']
copy['elements'] = [box(order, 'b-hero-titles', 8), box(lead, 'b-hero-lead'), box(btns, 'b-hero-ctas', 12)]

# --- sections

ab = find('b-about')[0]; ab['settings'].update(bg('bokeh', None, None)); ab['settings'].update(mbg('s_about', '#fcf1eb'))
ab['settings'].update({"background_overlay_background": "classic", "background_overlay_color": "#FFFAF5", "background_overlay_opacity": {"unit": "px", "size": 0.62, "sizes": []}, "background_overlay_opacity_mobile": {"unit": "px", "size": 0, "sizes": []}})
ab['settings']['background_image_mobile'] = {"url": url('s_about'), "id": M['s_about'][0], "size": ""}
import copy as _cp
atext = find('b-about-text')[0]; aphoto = find('b-about-photo')[0]
def renew(e):
    e['id'] = rid()
    for c in e.get('elements', []): renew(c)
pm = _cp.deepcopy(aphoto); renew(pm); pm['settings']['css_classes'] = 'b-about-photo-m'
pm['settings'].update(hide_desktop='hidden-desktop', hide_tablet='hidden-tablet'); aphoto['settings'].update(hide_mobile='hidden-mobile')
atext['elements'].insert(2, pm)
svc = find('b-services')[0]; svc['settings'].update(mbg('s_services', '#fbf4ed'))
for card, k in zip(find('b-service-card'), ('svc1', 'svc2', 'svc3')):
    card['elements'] = [c for c in card['elements'] if c.get('widgetType') != 'image']
    tx = box([c for c in card['elements']], 'b-svc-tx', 4)
    ic = {'svc1': 'fas fa-book-open', 'svc2': 'fas fa-bullseye', 'svc3': 'fas fa-users'}[k]
    mid, f = ICON[ic]
    icw = {"id": rid(), "elType": "widget", "widgetType": "image", "isInner": False, "elements": [], "settings": {"image": {"url": U + f, "id": mid, "size": "", "alt": ""}, "image_size": "full", "_css_classes": "b-svc-ic", "_attributes": "aria-hidden|true"}}
    card['elements'] = [icw, img(k, 'b-svc-img'), tx]
    anim(card)
for c in find('b-value-card') + find('b-credential'): anim(c)
find('b-achievements-grid')[0]['settings'].update(animation='fadeInUp', animation_duration='slow')
# reviews: hidden until genuine testimonials exist
import html as _h
rv = find('b-reviews')[0]
title = [c for c in rv['elements'] if c.get('widgetType') == 'heading'][0]
title['settings']['title'] = 'מה הורים מספרים?'; title['settings']['_css_classes'] = 'b-section-title b-rv-title'
def qcard(t):
    body = ''.join('<p>%s</p>' % _h.escape(x) for x in t['text'])
    txt = {"id": rid(), "elType": "widget", "widgetType": "text-editor", "isInner": False, "elements": [], "settings": {"editor": body, "_css_classes": "b-quote-text"}}
    by = {"id": rid(), "elType": "widget", "widgetType": "text-editor", "isInner": False, "elements": [], "settings": {"editor": '<p>' + _h.escape(t['by']) + '</p>', "_css_classes": "b-quote-by"}}
    return box([txt, by], 'b-quote-card', 10)
TESTI = json.load(open(os.path.join(HERE, 'testimonials.json'), encoding='utf-8'))
slider = box([box([qcard(t) for t in TESTI], 'b-quote-grid', 14)], 'b-slider', 0); slider['settings'].update(animation='fadeInUp', animation_duration='slow')
rv['elements'] = [title, slider]
# contact + footer
ct = find('b-contact')[0]; ct['settings'].update(bg('wave14', None)); ct['settings'].update({"background_image_mobile": {"url": url('s_final'), "id": M['s_final'][0], "size": ""},
    "background_position_mobile": "bottom center", "background_repeat_mobile": "no-repeat", "background_size_mobile": "initial", "background_bg_width_mobile": {"unit": "%", "size": 100, "sizes": []}, "background_color": "#fdf4ed"})
foot_w = ct['elements'].pop()  # © text
ct['elements'].insert(0, img('mark', 'b-mark'))
for w in ct['elements']:
    if w.get('widgetType') == 'button': w['settings']['background_color'] = '#00766E'; w['settings']['_css_classes'] = 'b-final-btn'
    if w.get('widgetType') == 'heading': w['settings']['title'] = 'רוצה לשמוע איך גם הילד/ה שלך יוכל/תוכל לפרוח ולהרגיש מוכן/ה לכיתה א׳?'
foot_w['settings']['editor'] = foot_w['settings']['editor'].replace('Designed by <a','<span dir="ltr">Designed by <a').replace('</a>','</a></span>',1)
footer = {"id": rid(), "elType": "container", "isInner": True, "settings": {"padding": {"unit": "px", "top": "0", "right": "0", "bottom": "0", "left": "0", "isLinked": True}, "flex_gap": {"unit": "px", "column": "0", "row": "0", "isLinked": True}, "content_width": "full", "flex_direction": "column", "html_tag": "footer", "css_classes": "b-footer"}, "elements": [foot_w]}
# --- focus areas bar (native: heading + 6 icon/text items)
FOCUS = [(3719, 'confidence', 'ביטחון עצמי ותחושת מסוגלות'), (3720, 'focus', 'שיפור קשב, מיקוד וריכוז'), (3721, 'writing', 'מיומנויות כתיבה ומוטוריקה עדינה'),
         (3722, 'numbers', 'הבנה מספרית וחשיבה מתמטית'), (3723, 'letters', 'היכרות עם אותיות וצלילים'), (3724, 'language', 'מוכנות לקריאה ופיתוח שפה')]
def fitem(i, n, t):
    pic = {"id": rid(), "elType": "widget", "widgetType": "image", "isInner": False, "elements": [], "settings": {"image": {"url": U + 'bracha-focus-' + n + '.webp', "id": i, "size": "", "alt": ""}, "image_size": "full", "_css_classes": "b-focus-ic", "_attributes": "aria-hidden|true"}}
    txt = {"id": rid(), "elType": "widget", "widgetType": "heading", "isInner": False, "elements": [], "settings": {"title": t, "header_size": "h3", "_css_classes": "b-focus-t"}}
    return box([pic, txt], 'b-focus-item', 6)
ftitle = {"id": rid(), "elType": "widget", "widgetType": "heading", "isInner": False, "elements": [], "settings": {"title": "תחומי החיזוק המרכזיים", "header_size": "h2", "_css_classes": "b-focus-title"}}
fgrid = box([fitem(*f) for f in FOCUS], 'b-focus-grid', 10)
fbox = box([ftitle, fgrid], 'b-focus-box', 8); fbox['settings'].update(animation='fadeInUp', animation_duration='slow')
focus = box([fbox], 'b-focus', 0, inner=False)
# --- digital guides / booklets shop area (data-driven from guides.json; add a card in the editor or a row in the JSON)
GJ = json.load(open(os.path.join(HERE, 'guides.json'), encoding='utf-8'))
def gcard(g):
    cover = {"id": rid(), "elType": "widget", "widgetType": "image", "isInner": False, "elements": [], "settings": {"image": {"url": U + g['cover_file'], "id": g['cover_id'], "size": "", "alt": ""}, "image_size": "full", "_css_classes": "b-guide-cover"}}
    tag = {"id": rid(), "elType": "widget", "widgetType": "text-editor", "isInner": False, "elements": [], "settings": {"editor": "<p>מדריך דיגיטלי</p>", "_css_classes": "b-guide-tag"}}
    ttl = {"id": rid(), "elType": "widget", "widgetType": "heading", "isInner": False, "elements": [], "settings": {"title": g['title'], "header_size": "h3", "_css_classes": "b-guide-title"}}
    dsc = {"id": rid(), "elType": "widget", "widgetType": "text-editor", "isInner": False, "elements": [], "settings": {"editor": "<p>" + g['desc'] + "</p>", "_css_classes": "b-guide-desc"}}
    url_ = g.get('url') or GJ['button_url']
    btn = {"id": rid(), "elType": "widget", "widgetType": "button", "isInner": False, "elements": [], "settings": {"text": GJ['button_text'], "link": {"url": url_, "is_external": "on", "nofollow": "on"}, "_css_classes": "b-guide-btn", "button_text_color": "#ffffff", "background_color": "#00766E"}}
    body = box([tag, ttl, dsc, btn], 'b-guide-body', 8)
    c = box([cover, body], 'b-guide-card', 0); c['settings'].update(animation='fadeInUp', animation_duration='slow'); return c
gtitle = {"id": rid(), "elType": "widget", "widgetType": "heading", "isInner": False, "elements": [], "settings": {"title": GJ['title'], "header_size": "h2", "_css_classes": "b-guides-title"}}
gsub = {"id": rid(), "elType": "widget", "widgetType": "text-editor", "isInner": False, "elements": [], "settings": {"editor": "<p>" + GJ['subtitle'] + "</p>", "_css_classes": "b-guides-sub"}}
ggrid = box([gcard(g) for g in GJ['guides']], 'b-guides-grid', 14)
guides = box([box([gtitle, gsub, ggrid], 'b-guides-in', 10)], 'b-guides', 0, inner=False); guides['settings']['_element_id'] = 'guides'
# main landmark wraps hero..contact
kids = root['elements']
kids.insert([i for i, e in enumerate(kids) if 'b-achievements' in cls_of(e).split()][0] + 1 if False else 0, focus) if False else None
idx = [i for i, e in enumerate(kids) if 'b-hero' in cls_of(e).split()][0]
main = {"id": rid(), "elType": "container", "isInner": True, "settings": {"padding": {"unit": "px", "top": "0", "right": "0", "bottom": "0", "left": "0", "isLinked": True}, "flex_gap": {"unit": "px", "column": "0", "row": "0", "isLinked": True}, "content_width": "full", "flex_direction": "column", "html_tag": "main", "css_classes": "b-main"}, "elements": kids[idx:]}
ai = [i for i, e in enumerate(main['elements']) if 'b-achievements' in cls_of(e).split()][0]
main['elements'].insert(ai + 1, focus)
si = [i for i, e in enumerate(main['elements']) if 'b-services' in cls_of(e).split()][0]
# guides block ("הידע המקצועי שלי – עכשיו גם אצלכם בבית") removed from the page at the owner's request; kept in guides.json / code for reuse
# main['elements'].insert(si + 1, guides)
root['elements'] = kids[:idx] + [main, footer]

# --- override CSS (scoped, appended as a second style widget in the style holder)
CSS = r'''
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700;800&family=Assistant:wght@400;600&family=Gveret+Levin&display=swap" rel="stylesheet">
<style>
html{scroll-behavior:smooth;scroll-padding-top:70px}
.bracha-landing{--teal-text:#00756d}
.bracha-landing .b-main,.bracha-landing .b-header,.bracha-landing .b-footer{display:block}
.bracha-landing .b-header{position:sticky;top:0;z-index:60;display:flex!important}
.bracha-landing .b-main,.bracha-landing .b-footer{--padding-top:0px;--padding-bottom:0px;--padding-left:0px;--padding-right:0px;--gap:0px;--row-gap:0px;--column-gap:0px}
.bracha-landing .b-header{flex-wrap:nowrap!important;padding-block:6px!important}
.bracha-landing .b-header-logo{flex:0 0 auto;width:auto!important}
.bracha-landing .b-logo-img,.bracha-landing .b-logo-img .elementor-widget-container{width:auto!important}
.bracha-landing .b-logo-img img{height:56px;width:auto;max-width:none}
.bracha-landing .b-ic img{width:44px;height:44px;object-fit:contain;margin:0 auto}
.bracha-landing .b-credential .b-ic img{width:32px;height:32px}
.bracha-landing .b-svc-img img{width:100%;height:150px;object-fit:cover;border-radius:16px}
.bracha-landing .b-mark img{width:78px;margin:0 auto}
.bracha-landing .b-value-card,.bracha-landing .b-service-card{transition:transform .25s,box-shadow .25s}
.bracha-landing .b-value-card:hover,.bracha-landing .b-service-card:hover{transform:translateY(-4px)}
.bracha-landing .b-hero{position:relative;overflow:hidden}
.bracha-landing .b-hero::after{display:none}
.bracha-landing .b-hero-wave{position:absolute!important;left:0;right:0;bottom:0;width:100%!important;height:clamp(110px,16vw,220px);z-index:1;pointer-events:none;-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 38%);mask-image:linear-gradient(to bottom,transparent 0,#000 38%)}
.bracha-landing .b-hero-wave .elementor-widget-container{height:100%}
.bracha-landing .b-hero-wave img{width:100%;height:100%;object-fit:fill}
.bracha-landing .b-hero-copy,.bracha-landing .b-hero-image{position:relative;z-index:3}
.bracha-landing .b-hero-kicker,.bracha-landing .b-hero-kicker2{width:fit-content;align-self:flex-start;margin-top:6px;font-family:'Gveret Levin','Heebo',cursive!important;font-weight:400!important}
.bracha-landing .b-hero-kicker{background:linear-gradient(100deg,transparent 0,#f7bfd0 8%,#f9cfdb 92%,transparent 100%);border-radius:12px 40px 12px 40px;padding:2px 22px 0}
.bracha-landing .b-hero-kicker2{display:inline-block;background:linear-gradient(100deg,transparent 0,#8fd8cc 8%,#a7e3d8 92%,transparent 100%);border-radius:40px 12px 40px 12px;padding:2px 24px 0;transform:rotate(-1.5deg);align-self:flex-start}
.bracha-landing .b-hero-kicker2 .elementor-heading-title{font-family:'Gveret Levin','Heebo',cursive!important;font-weight:400!important}
.bracha-landing .b-hero-kicker .elementor-heading-title{font-family:'Gveret Levin','Heebo',cursive!important;font-weight:400!important}
.bracha-landing .b-hero .elementor-button{background:linear-gradient(180deg,#00817a,#00665e)!important}
.bracha-landing .b-hero .elementor-button[href^="#"]{background:rgba(255,255,255,.6)!important;border:2px solid #102B51;color:#102B51!important}
.bracha-landing .b-contact .elementor-button{background:linear-gradient(180deg,#00817a,#00665e)!important}
.bracha-landing .b-about-text .elementor-heading-title[class],.bracha-landing .b-about-text h3.elementor-heading-title{color:var(--teal-text)!important}
.bracha-landing .b-footer{background:#fff;text-align:center;padding:14px}
.bracha-landing .b-footer a{display:inline-flex;align-items:center;min-height:44px;padding:0 6px;color:#00726a}
.bracha-landing a,.bracha-landing button,.bracha-landing summary{touch-action:manipulation}
.bracha-landing .b-menu summary:focus-visible,.bracha-landing a:focus-visible{outline:3px solid #079B96;outline-offset:3px}
.bracha-landing h1,.bracha-landing h2,.bracha-landing h3{text-wrap:balance}
@media(min-width:768px){
 .bracha-landing .b-hero-image{position:absolute!important;left:max(0px,calc(50% - 640px));top:0;bottom:0;width:380px}
 .bracha-landing .b-hero-image img{width:100%;max-height:none;height:100%;object-fit:cover;object-position:50% 5%;-webkit-mask-image:linear-gradient(to right,transparent 0,#000 12%,#000 70%,transparent 100%),linear-gradient(to bottom,#000 80%,transparent);-webkit-mask-composite:source-in;mask-image:linear-gradient(to right,transparent 0,#000 12%,#000 70%,transparent 100%),linear-gradient(to bottom,#000 80%,transparent);mask-composite:intersect}
 .bracha-landing .b-hero-copy{width:48%;margin-inline-start:0;margin-inline-end:auto}
 .bracha-landing .b-hero{min-height:650px}
}
 .bracha-landing .b-focus{padding:6px 12px 22px!important;background:#fffaf5}
.bracha-landing .b-focus-box{background:transparent;border:0!important;box-shadow:none;border-radius:0;padding:10px 10px 6px!important}
.bracha-landing .b-focus-title,.bracha-landing .b-focus-title .elementor-heading-title{text-align:center!important;font-size:21px!important;font-weight:800!important;color:#1d2259!important;line-height:1.2}
.bracha-landing .b-focus-title{position:relative;width:fit-content;margin:0 auto 8px}
.bracha-landing .b-focus-title::after{content:"";display:block;height:4px;border-radius:4px;background:#d9b3ee;margin:5px 6px 0}
.bracha-landing .b-focus-title::before{content:"";position:absolute;right:-26px;top:2px;width:16px;height:22px;background:linear-gradient(#4a90e2,#4a90e2) 0 0/14px 3px no-repeat,linear-gradient(#4a90e2,#4a90e2) 2px 9px/14px 3px no-repeat,linear-gradient(#4a90e2,#4a90e2) 0 18px/14px 3px no-repeat;opacity:.9}
.bracha-landing .b-focus-grid{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 4px}
.bracha-landing .b-focus-item{align-items:center;text-align:center}
.bracha-landing .b-focus-ic img{width:78px;height:auto;margin:0 auto}
.bracha-landing .b-focus-t,.bracha-landing .b-focus-t .elementor-heading-title{text-align:center!important;font-size:12.5px!important;font-weight:700!important;line-height:1.25!important;color:#1d2259!important}
 
@media(min-width:768px){.bracha-landing .b-focus-grid{grid-template-columns:repeat(6,minmax(0,1fr))}.bracha-landing .b-focus-ic img{width:120px}.bracha-landing .b-focus-t .elementor-heading-title{font-size:16px!important}.bracha-landing .b-focus-title .elementor-heading-title{font-size:32px!important}.bracha-landing .b-focus{padding:10px 24px 34px!important}.bracha-landing .b-focus-box{max-width:1180px;margin:0 auto;padding:26px 20px 24px!important}}
 .bracha-landing .b-reviews{padding:30px 16px 36px!important;background:linear-gradient(160deg,#fdeaf0 0%,#fffaf6 55%,#e6f6f1 100%)!important}
.bracha-landing .b-rv-title .elementor-heading-title{text-align:center!important;font-size:26px!important}
.bracha-landing .b-quote-grid{display:grid!important;grid-template-columns:1fr;gap:14px}
.bracha-landing .b-quote-card{position:relative;background:#fff;border:1px solid #f3e6dc;border-radius:22px;padding:34px 18px 16px!important;box-shadow:0 8px 22px -14px rgba(16,43,81,.4)}
.bracha-landing .b-quote-card::before{pointer-events:none;width:auto;height:auto;left:auto;bottom:auto;content:"\201D";position:absolute;top:8px;right:16px;font:800 52px/1 Heebo,sans-serif;color:#079B96;opacity:.85}
.bracha-landing .b-quote-text{position:relative;max-height:11.2em;overflow:hidden;transition:max-height .35s}
.bracha-landing .b-quote-text p{margin:0 0 .5em;font-size:15px;line-height:1.6;color:#193755;text-align:right;direction:rtl}
.bracha-landing .b-quote-text.long:not(.open)::after{content:"";pointer-events:none;position:absolute;left:0;right:0;bottom:0;height:3.2em;background:linear-gradient(transparent,#fff)}
.bracha-landing .b-quote-text.open{max-height:none}
.bracha-landing .b-quote-more{position:relative;z-index:2;touch-action:manipulation;align-self:flex-start;background:none;border:0;padding:6px 0;min-height:44px;color:#00726a;font:700 14px Heebo,sans-serif;letter-spacing:0;cursor:pointer;text-decoration:underline}
.bracha-landing .b-quote-by p{margin:0;font-weight:700;font-size:14px;color:#102B51;text-align:right;direction:rtl;border-top:1px solid #f0e4da;padding-top:10px}
@media(min-width:768px){.bracha-landing .b-quote-grid{grid-template-columns:repeat(3,minmax(0,1fr));align-items:start;max-width:1180px;margin:0 auto}.bracha-landing .b-reviews{padding:50px 24px 56px!important}.bracha-landing .b-rv-title .elementor-heading-title{font-size:38px!important}}
@media(max-width:1023px){.bracha-landing .b-svc-ic{display:none}}
@media(min-width:1024px){.bracha-landing .b-svc-ic{display:none}}
@media(max-width:767px){
 .bracha-landing .b-header{position:fixed!important;top:0;left:0;right:0;width:100%;height:92px;align-items:flex-start!important;background:url(https://nivcreative.com/wp-content/uploads/2026/11/bracha-header-wave2.webp) no-repeat center top/100% 100%!important;border:0!important;box-shadow:none!important;padding:8px 14px 0!important;z-index:70;filter:drop-shadow(0 3px 5px rgba(190,140,60,.2));transition:height .25s}
 .bracha-landing .b-header.scrolled{height:68px;padding-top:5px!important}
 .bracha-landing .b-menu{margin-left:16px}
 .bracha-landing .b-header-logo{margin-right:40px!important;margin-inline-end:0}
 .bracha-landing .b-logo-img img{height:62px;width:auto;transition:height .25s}
 .bracha-landing .b-header.scrolled .b-logo-img img{height:44px}
 .bracha-landing .b-menu summary{width:38px;height:38px;border:0;border-radius:50%;font-size:0;background:linear-gradient(#102B51,#102B51) 50% 12px/17px 2.5px no-repeat,linear-gradient(#102B51,#102B51) 50% 17.5px/17px 2.5px no-repeat,linear-gradient(#102B51,#102B51) 50% 23px/17px 2.5px no-repeat,rgba(236,226,216,.92);box-shadow:0 2px 8px rgba(16,43,81,.1)}
 /* hero: cropped composition, everything in vw so it scales with the background */
 .bracha-landing .b-hero{position:relative;min-height:calc(100vw * 1.7756)!important;height:calc(100vw * 1.7756);padding:0!important;background-color:#fddff0!important;background-size:100% auto!important;background-position:center top!important}
 .bracha-landing .b-hero-wave,.bracha-landing .b-hero-image{display:none!important}
 .bracha-landing .b-hero-content,.bracha-landing .b-hero-copy{position:static!important;display:block!important;width:auto!important;padding:0!important}
 .bracha-landing .b-hero-titles{position:absolute;top:36vw;right:4%;width:40%;align-items:flex-start;text-align:right}
 .bracha-landing .b-hero-titles h1.elementor-heading-title{font-size:31px!important;line-height:1.05!important;white-space:nowrap;text-align:right}
 .bracha-landing .b-hero-titles h2.elementor-heading-title{font-size:16px!important;text-align:right}
 .bracha-landing .b-hero-kicker,.bracha-landing .b-hero-kicker2{align-self:flex-start;margin-top:4px}
 .bracha-landing .b-hero-kicker .elementor-heading-title,.bracha-landing .b-hero-kicker2 .elementor-heading-title{font-size:20px!important}
 .bracha-landing .b-hero-lead{position:absolute;top:137vw;right:6%;width:88%}
 .bracha-landing .b-hero-lead .elementor-widget-text-editor{font-size:17.5px!important;font-weight:600;line-height:1.4;text-align:right;color:#102B51;text-shadow:0 0 8px #fff,0 0 14px #fff,0 0 18px #fff}
 .bracha-landing .b-hero-ctas{position:absolute;right:14%;left:14%;bottom:4vw;width:auto!important;align-items:center;gap:8px}
 .bracha-landing .b-hero-ctas .elementor-widget-button{width:100%}
 .bracha-landing .b-hero-ctas .elementor-button{width:100%;justify-content:center;font-size:13.5px;padding:12px 8px;white-space:nowrap}
 .bracha-landing .b-hero-ctas .elementor-widget-button:last-child{width:auto}
 .bracha-landing .b-hero-ctas .elementor-widget-button:last-child .elementor-button{width:auto;min-height:44px;padding:8px 24px;margin:0 auto}
 /* values: compact 2x2 */
 .bracha-landing .b-values{padding:22px 16px 14px!important;background:linear-gradient(180deg,#fde9ec 0,#fff6f1 45%,#fffaf5 100%)!important}
 .bracha-landing .b-value-grid{gap:10px!important}
 .bracha-landing .b-value-card{padding:10px 6px!important;min-height:78px;border-radius:18px}
 .bracha-landing .b-value-card .b-ic img{width:30px;height:30px}
 .bracha-landing .b-value-card .elementor-heading-title{font-size:13px!important;line-height:1.25!important}
 .bracha-landing .b-value-card{gap:4px!important}
 /* achievements: 4 in one row */
 .bracha-landing .b-achievements{padding:8px 12px 18px!important;background:#fffaf5!important}
 .bracha-landing .b-achievements-grid{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:0!important;background:#fff!important;border:1px solid #eadcd3!important;border-radius:20px!important;box-shadow:0 6px 18px rgba(43,29,22,.05)!important;padding:10px 2px!important}
 .bracha-landing .b-credential{padding:4px 3px!important;border:0!important;gap:6px!important}
 .bracha-landing .b-credential+.b-credential{border-inline-start:1px solid #e3d6cf!important}
 .bracha-landing .b-credential .b-ic img{width:28px;height:28px}
 .bracha-landing .b-credential .elementor-heading-title{font-size:11px!important;line-height:1.25!important;font-weight:600!important}
 .bracha-landing .b-about-text,.bracha-landing .b-about-text *:not(img):not(svg){direction:rtl!important;text-align:right!important}
 .bracha-landing .b-about-text .elementor-widget-heading,.bracha-landing .b-about-text .elementor-widget-text-editor,.bracha-landing .b-about-text .elementor-heading-title{text-align:right!important;justify-content:flex-start}
 .bracha-landing .b-focus{padding:6px 12px 22px!important;background:#fffaf5}
 .bracha-landing .b-focus-box{background:transparent;border:0!important;box-shadow:none;border-radius:0;padding:10px 10px 6px!important}
 .bracha-landing .b-focus-title,.bracha-landing .b-focus-title .elementor-heading-title{text-align:center!important;font-size:21px!important;font-weight:800!important;color:#1d2259!important;line-height:1.2}
 .bracha-landing .b-focus-title{position:relative;width:fit-content;margin:0 auto 8px}
 .bracha-landing .b-focus-title::after{content:"";display:block;height:4px;border-radius:4px;background:#d9b3ee;margin:5px 6px 0}
 .bracha-landing .b-focus-title::before{content:"";position:absolute;right:-26px;top:2px;width:16px;height:22px;background:linear-gradient(#4a90e2,#4a90e2) 0 0/14px 3px no-repeat,linear-gradient(#4a90e2,#4a90e2) 2px 9px/14px 3px no-repeat,linear-gradient(#4a90e2,#4a90e2) 0 18px/14px 3px no-repeat;opacity:.9}
 .bracha-landing .b-focus-grid{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 4px}
 .bracha-landing .b-focus-item{align-items:center;text-align:center}
 .bracha-landing .b-focus-ic img{width:78px;height:auto;margin:0 auto}
 .bracha-landing .b-focus-t,.bracha-landing .b-focus-t .elementor-heading-title{text-align:center!important;font-size:12.5px!important;font-weight:700!important;line-height:1.25!important;color:#1d2259!important}
 @media(min-width:768px){.bracha-landing .b-focus-grid{grid-template-columns:repeat(6,minmax(0,1fr))}.bracha-landing .b-focus-ic img{width:120px}.bracha-landing .b-focus-t .elementor-heading-title{font-size:16px!important}.bracha-landing .b-focus-title .elementor-heading-title{font-size:32px!important}.bracha-landing .b-focus{padding:10px 24px 34px!important}.bracha-landing .b-focus-box{max-width:1180px;margin:0 auto;padding:26px 20px 24px!important}}
 .bracha-landing .b-reviews{padding:30px 16px 36px!important;background:linear-gradient(160deg,#fdeaf0 0%,#fffaf6 55%,#e6f6f1 100%)!important}
 .bracha-landing .b-rv-title .elementor-heading-title{text-align:center!important;font-size:26px!important}
 .bracha-landing .b-quote-grid{display:grid!important;grid-template-columns:1fr;gap:14px}
 .bracha-landing .b-quote-card{position:relative;background:#fff;border:1px solid #f3e6dc;border-radius:22px;padding:34px 18px 16px!important;box-shadow:0 8px 22px -14px rgba(16,43,81,.4)}
 .bracha-landing .b-quote-card::before{pointer-events:none;width:auto;height:auto;left:auto;bottom:auto;content:"\201D";position:absolute;top:8px;right:16px;font:800 52px/1 Heebo,sans-serif;color:#079B96;opacity:.85}
 .bracha-landing .b-quote-text{position:relative;max-height:11.2em;overflow:hidden;transition:max-height .35s}
 .bracha-landing .b-quote-text p{margin:0 0 .5em;font-size:15px;line-height:1.6;color:#193755;text-align:right;direction:rtl}
 .bracha-landing .b-quote-text.long:not(.open)::after{content:"";pointer-events:none;position:absolute;left:0;right:0;bottom:0;height:3.2em;background:linear-gradient(transparent,#fff)}
 .bracha-landing .b-quote-text.open{max-height:none}
 .bracha-landing .b-quote-more{position:relative;z-index:2;touch-action:manipulation;align-self:flex-start;background:none;border:0;padding:6px 0;min-height:44px;color:#00726a;font:700 14px Heebo,sans-serif;letter-spacing:0;cursor:pointer;text-decoration:underline}
 .bracha-landing .b-quote-by p{margin:0;font-weight:700;font-size:14px;color:#102B51;text-align:right;direction:rtl;border-top:1px solid #f0e4da;padding-top:10px}
 /* about: photo floats beside text */
 .bracha-landing .b-about{padding:14px 18px 22px!important}
 .bracha-landing .b-about-inner{display:block!important}
 .bracha-landing .b-about-text{display:block!important;padding:0!important}
 .bracha-landing .b-about-text .elementor-widget-heading{padding:0}
 .bracha-landing .b-about-text .elementor-widget-heading:first-child{padding-right:26%!important}
 .bracha-landing .b-about-text .elementor-widget-text-editor{font-size:14.5px!important;line-height:1.55;margin-bottom:8px}
 .bracha-landing .b-about-text h2.elementor-heading-title{font-size:30px!important}
 .bracha-landing .b-about-text h3.elementor-heading-title{font-size:17px!important}
 .bracha-landing .b-about-photo-m{float:left;width:45%!important;margin:4px 12px 4px 0;padding:0!important}
 .bracha-landing .b-about-photo-m img{border:4px solid #fff;border-radius:22px;width:100%;height:auto}
 .bracha-landing .b-about-text .elementor-widget-text-editor:last-child::after{content:"";display:block;clear:both}
 /* services: slim pills with icon, tap to expand */
 .bracha-landing .b-service-card,.bracha-landing .b-service-card *:not(img):not(svg){direction:rtl!important;text-align:right!important}
 .bracha-landing .b-service-card .b-svc-tx{align-items:stretch}
 .bracha-landing .b-services{padding:0 16px 26px!important;gap:12px!important}
 .bracha-landing .b-services .b-section-title .elementor-heading-title{font-size:24px!important;line-height:28px}
 .bracha-landing .b-service-list{flex-direction:column!important;gap:10px!important}
 .bracha-landing .b-service-card{flex-direction:row!important;flex-wrap:nowrap;align-items:center;gap:12px!important;padding:10px 16px!important;border-radius:26px;cursor:pointer;min-height:48px}
 .bracha-landing .b-svc-img{display:none!important}
 .bracha-landing .b-svc-ic{display:block!important;flex:0 0 34px;width:34px!important}
 .bracha-landing .b-svc-ic img{width:34px;height:34px;object-fit:contain}
 .bracha-landing .b-svc-tx{flex:1;min-width:0}
 .bracha-landing .b-svc-tx .elementor-heading-title{font-size:16px!important;line-height:1.25!important}
 .bracha-landing .b-svc-tx .elementor-widget-text-editor{display:none;font-size:13px!important;line-height:1.45;margin-top:4px}
 .bracha-landing .b-service-card.open .b-svc-tx .elementor-widget-text-editor{display:block}
 .bracha-landing .b-service-card::after{content:"\2039";font-size:26px;line-height:1;color:#102B51;margin-inline-start:auto;transition:transform .25s}
 .bracha-landing .b-service-card.open::after{transform:rotate(-90deg)}
 /* final */
 .bracha-landing .b-contact{position:relative;padding:26px 20px 175px!important}
 .bracha-landing .b-contact::after{display:none}
 .bracha-landing .b-mark img{width:56px}
 .bracha-landing .b-contact h2.elementor-heading-title{font-size:22px!important;line-height:1.35!important;text-align:right}
 .bracha-landing .b-contact .elementor-widget-text-editor{text-align:right;font-size:14.5px}
 .bracha-landing .b-contact{align-items:stretch!important}
 .bracha-landing .b-mark{align-self:flex-start}
 .bracha-landing .b-final-btn{position:absolute!important;left:23%;right:23%;bottom:70px;width:auto!important;z-index:3}
 .bracha-landing .b-final-btn .elementor-button{width:100%;justify-content:center;font-size:13.5px;padding:14px 6px;min-height:50px;white-space:nowrap}
}
.bracha-landing .b-guides{padding:34px 16px 40px!important;background:linear-gradient(180deg,#fffaf5 0,#fdeff0 55%,#fffaf5 100%)}
.bracha-landing .b-guides-in{max-width:1180px;margin:0 auto;width:100%}
.bracha-landing .b-guides-title .elementor-heading-title{text-align:center!important;font-size:25px!important;line-height:1.25!important}
.bracha-landing .b-guides-sub,.bracha-landing .b-guides-sub p{text-align:center!important;font-size:15px;line-height:1.55;color:#3d5170;margin:0 auto 14px;max-width:640px}
.bracha-landing .b-guides-grid{display:grid!important;grid-template-columns:1fr;gap:14px}
.bracha-landing .b-guide-card{flex-direction:row!important;align-items:center;gap:14px!important;padding:12px!important;border-radius:26px;background:#fff;border:1px solid #f4e7de;box-shadow:0 10px 24px -16px rgba(16,43,81,.45);transition:transform .25s,box-shadow .25s}
.bracha-landing .b-guide-card:hover{transform:translateY(-4px);box-shadow:0 16px 30px -16px rgba(16,43,81,.5)}
.bracha-landing .b-guide-card:nth-child(4n+1){background:#f1faf7}.bracha-landing .b-guide-card:nth-child(4n+2){background:#fdf1f5}.bracha-landing .b-guide-card:nth-child(4n+3){background:#fff7e8}.bracha-landing .b-guide-card:nth-child(4n+4){background:#f6f1fc}
.bracha-landing .b-guide-cover{flex:0 0 104px;width:104px!important}
.bracha-landing .b-guide-cover img{width:104px;height:auto;border-radius:12px;box-shadow:0 8px 16px -8px rgba(16,43,81,.45)}
.bracha-landing .b-guide-body{flex:1;min-width:0;align-items:flex-start}
.bracha-landing .b-guide-tag p{margin:0;display:inline-block;font:700 11px Heebo,sans-serif;letter-spacing:0;color:#00756d;background:#fff;border-radius:99px;padding:2px 10px}
.bracha-landing .b-guide-title .elementor-heading-title{font-size:16px!important;line-height:1.25!important;text-align:right!important}
.bracha-landing .b-guide-desc,.bracha-landing .b-guide-desc p{margin:0;font-size:13px;line-height:1.45;color:#3d5170;text-align:right}
.bracha-landing .b-guide-btn .elementor-button{border-radius:999px;padding:9px 18px;min-height:44px;font:700 13.5px Heebo,sans-serif;letter-spacing:0;background:linear-gradient(180deg,#00817a,#00665e)!important;color:#fff!important;box-shadow:0 6px 14px -6px rgba(0,102,94,.6)}
@media(min-width:768px){.bracha-landing .b-guides{padding:56px 24px 64px!important}.bracha-landing .b-guides-title .elementor-heading-title{font-size:36px!important}.bracha-landing .b-guides-sub,.bracha-landing .b-guides-sub p{font-size:18px}
 .bracha-landing .b-guides-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin-top:10px}
@media(min-width:1024px){.bracha-landing .b-guides-grid{grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}}
 .bracha-landing .b-guide-card{flex-direction:column!important;align-items:stretch;padding:18px!important;gap:16px!important}
 .bracha-landing .b-guide-cover{flex:none;width:100%!important}.bracha-landing .b-guide-cover img{width:78%;margin:0 auto;border-radius:14px}
 .bracha-landing .b-guide-title .elementor-heading-title{font-size:19px!important}.bracha-landing .b-guide-desc,.bracha-landing .b-guide-desc p{font-size:15px}
 .bracha-landing .b-guide-body{flex:1;align-items:flex-start;justify-content:space-between}.bracha-landing .b-guide-btn{margin-top:auto}}
/* testimonials slider */
html body .bracha-landing .b-slider{max-width:760px;width:100%;margin-inline:auto}
html body .bracha-landing .b-quote-grid{display:grid!important;grid-template-columns:minmax(0,1fr)!important;max-width:none!important;margin:0!important;align-items:start}
html body .bracha-landing .b-quote-grid>.b-quote-card{grid-area:1/1;opacity:0;visibility:hidden;transition:opacity .5s ease-out,visibility 0s linear .5s}
html body .bracha-landing .b-quote-grid>.b-quote-card.is-active{opacity:1;visibility:visible;transition:opacity .5s ease-out}
html body .bracha-landing .b-quote-grid:not(.is-ready)>.b-quote-card:first-child{opacity:1;visibility:visible}
.bracha-landing .b-slider-ctl{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:14px}
.bracha-landing .b-slider-btn{width:44px;height:44px;border-radius:50%;border:1px solid #e6d3c4;background:#fff;color:#102B51;cursor:pointer;display:grid;place-items:center;padding:0;touch-action:manipulation;transition:background-color .2s ease,transform .2s ease}
.bracha-landing .b-slider-btn:active{transform:scale(.94)}
.bracha-landing .b-slider-btn svg{width:20px;height:20px}
.bracha-landing .b-slider-dots{display:flex;align-items:center;gap:0}
.bracha-landing .b-slider-dot{width:28px;height:44px;border:0;background:none;padding:0;cursor:pointer;display:grid;place-items:center;touch-action:manipulation}
.bracha-landing .b-slider-dot::before{content:"";width:10px;height:10px;border-radius:50%;background:#d9c3b4;transition:background-color .25s ease,width .25s ease}
.bracha-landing .b-slider-dot[aria-current="true"]::before{background:#079B96;width:26px;border-radius:6px}
@media (hover:hover) and (pointer:fine){.bracha-landing .b-slider-btn:hover{background:#eaf8f3}}
@media (prefers-reduced-motion:reduce){html body .bracha-landing .b-quote-grid>.b-quote-card,html body .bracha-landing .b-quote-grid>.b-quote-card.is-active{transition:none}}
/* ===== golden floating header ===== */
html{scroll-padding-top:112px}
html body .bracha-landing .b-header.bracha-golden-header{position:fixed!important;top:16px!important;left:50%!important;right:auto!important;transform:translateX(-50%);z-index:90;width:92%!important;max-width:1440px;height:92px!important;min-height:0;margin:0!important;padding:0 28px 0 64px!important;
 display:grid!important;grid-template-columns:auto minmax(0,1fr) auto;align-items:center!important;justify-items:stretch;column-gap:18px;border:1px solid #D7A33C!important;border-radius:999px;
 background:linear-gradient(105deg,rgba(255,248,240,.9),rgba(251,233,237,.88))!important;-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);box-shadow:0 8px 28px rgba(137,37,82,.13)!important;
 animation:ghIn .6s cubic-bezier(.23,1,.32,1) both;transition:background-color .3s ease,box-shadow .3s ease,top .3s ease}
html body .bracha-landing .b-header.bracha-golden-header.scrolled{background:linear-gradient(105deg,rgba(255,248,240,.97),rgba(251,233,237,.96))!important;box-shadow:0 10px 32px rgba(137,37,82,.18)!important;height:92px!important;padding-top:0!important}
@keyframes ghIn{from{opacity:0;transform:translateX(-50%) translateY(-14px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
body.admin-bar .bracha-landing .b-header.bracha-golden-header{top:calc(16px + 32px)!important}
@media(max-width:782px){body.admin-bar .bracha-landing .b-header.bracha-golden-header{top:calc(12px + 46px)!important}}
.bracha-landing .bracha-golden-header .gh-clip{position:absolute!important;inset:0;border-radius:inherit;overflow:hidden;pointer-events:none;z-index:0}
.bracha-landing .bracha-golden-header .gh-corner{position:absolute!important;top:0;left:0;right:auto;width:190px!important;pointer-events:none;margin:0!important}
.bracha-landing .bracha-golden-header .gh-corner img{width:190px;height:auto;max-width:none;display:block}
.bracha-landing .bracha-golden-header>*:not(.gh-clip){position:relative;z-index:1}
/* logo + separator */
html body .bracha-landing .bracha-golden-header .gh-logo{grid-column:1;grid-row:1;width:auto!important;margin:0!important;padding:0 22px 0 22px!important;border-left:1px solid #D7A33C;align-self:center;justify-self:start}
.bracha-landing .bracha-golden-header .gh-logo .b-logo-img,.bracha-landing .bracha-golden-header .gh-logo .elementor-widget-container{width:auto!important}
html body .bracha-landing .bracha-golden-header .b-logo-img img{width:106px!important;height:auto!important;max-width:none}
/* nav (desktop inline) */
.bracha-landing .bracha-golden-header .gh-nav-w{grid-column:2;grid-row:1;justify-self:center}
.bracha-landing .bracha-golden-header .gh-menu{display:flex;align-items:center;gap:6px}
.bracha-landing .bracha-golden-header .gh-menu a{display:inline-flex;align-items:center;min-height:44px;padding:6px 20px;border-radius:999px;font:600 17px/1.2 Heebo,sans-serif;letter-spacing:0;color:#59123F;transition:background-color .2s ease,color .2s ease,transform .2s ease}
.bracha-landing .bracha-golden-header .gh-menu a.active,.bracha-landing .bracha-golden-header .gh-menu a[aria-current="true"]{background:#FCE0E7;color:#A50850}
@media (hover:hover) and (pointer:fine){.bracha-landing .bracha-golden-header .gh-menu a:not(.active):hover{background:rgba(194,24,104,.09);color:#A50850}}
.bracha-landing .bracha-golden-header .gh-burger-w{display:none}
/* WhatsApp button */
.bracha-landing .bracha-golden-header .gh-wa{grid-column:3;grid-row:1;justify-self:end}
html body .bracha-landing .bracha-golden-header .gh-wa .elementor-button{display:inline-flex;align-items:center;justify-content:center;gap:.55rem;min-height:48px;padding:10px 30px;border-radius:999px;background:linear-gradient(180deg,#C21868,#A50850)!important;color:#fff!important;
 font:700 18px/1.1 Heebo,sans-serif;letter-spacing:0;white-space:nowrap;border:1px solid #A50850;box-shadow:0 7px 18px rgba(165,8,80,.28);transition:transform .2s ease-out,box-shadow .2s ease-out}
html body .bracha-landing .bracha-golden-header .gh-wa .elementor-button:active{transform:scale(.97)}
.bracha-landing .bracha-golden-header .gh-wa .elementor-button-content-wrapper{display:inline-flex;align-items:center;gap:.5rem}
.bracha-landing .bracha-golden-header .gh-wa .elementor-button-icon svg{width:1.25em;height:1.25em;fill:#fff}
@media (hover:hover) and (pointer:fine){html body .bracha-landing .bracha-golden-header .gh-wa .elementor-button:hover{transform:translateY(-2px);box-shadow:0 12px 24px rgba(165,8,80,.34)}}
.bracha-landing .bracha-golden-header :focus-visible{outline:3px solid #A50850;outline-offset:3px;border-radius:12px}
/* hero below the fixed header on desktop */
@media(min-width:1024px){.bracha-landing .b-hero{padding-top:128px!important}}
/* tablet + mobile layout: burger | logo | WhatsApp */
@media(max-width:1023px){
 html body .bracha-landing .b-header.bracha-golden-header{top:12px!important;width:calc(100% - 24px)!important;height:80px!important;padding:0 14px 0 clamp(22px,7.2vw,30px)!important;grid-template-columns:auto minmax(0,1fr) auto;column-gap:clamp(10px,3.6vw,16px);border-radius:50px}
 html body .bracha-landing .b-header.bracha-golden-header.scrolled{height:80px!important}
 .bracha-landing .bracha-golden-header .gh-corner,.bracha-landing .bracha-golden-header .gh-corner img{width:104px!important}
 .bracha-landing .bracha-golden-header .gh-burger-w{display:block;grid-column:1;grid-row:1;justify-self:start}
 .bracha-landing .bracha-golden-header .gh-burger{display:grid;place-content:center;gap:5px;width:44px;height:44px;border:0;border-radius:50%;background:#FCE0E7;cursor:pointer;padding:0;touch-action:manipulation;transition:background-color .2s ease,transform .2s ease}
 .bracha-landing .bracha-golden-header .gh-burger:active{transform:scale(.94)}
 .bracha-landing .bracha-golden-header .gh-burger span{display:block;width:20px;height:2.5px;border-radius:2px;background:#A50850;transition:transform .25s cubic-bezier(.23,1,.32,1),opacity .15s ease}
 .bracha-landing .bracha-golden-header.open .gh-burger span:nth-child(1){transform:translateY(7.5px) rotate(45deg)}
 .bracha-landing .bracha-golden-header.open .gh-burger span:nth-child(2){opacity:0}
 .bracha-landing .bracha-golden-header.open .gh-burger span:nth-child(3){transform:translateY(-7.5px) rotate(-45deg)}
 html body .bracha-landing .bracha-golden-header .gh-logo{grid-column:2;justify-self:stretch;margin-right:calc(-1 * clamp(10px,3.6vw,16px))!important;position:relative;display:flex!important;flex-direction:row!important;justify-content:center;align-items:center;padding:0!important;border-left:0!important;min-width:0}
 .bracha-landing .bracha-golden-header .gh-logo::before{content:"";position:absolute;left:0;top:50%;transform:translateY(-50%);width:1px;height:38px;background:#D7A33C;pointer-events:none}
 html body .bracha-landing .bracha-golden-header .b-logo-img img{width:min(86px,23vw)!important}
 .bracha-landing .bracha-golden-header .gh-wa{grid-column:3;justify-self:end;min-width:0;margin:0!important}
 html body .bracha-landing .bracha-golden-header .gh-wa .elementor-button{min-height:42px;padding:8px 15px;font-size:14.5px;gap:.4rem;box-shadow:0 5px 14px rgba(165,8,80,.26)}
 /* dropdown */
 .bracha-landing .bracha-golden-header .gh-nav-w{position:absolute!important;top:calc(100% + 10px);left:0;right:0;grid-column:auto;justify-self:stretch;z-index:5}
 .bracha-landing .bracha-golden-header .gh-menu{display:flex;flex-direction:column;align-items:stretch;gap:2px;padding:10px;border:1px solid #D7A33C;border-radius:28px;background:rgba(255,248,240,.96);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);box-shadow:0 14px 34px rgba(137,37,82,.18);
  opacity:0;visibility:hidden;transform:translateY(-8px) scale(.98);transform-origin:top right;transition:opacity .22s ease-out,transform .22s ease-out,visibility 0s linear .22s}
 .bracha-landing .bracha-golden-header.open .gh-menu{opacity:1;visibility:visible;transform:none;transition:opacity .22s ease-out,transform .22s ease-out}
 .bracha-landing .bracha-golden-header .gh-menu a{justify-content:flex-start;padding:10px 20px;font-size:18px}
}
@media(max-width:380px){
 html body .bracha-landing .b-header.bracha-golden-header{padding:0 10px 0 22px!important}
 html body .bracha-landing .bracha-golden-header .gh-wa .elementor-button{padding:8px 13px;font-size:13.5px}
 html body .bracha-landing .bracha-golden-header .b-logo-img img{width:min(80px,23vw)!important}
 .bracha-landing .bracha-golden-header .gh-burger{width:42px;height:42px}
 .bracha-landing .bracha-golden-header .gh-burger{width:42px;height:42px}
}
@media(max-width:340px){
 html body .bracha-landing .bracha-golden-header .b-logo-img img{width:62px!important}
 html body .bracha-landing .b-header.bracha-golden-header{padding:0 8px 0 18px!important}
 html body .bracha-landing .bracha-golden-header .gh-wa .elementor-button{padding:7px 8px;font-size:11.5px;gap:.25rem;min-height:40px}
 .bracha-landing .bracha-golden-header .gh-burger{width:38px;height:38px}
}
@media(prefers-reduced-motion:reduce){html body .bracha-landing .b-header.bracha-golden-header{animation:none}.bracha-landing .bracha-golden-header .gh-menu,.bracha-landing .bracha-golden-header .gh-burger span{transition:none}}
/* uniform headings: one font, one colour, one weight (decorative brush labels excluded) */
html body .bracha-landing .elementor-widget-heading h1.elementor-heading-title.elementor-heading-title.elementor-heading-title,html body .bracha-landing .elementor-widget-heading h2.elementor-heading-title.elementor-heading-title.elementor-heading-title,html body .bracha-landing .elementor-widget-heading h3.elementor-heading-title.elementor-heading-title.elementor-heading-title{font-family:'Heebo',sans-serif!important;color:#102B51!important;font-weight:700!important}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.bracha-landing .elementor-invisible{visibility:visible!important}.bracha-landing .animated{animation:none!important}.bracha-landing .b-value-card,.bracha-landing .b-service-card{transition:none}}
</style>'''
JS = '''<script>window.addEventListener('load',function(){document.querySelectorAll('.bracha-landing .b-quote-card').forEach(function(c){var t=c.querySelector('.b-quote-text');if(!t||t.scrollHeight<=t.clientHeight+4)return;t.classList.add('long');var b=document.createElement('button');b.type='button';b.className='b-quote-more';b.textContent='המשך קריאה';b.setAttribute('aria-expanded','false');b.addEventListener('click',function(){var o=t.classList.toggle('open');b.setAttribute('aria-expanded',o);b.textContent=o?'הצג פחות':'המשך קריאה';});t.insertAdjacentElement('afterend',b);});});\nwindow.addEventListener('DOMContentLoaded',function(){var hd=document.querySelector('.bracha-landing .b-header');if(hd){var f=function(){hd.classList.toggle('scrolled',window.scrollY>30)};f();window.addEventListener('scroll',f,{passive:true});}
document.querySelectorAll('.bracha-landing .b-service-card').forEach(function(c){
var t=c.querySelector('.elementor-heading-title');c.setAttribute('tabindex','0');c.setAttribute('role','button');c.setAttribute('aria-expanded','false');
function tg(){var o=c.classList.toggle('open');c.setAttribute('aria-expanded',o);}
c.addEventListener('click',function(e){if(window.innerWidth<768)tg();});
c.addEventListener('keydown',function(e){if(window.innerWidth<768&&(e.key==='Enter'||e.key===' ')){e.preventDefault();tg();}});});});</script>'''
SLIDER_JS = '''<script>(function(){
function init(){
 var grid=document.querySelector('.bracha-landing .b-quote-grid');if(!grid||grid.dataset.sl)return;grid.dataset.sl='1';
 var cards=[].slice.call(grid.children).filter(function(c){return c.classList.contains('b-quote-card');});var n=cards.length;if(n<2)return;
 var box=grid.closest('.b-slider')||grid.parentNode;
 box.setAttribute('role','region');box.setAttribute('aria-roledescription','carousel');box.setAttribute('aria-label','המלצות הורים');
 var i=0,timer=null,paused=false,rm=window.matchMedia('(prefers-reduced-motion: reduce)');
 var ctl=document.createElement('div');ctl.className='b-slider-ctl';
 var ch='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="%s"/></svg>';
 var next=document.createElement('button');next.type='button';next.className='b-slider-btn';next.setAttribute('aria-label','ההמלצה הבאה');next.innerHTML=ch.replace('%s','M15 6l-6 6 6 6');
 var prev=document.createElement('button');prev.type='button';prev.className='b-slider-btn';prev.setAttribute('aria-label','ההמלצה הקודמת');prev.innerHTML=ch.replace('%s','M9 6l6 6-6 6');
 var dots=document.createElement('div');dots.className='b-slider-dots';
 var ds=cards.map(function(c,k){var d=document.createElement('button');d.type='button';d.className='b-slider-dot';d.setAttribute('aria-label','המלצה '+(k+1)+' מתוך '+n);d.addEventListener('click',function(){go(k,true);});dots.appendChild(d);return d;});
 /* RTL: first in DOM = right side. prev on the right, next on the left */
 ctl.appendChild(prev);ctl.appendChild(dots);ctl.appendChild(next);box.appendChild(ctl);
 var live=document.createElement('div');live.setAttribute('aria-live','off');live.className='sr-only';live.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)';box.appendChild(live);
 cards.forEach(function(c,k){c.setAttribute('role','group');c.setAttribute('aria-roledescription','slide');c.setAttribute('aria-label',(k+1)+' מתוך '+n);});
 function show(k){i=(k+n)%n;cards.forEach(function(c,j){var on=j===i;c.classList.toggle('is-active',on);c.setAttribute('aria-hidden',on?'false':'true');if('inert' in c)c.inert=!on;ds[j].setAttribute('aria-current',on?'true':'false');});}
 function stop(){if(timer){clearInterval(timer);timer=null;}}
 function expanded(){return !!box.querySelector('.b-quote-text.open');}
 function start(){stop();if(rm.matches||document.hidden)return;timer=setInterval(function(){if(paused||expanded())return;show(i+1);},5000);}
 function go(k,user){show(k);if(user)start();}
 prev.addEventListener('click',function(){go(i-1,true);});next.addEventListener('click',function(){go(i+1,true);});
 box.addEventListener('mouseenter',function(){paused=true;});box.addEventListener('mouseleave',function(){paused=false;});
 box.addEventListener('focusin',function(){paused=true;});box.addEventListener('focusout',function(){paused=false;});
 box.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'){go(i+1,true);}else if(e.key==='ArrowRight'){go(i-1,true);}});
 var x0=null;box.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;paused=true;},{passive:true});
 box.addEventListener('touchend',function(e){if(x0!==null){var dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>45){go(dx<0?i+1:i-1,true);}}x0=null;setTimeout(function(){paused=false;},4000);},{passive:true});
 document.addEventListener('visibilitychange',start);
 if(rm.addEventListener)rm.addEventListener('change',start);
 grid.classList.add('is-ready');show(0);start();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();</script>'''
GH_JS = '''<script>(function(){
function init(){
 var h=document.querySelector('.bracha-landing .bracha-golden-header');if(!h||h.dataset.gh)return;h.dataset.gh='1';
 var b=h.querySelector('.gh-burger'),m=h.querySelector('.gh-menu');if(!b||!m)return;
 var mq=window.matchMedia('(max-width:1023px)');
 function set(o){h.classList.toggle('open',o);b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'סגירת תפריט':'פתיחת תפריט');}
 function sync(){if(!mq.matches)set(false);[].forEach.call(m.querySelectorAll('a'),function(a){a.tabIndex=(mq.matches&&!h.classList.contains('open'))?-1:0;});}
 b.addEventListener('click',function(){set(!h.classList.contains('open'));sync();});
 m.addEventListener('click',function(e){if(e.target.closest('a')){set(false);sync();}});
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&h.classList.contains('open')){set(false);sync();b.focus();}});
 document.addEventListener('click',function(e){if(h.classList.contains('open')&&!h.contains(e.target)){set(false);sync();}});
 if(mq.addEventListener)mq.addEventListener('change',sync);sync();
 /* scrollspy */
 var links=[].slice.call(m.querySelectorAll('a'));var secs=links.map(function(a){return document.querySelector(a.getAttribute('href'));});
 if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){var k=secs.indexOf(en.target);if(k>-1){links.forEach(function(l){l.classList.remove('active');l.removeAttribute('aria-current');});links[k].classList.add('active');links[k].setAttribute('aria-current','true');}}});},{rootMargin:'-45% 0px -50% 0px'});secs.forEach(function(x){if(x)io.observe(x);});}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();</script>'''
holder = find('b-style-holder')[0]
holder['elements'].append({"id": rid(), "elType": "widget", "widgetType": "html", "isInner": False, "settings": {"html": JS}, "elements": []})
holder['elements'].append({"id": rid(), "elType": "widget", "widgetType": "html", "isInner": False, "settings": {"html": SLIDER_JS}, "elements": []})
holder['elements'].append({"id": rid(), "elType": "widget", "widgetType": "html", "isInner": False, "settings": {"html": GH_JS}, "elements": []})
holder['elements'].append({"id": rid(), "elType": "widget", "widgetType": "html", "isInner": False, "settings": {"html": CSS}, "elements": []})
d['content'] = [root]
json.dump(d, open(os.path.join(HERE, 'bracha_template_upgraded.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print('ok', os.path.getsize(os.path.join(HERE, 'bracha_template_upgraded.json')))
