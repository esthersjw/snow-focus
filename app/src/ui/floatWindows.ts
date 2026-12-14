// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// ui/floatWindows.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from '../core/runtime';
import { $, NATIVE, clamp, store } from '../core/util';
import { SAFE } from '../core/canvas';
import { saveSettings } from '../core/state';
import { saveSnowman } from '../snow/surface';
import { positionSmCard } from './panel';
import { sendHits } from '../input/pointer';
import { setScale } from '../input/scale';

// =====================================================================
//  小窗口：贺卡、收藏册、选树、控制面板都能拖标题移动、拖右下角改大小，
//  而且永远待在菜单栏和 Dock 之间，不会被挡住
// =====================================================================
export const FW = {};
 export let fwZ = 100, fwDrag = null;

export function applySafe() {
  const st = document.documentElement.style;
  st.setProperty('--st', SAFE.t + 'px'); st.setProperty('--sb', SAFE.b + 'px'); st.setProperty('--sl', SAFE.l + 'px'); st.setProperty('--sr', SAFE.r + 'px');
  fwReclamp(); if (!$('smCard').classList.contains('hidden')) positionSmCard();
}

export function safeBox() { const vw = window.innerWidth, vh = window.innerHeight; return { x: SAFE.l + 8, y: SAFE.t + 8, w: Math.max(200, vw - SAFE.l - SAFE.r - 16), h: Math.max(200, vh - SAFE.t - SAFE.b - 16) }; }

export function fwSetup(id, opt) {
  const el = $(id); el.classList.add('fw');
  const gp = document.createElement('div'); gp.className = 'grip'; gp.title = '拖这里改大小'; el.append(gp);
  const st = FW[id] = { el, opt, g: store.get('fw_' + id, null), cur: null };
  el.addEventListener('pointerdown', e => {
    el.style.zIndex = ++fwZ;
    const t = e.target, rz = t === gp, mv = !rz && t.closest('.whead') && !t.closest('button,input,textarea,select,a');
    if (!rz && !mv) return;
    e.preventDefault(); const r = el.getBoundingClientRect();
    fwDrag = { id, rz, sx: e.clientX, sy: e.clientY, r, h0: st.cur && st.cur.h };
    el.setPointerCapture(e.pointerId); sendHits(true);
  });
  el.addEventListener('pointermove', e => {
    if (!fwDrag || fwDrag.id !== id) return;
    const d = fwDrag, dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    st.cur = fwApply(id, d.rz ? { x: d.r.left, y: d.r.top, w: d.r.width + dx, h: d.r.height + dy } : { x: d.r.left + dx, y: d.r.top + dy, w: d.r.width, h: d.h0 });
    if (id === 'postcard') fitPc();
  });
  const up = () => { if (!fwDrag || fwDrag.id !== id) return; fwDrag = null; st.g = st.cur; store.set('fw_' + id, st.g); sendHits(true); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
}

export function fwApply(id, g) {
  const { el, opt } = FW[id], S = safeBox(), mn = opt.min;
  const w = clamp(g.w, Math.min(mn.w, S.w), S.w), h = g.h == null ? null : clamp(g.h, Math.min(mn.h, S.h), S.h);
  Object.assign(el.style, { width: w + 'px', height: h == null ? '' : h + 'px', maxHeight: S.h + 'px', right: 'auto', bottom: 'auto', transform: 'none' });
  const ah = el.offsetHeight;
  let x = g.x, y = g.y;
  if (x == null) { x = opt.anchor === 'center' ? S.x + (S.w - w) / 2 : S.x + S.w - w; y = opt.anchor === 'br' ? S.y + S.h - ah : opt.anchor === 'tr' ? S.y : S.y + (S.h - ah) / 2; }
  x = clamp(x, S.x, S.x + S.w - w); y = clamp(y, S.y, Math.max(S.y, S.y + S.h - ah));
  el.style.left = x + 'px'; el.style.top = y + 'px';
  return { x, y, w, h };
}

export function fwOpen(id) { const st = FW[id]; if (!st) return; const S = safeBox(); st.cur = fwApply(id, st.g || st.opt.def(S)); st.el.style.zIndex = ++fwZ; }

export function fwReclamp() { for (const id in FW) { const st = FW[id]; if (!st.el.classList.contains('hidden') && st.cur) { st.cur = fwApply(id, st.cur); if (id === 'postcard') fitPc(); } } }

export function fitPc() {   // 贺卡预览按窗口大小缩放，保持 3:2
  const el = $('postcard'); if (el.classList.contains('hidden')) return;
  el.classList.toggle('narrow', el.clientWidth < 720);
  const L = el.querySelector('.pcLeft'), w = L.clientWidth, h = L.clientHeight;
  if (w && h) $('pcStage').style.width = Math.max(160, Math.min(w, h * 1.5)) + 'px';
}

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {  RT.safeFromApp = false;

  fwSetup('postcard', { min: { w: 460, h: 380 }, anchor: 'center', def: S => ({ w: Math.min(880, S.w), h: Math.min(540, S.h) }) });

  fwSetup('album', { min: { w: 380, h: 260 }, anchor: 'center', def: S => ({ w: Math.min(820, S.w), h: null }) });

  fwSetup('wishWin', { min: { w: 340, h: 260 }, anchor: 'center', def: S => ({ w: Math.min(640, S.w), h: null }) });

  fwSetup('credits', { min: { w: 320, h: 260 }, anchor: 'center', def: S => ({ w: 400, h: Math.min(520, S.h) }) });

  fwSetup('gallery', { min: { w: 420, h: 280 }, anchor: 'center', def: S => ({ w: Math.min(1000, S.w), h: null }) });

  fwSetup('panel', { min: { w: 320, h: 220 }, anchor: NATIVE ? 'br' : 'tr', def: S => ({ w: 348, h: null }) });

  if (window.ResizeObserver) { const ro = new ResizeObserver(() => fitPc()); ro.observe($('postcard')); ro.observe(document.querySelector('.pcLeft')); }

  window.addEventListener('resize', fwReclamp);

  $('treeSize').addEventListener('input', e => { setScale({ k: 'tree' }, +e.target.value / 100); clearTimeout(RT.scaleSave); RT.scaleSave = setTimeout(saveSettings, 300); });

  $('smSize').addEventListener('input', e => { setScale({ k: 'sm', o: RT.sm }, +e.target.value / 100); clearTimeout(RT.scaleSave); RT.scaleSave = setTimeout(saveSnowman, 300); });
}
