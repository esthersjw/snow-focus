// 透明覆盖窗口和网页视图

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
