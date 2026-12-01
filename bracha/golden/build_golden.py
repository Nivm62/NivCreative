#!/usr/bin/env python3
"""Builds golden-elementor.json — the "Golden Launch" redesign of the Bracha Baranes page.
Native Elementor containers + widgets (heading / text-editor / image / button); only the header menu,
scroll/expand behaviour and page-scoped CSS live in HTML widgets. Content: content.he.json, guides.json, testimonials.json."""
import json, os, html as _h

HERE = os.path.dirname(os.path.abspath(__file__))
C = json.load(open(os.path.join(HERE, 'content.he.json'), encoding='utf-8'))
G = json.load(open(os.path.join(HERE, '../template/guides.json'), encoding='utf-8'))
T = json.load(open(os.path.join(HERE, '../template/testimonials.json'), encoding='utf-8'))
ASSETS = json.load(open(os.path.join(HERE, 'assets.json')))
WA = C['whatsapp']; IG = C['instagram']
LAUNCH_ACTIVE = bool(C['launch']['active'])          # flip in content.he.json only after the owner confirms dates/prices
U = 'https://nivcreative.com/wp-content/uploads/2026/11/'

_n = [0]
def rid():
    _n[0] += 1
    return '%08x' % (0x901d0000 + _n[0])

def A(k): return ASSETS[k]
def img_settings(k, alt='', cls='', deco=True, link=None, **kw):
    a = A(k)
    s = {"image": {"url": a['url'], "id": a['id'], "size": "", "alt": alt}, "image_size": "full", "_css_classes": cls}
    if deco: s["_attributes"] = "aria-hidden|true"
    if link: s["link"] = {"url": link, "is_external": "", "nofollow": ""}
    s.update(kw); return s

def W(wt, **s): return {"id": rid(), "elType": "widget", "widgetType": wt, "isInner": False, "settings": s, "elements": []}
def IMG(k, cls='', alt='', deco=True, link=None, **kw): return W('image', **img_settings(k, alt, cls, deco, link, **kw))
def H(text, tag='h3', cls=''): return W('heading', title=text, header_size=tag, _css_classes=cls)
def P(text, cls=''): return W('text-editor', editor='<p>%s</p>' % text, _css_classes=cls)
def BTN(text, url, cls='', ext=True, icon=None, icon_align='row-reverse'):
    s = dict(text=text, link={"url": url, "is_external": "on" if ext else "", "nofollow": "on" if ext else ""}, _css_classes=cls)
    if icon: s['selected_icon'] = {"value": icon, "library": "fa-brands" if icon.startswith('fab') else "fa-solid"}; s['icon_align'] = icon_align
    return W('button', **s)
def HTML(code, cls=''): return W('html', html=code, _css_classes=cls)

Z = {"unit": "px", "top": "0", "right": "0", "bottom": "0", "left": "0", "isLinked": True}
def BOX(children, cls='', direction='column', inner=True, eid=None, bg=None, **s):
    st = {"content_width": "full", "flex_direction": direction, "padding": Z, "css_classes": cls,
          "flex_gap": {"unit": "px", "column": "0", "row": "0", "isLinked": True}}
    if eid: st['_element_id'] = eid
    if bg: st.update(bg)
    st.update(s)
    return {"id": rid(), "elType": "container", "isInner": inner, "settings": st, "elements": children}
def ANIM(box, name='fadeInUp'):
    box['settings'].update(animation=name, animation_duration='slow'); return box
def BG(desk=None, mob=None, color=None, pos='center bottom'):
    d = {"background_background": "classic"}
    if color: d['background_color'] = color
    if desk: d.update({"background_image": {"url": A(desk)['url'], "id": A(desk)['id'], "size": ""}, "background_position": pos, "background_repeat": "no-repeat", "background_size": "100% 100%"})
    if mob: d.update({"background_image_mobile": {"url": A(mob)['url'], "id": A(mob)['id'], "size": ""}, "background_position_mobile": pos, "background_repeat_mobile": "no-repeat", "background_size_mobile": "100% 100%"})
    return d

