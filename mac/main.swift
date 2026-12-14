// Snow Focus — Mac 外壳 v4
// 一个透明、点击穿透的全屏覆盖窗口；画面全部由 web/index.html 绘制。
// 这里负责：
//   1. 把桌面上各个窗口和 Dock 的位置告诉画面引擎（拖窗口时 60 次/秒，雪跟得上）
//   2. 控制入口：点圣诞树 / 点 Dock 图标 打开控制面板；右键 Dock 图标有快捷菜单；菜单栏 ❄︎（如果没被刘海挡住）
//   3. 只让面板、圣诞树、雪人、雪地这几块区域接收点击，其余地方照常穿透
//   4. ⌘Q 或面板里的「退出」按钮退出
//   5. 雪地贺卡：保存图片、复制图片、用系统分享（隔空投送、信息、邮件等）

// 代码按功能分在 mac/ 下的几个文件里：
//   Views.swift              透明覆盖窗口和网页视图
//   AppDelegate.swift        应用启动、定时器、共享状态
//   AppDelegate+Window.swift 覆盖窗口的创建和屏幕变化
//   AppDelegate+Tracking.swift 读窗口和 Dock 的位置、决定哪里可以点
//   AppDelegate+Bridge.swift 接收画面引擎发来的消息
//   AppDelegate+Postcard.swift 雪地贺卡：保存、复制、分享
//   AppDelegate+Menus.swift  应用菜单、菜单栏 ❄︎、Dock 右键菜单

import Cocoa
import WebKit
import ApplicationServices
import UniformTypeIdentifiers

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.run()
