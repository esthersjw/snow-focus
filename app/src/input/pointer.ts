// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// input/pointer.ts —— 由旧版单文件脚本拆出来的模块
import { wish } from '../ui/wish';
import { RT } from '../core/runtime';
import { $, NATIVE, clamp, post } from '../core/util';
import { SAFE, cv, mapRect, mapX, mapY } from '../core/canvas';
import { G, saveSettings } from '../core/state';
import { mouse, saveSnowman, tree, treeBase, treeGround, treeSc, treeX } from '../snow/surface';
import { groundTop } from '../snow/flakes';
import { strokes } from '../rest/restModes';
import { giftBoxes, openFrontGift, openGift, tagBox } from '../gifts/gifts';
import { smBoxes } from '../snowman/snowman';
import { covered } from '../postcard/postcard';
import { fwDrag } from '../ui/floatWindows';
import { placeQuick, quickOpen, toggleQuick } from '../ui/quickMenu';
import { positionSmCard, refreshSmCard } from '../ui/panel';
import { anchorOf, getScale, hoverAt, knobOn, knobPos, onKnob, ptr, setScale } from './scale';

// ---------- 鼠标：点树开面板 / 拖树 / 拖雪人 / 写字 ----------
export const inBox = (b, x, y) => b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

export function zones() {
  const z = [];
  if (tree.box) z.push(tree.box);
  for (const [, b] of smBoxes) z.push(b);
  for (const gb of giftBoxes) z.push(gb.box);
  if (tagBox) z.push(tagBox);
  const kb = knobOn() && knobPos(); if (kb) z.push({ x: kb.x - 16, y: kb.y - 16, w: 32, h: 32 });
  if (G.phase === 'rest' && G.restKind === 'write') z.push({ x: 0, y: 0, w: RT.W, h: RT.H });   // 整个屏幕都是雪地
  return z;
}

export const inZone = (x, y) => (G.phase === 'rest' && G.restKind === 'write') || (!covered(x, y) && zones().some(r => inBox(r, x, y))) || (!!RT.dragging);

export function sendHits(force) {
  const rects = [];
  if (RT.dragging || RT.drawing || fwDrag) rects.push({ x: 0, y: 0, w: RT.W, h: RT.H });
  const objs = zones();
  if (G.set.onTop || (G.phase === 'rest' && G.restKind === 'write')) for (const r of objs) rects.push(r);
  for (const id of ['credits', 'wishWin', 'quick', 'smCard', 'wrCard', 'restPill', 'panel', 'gallery', 'postcard', 'album', 'giftOpen']) { const el = $(id); if (!el.classList.contains('hidden')) rects.push(mapRect(el.getBoundingClientRect())); }
  // 不置顶时：树、雪人这些只在没被窗口挡住的地方能点
  const holes = G.set.onTop ? [] : RT.winOrder.map(e => e.r).concat(RT.dockR ? [RT.dockR] : []);
  const objR = G.set.onTop ? [] : objs, key = JSON.stringify([rects, objR, holes].map(a => a.map(r => [Math.round(r.x), Math.round(r.y), Math.round(r.w), Math.round(r.h)])));
  if (key !== RT.lastHit || force) { RT.lastHit = key; post({ type: 'hit', rects, objs: objR, holes }); }
}