# ------------------------------------------------------------------ header
NAV = [('בית', '#top'), ('עליי', '#about'), ('תוכניות ומוצרים', '#programs'), ('המלצות', '#testimonials'), ('צור קשר', '#contact')]
nav_html = ('<button class="g-burger" type="button" aria-expanded="false" aria-controls="g-menu" aria-label="פתיחת תפריט"><span></span><span></span><span></span></button>'
            '<nav class="g-menu" id="g-menu" aria-label="תפריט ראשי">%s</nav>') % ''.join('<a href="%s">%s</a>' % (h, t) for t, h in NAV)
header = BOX([
    IMG('decorations/brand-logo.webp', 'g-logo', 'ברכה ברנס – מנטורית לגיל הרך', deco=False, link='#top'),
    HTML(nav_html, 'g-nav-w'),
    BTN('צור קשר', WA, 'g-top-cta', icon='fab fa-whatsapp'),
], 'g-header', 'row')

# ------------------------------------------------------------------ hero
hero_copy = BOX([
    BOX([H('ברכה ברנס', 'div', 'g-name')], 'g-ribbon'),
    BOX([H(C['hero']['title'], 'h1', 'g-h1')], 'g-hl'),
    P(C['hero']['subtitle'], 'g-sub'),
    IMG('decorations/gold-heart.svg', 'g-divider'),
    P(C['hero']['body'], 'g-lead'),
    BTN(C['hero']['cta'], '#programs', 'g-btn g-hero-cta', ext=False, icon='fas fa-chevron-left', icon_align='row'),
], 'g-hero-copy')
hero_portrait = BOX([IMG('photos/bracha-cutout-opt.webp', 'g-portrait', 'ברכה ברנס, אשת חינוך ומנטורית לגיל הרך', deco=False),
                     IMG('decorations/gold-heart.svg', 'g-heart g-heart-a')], 'g-hero-visual')
hero_props = BOX([IMG('photos/books-and-pencils.webp', 'g-props')], 'g-hero-props')
hero = BOX([BOX([hero_portrait, hero_copy, hero_props], 'g-hero-in', 'row'),
            IMG('decorations/gold-heart.svg', 'g-heart g-heart-b'), IMG('decorations/gold-sparkles.svg', 'g-sparkle g-sparkle-a')],
           'g-hero', eid='top', bg=BG('backgrounds/hero-desktop.svg', 'backgrounds/hero-mobile.svg', '#fff4e6'))

# ------------------------------------------------------------------ skills
def skill(s):
    return ANIM(BOX([IMG('icons/%s.svg' % s['icon'], 'g-skill-ic'), H(s['text'], 'h3', 'g-skill-t')], 'g-skill'))
skills = BOX([BOX([H('תחומי החיזוק המרכזיים', 'h2', 'g-h2'), BOX([skill(s) for s in C['skills']], 'g-skills-grid', 'row')], 'g-wrap')],
             'g-skills', bg=BG('backgrounds/skills.svg', None, '#fff7eb', 'center center'))

