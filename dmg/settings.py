# dmgbuild 的设置：安装窗口的背景、大小和图标位置（和 dmg/background.png 上的星星箭头对齐）
# 由 scripts/package.sh 调用：dmgbuild -s dmg/settings.py -D app="dist/Snow Focus.app" -D bg=dmg/background.tiff "Snow Focus" out.dmg
import os
app = defines['app']
files = [app]
symlinks = {'应用程序': '/Applications'}
background = defines.get('bg', 'dmg/background.png')
window_rect = ((200, 140), (660, 440))
default_view = 'icon-view'
show_status_bar = False
show_tab_view = False
show_toolbar = False
show_pathbar = False
show_sidebar = False
icon_size = 96
text_size = 13
icon_locations = {
    os.path.basename(app): (135, 290),
    '应用程序': (385, 290),
}
format = 'UDZO'
