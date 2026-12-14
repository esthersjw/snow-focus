# Snow Focus · 桌面下雪番茄钟

专注的时候桌面上下雪，雪堆在窗口顶上和 Dock 上，贴着它们的圆角，拖动窗口时雪跟着窗口走；积满了就休息，休息时可以堆雪人、在雪地上写字做成贺卡，或者看雪慢慢融化。每完成一轮，圣诞树下多一个礼物，拆开是邮票和贴纸。

by Esther不二 · [小红书](https://www.xiaohongshu.com/user/profile/55c6c7695894460904f87b47) · [X](https://x.com/SjwEsther)

下雪的灵感来自 Instagram 上的 [@design4me_](https://www.instagram.com/design4me_/)。

[![License: CC BY-NC 4.0](https://img.shields.io/badge/License-CC%20BY--NC%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc/4.0/deed.zh-hans)

## 下载

到 [Releases](https://github.com/esthersjw/snow-focus/releases) 下载最新的 `SnowFocus-x.y.z.dmg`，双击打开，把雪花拖进「应用程序」。

## 怎么用

- **开始 / 暂停**：点桌面上的圣诞树，旁边会弹出快捷菜单；或者点 Dock 图标打开控制面板
- **控制面板是一张明信片**：正面是倒计时和四个小按钮（雪 / 声音 / 圣诞树 / 收藏），点哪个展开哪个；点右上角的齿轮翻到背面，是时长、休息玩法和各种小开关
- **圣诞树和雪人**：可以拖到桌面任何地方；鼠标停在上面，右上角出现小圆点，拖它放大缩小（触控板双指捏合也行）
- **声音**：面板「声音」里有下雪、壁炉、风、音乐四个旋钮，点一下开关、按住上下拖调大小，可以叠着开；专注时慢慢响起、暂停和休息时慢慢变小。来源见「声音来源」或 `app/public/sounds/CREDITS.txt`
- **冬日清单**：收藏里有 10 个藏起来的小玩法，做到了自动盖章，没发现的只给一句提示
- **拆礼物 → 邮票和贴纸**：树下最多 5 个礼物，放满时树上会挂「礼物满啦 记得拆！」的吊牌
- **雪上写字 → 贺卡**：休息时整个屏幕变成雪地，写完点「做成贺卡」，可以换样式、写话、贴邮票贴纸，保存、复制或分享
- **Dock 积雪更贴合**：面板「小开关」里点「让 Dock 上的雪贴得更准」，再到「系统设置 → 隐私与安全性 → 辅助功能」里允许 Snow Focus（只用来读取 Dock 的位置）
- **退出**：⌘Q 或面板最下面的「退出」

## 代码结构

```
app/                     画面（网页技术，Vite + TypeScript）
  index.html             页面结构：面板、贺卡、收藏册等小窗口
  src/main.ts            入口：按顺序启动各个模块
  src/core/              基础：工具、画布坐标、共享状态、番茄钟、主循环、和 Mac 外壳通信
  src/snow/              雪：雪花、积雪物理（每列一个雪厚、休止角、挂不住会掉）、窗口和 Dock、鼠标玩雪
  src/tree/              圣诞树（图片树 + 积雪分档淡入）
  src/gifts/             礼物、邮票贴纸、收藏册
  src/snowman/           雪人
  src/rest/              休息玩法：雪上写字、融雪
  src/postcard/          雪地贺卡
  src/sound/             声音混音台
  src/ui/                面板（明信片两面）、冬日清单、快捷菜单、可拖动小窗口、提示
  src/input/             鼠标：拖树拖雪人、放大缩小
  src/demo/              浏览器里的演示桌面
  src/assets/            图片、字体和清单 manifest.json（构建时内联进页面）
  src/styles/            样式
  public/sounds/         声音文件（原样拷进应用）
mac/                     Mac 外壳（Swift）：透明点击穿透的覆盖窗口、读取窗口和 Dock 位置、菜单
dmg/                     安装窗口的背景图
scripts/package.sh       构建画面 → 编译 Mac 外壳 → 打包 DMG
scripts/subset-font.py   界面上加了新的中文字后，重新裁剪手写字体
tests/smoke.py           冒烟测试（每次推代码 GitHub 自动跑）
tests/legacy/            开发时写的逐项检查脚本
```

`app/src` 里大部分模块还标着 `// @ts-nocheck`（从旧版单文件拆出来时先保持原样），以后照 `core/util.ts` 的样子一个个补上类型。

## 开发

```bash
cd app
npm install
npm run dev        # 浏览器里打开演示桌面，改代码自动刷新
npm run typecheck  # 类型检查
npm run build      # 构建成单个 app/dist/index.html
cd .. && python3 tests/smoke.py   # 冒烟测试（需要 pip install playwright）
```

在 Mac 上自己编译安装：运行 `bash build.sh`（需要 Xcode 命令行工具和 Node.js）。

发版：推一个版本标签（比如 `v0.6.0`），GitHub Actions 会自动测试、打包 DMG、发到 Releases。

## 已知限制

- 只在主显示器（带菜单栏的那块屏幕）上下雪
- 切换桌面空间时，原来那些窗口上的雪会掉下去
- 还没有苹果开发者签名，第一次打开要在「系统设置 → 隐私与安全性」里点「仍要打开」

## 素材和授权

- 圣诞树、礼物、邮票贴纸、吊牌：用即梦生成后抠图
- 手写字体：站酷快乐体，SIL Open Font License（`app/src/assets/fonts/FONT-LICENSE-ZCOOLKuaiLe.txt`）
- 声音：Freesound 和 OpenGameArt 上的 CC0 素材，见 `app/public/sounds/CREDITS.txt`

## 授权

Snow Focus 采用 [知识共享 署名-非商业性使用 4.0 国际许可协议（CC BY-NC 4.0）](https://creativecommons.org/licenses/by-nc/4.0/deed.zh-hans)，全文见 [LICENSE](LICENSE)。

- 可以：免费使用、复制、修改、转发，但要注明出自 Esther不二 / Snow Focus，并附上原仓库链接
- 不可以：用于商业用途（比如拿去卖钱、做成付费产品、放进商业项目里）
- 想商用，请先联系我

上面「素材和授权」里列出的第三方素材（字体、声音）仍然按各自原来的协议授权。
