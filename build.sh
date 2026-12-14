#!/bin/bash
# 编译 Snow Focus 并安装到「应用程序」，装好后自动打开。
# 需要 Xcode 命令行工具（没有的话先运行 xcode-select --install）
set -e
cd "$(dirname "$0")"

if ! command -v swiftc >/dev/null 2>&1; then
  echo "没找到 swiftc。请先运行：xcode-select --install ，装好后再运行一次。"
  exit 1
fi

# 先关掉正在运行的旧版本
killall SnowFocus >/dev/null 2>&1 || true

APP="build/Snow Focus.app"
rm -rf build
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/web"

if ! command -v npm >/dev/null 2>&1; then
  echo "没找到 npm。请先安装 Node.js（https://nodejs.org），装好后再运行一次。"
  exit 1
fi
echo "正在构建画面…"
(cd app && npm ci --no-audit --no-fund && npm run build)

echo "正在编译…（第一次大约半分钟）"
swiftc -swift-version 5 -O -o "$APP/Contents/MacOS/SnowFocus" mac/*.swift -framework Cocoa -framework WebKit

cp mac/Info.plist "$APP/Contents/Info.plist"
cp mac/AppIcon.icns "$APP/Contents/Resources/AppIcon.icns"
cp app/dist/index.html "$APP/Contents/Resources/web/"
cp -R app/dist/sounds "$APP/Contents/Resources/web/sounds"
codesign --force --deep -s - "$APP" >/dev/null 2>&1 || true

# 安装到 ~/应用程序，以后用聚焦搜索 “Snow Focus” 或在启动台里就能打开
DEST="$HOME/Applications"
mkdir -p "$DEST"
rm -rf "$DEST/Snow Focus.app"
cp -R "$APP" "$DEST/"

echo ""
echo "装好了：$DEST/Snow Focus.app"
echo "怎么用：点桌面右下角的圣诞树，或点 Dock 里的 Snow Focus 图标，就会出现控制面板。"
echo "怎么关：⌘Q，或面板最下面的「退出」，或右键 Dock 图标 → 退出。"
open "$DEST/Snow Focus.app"
