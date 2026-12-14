// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// snow/windows.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from '../core/runtime';
import { rand } from '../core/util';
import { Surface, bits, makeChunk, wins } from './surface';
import { crumble } from './mousePlay';

// ---------- 窗口与 Dock ----------
export function setWindows(list) {
  const seen = new Set();
  for (const r of list) {
    seen.add(r.id);
    const e = wins.get(r.id);
    if (!e) { wins.set(r.id, { r, s: new Surface(r.id, 'win', r.x, r.y, r.w, (r.id * 131) % 9973 + 3) }); continue; }
    const o = e.r, dx = r.x - o.x, dy = r.y - o.y;
    if (dx || dy || r.w !== o.w) {
      crumble(e.s, dx, dy);         // 晃动时会散落一些，其余的雪跟着窗口走
      e.s.set(r.x, r.y, r.w);
    }
    e.r = r;
  }
  for (const [id, e] of wins) if (!seen.has(id)) { shake(e.s); wins.delete(id); }
  RT.winOrder = list.map(r => wins.get(r.id)).filter(Boolean);
  recomputeVisibility(); RT.dirty = true;
}

export function setDock(r) {   // {x,y,w,h}：Dock 玻璃底板的位置；null 表示不在底部或自动隐藏
  RT.dockR = r;
  if (!r) { if (RT.dockS) shake(RT.dockS); RT.dockS = null; }
  else if (!RT.dockS) RT.dockS = new Surface('dock', 'dock', r.x, r.y, r.w, 17);
  else if (Math.abs(RT.dockS.x - r.x) > .5 || Math.abs(RT.dockS.y - r.y) > .5 || Math.abs(RT.dockS.w - r.w) > .5) RT.dockS.set(r.x, r.y, r.w);
  recomputeVisibility(); RT.dirty = true;
}

export function recomputeVisibility() {
  const covered = (px, y, upto) => {
    for (let j = 0; j < upto; j++) { const o = RT.winOrder[j].r; if (px >= o.x - 1 && px <= o.x + o.w + 1 && o.y < y + 2 && o.y + o.h > y - 30) return true; }
    return !!(RT.dockR && px >= RT.dockR.x && px <= RT.dockR.x + RT.dockR.w && y >= RT.dockR.y && y <= RT.dockR.y + RT.dockR.h);
  };
  for (let i = 0; i < RT.winOrder.length; i++) { const s = RT.winOrder[i].s; for (let k = 0; k < s.n; k++) s.vis[k] = s.y > 28 && s.y < RT.H - 20 && !covered(s.px(k), s.y, i) ? 1 : 0; }
  if (RT.dockS) RT.dockS.vis.fill(1);
}

// 窗口被关掉 / 消失：雪整块掉下去
export function shake(s) {
  let i = 0;
  while (i < s.n) {
    if (!s.vis[i] || s.hh[i] < 1) { i++; continue; }
    const L = 3 + ((Math.random() * 5) | 0); let a = 0, c = 0;
    for (let k = i; k < Math.min(s.n, i + L); k++) { a += s.hh[k]; c++; }
    const avg = a / c, mid = Math.min(s.n - 1, i + (c >> 1));
    if (bits.length < 700) bits.push(makeChunk(s.px(mid), s.y + s.base[mid] - avg / 2, rand(-12, 12), rand(-25, 5), c * (s.w / (s.n - 1)) * rand(.8, 1.05), avg * rand(.75, 1)));
    i += L;
  }
  s.reset();
}