export const endPtr = () => {
  if (RT.dragging && RT.dragging.k === 'sm') {
    const o = RT.dragging.o;
    if (RT.dragging.moved) { if (o.lift) o.y = clamp(o.lift.y, 120, RT.H - 10); o.fall = { t: RT.T }; o.lift = null; saveSnowman(); }   // 停在松手的地方
    else if (G.phase === 'rest' && G.restKind === 'snowman' && o !== RT.sm) { RT.sm = o; positionSmCard(); refreshSmCard(); o.hop = RT.T; }   // 休息时点一下：换成装扮它
    else o.hop = RT.T;   // 平时点一下：它会蹦一下
    RT.dirty = true;
  }
  if (RT.dragging && RT.dragging.k === 'tree') { if (RT.dragging.moved) { saveSettings(); if (quickOpen) placeQuick(); } else toggleQuick(); }
  if (RT.dragging && RT.dragging.k === 'scale') { if (RT.dragging.h.k === 'tree') saveSettings(); else saveSnowman(); }
  RT.dragging = null; RT.drawing = null;
};

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {
  document.addEventListener('pointermove', e => {
    const x = mapX(e.clientX), y = mapY(e.clientY);
    if (!NATIVE) { mouse.x = x; mouse.y = y; mouse.on = true; }
    ptr.x = x; ptr.y = y; hoverAt(x, y);
    const over = !!(RT.dragging || RT.drawing || inZone(x, y));
    cv.style.pointerEvents = over ? 'auto' : 'none';
    cv.style.cursor = G.restKind === 'write' && G.phase === 'rest' ? 'crosshair' : (RT.dragging && RT.dragging.k === 'scale') || onKnob(x, y) ? 'nesw-resize' : (over ? 'grab' : '');
    if (RT.dragging && RT.dragging.k === 'scale') { const d = RT.dragging, k = Math.hypot(x - d.ax, y - d.ay) / d.d0; setScale(d.h, d.s0 * k); RT.hovT = RT.T; }
    if (RT.dragging && RT.dragging.k === 'sm') {
      const o = RT.dragging.o; if (Math.hypot(x - RT.dragging.x0, y - RT.dragging.y0) > 4) RT.dragging.moved = true;
      if (RT.dragging.moved) { const nx = clamp(x - RT.dragOff, 40, RT.W - 40); o.lift = { y: y + RT.dragging.dy, vx: (nx - o.x) / Math.max(1 / 60, RT.T - (RT.dragging.t || RT.T)) * .016 }; RT.dragging.t = RT.T; o.x = nx; if (o === RT.sm) positionSmCard(); RT.dirty = true; }
    }
    if (RT.dragging && RT.dragging.k === 'tree') {
      const d = RT.dragging; if (Math.hypot(x - d.x0, y - d.y0) > 4) d.moved = true;
      if (d.moved) {   // 树可以放在桌面任何地方；拖到地面附近会自动落回地上
        G.set.treeX = clamp((x - d.ox) / RT.W, .04, .96);
        const sc = treeSc(), gnd = treeGround(treeX(), sc), by = y - d.oy;
        G.set.treeY = by > gnd - 22 ? null : clamp(by, SAFE.t * RT.KY + 320 * sc, gnd);
        RT.hovT = RT.T; RT.dirty = true;
      }
    }
    if (RT.drawing) { const p = RT.drawing.pts[RT.drawing.pts.length - 1]; if (Math.hypot(x - p.x, y - p.y) > 1.5) RT.drawing.pts.push({ x, y }); RT.dirty = true; }
  });

  document.addEventListener('pointerleave', () => { mouse.on = false; });

  cv.addEventListener('pointerdown', e => {
    const x = mapX(e.clientX), y = mapY(e.clientY);
    if (covered(x, y) && !(G.phase === 'rest' && G.restKind === 'write')) return;
    if (onKnob(x, y)) { const a = anchorOf(RT.hov); RT.dragging = { k: 'scale', h: RT.hov, ax: a.x, ay: a.y, d0: Math.max(20, Math.hypot(x - a.x, y - a.y)), s0: getScale(RT.hov) }; cv.setPointerCapture(e.pointerId); return; }
    for (let i = smBoxes.length - 1; i >= 0; i--) { const [o, b] = smBoxes[i]; if (inBox(b, x, y)) {
      const gy = Math.min(RT.H - 10, groundTop(o.x) + 6);
      RT.dragging = { k: 'sm', o, x0: x, y0: y, dy: (o.y == null ? gy : clamp(o.y, 120, RT.H - 10)) - y, moved: false }; RT.dragOff = x - o.x; cv.setPointerCapture(e.pointerId); return; } }
    if (G.phase === 'rest' && G.restKind === 'write' && !G.card) { RT.drawing = { w: G.brush, pts: [{ x, y }] }; strokes.push(RT.drawing); if (strokes.length >= 4) wish('write'); cv.setPointerCapture(e.pointerId); RT.dirty = true; return; }
    if (tagBox && inBox(tagBox, x, y) && !(G.phase === 'rest' && G.restKind === 'write')) { openFrontGift(); return; }
    if (!(G.phase === 'rest' && G.restKind === 'write')) { const gb = giftBoxes.slice().reverse().find(b => inBox(b.box, x, y)); if (gb) { openGift(gb.i); return; } }
    if (inBox(tree.box, x, y)) { RT.dragging = { k: 'tree', x0: x, y0: y, ox: x - treeX(), oy: y - treeBase(), moved: false }; cv.setPointerCapture(e.pointerId); }
  });
}
