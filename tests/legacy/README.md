# 逐项测试（手动跑）

开发过程中写的逐项检查脚本，会打印细节（位置、数量、截图），用来排查问题。
先 `cd app && npm run build`，再 `python3 tests/legacy/xxx.py`。

`pixcmp.py` 用来对比两个版本的界面截图，需要改里面的 URLS。