# ------------------------------------------------------------------ about + credentials
CRED_ICONS = ['graduation', 'trophy', 'calendar', 'people']
creds = BOX([ANIM(BOX([IMG('icons/%s.svg' % ic, 'g-cred-ic'), H(t, 'h3', 'g-cred-t')], 'g-cred')) for ic, t in zip(CRED_ICONS, C['credentials'])], 'g-creds', 'row')
about_text = BOX([
    H('מי אני?', 'h2', 'g-h2 g-h2-start'),
    P('<strong>אני ברכה ברנס, אשת חינוך ומנטורית לגיל הרך.</strong>', 'g-p'),
    P('בעלת תואר ראשון ושני בחינוך, זוכת תואר “מורת המאה” מטעם משרד החינוך, ומנהלת גן חובה מעל 20 שנה.', 'g-p'),
    P('לאורך השנים ליוויתי מאות ילדים במעבר מהגן לכיתה א׳, מתוך אמונה שכל ילד וילדה יכולים לצמוח ולממש את היכולות שלהם.', 'g-p'),
    P('אני מתמחה בהכנה מיטבית לכיתה א׳, תוך פיתוח מסוגלות, ביטחון עצמי ומיומנויות רגשיות, חברתיות ולימודיות.', 'g-p'),
    P('בנוסף, אני מתמחה בשיטת לימוד ייחודית לרכישת הקריאה, המיועדת לילדים שטרם רכשו את מיומנות הקריאה – בכל גיל.', 'g-p'),
], 'g-about-text')
about_photo = ANIM(BOX([IMG('photos/bracha-about-opt.webp', 'g-about-img', 'ברכה ברנס, אשת חינוך ומנטורית לגיל הרך', deco=False)], 'g-about-photo'))
about = BOX([BOX([BOX([about_photo, ANIM(about_text)], 'g-about-grid', 'row'), creds], 'g-wrap')], 'g-about', eid='about',
            bg=BG(None, None, '#fdeef1'))

# ------------------------------------------------------------------ programs + digital guides
def program(p, ic=None):
    return ANIM(BOX([BOX([IMG('icons/%s.svg' % p['icon'], 'g-prog-ic')], 'g-prog-badge'), H(p['title'], 'h3', 'g-card-t'), P(p['text'], 'g-card-p'),
                     BTN('לפרטים נוספים', WA, 'g-link-btn', icon='fas fa-chevron-left', icon_align='row')], 'g-card g-prog'))
def guide(g):
    cover = W('image', image={"url": U + g['cover_file'], "id": g['cover_id'], "size": "", "alt": "שער החוברת: " + g['title']}, image_size='full', _css_classes='g-guide-cover')
    body = BOX([P('מדריך דיגיטלי', 'g-tag'), H(g['title'], 'h3', 'g-card-t'), P(g['desc'], 'g-card-p'),
                BTN(G['button_text'], g.get('url') or G['button_url'], 'g-btn g-btn-sm', icon='fab fa-whatsapp')], 'g-guide-body')
    return ANIM(BOX([cover, body], 'g-card g-guide'))
programs = BOX([BOX([
    H('התוכניות והכלים שלי להכנה מיטבית לכיתה א׳', 'h2', 'g-h2'),
    BOX([program(p) for p in C['programs']], 'g-prog-grid', 'row'),
    BOX([H(G['title'], 'h2', 'g-h2 g-h2-2'), P(G['subtitle'], 'g-sub2'), BOX([guide(g) for g in G['guides']], 'g-guide-grid', 'row')], 'g-guides'),
], 'g-wrap')], 'g-programs', eid='programs', bg=BG('backgrounds/programs.svg', None, '#fff6ec', 'center center'))

# ------------------------------------------------------------------ Golden Launch
L = C['launch']
ribbon_title = L['title'] if LAUNCH_ACTIVE else 'קולקציית המוצרים החינוכיים שלי'
cta_text = 'למחירי השקה מיוחדים' if LAUNCH_ACTIVE else 'לפרטים על המוצרים'
prod_items = [ANIM(BOX([IMG('icons/flower.svg', 'g-prod-ic'), H(p['name'], 'h3', 'g-prod-t')], 'g-prod'), 'fadeInRight') for p in L['products']]
launch_left = BOX([
    IMG('decorations/gold-sparkles.svg', 'g-sparkle g-sparkle-b'),
    H(L['heading'], 'h2', 'g-gold'),
    BOX([IMG('cut/bow.webp', 'g-bow'), H(ribbon_title, 'h3', 'g-ribbon-t')], 'g-ribbon-big', bg=BG('decorations/ribbon-transparent.svg', 'decorations/ribbon-transparent.svg', None, 'center center')),
    P(L['intro'], 'g-launch-intro'),
    *( [BOX([H(L['offer'], 'div', 'g-offer-t')], 'g-offer')] if LAUNCH_ACTIVE else [] ),
], 'g-launch-main')
launch_right = BOX([BOX(prod_items, 'g-prod-list'), BOX([IMG('cut/blocks.webp', 'g-launch-img')], 'g-launch-art')], 'g-launch-side')
launch = BOX([BOX([BOX([IMG('cut/gift.webp', 'g-gift'), BOX([launch_right, launch_left], 'g-launch-grid', 'row'), BOX([BTN(cta_text, WA, 'g-btn g-launch-cta', icon='fas fa-shopping-cart')], 'g-launch-cta-w')], 'g-launch-panel')], 'g-wrap')],
             'g-launch', eid='launch', bg=BG('backgrounds/launch.svg', None, '#fff5e8', 'center center'))

