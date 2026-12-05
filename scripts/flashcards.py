"""단어 카드 게임 데이터 만들기 (2026-12-05)
사용: python3 scripts/flashcards.py content
content/3 Vocabulaire/3 Mots/*/*.md (type: word) → content/Media/flashcards.json
한 단어 = {w: 보여줄 단어, m: 뜻, p: 품사, a: 소리 파일 이름}
GitHub Actions 배포 때 빌드 바로 전에 돌아감 (저장소에는 json 안 올림. 로컬에서 돌렸으면 커밋 전에 지우기).
"""
import os, re, sys, json, glob

ROOT = sys.argv[1] if len(sys.argv) > 1 else 'content'
OUT = os.path.join(ROOT, 'Media', 'flashcards.json')  # 사이트 주소: media/flashcards.json
CLIP = re.compile(r'([^\[\]·*\n]+?)\s*\[🔊\]\(Media/([^)\s]+\.m4a)\)')


def field(fm, key):
    m = re.search(r'^' + key + r':\s*(.*)$', fm, re.M)
    if not m:
        return ''
    v = m.group(1).strip()
    if v.startswith('['):
        try:
            return json.loads(v)
        except Exception:
            return []
    return v.strip('"')


words = []
for path in sorted(glob.glob(os.path.join(ROOT, '3 Vocabulaire', '3 Mots', '*', '*.md'))):
    if os.path.basename(path) == 'index.md':
        continue
    txt = open(path, encoding='utf-8').read()
    if not txt.startswith('---'):
        continue
    fm, _, body = txt[3:].partition('\n---')
    if field(fm, 'type') != 'word':
        continue
    meaning = [x for x in (field(fm, 'meaning') or []) if x]
    if not meaning:
        continue
    text = field(fm, 'text') or field(fm, 'title')
    art = field(fm, 'article')
    show = (art + text if art.endswith("'") else (art + ' ' + text if art else text)).strip()
    clips = [(t.strip().strip('*').strip(), f) for t, f in CLIP.findall(body)]
    audio = clips[0][1] if clips else ''
    for t, f in clips:  # 보여주는 단어와 같은 소리를 먼저
        if t == show:
            audio = f
            break
    words.append({'w': show, 'm': ', '.join(meaning[:2]), 'p': field(fm, 'pos'), 'a': audio})

os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, 'w', encoding='utf-8') as f:
    json.dump(words, f, ensure_ascii=False, separators=(',', ':'))
print('flashcards:', len(words), 'words →', os.path.relpath(OUT))
