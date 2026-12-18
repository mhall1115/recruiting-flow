import Foundation
import PDFKit
guard CommandLine.arguments.count == 2, let pdf=PDFDocument(url: URL(fileURLWithPath: CommandLine.arguments[1])), !pdf.isLocked else { exit(2) }
for i in 0..<min(pdf.pageCount,100) { if let page=pdf.page(at:i), let text=page.string { print(text) } }
