import { componentRegistry } from "./quartz/components/registry"
import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"

// 볼트 파일 이름의 번호(01, 02 …) 순서대로 정렬하기 — 화면에는 번호 없는 제목만 보여요
componentRegistry.setOptionOverrides("@quartz-community/explorer", {
  sortFn: (a: any, b: any) => {
    if (a.isFolder !== b.isFolder) return a.isFolder ? -1 : 1
    // 맨 위 책 순서: 발음 → 대화 → 단어 → 문법 → 수업
    const top = ["4-phonétique", "3-vocabulaire", "1-grammaire", "cours"]
    const ra = top.indexOf((a.slugSegment || "").normalize("NFC").toLowerCase())
    const rb = top.indexOf((b.slugSegment || "").normalize("NFC").toLowerCase())
    if (ra >= 0 && rb >= 0) return ra - rb
    // 수업 안에서는 Documents(수업 자료 한눈에)가 맨 위 (2026-12-02)
    const da = (a.slugSegment || "").toLowerCase() === "documents"
    const db = (b.slugSegment || "").toLowerCase() === "documents"
    if (da !== db) return da ? -1 : 1
    // Agir: 내 교재는 N1-02부터 시작 → 듣기 · 읽기 · 말하기의 N1 …-01은 맨 끝 (볼트 agir.py book_order와 같게, 2026-12-08)
    const late = (n: any) => /^n1-(co|ce|po)-(int|s)-01$/i.test((n.slugSegment || "").normalize("NFC"))
    if (late(a) !== late(b)) return late(a) ? 1 : -1
    return (a.slugSegment || "").localeCompare(b.slugSegment || "", undefined, {
      numeric: true,
      sensitivity: "base",
    })
  },
})
componentRegistry.setOptionOverrides("@quartz-community/folder-page", {
  sort: (f1: any, f2: any) => {
    const s1: string = f1.slug ?? ""
    const s2: string = f2.slug ?? ""
    const d1 = s1.endsWith("/index")
    const d2 = s2.endsWith("/index")
    if (d1 !== d2) return d1 ? -1 : 1
    const late = (s: string) => /(^|\/)n1-(co|ce|po)-(int|s)-01$/i.test(s.normalize("NFC"))   // Agir N1 …-01은 맨 끝 (위 sortFn과 같게)
    if (late(s1) !== late(s2)) return late(s1) ? 1 : -1
    return s1.localeCompare(s2, undefined, { numeric: true, sensitivity: "base" })
  },
})

const config = await loadQuartzConfig()
export default config
export const layout = await loadQuartzLayout()
