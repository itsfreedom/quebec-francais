import os,re,shutil,glob,sys,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from paths import VAULT as V, REPO, OUT as Q
sys.path.insert(0,f'{V}/_Tools/blog')
AUD=re.compile(r'\[\[Media/([^|\]\\]+)\\?\|🔊 ([^\]]+)\]\]')
BADNAME=re.compile(r'junhyung|kye',re.I)
BADF={l.split('\t')[0] for l in open(f'{V}/_Tools/audio/audio_list.tsv') if re.search(r'junhyung|kye\b|준형',l,re.I)}
def site_audio(t):
    # drop links whose audio contains the real name; keep others
    t=AUD.sub(lambda m:(f'[{m.group(2)}]' if m.group(1) in BADF else f'[🔊 {m.group(2)}](Media/{m.group(1)})') if 'ëëë' not in m.group(2) else m.group(0),t)
    t=re.sub(r'\[\[Media/([^|]+)\|▶ 이어서 듣기 \(문장 사이 3초\)\]\]',lambda m:'' if m.group(1) in BADF else f'[▶ 이어서 듣기 (문장 사이 3초)](Media/{m.group(1)})',t)
    t=re.sub(r'(?m)^\[▶ 이어서 듣기 \(문장 사이 3초\)\]\(Media/([^)]+)\)\n+',lambda m:'' if m.group(1) in BADF else m.group(0),t)
    # 대화문 문장 링크 [[Media/f|문장]] → [문장](Media/f), 실명 파일은 글자만
    t=re.sub(r'\[\[Media/([^|\]\\]+)\\?\|([^\]]+)\]\]',lambda m:m.group(2) if m.group(1) in BADF else f'[{m.group(2)}](Media/{m.group(1)})',t)
    return t
def plain_audio(t):
    return AUD.sub(lambda m:f'[{m.group(1)}]',t)
DAY={os.path.basename(d):f'{os.path.basename(d)[:4]}-{os.path.basename(d)[4:6]}-{os.path.basename(d)[6:]}' for d in glob.glob(f'{V}/5 Cours/_Archive/*/2026*') if os.path.isdir(d)}   # 수업 날짜 → 사이트 날짜 페이지
def fix_common(t):
    t=re.sub(r'```dataview.*?```','',t,flags=re.S)
    t=re.sub(r'(?m)^#flashcards/\S+\s*$','',t)
    t=re.sub(r'(?m)^(.+?):::(.+)$',lambda m:m.group(1)+'::'+m.group(2),t)   # 양방향 카드
    t=re.sub(r'(?m)^(.+?)::(.+)$',lambda m:f'**{m.group(1).strip()}** — {m.group(2).strip()}' if not m.group(1).startswith(('-','>','|','#')) else m.group(0),t)
    for k,d in DAY.items():
        t=re.sub(r'\[\['+k+r'(?:_[A-Za-z]+)?(?:#[^\]|]*)?\|([^\]]+)\]\]',lambda m,d=d:f'[[{d}|{m.group(1)}]]',t)
        t=re.sub(r'\[\['+k+r'(?:_[A-Za-z]+)?\]\]',f'[[{d}]]',t)
    t=re.sub(r'<!--SR:.*?-->','',t)
    t=TEACHER.sub(r'\1_',t)   # 어느 폴더든 수업 자료 링크의 선생님 이름 빼기 (사이트 Cours/자료/에 같은 이름으로 있어요)
    for a_,b_ in DLG.items():   # 대화 노트 → 그 대화가 있는 Cours 주제 페이지
        t=re.sub(r'\[\['+re.escape(a_)+r'(?:#[^\]|]*)?(\\?\|[^\]]*)?\]\]',lambda m,b_=b_,a_=a_:f'[[{b_}{m.group(1) or "|"+a_[3:]}]]' if b_ else (m.group(1) or '|'+a_[3:])[1:].lstrip('|'),t)
    t=re.sub(r'(?m)^- 묶음 PDF:.*\n','',t)   # 볼트에만 있는 교재 묶음 PDF 링크
    # 2026-12-03 볼트 5 Cours/Thèmes (주제 페이지) → 사이트 Cours/ 바로 밑 · 목차 00 Thèmes → Cours/00 Cours (단어 주제 목록 '00 Thèmes'와 이름이 겹쳐서)
    t=t.replace('[[5 Cours/Thèmes/00 Thèmes','[[00 Cours').replace('[[5 Cours/Thèmes/','[[Cours/Thèmes/')   # 사이트 Cours = Thèmes/ + Documents/ (볼트와 같게, 2026-12-03)
    t=t.replace('[[3 Vocabulaire/1 Thèmes/00 Thèmes','[[00 Thèmes')   # 볼트는 같은 이름이라 경로를 붙였지만 사이트에는 하나뿐 (tidy가 index로 바꿔요)
    t=re.sub(r'(\[\[\d{8}_[^\]|]+)_글자(\.pdf)',r'\1\2',t)   # 글자로 다시 만든 PDF도 원래 이름으로 (아래 run())
    return site_audio(t)
