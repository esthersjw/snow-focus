// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// rest/restModes.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from '../core/runtime';
import { rand } from '../core/util';
import { G } from '../core/state';
import { bits, makeChunk, newSm, saveSnowman, snowmen, treeX } from '../snow/surface';
import { smBoxes } from '../snowman/snowman';
import { toast } from '../ui/toast';
import { positionSmCard, refreshSmCard, smCard } from '../ui/panel';

// ---------- 堆雪人 / 写字 ----------
export const ACCS = [['carrot', '胡萝卜'], ['bucket', '水桶帽'], ['beanie', '毛线帽'], ['earmuff', '耳罩'], ['scarf', '绿围巾'], ['muffler', '红围巾'], ['bow', '领结'], ['glasses', '眼镜'], ['arms', '树枝手'], ['buttons', '纽扣']];

export function freeSpotX() {   // 给新雪人找一块空地：离已有雪人和圣诞树都远一点
  const taken = snowmen.map(o => o.x).concat(G.set.tree !== 'none' ? [treeX()] : []);
  let best = RT.W * .1, bestD = -1;
  for (let x = RT.W * .06; x <= RT.W * .94; x += 20) { const d = Math.min(...taken.map(t => Math.abs(t - x)), 1e9); if (d > bestD) { bestD = d; best = x; } }
  return Math.round(best);
}

export function removeSnowman(o) {   // 推倒：雪人散成雪块落下，然后就没有了
  const i = snowmen.indexOf(o); if (i < 0) return;
  const b = (smBoxes.find(e => e[0] === o) || [])[1];
  if (b) for (let k = 0; k < 26 && bits.length < 700; k++) {
    const x = b.x + Math.random() * b.w, y = b.y + Math.random() * b.h;
    if (k % 3) bits.push({ k: 'powder', x, y, vx: rand(-60, 60), vy: rand(-120, -20), r: rand(.9, 2), life: 1, spr: (Math.random() * 8) | 0, t: 0 });
    else bits.push(makeChunk(x, y, rand(-50, 50), rand(-80, 0), rand(4, 9), rand(3, 6)));
  }
  snowmen.splice(i, 1); saveSnowman(); if (RT.hov && RT.hov.o === o) RT.hov = null;
  if (snowmen.length) { RT.sm = snowmen[snowmen.length - 1]; } else { RT.sm = newSm(Math.round(RT.W * .1)); toast('雪人推倒啦。想再堆，点「再堆一个」'); }
  if (!smCard.classList.contains('hidden')) { positionSmCard(); refreshSmCard(); }
  RT.dirty = true;
}

export function addSnowman() {
  RT.sm = newSm(freeSpotX()); snowmen.push(RT.sm); RT.sm.anim.balls = RT.T; saveSnowman(); RT.dirty = true;
  if (typeof refreshSmCard === 'function') { positionSmCard(); refreshSmCard(); }
}

export function startSnowman() {
  if (!snowmen.length) addSnowman(); else { if (!snowmen.includes(RT.sm)) RT.sm = snowmen[snowmen.length - 1]; RT.sm.anim.balls = RT.T; saveSnowman(); }
}

export const strokes = [];

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {   RT.drawing = null;
  RT.dragging = null;
  RT.dragOff = 0;
}
