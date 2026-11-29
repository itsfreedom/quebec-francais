// 사진 PDF 쪽 그림에서 이름 글자 위치 찾기 (macOS Vision OCR) — redact.py가 불러요
// 사용: swift ocr_names.swift 그림.png … → 한 줄에 하나: 파일\tx\ty\tw\th\t글자 (0~1 비율, 왼쪽 위 기준)
import Foundation
import Vision
import AppKit
let pattern = try! NSRegularExpression(pattern: "(yi-?ling|\\bchen\\b|isabelle|banghite|junhyung|준형|이링|이사벨)", options: [.caseInsensitive])
for path in CommandLine.arguments.dropFirst() {
    guard let img = NSImage(contentsOfFile: path), let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { continue }
    let req = VNRecognizeTextRequest()
    req.recognitionLevel = .accurate
    req.recognitionLanguages = ["fr-FR", "en-US"]
    try? VNImageRequestHandler(cgImage: cg, options: [:]).perform([req])
    for obs in req.results ?? [] {
        guard let cand = obs.topCandidates(1).first else { continue }
        let s = cand.string as NSString
        for m in pattern.matches(in: cand.string, range: NSRange(location: 0, length: s.length)) {
            guard let r = Range(m.range, in: cand.string), let box = try? cand.boundingBox(for: r) else { continue }
            let b = box.boundingBox
            print("\(path)\t\(b.minX)\t\(1 - b.maxY)\t\(b.width)\t\(b.height)\t\(s.substring(with: m.range))")
        }
    }
}
