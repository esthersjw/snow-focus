# 生成 DMG 背景（含手绘虚线箭头和一句话），以及装了图标的效果图
import math, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
SS = 4                       # 超采样，画完再缩小，线条更顺
W, H = 660, 440              # 窗口内容区（点）
APP = (135, 290); APPS = (385, 290)   # 两个图标中心（点）
FONT = '/home/claude/fonts/ZCOOLKuaiLe-Regular.ttf'
def bg(src, out, arc_peak=150, ink=(112, 134, 184)):
    im = Image.open(src).convert('RGB')
    # 裁成 3:2 并缩到 @2x
    w, h = im.size; y0 = int(h * .24); ch = h - y0; cw = int(ch * 1.5)
    im = im.crop((0, y0, cw, h))   # 去掉一点天空、往右推，让小树站在右边当装饰，左边空出雪地放图标
    im = im.resize((W * 2, H * 2), Image.LANCZOS)
    big = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(big)
    # 一条从左边图标飞到右边图标的弧线（二次贝塞尔），像流星划过，用小圆点虚线
    p0 = (APP[0] + 52, APP[1] - 40); p2 = (APPS[0] - 52, APPS[1] - 40); p1 = ((p0[0] + p2[0]) / 2, arc_peak - 70)
    pts = []
    for i in range(0, 1001):
        t = i / 1000; x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0]; y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]; pts.append((x, y))
    L = 0; last = pts[0]; nxt = 0
    for i, (x, y) in enumerate(pts):
        L += math.dist(last, (x, y)); last = (x, y)
        if L >= nxt and i < 960:
            r = 2.3 * SS; d.ellipse([x * SS - r, y * SS - r, x * SS + r, y * SS + r], fill=ink + (230,)); nxt += 11
    # 箭头
    ex, ey = pts[-1]; px, py = pts[-25]; a = math.atan2(ey - py, ex - px)
    for s in (-1, 1):
        b = a + math.pi + s * .55; d.line([(ex * SS, ey * SS), ((ex + math.cos(b) * 15) * SS, (ey + math.sin(b) * 15) * SS)], fill=ink + (235,), width=int(4.6 * SS))
        d.ellipse([(ex + math.cos(b) * 15) * SS - 2.3 * SS, (ey + math.sin(b) * 15) * SS - 2.3 * SS, (ex + math.cos(b) * 15) * SS + 2.3 * SS, (ey + math.sin(b) * 15) * SS + 2.3 * SS], fill=ink + (235,))
    d.ellipse([ex * SS - 2.3 * SS, ey * SS - 2.3 * SS, ex * SS + 2.3 * SS, ey * SS + 2.3 * SS], fill=ink + (235,))
    # 一句话
    f = ImageFont.truetype(FONT, 21 * SS); txt = '拖进来，桌面就会下雪啦'
    tb = d.textbbox((0, 0), txt, font=f); tw_ = tb[2] - tb[0]
    tx, ty = (APP[0] + APPS[0]) / 2 * SS - tw_ / 2, (H - 50) * SS
    halo = Image.new('RGBA', big.size, (0, 0, 0, 0)); hd = ImageDraw.Draw(halo); hd.text((tx, ty), txt, font=f, fill=(255, 255, 255, 230))
    halo = halo.filter(ImageFilter.GaussianBlur(5 * SS))
    big = Image.alpha_composite(halo, big); d = ImageDraw.Draw(big); d.text((tx, ty), txt, font=f, fill=ink + (255,))
    ov = big.resize((W * 2, H * 2), Image.LANCZOS)
    out_im = Image.alpha_composite(im.convert('RGBA'), ov).convert('RGB'); out_im.save(out); return out_im
def mock(bgim, out):
    # 效果图：加上 Finder 窗口的标题栏、两个图标和名字
    S = 2; win = Image.new('RGB', (W * S, (H + 28) * S), (246, 246, 246)); win.paste(bgim, (0, 28 * S))
    d = ImageDraw.Draw(win)
    for i, c in enumerate([(255, 95, 87), (254, 188, 46), (40, 200, 64)]): d.ellipse([(14 + i * 20) * S, 8 * S, (26 + i * 20) * S, 20 * S], fill=c)
    f = ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc', 13 * S) if False else ImageFont.truetype(FONT, 13 * S)
    d.text((W * S / 2, 14 * S), 'Snow Focus', font=f, fill=(90, 90, 90), anchor='mm')
    icon = Image.open('/home/claude/snow-focus/mac/AppIcon.icns').convert('RGBA').resize((96 * S, 96 * S), Image.LANCZOS)
    fold = Image.new('RGBA', (96 * S, 96 * S), (0, 0, 0, 0)); fd = ImageDraw.Draw(fold)
    fd.rounded_rectangle([6 * S, 16 * S, 90 * S, 82 * S], 8 * S, fill=(88, 170, 235)); fd.rounded_rectangle([6 * S, 10 * S, 44 * S, 24 * S], 5 * S, fill=(88, 170, 235)); fd.rounded_rectangle([6 * S, 22 * S, 90 * S, 84 * S], 8 * S, fill=(120, 196, 245))
    fd.text((48 * S, 54 * S), 'A', font=ImageFont.truetype(FONT, 30 * S), fill=(70, 140, 210), anchor='mm')
    lf = ImageFont.truetype(FONT, 13 * S)
    for (cx, cy), im_, name in [(APP, icon, 'Snow Focus'), (APPS, fold, '应用程序')]:
        win.paste(im_, (int((cx - 48) * S), int((cy - 48 + 28) * S)), im_)
        ImageDraw.Draw(win).text((cx * S, (cy + 60 + 28) * S), name, font=lf, fill=(40, 40, 40), anchor='mm')
    win.save(out)
for v in sys.argv[1:]:
    b = bg(f'/home/claude/jm/dmg_{v}.png', f'dmg_bg_{v}.png'); mock(b, f'dmg_mock_{v}.png')
