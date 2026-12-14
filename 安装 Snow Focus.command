#!/bin/bash
# 双击这个文件就会编译、安装并打开 Snow Focus
cd "$(dirname "$0")"
bash build.sh
echo ""
read -n 1 -s -r -p "按任意键关闭这个窗口"
