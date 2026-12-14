# 方案 A：用背景里画好的小星星排成一道弧线，末端用同样的彩铅金色画一个柔软的箭头
import math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
random.seed(7)
SRC = '/home/claude/jm/dmg_a.png'
W, H = 660, 440; S = 2
APP = (135, 290); APPS = (385, 290)
src = Image.open(SRC).convert('RGB'); a = np.asarray(src).astype(int)
h, w, _ = a.shape
# 1) 抠出背景里的星星当贴纸
R, G, B = a[..., 0], a[..., 1], a[..., 2]
yel = (R - B > 45) & (G - B > 25) & (np.arange(h)[:, None] < h * .6)
lab, n = ndimage.label(yel); objs = ndimage.find_objects(lab); sizes = ndimage.sum(yel, lab, range(1, n + 1))
stars = []
for i in np.argsort(-sizes)[:9]:
    sl = objs[i]; y0, y1, x0, x1 = sl[0].start - 8, sl[0].stop + 8, sl[1].start - 8, sl[1].stop + 8
    p = a[y0:y1, x0:x1].astype(float)
    border = np.concatenate([p[0], p[-1], p[:, 0], p[:, -1]]); bgc = np.median(border, 0)
    d = np.sqrt(((p - bgc) ** 2).sum(-1)); al = np.clip((d - 8) / 70, 0, 1)
    rgba = np.dstack([p, al * 255]).astype(np.uint8); stars.append(Image.fromarray(rgba, 'RGBA'))
deep = yel & (R - B > 90)
gold = tuple(int(v) for v in np.median(a[deep], 0))
print('stars', len(stars), 'gold', gold)
# 2) 背景：裁成 3:2，小树放右边
y0 = int(h * .24); ch = h - y0; cw = int(ch * 1.5)
bg = src.crop((0, y0, cw, h)).resize((W * S, H * S), Image.LANCZOS).convert('RGBA')
lay = Image.new('RGBA', bg.size, (0, 0, 0, 0))
# 3) 弧线
p0 = (APP[0] + 46, APP[1] - 46); p2 = (APPS[0] - 50, APPS[1] - 40); p1 = ((p0[0] + p2[0]) / 2 + 6, 105)
def bez(t): return ((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1])
N = 11
for k in range(N):
    t = .04 + k / (N - 1) * .82
    x, y = bez(t); x += random.uniform(-2, 2); y += random.uniform(-2, 2)
    sz = (7 + 9 * (k / (N - 1)) ** 1.3) * S          # 越往前星星越大
    st = random.choice(stars); sc = sz / max(st.size)
    im = st.resize((max(2, int(st.width * sc)), max(2, int(st.height * sc))), Image.LANCZOS).rotate(random.uniform(-30, 30), expand=True, resample=Image.BICUBIC)
    lay.alpha_composite(im, (int(x * S - im.width / 2), int(y * S - im.height / 2)))
    if k < N - 1:   # 星星之间撒一两粒小雪
        tx, ty = bez(t + .82 / (N - 1) / 2); r = random.uniform(1.1, 1.8) * S; ty += random.uniform(-2, 2)
        ImageDraw.Draw(lay).ellipse([tx * S - r, ty * S - r, tx * S + r, ty * S + r], fill=(255, 255, 255, 220))
# 4) 箭头头部
import sys
MODE = sys.argv[1] if len(sys.argv) > 1 else 'stars'
ex, ey = bez(.925); px, py = bez(.86); ang = math.atan2(ey - py, ex - px)
if MODE == 'stars':   # 两边各三颗小星星排成 V
    for side in (-1, 1):
        b = ang + math.pi + side * .6
        for q, (dist, sz) in enumerate([(0, 11), (6.5, 8.5), (12.5, 7)]):
            if dist == 0 and side == 1: continue
            x, y = ex + math.cos(b) * dist, ey + math.sin(b) * dist
            st = stars[(q + (side > 0) * 3) % len(stars)]; sc = sz * S / max(st.size)
            im = st.resize((max(2, int(st.width * sc)), max(2, int(st.height * sc))), Image.LANCZOS).rotate(random.uniform(-25, 25), expand=True, resample=Image.BICUBIC)
            lay.alpha_composite(im, (int(x * S - im.width / 2), int(y * S - im.height / 2)))
else:                 # 彩铅金色笔触，一笔一笔叠出来
    pen = Image.new('RGBA', bg.size, (0, 0, 0, 0)); pd = ImageDraw.Draw(pen)
    for side in (-1, 1):
        b = ang + math.pi + side * .56; L = 14
        for rep in range(30):
            j = lambda: random.uniform(-.7, .7)
            pd.line([((ex + j()) * S, (ey + j()) * S), ((ex + math.cos(b) * L * random.uniform(.85, 1) + j()) * S, (ey + math.sin(b) * L * random.uniform(.85, 1) + j()) * S)], fill=(214, 168, 72, random.randint(120, 190)), width=random.randint(2, 4))
    lay.alpha_composite(pen.filter(ImageFilter.GaussianBlur(.5)))
out = Image.alpha_composite(bg, lay).convert('RGB'); out.save(f'dmg_bg_{MODE}.png')
# 效果图
win = Image.new('RGB', (W * S, (H + 28) * S), (246, 246, 246)); win.paste(out, (0, 28 * S)); d = ImageDraw.Draw(win)
for i, c in enumerate([(255, 95, 87), (254, 188, 46), (40, 200, 64)]): d.ellipse([(14 + i * 20) * S, 8 * S, (26 + i * 20) * S, 20 * S], fill=c)
from PIL import ImageFont
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 13 * S); d.text((W * S / 2, 14 * S), 'Snow Focus', font=f, fill=(90, 90, 90), anchor='mm')
icon = Image.open('/home/claude/snow-focus/mac/AppIcon.icns').convert('RGBA').resize((96 * S, 96 * S), Image.LANCZOS)
fold = Image.new('RGBA', (96 * S, 96 * S), (0, 0, 0, 0)); fd = ImageDraw.Draw(fold)
fd.rounded_rectangle([6 * S, 10 * S, 44 * S, 24 * S], 5 * S, fill=(88, 170, 235)); fd.rounded_rectangle([6 * S, 18 * S, 90 * S, 84 * S], 8 * S, fill=(120, 196, 245))
lf = ImageFont.truetype('/home/claude/fonts/ZCOOLKuaiLe-Regular.ttf', 13 * S)
for (cx, cy), im_, name in [(APP, icon, 'Snow Focus'), (APPS, fold, '应用程序')]:
    win.paste(im_, (int((cx - 48) * S), int((cy - 48 + 28) * S)), im_); d.text((cx * S, (cy + 60 + 28) * S), name, font=lf, fill=(40, 40, 40), anchor='mm')
win.save(f'dmg_mock_{MODE}.png')
win.crop((60 * S, 120 * S, 470 * S, 360 * S)).save(f'dmg_zoom_{MODE}.png')
