// Snow Focus — Mac 外壳 v4
// 一个透明、点击穿透的全屏覆盖窗口；画面全部由 web/index.html 绘制。
// 这里负责：
//   1. 把桌面上各个窗口和 Dock 的位置告诉画面引擎（拖窗口时 60 次/秒，雪跟得上）
//   2. 控制入口：点圣诞树 / 点 Dock 图标 打开控制面板；右键 Dock 图标有快捷菜单；菜单栏 ❄︎（如果没被刘海挡住）
//   3. 只让面板、圣诞树、雪人、雪地这几块区域接收点击，其余地方照常穿透
//   4. ⌘Q 或面板里的「退出」按钮退出
//   5. 雪地贺卡：保存图片、复制图片、用系统分享（隔空投送、信息、邮件等）

import Cocoa
import WebKit
import ApplicationServices
import UniformTypeIdentifiers

final class SnowWebView: WKWebView {
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { return true }
}

final class OverlayWindow: NSWindow {
    override var canBecomeKey: Bool { return true }
    override var canBecomeMain: Bool { return false }
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, NSMenuDelegate {
    var window: OverlayWindow!
    var web: SnowWebView!
    var statusItem: NSStatusItem!
    var hitRects: [CGRect] = []
    var objRects: [CGRect] = []
    var holeRects: [CGRect] = []
    var lastSafe = ""
    var state: [String: Any] = [:]
    var lastWindowsJSON = ""
    var lastDockJSON = ""
    var lastDockStatus = ""
    var tick = 0
    var lastMouse = CGPoint(x: -1, y: -1)
    var lastFloor: CGFloat = -1
    var timers: [Timer] = []

    var screen: NSScreen { return NSScreen.screens.first ?? NSScreen.main! }

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.regular)   // 在 Dock 里显示，方便打开面板和退出
        setupMainMenu()
        setupWindow()
        setupStatusItem()
        addTimer(1.0 / 60.0, #selector(onTick))
        addTimer(2.0, #selector(pushDock))
        NotificationCenter.default.addObserver(self, selector: #selector(screensChanged),
                                               name: NSApplication.didChangeScreenParametersNotification, object: nil)
    }

    func addTimer(_ interval: TimeInterval, _ sel: Selector) {
        let t = Timer(timeInterval: interval, target: self, selector: sel, userInfo: nil, repeats: true)
        RunLoop.main.add(t, forMode: .common)
        timers.append(t)
    }

    // 点 Dock 图标：打开控制面板
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        js("SnowApp.command('panel', 'open')")
        return false
    }

    // 右键 Dock 图标：快捷菜单
    func applicationDockMenu(_ sender: NSApplication) -> NSMenu? {
        let menu = NSMenu()
        buildMenu(menu, forDock: true)
        return menu
    }

    func js(_ code: String) {
        web?.evaluateJavaScript("window.SnowApp && " + code, completionHandler: nil)
    }

    // MARK: - 应用菜单（⌘Q 退出）

