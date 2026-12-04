"""사이트에 올리는 수업 PDF에서 선생님 · 학생 이름 가리기 (2026-11-29) — 글자는 검은 상자로, 채워진 양식 칸(이름 · 답)은 칸째 지워요
볼트 원본은 그대로, 내보낸 사본만 고쳐요: 이름 단어 위에 검은 상자 (PyMuPDF redaction → 글자도 지워짐)
사용: uv run --no-project --with pymupdf python3 redact.py 파일.pdf …  (export.py가 불러요)
글자 층이 없는 PDF(사진을 묶은 것)는 macOS Vision OCR(ocr_names.swift)로 이름 자리를 찾아 그림을 검게 칠해요"""
import sys, re, os, shutil, subprocess, tempfile, pymupdf
NAMES = re.compile(r'^(yi-?ling|chen|isabelle|banghite|junhyung|kye|준형|계준형|이링|이사벨)$', re.I)
def clean(w): return re.sub(r'^[^\w가-힣]+|[^\w가-힣]+$', '', w)
def ocr_bin():
    """ocr_names.swift를 한 번만 컴파일해 둬요 (swift로 바로 돌리면 몇 분씩 걸려요)"""
    src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ocr_names.swift')
    b = os.path.join(tempfile.gettempdir(), f'ocr_names_{int(os.path.getmtime(src))}')
    if not os.path.exists(b): subprocess.run(['swiftc', '-O', src, '-o', b], check=True)
    return b
for path in sys.argv[1:]:
    d = pymupdf.open(path); n = 0; chars = 0; ocr = []; filled = 0
    for page in d:
        chars += len(page.get_text().strip())
        for x0, y0, x1, y1, w, *_ in page.get_text('words'):
            if NAMES.match(clean(w)):
                page.add_redact_annot(pymupdf.Rect(x0, y0, x1, y1), fill=(0, 0, 0)); n += 1
        for wd in list(page.widgets() or []):   # 채워진 양식 칸 (이름 · 선생님이 채운 답 체크 · 번호) → 칸째 지워요. 정답은 공개 안 해요
            if wd.field_value not in (None, '', 'Off', False):
                page.delete_widget(wd); n += 1; filled += 1
        if n: page.apply_redactions()
    if chars < 500 and shutil.which('swift'):   # 사진 PDF: 쪽을 그림으로 → macOS Vision OCR로 이름 위치 → 그 자리 그림을 검게
        tmp = tempfile.mkdtemp(); pngs = []
        for page in d:
            f = f'{tmp}/{page.number}.png'; page.get_pixmap(dpi=150).save(f); pngs.append(f)
        out = subprocess.run([ocr_bin()] + pngs, capture_output=True, text=True).stdout
        for line in out.splitlines():
            f, x, y, w, h, word = line.split('\t'); page = d[int(os.path.basename(f)[:-4])]; R = page.rect
            r = pymupdf.Rect(R.x0 + float(x) * R.width, R.y0 + float(y) * R.height, R.x0 + (float(x) + float(w)) * R.width, R.y0 + (float(y) + float(h)) * R.height)
            page.add_redact_annot(r + (-3, -3, 3, 3), fill=(0, 0, 0)); page.apply_redactions(); n += 1
            ocr.append(f'{page.number + 1}쪽 {word}')
        shutil.rmtree(tmp)
    cut = [p.number for p in d if any(l.strip().lower() == 'corrigé' for l in p.get_text().splitlines()[:4])]   # 정답 쪽 (Corrigé)은 통째로 빼요 (2026-12-04)
    if cut: d.delete_pages(cut); n += len(cut); print(f'redact {path.split("/")[-1]}: 정답 쪽 {[c + 1 for c in cut]} 뺌')
    left = [p.number + 1 for p in d if any(NAMES.match(clean(w[4])) for w in p.get_text('words'))]
    left += [f'양식 {p.number + 1}' for p in d for wd in (p.widgets() or []) if wd.field_value not in (None, '', 'Off', False)]
    if n:
        d.save(path + '.tmp', garbage=4, deflate=True); d.close()
        import os; os.replace(path + '.tmp', path)
    print(f'redact {path.split("/")[-1]}: {n - filled} 이름 가림 · 채운 양식 칸 {filled}개 지움' + (' · 남은 쪽 ' + str(left) if left else '') + ('' if chars >= 500 else ' · 사진 PDF (OCR: ' + (', '.join(ocr) or '이름 없음') + ')'))
    if left: sys.exit(1)
