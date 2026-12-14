#!/bin/bash
# 编译 Snow Focus 并打包成 DMG（GitHub 云端 Mac 和你自己的 Mac 都能用）
# 产物：dist/Snow Focus.app 和 dist/SnowFocus-<版本>.dmg
#
# 可选环境变量：
#   VERSION        版本号，比如 0.6.0（默认读 mac/Info.plist）
#   BUILD_NUMBER   构建号，必须一直变大（默认读 mac/Info.plist）
#   SIGN_IDENTITY  签名身份，比如 "Developer ID Application: 名字 (TEAMID)"；不填就用临时签名
set -euo pipefail
cd "$(dirname "$0")/.."

PB=/usr/libexec/PlistBuddy
VERSION="${VERSION:-$($PB -c 'Print CFBundleShortVersionString' mac/Info.plist)}"
BUILD_NUMBER="${BUILD_NUMBER:-$($PB -c 'Print CFBundleVersion' mac/Info.plist)}"
SIGN_IDENTITY="${SIGN_IDENTITY:--}"
SDK="$(xcrun --sdk macosx --show-sdk-path)"

APP="dist/Snow Focus.app"
rm -rf dist
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/web"

echo "▸ 构建画面（app/ → app/dist）"
(cd app && npm ci --no-audit --no-fund && npm run build)

echo "▸ 编译（Apple 芯片 + Intel 芯片）"
for ARCH in arm64 x86_64; do
  xcrun swiftc -swift-version 5 -O -sdk "$SDK" -target "$ARCH-apple-macos13.0" \
    -o "dist/SnowFocus-$ARCH" mac/*.swift -framework Cocoa -framework WebKit
done
lipo -create dist/SnowFocus-arm64 dist/SnowFocus-x86_64 -output "$APP/Contents/MacOS/SnowFocus"
rm dist/SnowFocus-arm64 dist/SnowFocus-x86_64

echo "▸ 拷贝资源"
cp mac/Info.plist "$APP/Contents/Info.plist"
$PB -c "Set :CFBundleShortVersionString $VERSION" "$APP/Contents/Info.plist"
$PB -c "Set :CFBundleVersion $BUILD_NUMBER" "$APP/Contents/Info.plist"
cp mac/AppIcon.icns "$APP/Contents/Resources/AppIcon.icns"
cp app/dist/index.html "$APP/Contents/Resources/web/"
cp -R app/dist/sounds "$APP/Contents/Resources/web/sounds"
cp app/src/assets/fonts/FONT-LICENSE-ZCOOLKuaiLe.txt "$APP/Contents/Resources/web/"

echo "▸ 签名（${SIGN_IDENTITY}）"
if [ "$SIGN_IDENTITY" = "-" ]; then
  codesign --force --deep -s - "$APP"
else
  codesign --force --options runtime --timestamp -s "$SIGN_IDENTITY" "$APP"
fi
codesign --verify --strict "$APP"

echo "▸ 做 DMG（打开后把雪花拖进「应用程序」）"
DMG="dist/SnowFocus-$VERSION.dmg"
if python3 -c "import dmgbuild" 2>/dev/null; then
  # 带背景图的安装窗口：1 倍和 2 倍图合成一个 TIFF，Retina 屏上也清楚
  tiffutil -cathidpicheck dmg/background.png dmg/background@2x.png -out dist/background.tiff >/dev/null
  dmgbuild -s dmg/settings.py -D app="$APP" -D bg=dist/background.tiff "Snow Focus" "$DMG"
else
  echo "  （没装 dmgbuild，做一个没有背景图的普通 DMG；pip install dmgbuild 可以带上背景）"
  STAGE="dist/dmg"
  mkdir -p "$STAGE"
  cp -R "$APP" "$STAGE/"
  ln -s /Applications "$STAGE/应用程序"
  hdiutil create -volname "Snow Focus" -srcfolder "$STAGE" -ov -format UDZO "$DMG" >/dev/null
  rm -rf "$STAGE"
fi
if [ "$SIGN_IDENTITY" != "-" ]; then codesign --timestamp -s "$SIGN_IDENTITY" "$DMG"; fi

echo "✓ 完成：${DMG}（版本 ${VERSION}，构建 ${BUILD_NUMBER}）"
