#!/usr/bin/env python3
"""SureRank SEO for the Golden Launch page only. Auth via proxy; no secrets."""
import json, os, subprocess, tempfile, sys
H = os.path.dirname(os.path.abspath(__file__)); pid = int(open(os.path.join(H, '.page_id')).read())
noindex = (sys.argv[1] if len(sys.argv) > 1 else 'noindex') == 'noindex'
T = 'ברכה ברנס | מנטורית לגיל הרך והכנה לכיתה א׳'
D = 'ברכה ברנס, אשת חינוך ומנטורית לגיל הרך, בעלת מעל 20 שנות ניסיון. הכנה מיטבית לכיתה א׳, תוכניות, חוברות ומוצרים חינוכיים להורים ולצוותי חינוך.'
A = json.load(open(os.path.join(H, 'assets.json')))['photos/bracha-cutout-opt.webp']
meta = {"page_title": T, "page_description": D, "auto_generate_description": False, "facebook_title": T, "facebook_description": D, "facebook_image_url": A['url'], "facebook_image_id": A['id'],
        "twitter_title": T, "twitter_description": D, "post_no_index": "yes" if noindex else "", "post_no_follow": ""}
tmp = os.path.join(tempfile.mkdtemp(), 's.json'); json.dump({"post_id": pid, "metaData": meta}, open(tmp, 'w'), ensure_ascii=False)
r = subprocess.run(['curl', '-sS', '-m', '60', '-X', 'POST', 'https://nivcreative.com/wp-json/surerank/v1/post/settings', '-H', 'Content-Type: application/json', '--data-binary', '@' + tmp], capture_output=True, text=True); print(r.stdout[:200])
