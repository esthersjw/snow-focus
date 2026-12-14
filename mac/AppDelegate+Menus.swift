// 应用菜单（⌘Q 退出）、菜单栏 ❄︎、Dock 右键菜单

import Cocoa
import WebKit
import ApplicationServices
import UniformTypeIdentifiers

extension AppDelegate {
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
