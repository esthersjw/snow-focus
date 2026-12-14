// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// snow/types.ts —— 由旧版单文件脚本拆出来的模块


// ---------- 4 种雪 ----------
export const TYPES = {
  // size 是雪粒半径（像素）；rate 是每秒每 1000 像素宽落下几片
  flurry:  { name: '细雪', rate: 16, size: [1.3, 2.6], vy: [28, 50],   sway: [8, 22], wind: 4,   sprite: 'dot' },
  powder:  { name: '粉雪', rate: 40, size: [1.5, 3.2], vy: [45, 85],   sway: [4, 12], wind: 8,   sprite: 'dot' },
  graupel: { name: '霰',   rate: 34, size: [1.7, 3.0], vy: [170, 250], sway: [0, 3],  wind: 0,   sprite: 'pellet', bounce: true },
  squall:  { name: '风雪', rate: 60, size: [1.3, 3.1], vy: [90, 150],  sway: [2, 8],  wind: 115, sprite: 'dot', gust: true, streak: true },
  star:    { name: '星星', rate: 0, size: [1.3, 2.2], vy: [34, 62], sway: [8, 20], wind: 5, sprite: 'star' },
};

export const TREES = { fir: '绘本冷杉', brush: '蝴蝶结树', scallop: '花边小树' };

export const RESTS = { snowman: '堆雪人', write: '雪上写字', melt: '融雪' };
