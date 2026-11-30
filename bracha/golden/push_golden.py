#!/usr/bin/env python3
"""Create/update the Golden Launch DRAFT page (never touches page 3691). usage: push_golden.py [draft|publish] [password]"""
import json, os, subprocess, sys, tempfile
H = os.path.dirname(os.path.abspath(__file__)); idf = os.path.join(H, '.page_id')
status = sys.argv[1] if len(sys.argv) > 1 else 'draft'; pw = sys.argv[2] if len(sys.argv) > 2 else ''
doc = json.load(open(os.path.join(H, 'golden-elementor.json')))
meta = {"_elementor_edit_mode": "builder", "_elementor_template_type": "wp-page", "_wp_page_template": "elementor_canvas", "_elementor_data": json.dumps(doc['content'], ensure_ascii=False)}
payload = {"title": "ברכה ברנס – Golden Launch (טיוטה)", "slug": "bracha-golden", "status": status, "password": pw, "template": "elementor_canvas", "meta": meta}
pid = open(idf).read().strip() if os.path.exists(idf) else None
tmp = os.path.join(tempfile.mkdtemp(), 'p.json'); json.dump(payload, open(tmp, 'w'), ensure_ascii=False)
r = subprocess.run(['curl', '-sS', '-m', '90', '-X', 'POST', 'https://nivcreative.com/wp-json/wp/v2/pages' + ('/' + pid if pid else ''), '-H', 'Content-Type: application/json', '--data-binary', '@' + tmp], capture_output=True, text=True)
d = json.loads(r.stdout)
if 'id' not in d: sys.exit(r.stdout[:400])
open(idf, 'w').write(str(d['id']))
subprocess.run(['curl', '-sS', '-m', '30', '-X', 'DELETE', 'https://nivcreative.com/wp-json/elementor/v1/cache', '-o', '/dev/null'])
print(d['id'], d['slug'], d['status'], d['link'])
