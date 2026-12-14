// 读桌面上各个窗口和 Dock 的位置，决定哪里可以点击

import Cocoa
import WebKit
import ApplicationServices
import UniformTypeIdentifiers

extension AppDelegate {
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

}
