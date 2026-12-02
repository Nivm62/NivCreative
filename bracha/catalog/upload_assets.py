#!/usr/bin/env python3
"""Upload catalog assets to the WP media library (auth via proxy) -> assets.json {key:{id,url}}. Idempotent."""
import json, os, subprocess
H = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(H, 'assets'); out_p = os.path.join(H, 'assets.json')
out = json.load(open(out_p)) if os.path.exists(out_p) else {}
CT = {'.webp': 'image/webp', '.svg': 'image/svg+xml'}
ALT = {'products/alphabet-poster.webp': 'פלקט אותיות יחודי – תמונת המוצר', 'products/letter-stories.webp': 'לכל אות יש סיפור – תמונת המוצר', 'products/vowels-kit.webp': 'ערכת התנועות – תמונת המוצר',
       'products/alphabet-puzzle.webp': 'פאזל אותיות – תמונת המוצר', 'products/memory-cards.webp': 'כרטיסיות עם תומכי זיכרון – תמונת המוצר', 'products/small-letter-cards.webp': 'כרטיסיות אותיות קטנות – תמונת המוצר',
       'products/letter-wheels.webp': 'ערכת גלגלי אותיות – תמונת המוצר'}
for root, _, files in os.walk(A):
    for f in sorted(files):
        key = os.path.relpath(os.path.join(root, f), A).replace(os.sep, '/')
        if key in out: continue
        r = subprocess.run(['curl', '-sS', '-m', '90', '-X', 'POST', 'https://nivcreative.com/wp-json/wp/v2/media', '-H', 'Content-Disposition: attachment; filename=catalog-' + f, '-H', 'Content-Type: ' + CT[os.path.splitext(f)[1]], '--data-binary', '@' + os.path.join(root, f)], capture_output=True, text=True)
        try: d = json.loads(r.stdout); out[key] = {'id': d['id'], 'url': d['source_url']}; print(key, d['id'])
        except Exception: print('FAIL', key, r.stdout[:150]); continue
        if key in ALT: subprocess.run(['curl', '-sS', '-m', '30', '-X', 'POST', 'https://nivcreative.com/wp-json/wp/v2/media/%d' % d['id'], '-H', 'Content-Type: application/json', '-d', json.dumps({'alt_text': ALT[key]}, ensure_ascii=False)], capture_output=True)
        json.dump(out, open(out_p, 'w'), indent=1)
print(len(out), 'assets')
