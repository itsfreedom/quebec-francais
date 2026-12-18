import { componentRegistry } from "./quartz/components/registry"
import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"

// 볼트 파일 이름의 번호(01, 02 …) 순서대로 정렬하기 — 화면에는 번호 없는 제목만 보여요
componentRegistry.setOptionOverrides("@quartz-community/explorer", {
  // 목차는 2단만: 큰 칸 + 바로 아래 칸 (2026-12-18). 더 깊은 쪽은 칸 페이지 목록에서 골라요.
  // 브라우저에서 따로 돌아가는 함수라 바깥 이름을 쓰면 안 돼요.
  filterFn: (node: any) => node.slugSegment !== "tags" && node.slugSegments.length <= 2,
  // 2단 칸(폴더)은 펼치지 않고 바로 그 칸 페이지로 가는 링크로
  mapFn: (node: any) => {
    if (node.isFolder && node.slugSegments.length === 2 && node.data) {
      node.children = []
      node.isFolder = false
      const s = String(node.data.slug || "").replace(/\/index$/, "/")
      node.data = Object.assign({}, node.data, { slug: s })
    }
  },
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
    return s1.localeCompare(s2, undefined, { numeric: true, sensitivity: "base" })
  },
})

const config = await loadQuartzConfig()
export default config
export const layout = await loadQuartzLayout()
