// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// ui/quickMenu.ts —— 以前点树会弹出的小菜单已经去掉（点树直接打开控制面板），这里只剩面板里树缩略图的初始化
import { IMG_TREES } from '../tree/imageTree';

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {
  // 面板里的三棵树用真的树图当缩略图
  if (IMG_TREES) for (const b of document.querySelectorAll('.treePick [data-val]')) { const im = b.querySelector('img'), L = IMG_TREES.img[b.dataset.val]; if (im && L) im.src = L[Math.min(1, L.length - 1)]; }
}
