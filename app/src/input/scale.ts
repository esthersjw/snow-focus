// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// input/scale.ts —— 由旧版单文件脚本拆出来的模块
import { wish } from '../ui/wish';
import { RT } from '../core/runtime';
import { $, clamp } from '../core/util';
import { cv, floorY, mapX, mapY } from '../core/canvas';
import { G, saveSettings } from '../core/state';
import { SM_S, TREE_S, saveSnowman, tree, treeBase, treeX } from '../snow/surface';
import { smBoxes } from '../snowman/snowman';
import { covered } from '../postcard/postcard';
import { endPtr, inBox } from './pointer';

// ---------- 放大缩小：鼠标停在树或雪人上会出现一个小圆点，拖它；也可以滚轮 / 触控板双指捏合 ----------
export let hovS = -9;
 export const ptr = { x: -999, y: -999 };

export function objAt(x, y, pad = 0) {
  for (let i = smBoxes.length - 1; i >= 0; i--) { const [o, b] = smBoxes[i]; if (inBox({ x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 }, x, y)) return { k: 'sm', o }; }
  if (tree.box && inBox({ x: tree.box.x - pad, y: tree.box.y - pad, w: tree.box.w + pad * 2, h: tree.box.h + pad * 2 }, x, y)) return { k: 'tree' };
  return null;
}

export const sameObj = (a, b) => !!a && !!b && a.k === b.k && a.o === b.o;

export function boxOf(h) { return !h ? null : h.k === 'tree' ? tree.box : ((smBoxes.find(e => e[0] === h.o) || [])[1] || null); }

export function knobPos() { const b = boxOf(RT.hov); if (!b) return null; return RT.hov.k === 'tree' ? { x: b.x + b.w * .5 + b.w * .32, y: b.y + 10 } : { x: b.x + b.w - 2, y: b.y + 2 }; }

export const knobOn = () => !!RT.hov && ((RT.T - RT.hovT < 1.3 && RT.T - hovS > .3) || (RT.dragging && RT.dragging.k === 'scale') || !!gest) && !(G.phase === 'rest' && G.restKind === 'write');

export function onKnob(x, y) { if (!knobOn()) return false; const k = knobPos(); return !!k && !covered(k.x, k.y) && Math.hypot(x - k.x, y - k.y) < 15; }

export function hoverAt(x, y) {
  if (RT.dragging && RT.dragging.k !== 'tree' && RT.dragging.k !== 'sm') return;
  if (onKnob(x, y)) { RT.hovT = RT.T; return; }
  if (!RT.dragging && covered(x, y)) return;
  const o = RT.dragging ? (RT.dragging.k === 'tree' ? { k: 'tree' } : { k: 'sm', o: RT.dragging.o }) : objAt(x, y, 10);
  if (o) { if (!sameObj(o, RT.hov) || RT.T - RT.hovT > 1.3) { hovS = RT.T; RT.dirty = true; } RT.hov = o; RT.hovT = RT.T; }
}

export function anchorOf(h) { return h.k === 'tree' ? { x: treeX(), y: treeBase() } : { x: h.o.x, y: h.o._by || floorY() }; }

export const getScale = h => h.k === 'tree' ? (G.set.treeS || 1) : (h.o.s || 1);

export function setScale(h, v) {
  if (h.k === 'tree') { G.set.treeS = clamp(v, TREE_S[0], TREE_S[1]); if (G.set.treeS >= TREE_S[1] - .02) wish('bigtree'); const el = $('treeSize'); if (el) el.value = Math.round(G.set.treeS * 100); }
  else { h.o.s = clamp(v, SM_S[0], SM_S[1]); if (h.o === RT.sm) { const el = $('smSize'); if (el) el.value = Math.round(h.o.s * 100); } }
  RT.dirty = true;
}

export function drawKnob(g) {
  if (!knobOn()) return; const k = knobPos(); if (!k || covered(k.x, k.y)) return;
  const a = clamp(1.3 - (RT.T - RT.hovT), 0, 1);
  g.save(); g.globalAlpha = RT.dragging && RT.dragging.k === 'scale' ? 1 : a;
  g.shadowColor = 'rgba(30,50,90,.28)'; g.shadowBlur = 6; g.shadowOffsetY = 1;
  g.fillStyle = '#fff'; g.beginPath(); g.arc(k.x, k.y, 11, 0, 7); g.fill(); g.shadowColor = 'transparent';
  g.strokeStyle = '#5F86C9'; g.lineWidth = 1.8; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(k.x - 4.5, k.y + 4.5); g.lineTo(k.x + 4.5, k.y - 4.5);
  g.moveTo(k.x + .5, k.y - 4.5); g.lineTo(k.x + 4.5, k.y - 4.5); g.lineTo(k.x + 4.5, k.y - .5);
  g.moveTo(k.x - .5, k.y + 4.5); g.lineTo(k.x - 4.5, k.y + 4.5); g.lineTo(k.x - 4.5, k.y + .5); g.stroke();
  g.restore();
}

export function nudgeScale(h, f) { setScale(h, getScale(h) * f); if (!sameObj(h, RT.hov)) hovS = RT.T - 1; RT.hov = h; RT.hovT = RT.T; clearTimeout(RT.scaleSave); RT.scaleSave = setTimeout(() => { if (h.k === 'tree') saveSettings(); else saveSnowman(); }, 400); }

export let gest = null;

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {  RT.hov = null;
  RT.hovT = -9;

  RT.scaleSave = 0;

  cv.addEventListener('wheel', e => {
    const x = mapX(e.clientX), y = mapY(e.clientY), h = covered(x, y) ? null : objAt(x, y);
    if (!h || (G.phase === 'rest' && G.restKind === 'write')) return;
    e.preventDefault(); nudgeScale(h, Math.exp(-clamp(e.deltaY, -60, 60) * (e.ctrlKey ? .012 : .003)));
  }, { passive: false });
     // Safari / Mac 应用里的触控板捏合
  document.addEventListener('gesturestart', e => { const h = objAt(ptr.x, ptr.y, 10); if (!h) return; e.preventDefault(); gest = { h, s0: getScale(h) }; });

  document.addEventListener('gesturechange', e => { if (!gest) return; e.preventDefault(); setScale(gest.h, gest.s0 * e.scale); RT.hov = gest.h; RT.hovT = RT.T; });

  document.addEventListener('gestureend', e => { if (!gest) return; e.preventDefault(); if (gest.h.k === 'tree') saveSettings(); else saveSnowman(); gest = null; });

  cv.addEventListener('pointerup', endPtr);
   cv.addEventListener('pointercancel', endPtr);
   cv.addEventListener('lostpointercapture', endPtr);
   window.addEventListener('pointerup', endPtr);
}