DLG={'01 Se présenter':'03 Se présenter','02 Au secrétariat':'04 Identité','03 Au centre sportif':'04 Identité','00 Dialogues':''}   # Cours 순서가 바뀌면 같이 (theme.py ORDER)
EXPLP={os.path.basename(f)[:-3]:f for f in glob.glob(f'{V}/5 Cours/설명/**/*.md',recursive=True)}; EXPL=sorted(EXPLP)   # 설명/<선생님>/ 폴더 (2026-12-04)   # 사이트에 올리는 설명 노트 (볼트 5 Cours/설명) — 전부 (2026-12-04 사용자: 올린 걸 보고 고칠게요)
TEACHER=re.compile(r'(\d{8})_(?:Isabelle|YiLing)_')
# 사이트 목차 Cours > Documents 순서: 쉬운 것부터 (2026-12-08 사용자). 사이트 파일 이름 앞에 01, 02 … 를 붙여요 (목차는 파일 이름 순, 보이는 건 제목). 목록에 없는 노트는 맨 뒤
SIDE=["01 Les lettres de l'alphabet",'02 Majuscules et minuscules','20261118 Phonétique','20261208 Opposition e, é, è','20261202 Liaison - les âges',
      '20261123 Salutations en québécois','20261119 Séance 2',"07 Questions d'identité",'20261124 Nationalités','20261125 Les professions',
      '20261207 Le matériel scolaire','20261130 Les jours, les mois et la date','20261120 Les chiffres et les nombres','20261209 Les liaisons des heures','20261204 Les informations personnelles',
      '06 Être et avoir','20261203 Les questions','20261126 Pronom interrogatif',"20261208 C'est par là",
      '03 Inscription','04 Inscription, éducation','05 Éducation, orientation',
      "08 Fonctionnement de l'établissement"]   # Inscription 묶음 셋 다음 맨 끝: 12/08 Fonctionnement de l'établissement
def side_name(n):
    import unicodedata; k=unicodedata.normalize('NFC',n)   # 맥 파일 이름은 é가 나뉘어 있을 수 있어요
    return f'{SIDE.index(k)+1 if k in SIDE else 99:02d} '+re.sub(r'^\d+ ','',n)
