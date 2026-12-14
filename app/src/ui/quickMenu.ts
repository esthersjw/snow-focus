// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// ui/quickMenu.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from '../core/runtime';
import { $, clamp } from '../core/util';
import { SAFE, mapRect } from '../core/canvas';
import { G, mins } from '../core/state';
import { tree } from '../snow/surface';
import { IMG_TREES } from '../tree/imageTree';
import { stateLabel, togglePanel } from './emit';
import { safeBox } from './floatWindows';
import { inBox, sendHits } from '../input/pointer';
import { ptr } from '../input/scale';

// =====================================================================
//  点圣诞树：旁边弹出一个小菜单，能直接开始 / 暂停 / 跳过
// =====================================================================
export let quickOpen = false, quickT = 0;

export function toggleQuick(on) {
  quickOpen = on == null ? !quickOpen : !!on;
  $('quick').classList.toggle('hidden', !quickOpen);
  if (quickOpen) { if (G.panel) togglePanel(false); renderQuick(stateLabel()); placeQuick(); quickT = RT.T; }
  sendHits(true);
}

export function renderQuick(st) {
  $('qPhase').textContent = st.phase; $('qTime').textContent = st.time;
  const m = mins(), focusMin = Math.round(m[0]);
  const B = (cmd, text, cls = '') => `<button class="btn ${cls}" data-cmd="${cmd}">${text}</button>`;
  let h = '';
  if (G.phase === 'idle') h = B('start', '开始专注 ' + focusMin + ' 分钟', 'primary wide');
  else if (G.phase === 'focus') h = B('pause', '暂停', 'primary') + B('stop', '结束') + B('skip', '直接完成这一轮', 'wide');
  else if (G.phase === 'paused') h = B('start', '继续', 'primary') + B('stop', '结束');
  else if (G.phase === 'full') h = B('skip', '开始休息', 'primary wide');
  else if (G.phase === 'rest') h = B('skip', G.set.autoNext && !G.trying ? '休息好了，开始下一个' : '休息好了', 'primary wide') + B('stop', '结束', 'wide');
  const q = $('qBtns'); if (q.dataset.h !== h) { q.innerHTML = h; q.dataset.h = h; }
}

export function placeQuick() {   // 放在树的旁边（左边放得下就放左边），不跑出屏幕
  const el = $('quick'), b = tree.box; if (!b) { el.style.left = (RT.W - 260) + 'px'; el.style.top = (SAFE.t + 20) + 'px'; return; }
  const S = safeBox(), w = el.offsetWidth || 236, h = el.offsetHeight || 200;
  let x = b.x - w - 6; if (x < S.x) x = b.x + b.w + 6;
  const y = clamp(b.y + b.h * .35 - h / 2, S.y, S.y + S.h - h);
  el.style.left = clamp(x, S.x, S.x + S.w - w) / RT.KX + 'px'; el.style.top = y / RT.KY + 'px';
}

export function quickTick() {   // 鼠标离开 8 秒后自己收起来
  if (!quickOpen) return;
  const r = mapRect($('quick').getBoundingClientRect()), b = tree.box, m = ptr;
  if (inBox({ x: r.x - 20, y: r.y - 20, w: r.w + 40, h: r.h + 40 }, m.x, m.y) || (b && inBox(b, m.x, m.y))) quickT = RT.T;
  else if (RT.T - quickT > 8) toggleQuick(false);
}

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {
  // 面板里的三棵树用真的树图当缩略图
  if (IMG_TREES) for (const b of document.querySelectorAll('.treePick [data-val]')) { const im = b.querySelector('img'), L = IMG_TREES.img[b.dataset.val]; if (im && L) im.src = L[Math.min(1, L.length - 1)]; }
}
