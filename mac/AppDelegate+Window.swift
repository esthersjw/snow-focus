// 覆盖窗口：创建、跟着屏幕变化

import Cocoa
import WebKit
import ApplicationServices
import UniformTypeIdentifiers

extension AppDelegate {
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

}
