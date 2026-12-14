// 接收画面引擎（网页）发来的消息

import Cocoa
import WebKit
import ApplicationServices
import UniformTypeIdentifiers

extension AppDelegate {
    // MARK: - 来自画面引擎的消息

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let type = body["type"] as? String else { return }
        switch type {
        case "state":
            state = body
            if let title = body["title"] as? String { statusItem.button?.title = title }
        case "hit":
            func parse(_ key: String) -> [CGRect] {
                var out: [CGRect] = []
                if let arr = body[key] as? [[String: Any]] {
                    for r in arr {
                        let x = (r["x"] as? NSNumber)?.doubleValue ?? 0
                        let y = (r["y"] as? NSNumber)?.doubleValue ?? 0
                        let w = (r["w"] as? NSNumber)?.doubleValue ?? 0
                        let h = (r["h"] as? NSNumber)?.doubleValue ?? 0
                        out.append(CGRect(x: x, y: y, width: w, height: h))
                    }
                }
                return out
            }
            hitRects = parse("rects")
            objRects = parse("objs")     // 树、雪人：不置顶时只在没被窗口挡住的地方能点
            holeRects = parse("holes")
        case "dockAX":
            let opts = [kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String: true] as CFDictionary
            _ = AXIsProcessTrustedWithOptions(opts)
        case "saveImage":
            if let data = imageData(body) { saveImage(data) }
        case "copyImage":
            if let data = imageData(body), let img = NSImage(data: data) {
                NSPasteboard.general.clearContents()
                NSPasteboard.general.writeObjects([img])
                js("SnowApp.notice('已复制，可以直接粘贴到微信、小红书')")
            }
        case "shareImage":
            if let data = imageData(body) { shareImage(data, rectBody: body["rect"] as? [String: Any]) }
        case "chime":
            NSSound(named: NSSound.Name("Glass"))?.play()
        case "open":   // 面板里的小红书 / X / GitHub：用默认浏览器打开（只放行 https 链接）
            if let str = body["url"] as? String, let url = URL(string: str), url.scheme == "https" {
                NSWorkspace.shared.open(url)
            }
        case "quit":
            NSApp.terminate(nil)
        case "ready":
            js("SnowApp.setOS(\(ProcessInfo.processInfo.operatingSystemVersion.majorVersion))")
            lastSafe = ""
            lastWindowsJSON = ""
            lastDockJSON = ""
            lastDockStatus = ""
            lastFloor = -1
            pushWindows()
            pushDock()
        default:
            break
        }
    }

}
