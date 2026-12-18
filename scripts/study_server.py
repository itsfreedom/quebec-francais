#!/usr/bin/env python3
"""공부 3단계 '내 문장' 저장 서버 (2026-12-18)

사이트(study.ts)가 쓴 문장을 맥 볼트에 JSON 파일로 저장하고, 채점 결과를 돌려줘요.
API 키 없음, 표준 라이브러리만 써요. 내 컴퓨터(127.0.0.1)에서만 듣고,
Tailscale serve 가 https://home.../qf-api 를 이 서버로 넘겨줘요.

  python3 study_server.py --data "<볼트>/_Tools/study/phrases" [--port 8766] [--static <사이트 폴더>]

  GET  /qf-api/phrases?page=<쪽>        → {"page":…, "title":…, "items":[…]}
  POST /qf-api/phrases                  {page,title,section,sectionTitle,text} → 새 항목
  POST /qf-api/phrases/delete           {page,id} → 채점 전 항목만 지움
  POST /qf-api/grade                    {page,id,fixed,why} → 채점 결과 써 넣기 (status=done)
  GET  /qf-api/pending                  → 채점 전 문장이 있는 쪽 목록 (채점할 때 보는 용)

파일: <data>/<쪽 주소의 / 를 __ 로>.json, 쪽 하나에 파일 하나.
  items: {id, section, sectionTitle, text, at, status:"new"|"done", fixed, why, graded_at}
"""
import argparse, json, os, re, secrets, threading
from datetime import datetime
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs, unquote

LOCK = threading.Lock()
DATA = None
MAX = 1000

def fname(page):
    page = unquote(page).strip('/')
    if not page or len(page) > 300 or '..' in page or not re.fullmatch(r"[\w\-'.,() /àâäçéèêëîïôöùûüÿœæ]+", page, re.I):
        return None
    return os.path.join(DATA, page.replace('/', '__') + '.json')

def read(path, page=''):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        return {'page': page, 'title': '', 'items': []}

def write(path, d):
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write('\n')
    os.replace(tmp, path)

class H(SimpleHTTPRequestHandler):
    def send_json(self, code, obj):
        b = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def body(self):
        n = int(self.headers.get('Content-Length') or 0)
        if n > 20000: return None
        try: return json.loads(self.rfile.read(n) or b'{}')
        except Exception: return None

    def do_GET(self):
        u = urlparse(self.path)
        if u.path.rstrip('/') == '/qf-api/phrases':
            page = (parse_qs(u.query).get('page') or [''])[0]
            p = fname(page)
            if not p: return self.send_json(400, {'error': 'page'})
            with LOCK: d = read(p, page)
            return self.send_json(200, d)
        if u.path.rstrip('/') == '/qf-api/pending':
            out = []
            with LOCK:
                for fn in sorted(os.listdir(DATA)):
                    if fn.endswith('.json'):
                        d = read(os.path.join(DATA, fn))
                        n = sum(1 for x in d.get('items', []) if x.get('status') == 'new')
                        if n: out.append({'file': fn, 'page': d.get('page'), 'new': n})
            return self.send_json(200, {'pages': out})
        if u.path.startswith('/qf-api'):
            return self.send_json(404, {'error': 'not found'})
        if self.server.static: return super().do_GET()
        self.send_error(404)

    def do_POST(self):
        u = urlparse(self.path).path.rstrip('/')
        b = self.body()
        if not isinstance(b, dict): return self.send_json(400, {'error': 'json'})
        p = fname(str(b.get('page', '')))
        if not p: return self.send_json(400, {'error': 'page'})
        if u == '/qf-api/phrases':
            text = str(b.get('text', '')).strip()
            if not text or len(text) > MAX: return self.send_json(400, {'error': 'text'})
            now = datetime.now().astimezone()
            it = {'id': now.strftime('%Y%m%d-%H%M%S-') + secrets.token_hex(2),
                  'section': str(b.get('section', ''))[:200], 'sectionTitle': str(b.get('sectionTitle', ''))[:200],
                  'text': text, 'at': now.isoformat(timespec='seconds'), 'status': 'new'}
            with LOCK:
                d = read(p, unquote(str(b['page'])).strip('/'))
                if b.get('title'): d['title'] = str(b['title'])[:200]
                d.setdefault('items', []).append(it)
                write(p, d)
            return self.send_json(200, it)
        if u == '/qf-api/phrases/delete':
            with LOCK:
                d = read(p)
                before = len(d.get('items', []))
                d['items'] = [x for x in d.get('items', []) if not (x.get('id') == b.get('id') and x.get('status') == 'new')]
                if len(d['items']) != before: write(p, d)
            return self.send_json(200, {'ok': True})
        if u == '/qf-api/grade':   # 채점 (맥 세션이 씀): {page,id,fixed,why}
            with LOCK:
                d = read(p)
                hit = None
                for x in d.get('items', []):
                    if x.get('id') == b.get('id'):
                        x['fixed'] = str(b.get('fixed', ''))[:MAX]
                        x['why'] = str(b.get('why', ''))[:2000]
                        x['status'] = 'done'
                        x['graded_at'] = datetime.now().astimezone().isoformat(timespec='seconds')
                        hit = x
                if hit: write(p, d)
            return self.send_json(200 if hit else 404, hit or {'error': 'id'})
        self.send_json(404, {'error': 'not found'})

    def log_message(self, *a): pass

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--data', required=True)
    ap.add_argument('--port', type=int, default=8766)
    ap.add_argument('--host', default='127.0.0.1')
    ap.add_argument('--static', help='시험용: 이 폴더를 사이트로 같이 보여 줌')
    a = ap.parse_args()
    DATA = os.path.abspath(a.data); os.makedirs(DATA, exist_ok=True)
    srv = ThreadingHTTPServer((a.host, a.port), lambda *x, **k: H(*x, directory=a.static or '.', **k))
    srv.static = bool(a.static)
    print(f'study_server: {a.host}:{a.port} → {DATA}')
    srv.serve_forever()