# ------------------------------------------------------------------ testimonials
def quote(t):
    body = ''.join('<p>%s</p>' % _h.escape(x) for x in t['text'])
    return ANIM(BOX([W('text-editor', editor=body, _css_classes='g-q-text'), W('text-editor', editor='<p>%s</p>' % _h.escape(t['by']), _css_classes='g-q-by')], 'g-quote'))
testi = BOX([BOX([H('מה הורים מספרים?', 'h2', 'g-h2'), BOX([quote(t) for t in T], 'g-q-grid', 'row')], 'g-wrap')],
            'g-testi', eid='testimonials', bg=BG('backgrounds/testimonials.svg', None, '#fdeef1', 'center center'))

# ------------------------------------------------------------------ closing CTA + footer
final = BOX([BOX([IMG('cut/heart-sparkles.webp', 'g-final-art'), H(C['final_cta'], 'h2', 'g-h2 g-final-h'),
                  BOX([BTN('שלחי לי הודעה בוואטסאפ', WA, 'g-btn', icon='fab fa-whatsapp'), BTN('לעמוד האינסטגרם', IG, 'g-btn g-btn-ghost', icon='fab fa-instagram')], 'g-final-btns', 'row')], 'g-wrap g-final-in')],
            'g-final', eid='contact', bg=BG('backgrounds/footer.svg', None, '#fdeef1', 'center bottom'))
footer = BOX([P('© ברכה ברנס | כל הזכויות שמורות', 'g-foot-p'),
              W('text-editor', editor='<p><span dir="ltr">Designed by <a href="https://nivcreative.com" target="_blank" rel="noopener">NivCreative</a></span></p>', _css_classes='g-foot-p g-credit')], 'g-footer')

# ------------------------------------------------------------------ CSS + JS
CSS = open(os.path.join(HERE, 'golden.css'), encoding='utf-8').read()
CSS = CSS.replace('__RIBBON__', A('decorations/ribbon-transparent.svg')['url']).replace('__HL__', A('decorations/pink-highlight.svg')['url']) \
         .replace('__WAVE__', A('decorations/gold-wave-divider.svg')['url']).replace('__CLASS__', A('backgrounds/classroom-soft-photo.webp')['url'])
JS = open(os.path.join(HERE, 'golden.js'), encoding='utf-8').read()
head = HTML('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
            '<link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700;800&family=Assistant:wght@400;600&display=swap" rel="stylesheet">'
            '<style>%s</style>' % CSS)
script = HTML('<script>%s</script>' % JS)
main = BOX([hero, skills, about, programs, launch, testi, final], 'g-main', eid='main', html_tag='main')
root = BOX([head, header, main, footer, script], 'bracha-golden e-no-lazyload', inner=False)
doc = {"version": "0.4", "title": "ברכה ברנס – Golden Launch", "type": "page", "content": [root], "page_settings": {"hide_title": "yes"}}
out = os.path.join(HERE, 'golden-elementor.json')
json.dump(doc, open(out, 'w', encoding='utf-8'), ensure_ascii=False)
print('built', os.path.getsize(out), 'launch.active =', LAUNCH_ACTIVE)