TEACHER_HEAD={'Isabelle':'Cours A','Yi-ling':'Cours B','Yiling':'Cours B'}   # 사이트 Documents 표 제목: 볼트 선생님 이름 → 사이트에 보일 이름 (비어 있으면 그대로)   # 수업 자료 파일 이름의 선생님 이름
def run():
    shutil.rmtree(Q,ignore_errors=True); os.makedirs(Q)
    for folder in ['1 Grammaire','3 Vocabulaire','4 Phonétique','6 Agir pour interagir']:   # 2 Dialogues는 안 보내요: 대화는 Cours 주제 페이지 대화 칸에 (2026-11-29)   # 6: 교재 정리 (md만, 묶음 PDF는 안 올려요)
        for p in glob.glob(f'{V}/{folder}/**/*.md',recursive=True):
            rel=os.path.relpath(p,V); out=f'{Q}/{rel}'
            os.makedirs(os.path.dirname(out),exist_ok=True)
            open(out,'w').write(fix_common(open(p).read()))
    # 수업 = 주제별 페이지 (볼트 5 Cours/Thèmes/NN 이름.md, theme.py가 만듦 · 날짜 노트는 5 Cours/_Archive) → 사이트 Cours/ (2026-11-29, 폴더는 2026-12-03)
    # 볼트 5 Cours/자료 (원본 자료 · 프린트 노트) · 5 Cours/설명 (손으로 쓴 노트)은 아직 안 보내요
    # 날짜별 수업 노트는 볼트에만 두고 사이트로 안 보내요 (내용이 여러 날 되풀이돼서 헷갈려요)
    sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
    import daypage
    from blogmake import NAME
    os.makedirs(f'{Q}/Cours/자료',exist_ok=True)
    themes=[]
    for p in sorted(glob.glob(f'{V}/5 Cours/Thèmes/*.md')):
        t=open(p).read(); base=os.path.basename(p)
        if base=='00 Thèmes.md': base='00 Cours.md'   # 사이트 Cours 첫 화면 (제목은 Thèmes)
        for a_,b_ in NAME: t=t.replace(a_,b_)
        t=re.sub(r'(?m)^.*\[\[[^\]]*_정답[^\]]*\]\].*\n?','',t)   # 정답 링크 줄
        for (d_,k_),img in daypage.IMAGES.items():   # 자료에서 잘라 온 그림 (칸 제목 밑)
            t=re.sub(r'(?m)^(### [^\n]*'+re.escape(k_)+r'[^\n]*\n)',lambda m,img=img:m.group(1)+f'\n![[{img}]]\n',t,count=1)
        for pdf in re.findall(r'\[\[([^\]|]+\.(?:pdf|pptx))',t):   # 볼트 5 Cours/자료/<선생님>/YYYYMMDD_이름.pdf → 사이트 Cours/자료/YYYYMMDD_이름.pdf
            pn=pdf.replace('_글자.pdf','.pdf'); rb=glob.glob(f'{V}/5 Cours/자료/*/{glob.escape(pn[:-4])}_글자.pdf')   # 사진 PDF는 글자 문서로 다시 만든 것을 올려요 (볼트 _Tools/notes/pdf_rebuild.py)
            src=rb or glob.glob(f'{V}/5 Cours/자료/*/{glob.escape(pn)}')
            assert src, f'자료 파일이 없어요: {pdf}'
            shutil.copy(src[0],f'{Q}/Cours/자료/{pn}')
        t=TEACHER.sub(r'\1_',t)
        sub='Documents' if base=='Documents.md' else 'Thèmes'; os.makedirs(f'{Q}/Cours/{sub}',exist_ok=True)   # Documents.md → Cours/Documents/ 첫 화면 (tidy)
        open(f'{Q}/Cours/{sub}/{base}','w').write(fix_common(t))   # 같은 이름 노트가 여럿일 때 경로를 붙인 링크 [[5 Cours/Thèmes/…]] → [[Cours/…]] (fix_common)
        m=re.search(r'(?m)^title:\s*"?(.*?)"?\s*$',t)
        if not base.startswith('00 '): themes.append((base[:-3],m.group(1) if m else base[3:-3]))
    # 설명 노트 (볼트 5 Cours/설명, 손으로 쓴 노트) → 사이트 Cours/Documents/ (Documents 표 다음, 2026-12-03): 검토를 마친 것만 EXPL 목록으로 올려요
    expl=[]
    for name in EXPL:
        p=EXPLP[name]; t=open(p).read()
        for a_,b_ in NAME: t=t.replace(a_,b_)
        t=re.sub(r'(?m)^.*\[\[[^\]]*_정답[^\]]*\]\].*\n?','',t)
        for pdf in re.findall(r'\[\[([^\]|]+\.(?:pdf|pptx))',t):   # 수업 자료: 주제 페이지와 같은 Cours/자료/ (글자 PDF가 있으면 그것)
            pn=pdf.replace('_글자.pdf','.pdf'); src=glob.glob(f'{V}/5 Cours/자료/*/{glob.escape(pn[:-4])}_글자.pdf') or glob.glob(f'{V}/5 Cours/자료/*/{glob.escape(pn)}')
            assert src, f'자료 파일이 없어요: {pdf}'
            shutil.copy(src[0],f'{Q}/Cours/자료/{pn}')
        t=re.sub(r'\[\[[^\]|]+\.docx\\?\|([^\]]+)\]\]',r'\1 (프린트)',t)   # 선생님 원본 .docx는 사이트에 안 올려요 (글자만, 2026-12-04)
        for f,_ in themes: t=re.sub(r'\[\['+re.escape(f)+r'(?=[\]|#])',(f'[[{f}' if f=='Documents' else f'[[Cours/Thèmes/{f}'),t)   # 주제 링크는 경로를 붙여요 (단어 주제 노트와 이름이 겹칠 수 있어서)
        t=TEACHER.sub(r'\1_',t)
        m=re.search(r'(?m)^title:\s*"?(.*?)"?\s*$',t); title=m.group(1) if m else name[9:]
        open(f'{Q}/Cours/Documents/{side_name(name)}.md','w').write(fix_common(t))
        expl.append((name,title,re.findall(r'\[\[(\d{8}_[^\]|]+?)(?:_글자)?\.pdf',t)))
    for f in glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'img','*.png')): shutil.copy(f,f'{Q}/Cours/자료/')   # 자료에서 잘라 온 그림
    # 수업 PDF 사본에서 선생님 · 학생 이름 가리기 (볼트 원본은 그대로) — redact.py (PyMuPDF)
    import subprocess
    pdfs=sorted(glob.glob(f'{Q}/Cours/자료/*.pdf'))
    if pdfs: subprocess.run(['uv','run','-q','--no-project','--python','>=3.12','--with','pymupdf','python3',os.path.join(os.path.dirname(os.path.abspath(__file__)),'redact.py')]+pdfs,check=True)
    idx='---\ntitle: 퀘벡 불어 노트\n---\n\n몬트리올에서 정부 불어 과정(Francisation)을 들으며 매일 정리하는 노트예요. 🔊 발음기호를 누르면 캐나다 프랑스어 음성으로 들을 수 있어요.\n\n## 📅 수업 (주제별)\n'
    open(f'{Q}/Cours/index.md','w').write('---\ntitle: "Cours"\n---\n\n- [[00 Cours|Thèmes]] — 주제별 수업 내용\n- [[Documents|Documents]] — 수업 자료 · 설명 노트\n- [[복습 듣기]] — 날마다 새 단어 복습 오디오\n')   # 폴더 첫 화면 (자료 폴더는 빼요)
    if expl and os.path.exists(f'{Q}/Cours/Documents/Documents.md'):   # 수업 자료 한눈에: 볼트 표의 설명 칸(📝) 링크 → 사이트 Cours/Documents/<설명 노트> (2026-12-04: 볼트 documents.py가 설명 칸을 만들어요)
        d=open(f'{Q}/Cours/Documents/Documents.md').read()
        for n,_,_ in expl: d=d.replace(f'[[{n}\\|📝',f'[[Cours/Documents/{side_name(n)}\\|📝')
        for a_,b_ in TEACHER_HEAD.items(): d=re.sub(r'(?m)^## '+re.escape(a_)+r'$','## '+b_,d)   # 선생님 표 제목
        open(f'{Q}/Cours/Documents/Documents.md','w').write(d)
    themes.sort(key=lambda x:x[0]!='Documents')   # 수업 자료 한눈에가 맨 위 (볼트 notes/documents.py, 2026-12-02)
    for f,t in themes: idx+=(f'- [[Documents|{t}]]\n' if f=='Documents' else f'- [[Cours/Thèmes/{f}|{t}]]\n')   # Documents 는 tidy가 Cours/Documents/index 로   # 경로를 붙여요: 같은 이름 노트(4 Phonétique/…/01 Alphabet)와 안 헷갈리게
    idx+='\n## 📚 책\n1. [[00 Grammaire|📐 문법]]\n2. [[00 Vocabulaire|📚 단어 · 표현]]\n3. [[00 Phonétique|🔤 발음]]\n4. [[00 Agir pour interagir|📖 Agir pour interagir 교재]]\n'
    open(f'{Q}/index.md','w').write(idx)
    # audio
    os.makedirs(f'{Q}/Media',exist_ok=True)
    for a in glob.glob(f'{V}/Media/*.m4a'):
        if os.path.basename(a) not in BADF: shutil.copy(a,f'{Q}/Media/')   # 복습 오디오도 올려요 (2026-12-10 사용자: Cours > 복습 듣기 페이지)
    # keep audio already published in the site repo
    for a in glob.glob(f'{REPO}/content/Media/*.m4a'):
        b=os.path.basename(a)
        if b not in BADF and not os.path.exists(f'{Q}/Media/{b}'): shutil.copy(a,f'{Q}/Media/')
    # Cours > 복습 듣기: 날마다 복습 오디오를 한 페이지에, 최신 날짜가 위, 바로 재생 (2026-12-10)
    rv=sorted((os.path.basename(a)[:8] for a in glob.glob(f'{Q}/Media/*_복습.m4a')),reverse=True)
    if rv:
        WD='월화수목금토일'; import datetime
        pg='---\ntitle: "복습 듣기"\n---\n\n수업 날마다 나온 새 단어예요. 한국어 뜻을 듣고 불어를 떠올린 다음, 불어를 듣고 따라 말해요. 최신 날짜가 맨 위예요.\n\n'
        for d in rv:
            w=WD[datetime.date(int(d[:4]),int(d[4:6]),int(d[6:])).weekday()]
            tv=f'{V}/_Tools/audio/review/{d}.tsv'; nw=sum(1 for l in open(tv) if l.strip()) if os.path.exists(tv) else 0
            pg+=f'### {int(d[4:6])}월 {int(d[6:])}일 ({w})'+(f' · 단어 {nw}개' if nw else '')+f'\n\n<audio controls preload="none" src="/quebec-francais/media/{d}_복습.m4a"></audio>\n\n'
        open(f'{Q}/Cours/복습 듣기.md','w').write(pg)
    used=set()
    for p in glob.glob(f'{Q}/**/*.md',recursive=True): used|=set(re.findall(r'Media/([^)\s]+\.m4a)',open(p).read()))
    have={os.path.basename(a) for a in glob.glob(f'{Q}/Media/*.m4a')}
    print('audio linked',len(used),'missing',len(used-have))
    for p in glob.glob(f'{Q}/**/*.md',recursive=True):   # 본문 속 선생님 이름 빼기 (2026-12-04: 설명 노트 source 칸 '이링 선생님 프린트' 등). 표 제목은 TEACHER_HEAD
        s=open(p).read(); s2=re.sub(r'(?:이링|이사벨) 선생님','선생님',s); s2=re.sub(r' (?:이링|이사벨)(?=[)\]])','',s2); s2=re.sub(r' ?\[\[[^\]|]*\|(?:이링|이사벨)\]\]','',s2)
        if s2!=s: open(p,'w').write(s2)
    leak=[p for p in glob.glob(f'{Q}/**/*.md',recursive=True) if (re.search(r'junhyung|준형|\bkye\b|계준형|isabelle|yi-?ling',open(p).read(),re.I) or TEACHER.search(open(p).read()))]
    print('pages',len(glob.glob(f'{Q}/**/*.md',recursive=True)),'leaks',leak)
if __name__=='__main__':
    run()
    # 사이트용 정리 (번호·날짜·안내 상자·중복 빼기, 색인 노트 → 폴더 첫 화면)
    import subprocess; subprocess.run([sys.executable,os.path.join(os.path.dirname(os.path.abspath(__file__)),'tidy.py'),Q],check=True)
    # 날짜 페이지는 안 올려요 → 남은 날짜 링크는 글자만 (2026-11-29)
    for p in glob.glob(f'{Q}/**/*.md',recursive=True):
        t=open(p).read()
        n=re.sub(r'\[\[\d{4}-\d\d-\d\d(?:#[^\]|]*)?\\?\|([^\]]+)\]\]',r'\1',t)
        n=re.sub(r'\[\[\d{4}-(\d\d)-(\d\d)(?:#[^\]|]*)?\]\]',r'\1/\2',n)
        if n!=t: open(p,'w').write(n)