    func setupMainMenu() {
        let main = NSMenu()
        let appItem = NSMenuItem()
        main.addItem(appItem)
        let appMenu = NSMenu()
        let open = NSMenuItem(title: "打开控制面板", action: #selector(openPanel), keyEquivalent: ",")
        open.target = self
        appMenu.addItem(open)
        appMenu.addItem(NSMenuItem.separator())
        appMenu.addItem(NSMenuItem(title: "隐藏 Snow Focus", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h"))
        appMenu.addItem(NSMenuItem(title: "退出 Snow Focus", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"))
        appItem.submenu = appMenu
        NSApp.mainMenu = main
    }

    @objc func openPanel() { js("SnowApp.command('panel', 'open')") }

    // MARK: - 覆盖窗口

    func setupWindow() {
        let frame = screen.frame
        window = OverlayWindow(contentRect: frame, styleMask: [.borderless], backing: .buffered, defer: false)
        window.isOpaque = false
        window.backgroundColor = .clear
        window.hasShadow = false
        window.level = .floating
        window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        window.ignoresMouseEvents = true
        window.isReleasedWhenClosed = false
        window.acceptsMouseMovedEvents = true

        let config = WKWebViewConfiguration()
        config.userContentController.add(self, name: "snow")
        config.mediaTypesRequiringUserActionForPlayback = []

        web = SnowWebView(frame: NSRect(origin: .zero, size: frame.size), configuration: config)
        web.setValue(false, forKey: "drawsBackground")
        if #available(macOS 12.0, *) { web.underPageBackgroundColor = .clear }
        web.autoresizingMask = [.width, .height]
        window.contentView = web

        if let url = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "web") {
            web.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        } else {
            NSLog("Snow Focus: 找不到 web/index.html")
        }
        window.setFrame(frame, display: true)
        window.orderFrontRegardless()
    }

    @objc func screensChanged() {
        window.setFrame(screen.frame, display: true)
        lastFloor = -1
        lastSafe = ""
        lastWindowsJSON = ""
        lastDockJSON = ""
        pushDock()
    }

    // 拖动窗口（按着鼠标）时每帧都读窗口位置，平时每 0.25 秒读一次
    @objc func onTick() {
        tick += 1
        if NSEvent.pressedMouseButtons != 0 || tick % 15 == 0 { pushWindows() }
        if tick % 2 == 0 { trackMouse() }
    }

    // MARK: - 窗口位置

    @objc func pushWindows() {
        let sf = screen.frame
        let vf = screen.visibleFrame
        let floorY = sf.height - (vf.minY - sf.minY)   // Dock 上沿，原点在屏幕左上角
        if abs(floorY - lastFloor) > 0.5 {
            lastFloor = floorY
            js("SnowApp.setFloor(\(Double(floorY)))")
        }
        // 菜单栏和 Dock 占掉的地方：小窗口不会跑到它们下面
        let safe = "\(Double(sf.maxY - vf.maxY)), \(Double(vf.minY - sf.minY)), \(Double(vf.minX - sf.minX)), \(Double(sf.maxX - vf.maxX))"
        if safe != lastSafe {
            lastSafe = safe
            js("SnowApp.setSafe(\(safe))")
        }

        let options: CGWindowListOption = [.optionOnScreenOnly, .excludeDesktopElements]
        guard let info = CGWindowListCopyWindowInfo(options, kCGNullWindowID) as? [[String: Any]] else { return }
        let myPID = Int(ProcessInfo.processInfo.processIdentifier)
        var out: [[String: Any]] = []
        for w in info {   // 最前面的窗口排在前面
            let layer = (w[kCGWindowLayer as String] as? NSNumber)?.intValue ?? -1
            if layer != 0 { continue }
            let pid = (w[kCGWindowOwnerPID as String] as? NSNumber)?.intValue ?? 0
            if pid == myPID { continue }
            let alpha = (w[kCGWindowAlpha as String] as? NSNumber)?.doubleValue ?? 1
            if alpha < 0.1 { continue }
            guard let dict = w[kCGWindowBounds as String] as? NSDictionary,
                  let r = CGRect(dictionaryRepresentation: dict as CFDictionary) else { continue }
            if r.width < 80 || r.height < 50 { continue }
            if r.maxX < 0 || r.minX > sf.width || r.maxY < 0 || r.minY > sf.height { continue }
            let id = (w[kCGWindowNumber as String] as? NSNumber)?.intValue ?? 0
            out.append(["id": id, "x": Double(r.minX), "y": Double(r.minY), "w": Double(r.width), "h": Double(r.height)])
        }
        guard let data = try? JSONSerialization.data(withJSONObject: out, options: []),
              let json = String(data: data, encoding: .utf8) else { return }
        if json != lastWindowsJSON {
            lastWindowsJSON = json
            js("SnowApp.setWindows(\(json))")
        }
    }

    // MARK: - Dock 位置
    // 有「辅助功能」权限时读 Dock 的准确位置；没有时根据 Dock 设置估算

    @objc func pushDock() {
        var rect: CGRect? = nil
        var status = "none"
        if let f = axDockFrame() { rect = f; status = "ax" }
        else if let e = estimateDock() { rect = e; status = "estimate" }
        var json = "null"
        if let r = rect {
            json = "{\"x\":\(Double(r.minX)),\"y\":\(Double(r.minY)),\"w\":\(Double(r.width)),\"h\":\(Double(r.height))}"
        }
        if json != lastDockJSON {
            lastDockJSON = json
            js("SnowApp.setDock(\(json))")
        }
        if status != lastDockStatus {
            lastDockStatus = status
            js("SnowApp.dockStatus('\(status)')")
        }
    }

    func axDockFrame() -> CGRect? {
        guard AXIsProcessTrusted(),
              let dock = NSRunningApplication.runningApplications(withBundleIdentifier: "com.apple.dock").first else { return nil }
        let sf = screen.frame
        let app = AXUIElementCreateApplication(dock.processIdentifier)
        for c in axChildren(app) where axRole(c) == "AXList" {
            if let f = axFrame(c), f.width > f.height, f.width > 60,
               f.midY > sf.height * 0.6, f.maxY <= sf.height + 2, f.minY < sf.height - 8 {
                return f
            }
        }
        return nil
    }

    func estimateDock() -> CGRect? {
        let sf = screen.frame
        let vf = screen.visibleFrame
        let strip = vf.minY - sf.minY          // 屏幕底部被 Dock 占掉的高度
        if strip < 24 { return nil }           // Dock 在侧边或自动隐藏
        let d = UserDefaults(suiteName: "com.apple.dock")
        var tile = CGFloat(d?.double(forKey: "tilesize") ?? 0)
        if tile < 16 { tile = 48 }
        let apps = (d?.array(forKey: "persistent-apps") as? [[String: Any]]) ?? []
        let others = d?.array(forKey: "persistent-others")?.count ?? 0
        var pinned = Set<String>()
        for a in apps {
            if let td = a["tile-data"] as? [String: Any], let bid = td["bundle-identifier"] as? String { pinned.insert(bid) }
        }
        var running = 0
        for app in NSWorkspace.shared.runningApplications where app.activationPolicy == .regular {
            if let bid = app.bundleIdentifier, bid != "com.apple.finder", !pinned.contains(bid) { running += 1 }
        }
        let count = CGFloat(1 + apps.count + running + others + 1)   // 访达 + 固定的 + 运行中的 + 右侧 + 废纸篓
        let separators: CGFloat = running > 0 ? 2 : 1
        let width = min(sf.width - 20, count * (tile + 4) + separators * 14 + 18)
        let height = min(strip - 2, tile + 16)
        let top = sf.height - strip + 1
        return CGRect(x: (sf.width - width) / 2, y: top, width: width, height: height)
    }

    func axChildren(_ el: AXUIElement) -> [AXUIElement] {
        var value: CFTypeRef?
        if AXUIElementCopyAttributeValue(el, kAXChildrenAttribute as CFString, &value) == .success,
           let arr = value as? [AXUIElement] { return arr }
        return []
    }

    func axRole(_ el: AXUIElement) -> String {
        var value: CFTypeRef?
        if AXUIElementCopyAttributeValue(el, kAXRoleAttribute as CFString, &value) == .success,
           let s = value as? String { return s }
        return ""
    }

    func axFrame(_ el: AXUIElement) -> CGRect? {
        var pv: CFTypeRef?
        var sv: CFTypeRef?
        guard AXUIElementCopyAttributeValue(el, kAXPositionAttribute as CFString, &pv) == .success,
              AXUIElementCopyAttributeValue(el, kAXSizeAttribute as CFString, &sv) == .success,
              let pRef = pv, let sRef = sv else { return nil }
        var p = CGPoint.zero
        var s = CGSize.zero
        guard CFGetTypeID(pRef) == AXValueGetTypeID(), CFGetTypeID(sRef) == AXValueGetTypeID() else { return nil }
        AXValueGetValue(pRef as! AXValue, .cgPoint, &p)
        AXValueGetValue(sRef as! AXValue, .cgSize, &s)
        return CGRect(origin: p, size: s)
    }

    // MARK: - 鼠标：决定哪里可以点击

    func trackMouse() {
        let p = NSEvent.mouseLocation
        let sf = screen.frame
        let x = p.x - sf.minX
        let y = sf.maxY - p.y
        let pt = CGPoint(x: x, y: y)
        var inside = false
        for r in hitRects where r.contains(pt) { inside = true; break }
        if !inside && objRects.contains(where: { $0.contains(pt) }) && !holeRects.contains(where: { $0.contains(pt) }) { inside = true }
        if window.ignoresMouseEvents == inside {
            window.ignoresMouseEvents = !inside
        }
        if abs(x - lastMouse.x) > 0.5 || abs(y - lastMouse.y) > 0.5 {
            lastMouse = pt
            js("SnowApp.setMouse(\(Double(x)), \(Double(y)))")
        }
    }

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

    // MARK: - 菜单栏 ❄︎

    func setupStatusItem() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        statusItem.button?.title = "❄︎"
        let menu = NSMenu()
        menu.delegate = self
        statusItem.menu = menu
    }

    func menuNeedsUpdate(_ menu: NSMenu) {
        buildMenu(menu, forDock: false)
    }

    func buildMenu(_ menu: NSMenu, forDock: Bool) {
        menu.removeAllItems()
        let phase = state["phase"] as? String ?? "idle"
        let label = state["label"] as? String ?? "准备好了吗"
        let time = state["time"] as? String ?? ""

        let header = NSMenuItem(title: "\(label)   \(time)", action: nil, keyEquivalent: "")
        header.isEnabled = false
        menu.addItem(header)
        menu.addItem(item("打开控制面板", "panel", arg: "open"))
        menu.addItem(item("收藏册（拆礼物得到的邮票和贴纸）", "album"))
        menu.addItem(NSMenuItem.separator())

        switch phase {
        case "focus": menu.addItem(item("暂停", "pause"))
        case "paused": menu.addItem(item("继续下雪", "start"))
        case "idle": menu.addItem(item("开始下雪", "start"))
        default: break
        }
        if phase != "idle" {
            menu.addItem(item(phase == "rest" ? "休息好了" : "跳到下一步", "skip"))
            menu.addItem(item("结束本轮", "stop"))
        }
        menu.addItem(NSMenuItem.separator())
        menu.addItem(submenu("一键试玩", key: "", options: [("nearfull", "快进到快积满"), ("snowman", "堆雪人"), ("write", "雪上写字"), ("melt", "融雪")], cmd: "try"))
        menu.addItem(submenu("雪的下法", key: "snowType", options: [("flurry", "细雪"), ("powder", "粉雪"), ("graupel", "霰（小雪粒）"), ("squall", "风雪")], cmd: "set"))
        menu.addItem(submenu("休息玩法", key: "rest", options: [("random", "随机"), ("snowman", "堆雪人"), ("write", "雪上写字"), ("melt", "融雪")], cmd: "set"))
        menu.addItem(submenu("圣诞树", key: "tree", options: [("fir", "绘本冷杉"), ("brush", "蝴蝶结树"), ("scallop", "花边小树"), ("none", "不要树")], cmd: "set"))
        menu.addItem(submenu("时长", key: "preset", options: [("std", "25 / 5 分钟"), ("long", "50 / 10 分钟"), ("fast", "演示（1 分钟 / 30 秒）"), ("custom", "自定义（在控制面板里设置）")], cmd: "set"))
        if !forDock {
            menu.addItem(NSMenuItem.separator())
            menu.addItem(NSMenuItem(title: "退出 Snow Focus", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"))
        }
    }

    func item(_ title: String, _ cmd: String, arg: String? = nil) -> NSMenuItem {
        let it = NSMenuItem(title: title, action: #selector(menuAction(_:)), keyEquivalent: "")
        it.target = self
        if let a = arg { it.representedObject = "\(cmd)|\(a)" } else { it.representedObject = cmd }
        return it
    }

    func submenu(_ title: String, key: String, options: [(String, String)], cmd: String) -> NSMenuItem {
        let parent = NSMenuItem(title: title, action: nil, keyEquivalent: "")
        let sub = NSMenu()
        let current = key.isEmpty ? nil : (state[key] as? String)
        for (value, name) in options {
            let it = item(name, cmd, arg: key.isEmpty ? value : "\(key):\(value)")
            it.state = (current == value) ? .on : .off
            sub.addItem(it)
        }
        parent.submenu = sub
        return parent
    }

    @objc func menuAction(_ sender: NSMenuItem) {
        guard let s = sender.representedObject as? String else { return }
        let parts = s.components(separatedBy: "|")
        let arg = parts.count > 1 ? "'\(parts[1])'" : "null"
        js("SnowApp.command('\(parts[0])', \(arg))")
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.run()
