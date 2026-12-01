#!/usr/bin/env python3
"""Upload kit assets to the WP media library (auth via proxy) -> assets.json {key: {id,url}}."""
import json, os, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(H, 'kit-assets')
out_p = os.path.join(H, 'assets.json'); out = json.load(open(out_p)) if os.path.exists(out_p) else {}
ALT = {'photos/bracha-cutout-opt.webp': 'ברכה ברנס, אשת חינוך ומנטורית לגיל הרך', 'photos/bracha-about-opt.webp': 'ברכה ברנס, אשת חינוך ומנטורית לגיל הרך', 'photos/bracha-cutout.webp': 'ברכה ברנס, אשת חינוך ומנטורית לגיל הרך', 'decorations/brand-logo.webp': 'לוגו ברכה ברנס – מנטורית לגיל הרך'}
CT = {'.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg'}
for root, _, files in os.walk(A):
    for f in sorted(files):
        p = os.path.join(root, f); rel = os.path.relpath(p, A)
        key = rel.replace(os.sep, '/')
        if key in out: continue
        ext = os.path.splitext(f)[1]
        r = subprocess.run(['curl', '-sS', '-m', '90', '-X', 'POST', 'https://nivcreative.com/wp-json/wp/v2/media', '-H', 'Content-Disposition: attachment; filename=golden-' + f, '-H', 'Content-Type: ' + CT[ext], '--data-binary', '@' + p], capture_output=True, text=True)
        try: d = json.loads(r.stdout)
        except Exception: print('FAIL', key, r.stdout[:200]); continue
        if 'id' not in d: print('FAIL', key, str(d)[:200]); continue
        out[key] = {'id': d['id'], 'url': d['source_url']}; print(key, d['id'])
        if key in ALT:
            subprocess.run(['curl', '-sS', '-m', '30', '-X', 'POST', 'https://nivcreative.com/wp-json/wp/v2/media/%d' % d['id'], '-H', 'Content-Type: application/json', '-d', json.dumps({'alt_text': ALT[key]}, ensure_ascii=False)], capture_output=True)
        json.dump(out, open(out_p, 'w'), indent=1)
print(len(out), 'assets')
