"""重新裁剪手写字体（站酷快乐体）：只保留界面里用到的字，让体积保持在 100KB 以内。
界面上加了新的中文字以后跑一次：  python3 scripts/subset-font.py
依赖：pip install fonttools
"""
import pathlib, subprocess
ROOT = pathlib.Path(__file__).resolve().parent.parent
APP = ROOT / 'app'
text = ''.join(p.read_text(encoding='utf-8') for p in [APP / 'index.html', *APP.glob('src/**/*.ts'), *APP.glob('src/**/*.css')])
chars = {c for c in text if ord(c) > 0x2E80} | set('0123456789:·/ ，。！？（）')
tmp = ROOT / '.font-chars.txt'; tmp.write_text(''.join(sorted(chars)), encoding='utf-8')
fonts = APP / 'src/assets/fonts'
subprocess.run(['pyftsubset', str(fonts / 'ZCOOLKuaiLe-Regular.ttf'), f'--text-file={tmp}', '--flavor=woff',
                f'--output-file={fonts / "kuaile-subset.woff"}', '--layout-features=*'], check=True)
tmp.unlink()
print(f'保留了 {len(chars)} 个字 → {(fonts / "kuaile-subset.woff").stat().st_size // 1024} KB')
