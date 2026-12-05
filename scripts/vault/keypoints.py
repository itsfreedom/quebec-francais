import re
# 핵심 정리 한눈에 (2026-12-05): 주제(라벨)는 윗줄, 예문은 한 줄에 하나씩 아랫줄
LINK = re.compile(r'!?\[\[[^\]\n]*\]\]|\[(?:[^\[\]\n]|\[[^\[\]\n]*\])*\]\((?:<[^>\n]*>|[^)\s]*)(?:\s+"[^"\n]*")?\)')
HAN = re.compile(r'[가-힣]')

def _mask(s):
    keep = []
    def rep(m): keep.append(m.group(0)); return f'\x00{len(keep)-1}\x01'
    s = LINK.sub(rep, s)
    s = re.sub(r'\*\*[^*\n]+\*\*', lambda m: m.group(0).replace(' · ', ' \x02 ').replace(' / ', ' \x03 '), s)   # 굵은 글씨 안은 안 나눠요
    return s, keep
def _unmask(s, keep):
    s = s.replace('\x02', '·').replace('\x03', '/')
    for _ in range(3): s = re.sub(r'\x00(\d+)\x01', lambda m: keep[int(m.group(1))], s)
    return s

SND = r'\x00\d+\x01'   # 가려진 링크 (🔊 포함)
def _is_snd(tok, keep): return keep[int(tok[1:-1])].startswith('[🔊]') or '|🔊' in keep[int(tok[1:-1])]
def _sentence(p, keep):
    p = p.strip()
    toks = re.findall(SND, p)
    return (toks and _is_snd(toks[-1], keep) and p.endswith(toks[-1])) or re.search(r'[.?!]\**$', p) is not None

def _label(p):
    """'라벨: 나머지' — 라벨에 한글이 있고 굵은 글씨가 없을 때만"""
    m = re.match(r'^([^:]{1,90}?)\s*:\s+(.+)$', p)
    if m and HAN.search(re.sub(SND, '', m.group(1))): return m.group(1).strip(), m.group(2).strip()
    m = re.match(r'^([가-힣][^:*\x00]*?\((?:[^()]|\x00\d+\x01)*\))\s+(.+)$', p)   # 신상 카드(fiche d'identité) Nom · …
    if m: return m.group(1).strip(), m.group(2).strip()
    return None, p

def _pieces(rest, keep):
    out = []
    for p in re.split(r'\s+·\s+', rest):
        # 문장 🔊 / 문장 🔊 · 문장 🔊 뒤 한글 설명 → 따로
        for q in re.split(rf'(?<=\x01)\s+/\s+(?=\*\*)', p):
            m = re.match(rf'^(.*?{SND})\s+([가-힣].*)$', q)
            if m and _sentence(m.group(1), keep): out += [m.group(1), m.group(2)]
            else: out.append(q)
    return [x.strip() for x in out if x.strip()]

def _runs(ps, keep):
    kids, buf = [], []
    for p in ps:
        if _sentence(p, keep):
            if buf: kids.append(' · '.join(buf)); buf = []
            kids.append(p)
        else: buf.append(p)
    if buf: kids.append(' · '.join(buf))
    return kids

def bullet(text):
    s, keep = _mask(text)
    # '라벨: …' 로 시작하는 조각마다 새 항목
    segs = re.split(r'\s+·\s+', s)
    points, cur = [], []
    for g in segs:
        prev = ' · '.join(cur)
        if cur and _label(g)[0] and ':' in g.split('\x00')[0] and (_label(prev)[0] and ':' in prev or any(_is_snd(x, keep) for x in re.findall(SND, prev))):
            points.append(prev); cur = []
        cur.append(g)
    points.append(' · '.join(cur))
    out = []
    for pt in points:
        lab, rest = _label(pt)
        ps = _pieces(rest, keep)
        kids = _runs(ps, keep)
        if lab and kids:
            out.append((lab, kids))
        elif len(kids) > 1 and all(_sentence(k, keep) for k in kids):
            out += [(k, []) for k in kids]
        else:
            out.append((pt, []))
    return [(_unmask(a, keep), [_unmask(k, keep) for k in b]) for a, b in out]

def keypoints(t):
    def fix(m):
        lines = m.group(2).split('\n')
        if any(l.startswith(('  ', '\t')) for l in lines if l): return m.group(0)   # 이미 나눠져 있음
        res = []
        for l in lines:
            mm = re.match(r'^[-*] (.*)$', l)
            if not mm: res.append(l); continue
            for a, kids in bullet(mm.group(1)):
                res.append(f'- {a}')
                res += [f'    - {k}' for k in kids]
        return m.group(1) + '\n'.join(res)
    return re.sub(r'(?m)^(## 핵심 정리\n\n)((?:(?:[-*] |[ \t]+[-*] ).*(?:\n|$))+)', fix, t)
