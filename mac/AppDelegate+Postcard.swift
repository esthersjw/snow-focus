// 雪地贺卡：保存图片、复制图片、用系统分享

import Cocoa
import WebKit
import ApplicationServices
import UniformTypeIdentifiers

extension AppDelegate {
    // MARK: - 雪地贺卡

    func imageData(_ body: [String: Any]) -> Data? {
        guard let s = body["data"] as? String, let comma = s.firstIndex(of: ",") else { return nil }
        return Data(base64Encoded: String(s[s.index(after: comma)...]))
    }

    func cardFileName() -> String {
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM-dd HH.mm"
        return "Snow Focus 贺卡 \(f.string(from: Date())).png"
    }

    func saveImage(_ data: Data) {
        NSApp.activate(ignoringOtherApps: true)
        let panel = NSSavePanel()
        panel.allowedContentTypes = [UTType.png]
        panel.level = .modalPanel   // 要在透明覆盖层上面
        panel.nameFieldStringValue = cardFileName()
        panel.directoryURL = FileManager.default.urls(for: .desktopDirectory, in: .userDomainMask).first
        panel.begin { [weak self] response in
            guard response == .OK, let url = panel.url else { return }
            do {
                try data.write(to: url)
                self?.js("SnowApp.notice('已保存到 \(url.deletingLastPathComponent().lastPathComponent)')")
            } catch {
                self?.js("SnowApp.notice('保存失败，换个位置试试')")
            }
        }
    }

    func shareImage(_ data: Data, rectBody: [String: Any]?) {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(cardFileName())
        do { try data.write(to: url) } catch { return }
        var rect = NSRect(x: web.bounds.midX - 1, y: web.bounds.midY - 1, width: 2, height: 2)
        if let r = rectBody {
            let x = (r["x"] as? NSNumber)?.doubleValue ?? 0
            let y = (r["y"] as? NSNumber)?.doubleValue ?? 0
            let w = (r["w"] as? NSNumber)?.doubleValue ?? 0
            let h = (r["h"] as? NSNumber)?.doubleValue ?? 0
            // 从贺卡窗口的底边弹出分享菜单
            let bottom = web.isFlipped ? y + h : Double(web.bounds.height) - (y + h)
            rect = NSRect(x: x + w - 120, y: bottom, width: 120, height: 2)
        }
        NSApp.activate(ignoringOtherApps: true)
        let picker = NSSharingServicePicker(items: [url])
        picker.show(relativeTo: rect, of: web, preferredEdge: .minY)
    }

}
