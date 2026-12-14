// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// tree/imageTree.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from '../core/runtime';
import { G } from '../core/state';
import { treeCache } from '../gifts/gifts';
import { renderGallery } from '../ui/panel';

// 这些在 init() 里才算出值
export let IMG_TREES;

// ---------------------------------------------------------------------
//  图片圣诞树（即梦生成、抠成透明底）：每棵 4 张——原图 / 薄雪 / 中雪 / 大雪
//  专注越久（F 越大），就从原图一点点淡入到更厚的积雪
// ---------------------------------------------------------------------
export const TREE_IMGS = {};

export function treeImgs(name) {
  if (!IMG_TREES || !IMG_TREES.img[name]) return null;
  if (!TREE_IMGS[name]) TREE_IMGS[name] = IMG_TREES.img[name].map(src => {
    const im = new Image();
    im.onload = () => { treeCache.key = ''; RT.dirty = true; if (G.gallery && typeof renderGallery === 'function') renderGallery(); };
    im.src = src; return im;
  });
  return TREE_IMGS[name];
}

export const imgReady = im => im && im.complete && im.naturalWidth > 0;

// 同画风的礼物：每完成一轮多一个，最多 5 个，围着树干摆
export const GIFT_IMGS = {};

export function giftImgs(name) {
  const L = IMG_TREES && IMG_TREES.gifts && IMG_TREES.gifts[name]; if (!L) return null;
  if (!GIFT_IMGS[name]) GIFT_IMGS[name] = L.map(o => { const im = new Image(); im.onload = () => { treeCache.key = ''; RT.dirty = true; if (G.gallery && typeof renderGallery === 'function') renderGallery(); }; im.src = o.src; return { im, ...o }; });
  return GIFT_IMGS[name];
}

// 每棵树的礼物出场顺序（手动挑的：前两个颜色和形状一定不一样）
export const GIFT_ORDER = { brush: [2, 4, 0, 3, 1], fir: [1, 0, 2, 4, 3], scallop: [4, 1, 0, 2, 3] };

// 摆放位置：围着树干错落地堆，y 越大越靠前；x 用"离树干多远"表示
export const GIFT_SLOTS = [
  { side: -1, y: 0 },     // 1 树干左边
  { side: 1, y: 2 },      // 2 树干右边
  { side: -1, y: 5, out: true },   // 3 左边再往外一点、稍微靠前
  { side: 1, y: 6, out: true },    // 4 右边再往外一点、稍微靠前
  { side: 0, y: 10 },     // 5 正前方，偏左一点
];

export const GIFT_H = 42;
   // 最高的礼物大约是树高的八分之一
export function giftLayout(name) {
  const L = giftImgs(name); if (!L) return [];
  const maxH = Math.max(...L.map(o => o.srcH)), ord = GIFT_ORDER[name] || L.map((_, i) => i);
  const sz = ord.map(i => L[i]).filter(Boolean).map(o => { const h = GIFT_H * o.srcH / maxH; return { o, h, w: h * o.w / o.h }; });
  const trunk = 9;
  sz.forEach((g, i) => {
    const sl = GIFT_SLOTS[i]; g.y = sl.y;
    if (sl.side === 0) { g.x = sz[0] && sz[1] ? (sz[0].x + sz[1].x) / 2 : 0; return; }
    const inner = sz[i - 2];   // 同一侧里面那个
    g.x = sl.out && inner ? inner.x + sl.side * (inner.w * .55 + g.w * .45) : sl.side * (trunk + g.w * .45);
  });
  return sz;
}

export function drawGifts(g, name, rounds, slots) {
  const lay = giftLayout(name), has = i => (slots ? !!slots[i] : i < Math.min(5, rounds | 0));
  const order = lay.map((s, i) => [s, i]).filter(([, i]) => has(i)).sort((p, q) => (p[0].y || 0) - (q[0].y || 0) || Math.abs(q[0].x) - Math.abs(p[0].x));
  if (!order.length) return;
  for (const [s] of order) {
    if (!imgReady(s.o.im)) continue;
    const y = (s.y || 0) + 2;
    g.fillStyle = 'rgba(70,90,130,.18)'; g.beginPath(); g.ellipse(s.x, y - 1, s.w * .5, 3.5, 0, 0, 7); g.fill();
    g.drawImage(s.o.im, s.x - s.w / 2, y - s.h, s.w, s.h);
  }
  if (slots) for (const [s] of order) {   // 还没拆的礼物上方有一颗小金星
    const cx = s.x + s.w * .28, cy = (s.y || 0) + 2 - s.h - 5;
    g.save(); g.translate(cx, cy); g.fillStyle = '#F6C445'; g.shadowColor = 'rgba(255,210,80,.9)'; g.shadowBlur = 6;
    g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = k % 2 ? 1.6 : 5.2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.restore();
  }
}

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {  IMG_TREES = window.SNOW_TREES || null;

  if (IMG_TREES && IMG_TREES.gifts) setTimeout(() => Object.keys(IMG_TREES.gifts).forEach(giftImgs), 0);
}
