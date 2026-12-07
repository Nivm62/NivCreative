(function(){
  var KEY = 'bp-a11y-v1', PKEY = 'bp-privacy-ok-v1', A11Y_URL = '/accessibility/', PRIV_URL = '/privacy-policy/';
  var root = document.documentElement;
  var store = {
    get: function(k){ try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function(k, v){ try { window.localStorage.setItem(k, v); } catch (e) { return; } }
  };
  var SVGNS = 'http://www.w3.org/2000/svg';
  function mk(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function icon(paths, size){
    var s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
    s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    paths.forEach(function(d){ var p = document.createElementNS(SVGNS, 'path'); p.setAttribute('d', d); s.appendChild(p); });
    return s;
  }
  var FEATURES = [
    { id: 'contrast', cls: 'a11y-contrast', label: 'ניגודיות גבוהה' },
    { id: 'invert', cls: 'a11y-invert', label: 'ניגודיות הפוכה' },
    { id: 'gray', cls: 'a11y-gray', label: 'גווני אפור' },
    { id: 'links', cls: 'a11y-links', label: 'הדגשת קישורים' },
    { id: 'head', cls: 'a11y-head', label: 'הדגשת כותרות' },
    { id: 'font', cls: 'a11y-font', label: 'גופן קריא' },
    { id: 'space', cls: 'a11y-space', label: 'ריווח טקסט' },
    { id: 'noanim', cls: 'a11y-noanim', label: 'עצירת אנימציות' },
    { id: 'cursor', cls: 'a11y-cursor', label: 'סמן גדול' }
  ];
  var ZOOMS = [1, 1.1, 1.2, 1.35, 1.5];
  var state = { z: 0, on: {} };
  try { var saved = JSON.parse(store.get(KEY) || '{}'); if (saved.z > 0) { if (saved.z < ZOOMS.length) state.z = saved.z; } if (saved.on) state.on = saved.on; } catch (e) { state = { z: 0, on: {} }; }
  var buttons = {}, zoomOut;
  function apply(){
    FEATURES.forEach(function(f){ var on = state.on[f.id] === true; root.classList.toggle(f.cls, on); if (buttons[f.id]) buttons[f.id].setAttribute('aria-pressed', on ? 'true' : 'false'); });
    root.style.setProperty('--az', String(ZOOMS[state.z]));
    root.classList.toggle('a11y-zoom', state.z > 0);
    if (zoomOut) zoomOut.textContent = state.z === 0 ? 'רגיל' : Math.round(ZOOMS[state.z] * 100) + '%';
    store.set(KEY, JSON.stringify(state));
  }
  apply();

  function build(){
    if (document.getElementById('a11y-root')) return;
    var wrap = mk('div'); wrap.id = 'a11y-root';
    var btn = mk('button', 'a11y-fab'); btn.type = 'button'; btn.id = 'a11y-btn';
    btn.setAttribute('aria-label', 'תפריט נגישות'); btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'a11y-panel');
    btn.appendChild(icon(['M12 5.2a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8Z', 'M4.5 7.6c2.4.9 4.9 1.3 7.5 1.3s5.1-.4 7.5-1.3', 'M12 8.9v5.1', 'M12 14l-3.2 7M12 14l3.2 7'], 30));
    var panel = mk('div', 'a11y-panel'); panel.id = 'a11y-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'תפריט נגישות'); panel.hidden = true;
    var head = mk('div', 'a11y-head-bar'); head.appendChild(mk('strong', '', 'תפריט נגישות'));
    var close = mk('button', 'a11y-x'); close.type = 'button'; close.setAttribute('aria-label', 'סגירת תפריט הנגישות'); close.appendChild(icon(['M6 6l12 12M18 6 6 18'], 20)); head.appendChild(close);
    panel.appendChild(head);
    var body = mk('div', 'a11y-body');
    var zrow = mk('div', 'a11y-zrow'); zrow.setAttribute('role', 'group'); zrow.setAttribute('aria-label', 'גודל טקסט');
    var zminus = mk('button', 'a11y-z', 'א−'); zminus.type = 'button'; zminus.setAttribute('aria-label', 'הקטנת טקסט');
    zoomOut = mk('span', 'a11y-zv'); zoomOut.setAttribute('role', 'status'); zoomOut.setAttribute('aria-live', 'polite');
    var zplus = mk('button', 'a11y-z', 'א+'); zplus.type = 'button'; zplus.setAttribute('aria-label', 'הגדלת טקסט');
    zminus.addEventListener('click', function(){ if (state.z > 0) { state.z -= 1; apply(); } });
    zplus.addEventListener('click', function(){ if (state.z < ZOOMS.length - 1) { state.z += 1; apply(); } });
    zrow.appendChild(zplus); zrow.appendChild(zoomOut); zrow.appendChild(zminus);
    body.appendChild(zrow);
    var grid = mk('div', 'a11y-grid');
    FEATURES.forEach(function(f){
      var b = mk('button', 'a11y-opt', f.label); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function(){ state.on[f.id] = state.on[f.id] !== true; apply(); });
      buttons[f.id] = b; grid.appendChild(b);
    });
    body.appendChild(grid);
    var reset = mk('button', 'a11y-reset', 'איפוס הגדרות'); reset.type = 'button';
    reset.addEventListener('click', function(){ state = { z: 0, on: {} }; apply(); });
    body.appendChild(reset);
    var st = mk('a', 'a11y-stmt', 'הצהרת נגישות'); st.href = A11Y_URL; body.appendChild(st);
    panel.appendChild(body);
    wrap.appendChild(btn); wrap.appendChild(panel);
    root.appendChild(wrap);
    apply();
    function setOpen(o){ panel.hidden = !o; btn.setAttribute('aria-expanded', o ? 'true' : 'false'); if (o) { zplus.focus(); } }
    btn.addEventListener('click', function(){ setOpen(panel.hidden); });
    close.addEventListener('click', function(){ setOpen(false); btn.focus(); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape') { if (!panel.hidden) { setOpen(false); btn.focus(); } } });
    document.addEventListener('click', function(e){ if (!panel.hidden) { if (!wrap.contains(e.target)) setOpen(false); } });
  }

  function legal(){
    if (document.querySelector('.gh-legal')) return;
    var nav = mk('nav', 'gh-legal'); nav.setAttribute('aria-label', 'קישורים משפטיים');
    var a1 = mk('a', '', 'הצהרת נגישות'); a1.href = A11Y_URL;
    var a2 = mk('a', '', 'מדיניות פרטיות'); a2.href = PRIV_URL;
    nav.appendChild(a1); nav.appendChild(a2);
    var foot = document.querySelector('.bh-foot');
    if (foot) { foot.insertBefore(nav, foot.firstChild); return; }
    var f = mk('footer', 'gh-legal-f'); f.appendChild(nav); f.appendChild(mk('p', '', '© ברכה ברנס | כל הזכויות שמורות'));
    document.body.appendChild(f);
  }

  function privacy(){
    if (store.get(PKEY) === '1') return;
    if (document.getElementById('pv-bar')) return;
    var bar = mk('div', 'pv-bar'); bar.id = 'pv-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'הודעת פרטיות');
    var hh = mk('span', 'pv-h'); hh.appendChild(icon(['M12 21C5 15.5 3 12.2 3 8.8 3 6 5 4 7.6 4c1.8 0 3.3.9 4.4 2.6C13.1 4.9 14.6 4 16.4 4 19 4 21 6 21 8.8c0 3.4-2 6.7-9 12.2Z'], 24));
    var t = mk('div', 'pv-t');
    t.appendChild(mk('strong', '', 'הפרטיות שלך חשובה לנו'));
    var p = mk('p', '', 'אנחנו משתמשים רק בעוגיות הנחוצות לתפעול האתר, ואוספים מידע אישי רק לצורך הזמנה או פנייה. ');
    var a = mk('a', '', 'למדיניות הפרטיות'); a.href = PRIV_URL; p.appendChild(a);
    t.appendChild(p);
    var ok = mk('button', 'pv-ok', 'הבנתי'); ok.type = 'button';
    ok.addEventListener('click', function(){ store.set(PKEY, '1'); bar.remove(); root.style.removeProperty('--pvh'); root.classList.remove('pv-on'); var b = document.getElementById('a11y-btn'); if (b) b.focus(); });
    bar.appendChild(hh); bar.appendChild(t); bar.appendChild(ok);
    document.body.appendChild(bar);
    root.classList.add('pv-on');
    var size = function(){ root.style.setProperty('--pvh', (bar.offsetHeight + 16) + 'px'); };
    size(); window.addEventListener('resize', size);
  }

  function init(){ build(); legal(); privacy(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
