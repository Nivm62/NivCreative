#!/usr/bin/env python3
"""Create/update the catalog PREVIEW page (never touches live page 3691).
usage: push_preview.py [publish|draft] [password]   -> page id kept in .preview_id
       push_preview.py live  -> (ONLY after owner approval) copy catalog_page.json into live page 3691"""
import json, os, subprocess, sys, tempfile
H = os.path.dirname(os.path.abspath(__file__)); mode = sys.argv[1] if len(sys.argv) > 1 else 'draft'; pw = sys.argv[2] if len(sys.argv) > 2 else ''
doc = json.load(open(os.path.join(H, 'catalog_page.json')))
meta = {"_elementor_edit_mode": "builder", "_elementor_template_type": "wp-page", "_wp_page_template": "elementor_canvas", "_elementor_data": json.dumps(doc['content'], ensure_ascii=False)}
def post(path, body):
    tmp = os.path.join(tempfile.mkdtemp(), 'p.json'); json.dump(body, open(tmp, 'w'), ensure_ascii=False)
    r = subprocess.run(['curl', '-sS', '-m', '90', '-X', 'POST', 'https://nivcreative.com/wp-json/wp/v2/' + path, '-H', 'Content-Type: application/json', '--data-binary', '@' + tmp], capture_output=True, text=True)
    return json.loads(r.stdout)
if mode == 'live':
    j = post('pages/3691', {"meta": {"_elementor_data": meta["_elementor_data"]}})
else:
    idf = os.path.join(H, '.preview_id'); pid = open(idf).read().strip() if os.path.exists(idf) else None
    body = {"title": "ברכה ברנס – קטלוג (תצוגה מקדימה)", "slug": "bracha-catalog-preview", "status": mode, "password": pw, "template": "elementor_canvas", "meta": meta}
    j = post('pages' + ('/' + pid if pid else ''), body)
    if 'id' in j: open(idf, 'w').write(str(j['id']))
print(j.get('id'), j.get('slug'), j.get('status'), j.get('link'), j.get('code'), j.get('message'))
subprocess.run(['curl', '-sS', '-m', '30', '-X', 'DELETE', 'https://nivcreative.com/wp-json/elementor/v1/cache', '-o', '/dev/null'])
