// 应用启动、定时器、共享状态

import Cocoa
import WebKit
import ApplicationServices
import UniformTypeIdentifiers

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

}
