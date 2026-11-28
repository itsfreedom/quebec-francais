"""모아 보기: 섹션마다 노트를 한 페이지로 모아요 (사이트 전용, export.py 가 tidy 다음에 불러요)
- 순서: 폴더 번호 → 문서 번호 (번호 없는 것은 이름순)
- 빼는 것: 색인 노트(00 …), 정답 · 틀린 것은 애초에 내보내지 않아요
- 단어 사전(3 Mots)은 너무 길어서 알파벳마다 한 페이지"""
import os, re, glob
NUM = re.compile(r'^(\d+)[ _]')
SECTIONS = [('1 발음', '4 Phonétique', []), ('2 대화', '2 Dialogues', []),
            ('3 단어', '3 Vocabulaire', ['3 Mots']), ('4 문법', '1 Grammaire', [])]
def key(n):
    m = NUM.match(n)
    return (0, int(m.group(1)), n) if m else (1, 0, n.lower())
def label(n): return NUM.sub('', n[:-3] if n.endswith('.md') else n, count=1)
def body(p, depth):
    t = open(p, encoding='utf-8').read()
    m = re.match(r'^---\n(.*?)\n---\n', t, re.S); title = label(os.path.basename(p))
    if m:
        if re.search(r'(?m)^type:\s*moc\s*$', m.group(1)): return None
        tt = re.search(r'(?m)^title:\s*"?(.*?)"?\s*$', m.group(1))
        if tt and tt.group(1): title = tt.group(1)
        t = t[m.end():]
    out, fence, h1 = [], False, False
    for l in t.strip().split('\n'):
        if l.lstrip().startswith(('```', '~~~')): fence = not fence
        h = None if fence else re.match(r'^(#{1,6}) (.*)$', l)
        if h:
            h1 |= len(h.group(1)) == 1
            l = '#' * min(6, len(h.group(1)) + depth) + ' ' + h.group(2)
        out.append(l)
    return '\n'.join(([] if h1 else ['#' * min(6, depth + 1) + ' ' + title, '']) + out)
def walk(d, depth, skip, out):
    for n in sorted(os.listdir(d), key=key):
        p = os.path.join(d, n)
        if n.startswith(('.', '_')) or n in skip: continue
        if os.path.isdir(p):
            if not glob.glob(f'{glob.escape(p)}/**/*.md', recursive=True): continue
            out += ['#' * min(6, depth + 1) + ' ' + label(n), '']
            walk(p, depth + 1, skip, out)
        elif n.endswith('.md') and not n.startswith('00 ') and n != 'index.md':
            b = body(p, depth)
            if b: out += [b, '']
def page(path, title, lines):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf-8').write(f'---\ntitle: "{title}"\ntags: [모아보기]\n---\n\n' + '\n'.join(lines).rstrip() + '\n')
def run(Q):
    D = f'{Q}/모아 보기'; made = []
    for name, folder, skip in SECTIONS:
        out = []; walk(f'{Q}/{folder}', 1, skip, out)   # 페이지 제목이 맨 위라서 섹션 안은 ## 부터
        page(f'{D}/{name}.md', label(name), out); made.append(name)
    out = []
    for p in sorted(glob.glob(f'{Q}/수업/????-??-??.md')):
        b = body(p, 1); t = re.search(r'(?m)^title:\s*"?(.*?)"?\s*$', open(p, encoding='utf-8').read())
        tl = t.group(1) if t else os.path.basename(p)[:-3]
        if b.startswith('## ' + tl): out += [b, '']          # 날짜 페이지 안에 같은 제목이 이미 있어요
        else: out += [f'## {tl}', '', re.sub(r'(?m)^(#{2,5}) ', r'#\1 ', b), '']
    page(f'{D}/5 수업.md', '수업', out); made.append('5 수업')
    M = f'{Q}/3 Vocabulaire/3 Mots'
    for L in sorted(os.listdir(M)):
        if not os.path.isdir(f'{M}/{L}'): continue
        out = []; walk(f'{M}/{L}', 1, [], out)
        page(f'{D}/6 사전/{L}.md', f'사전 {L}', out); made.append(L)
    idx = ['섹션마다 노트를 한 페이지로 모았어요. 노트 하나씩 보려면 왼쪽 목록을 써요.', ''] + [f'- [[모아 보기/{n}|{label(n)}]]' for n in made[:5]] + ['- 사전: ' + ' · '.join(f'[[모아 보기/6 사전/{L}|{L}]]' for L in made[5:])]
    page(f'{D}/index.md', '모아 보기', idx)
    page(f'{D}/6 사전/index.md', '사전', [f'- [[모아 보기/6 사전/{L}|{L}]]' for L in made[5:]])
    print('collect', len(made), 'pages')
