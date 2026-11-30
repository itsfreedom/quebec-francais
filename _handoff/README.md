# 11/30 이링 선생님 프린트 "Les jours, les mois et la date" → 볼트 + 사이트

이 폴더(_handoff)는 클라우드 스레드가 맥 세션에 넘기는 파일이에요. 작업이 끝나면 `git rm -r _handoff` 해요.
볼트 V = `~/Library/Mobile Documents/iCloud~md~obsidian/Documents/Francisation_notes`

## 1. 파일 넣기
- `Jours-mois-date.html` → `V/_Tools/notes/pdf/Jours-mois-date.html` (스타일은 파일 안에 있어요)
- 사진 원본 PDF: `uv run --with img2pdf python3 -c "import img2pdf;open(OUT,'wb').write(img2pdf.convert(IN))"`
  IN = `_handoff/20261130_photo.jpeg`, OUT = `V/5 Cours/자료/20261130_YiLing_Jours-mois-date.pdf` (볼트에만, 사이트는 다시 만든 글자 PDF)

## 2. `_Tools/notes/pdf_rebuild.py`
SOURCES에 한 줄: `'Jours-mois-date.html': '20261130_Jours-mois-date.pdf'`

## 3. `_Tools/notes/handouts.py` 맨 끝에 붙이기
```python
# ---------- 11/30 이링 선생님 프린트 "Les jours, les mois et la date" (사진, 2026-11-30 받음) ----------
# 요일 · 달 · 계절 목록은 위 QI_TIME과 겹쳐서 빼고 새 내용만 (날짜 말하기 · 질문 · 그저께 ~ 모레). '알아 두기'는 주제 페이지 핵심 정리로
JD_PDF = "20261130_YiLing_Jours-mois-date.pdf"
JD_SAY = ("Aujourd'hui, c'est le vendredi 27 novembre 2026.",
          "Aujourd'hui, c'est le vendredi vingt-sept novembre deux mille vingt-six.", "오늘은 2026년 11월 27일 금요일이에요.")
JD_QA = [("Quel jour sommes-nous ?", "Nous sommes vendredi.", "오늘 무슨 요일이에요? → 금요일이에요."),
         ("Quelle est la date aujourd'hui ?", "C'est le 27 novembre.", "오늘 며칠이에요? → 11월 27일이에요."),
         ("C'est quand, ton anniversaire ?", "C'est le 3 mars.", "네 생일은 언제야? → 3월 3일이야.")]
JD_DAYS = [("avant-hier", "그저께", "mercredi 25"), ("hier", "어제", "jeudi 26"), ("aujourd'hui", "오늘", "vendredi 27"),
           ("demain", "내일", "samedi 28"), ("après-demain", "모레", "dimanche 29")]
```

## 4. `_Tools/notes/theme.py`
a) THEMES의 "Jours et mois" 줄 바꾸기
- 핵심 정리:
```python
  ["요일과 달은 소문자로, 모두 남성 명사예요.", "날짜: le + 요일 + 숫자 + 달 + 연도 (le vendredi 27 novembre 2026). 1일만 le premier.",
   "숫자로 쓰면 일/월/연도 (27/11/2026). 서류의 생년월일은 연도-월-일.", "달 앞에는 en: en novembre (= au mois de novembre).",
   "le lundi = 월요일마다, lundi = 이번 월요일."],
```
- 자료 목록 맨 앞에 `"20261130_YiLing_Jours-mois-date.pdf"`

b) PDF 확인 줄 (`for p in pdfs: assert ...`)이 `5 Cours/자료/`에 있는 원본도 찾게:
```python
    for p in pdfs: assert glob.glob(f'{C}/*/{glob.escape(p)}') or os.path.exists(f'{V}/5 Cours/자료/{p}'), p
```

c) EXTRA_EX 'Jours et mois' 앞에 새 칸 (SEASONS 정의 다음 줄쯤):
```python
def esc(s): return s.replace('|', chr(92) + '|')
JD_BLOCK = ("### 📝 Les jours, les mois et la date · 날짜 말하기 (프린트)\n\n"
    f"> **{snd(H.JD_SAY[0])}**\n> 🔢 {H.JD_SAY[1]}\n\n" + lib.fold('abstract', '번역', H.JD_SAY[2]) + "\n\n"
    + "| 질문 | 대답 |\n|---|---|\n" + "\n".join(f"| {esc(snd(q))} | {esc(snd(a))} |" for q, a, _ in H.JD_QA) + "\n\n"
    + lib.fold('abstract', '번역', "\n".join(k for _, _, k in H.JD_QA)) + "\n\n"
    + "**Hier, aujourd'hui, demain** · 그저께 ~ 모레 (오늘이 vendredi 27일 때)\n\n"
    + "| 말 | 뜻 | 예 |\n|---|---|---|\n" + "\n".join(f"| {esc(snd(w))} | {k} | {d} |" for w, k, d in H.JD_DAYS) + "\n")
```
그리고 `'Jours et mois': f"### 📝 Jours, mois, saisons …"` 값 앞에 `JD_BLOCK + "\n" + ` 붙이기.

d) 단어 칸에 빠진 달 · 새 단어 더하기: `EXTRA_WORDS = {'Jours et mois': ['fevrier', 'septembre', 'octobre', 'decembre', 'avant-hier', 'apres-demain', 'anniversaire', 'semaine']}`
   그리고 `words = [w for w in dict.fromkeys(words) if w in lib.WORDS]` 바로 앞에 `words += EXTRA_WORDS.get(name, [])`

e) 맨 위 설명에 한 줄: `- 11/30 이링 선생님 프린트(날짜)는 handouts.py JD_*, 글자 PDF는 pdf/Jours-mois-date.html`

## 5. `_Tools/gen/vocab.py` + `gen/en.py`
vocab.py, `add("karate", …)` 줄 다음:
```python
add("avant-hier","avant-hier","","","adverbe","avɑ̃tjɛʁ","",["그저께"],"Temps et jours", **AG)
add("apres-demain","après-demain","","","adverbe","apʁɛdəmɛ̃","",["모레"],"Temps et jours", **AG)
```
en.py, `"karate":"karate"` 근처: `"avant-hier":"the day before yesterday","apres-demain":"the day after tomorrow",`

## 6. 돌리기 · 올리기 (CLAUDE.md 순서)
1. `bash _Tools/run_all.sh` 세 번, 두 번째와 세 번째 결과 `diff -rq`가 비어야 해요
2. `zsh _Tools/audio/make_audio.sh` (새 소리만)
3. 글자 PDF: `V/5 Cours/자료/pdf/20261130_Jours-mois-date.pdf`가 생겼는지
4. 사이트: 이 브랜치에서 `git rm -r _handoff` → `python3 scripts/site/publish.py` → `audio linked … missing 0`, `leaks []` 확인 → 커밋 · 푸시
