// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// snow/mousePlay.ts —— 由旧版单文件脚本拆出来的模块
import { wish } from '../ui/wish';
import { RT } from '../core/runtime';
import { clamp, rand } from '../core/util';
import { G } from '../core/state';
import { bits, makeChunk, mouse } from './surface';

// 拖动窗口时雪的真实反应：雪是松散的，跟不上窗口突然的启动、刹车和上下颠，
//  - 水平方向一猛：窗口从雪底下滑走，雪往反方向挪，滑出边沿的整块掉下去
//  - 越猛，雪面上被震散、掉下去的团块越多；往下猛拉时雪会直接离开窗口
//  - 掉下去的雪基本在原地下落（它本来就没跟上窗口），不会被甩飞
//  - 掉了多少就少多少，之后按正常下雪速度慢慢再积回来
// ---------- 鼠标玩雪：划过窗口/Dock 上的积雪，会拨掉一点、推出一小堆、雪面晃一晃 ----------
export const pm = { x: -999, y: -999 };

export function pokeSnow(dt) {
  const mx = mouse.x - pm.x, my = mouse.y - pm.y, had = pm.x > -900; pm.x = mouse.x; pm.y = mouse.y;
  if (!G.set.mouse || !mouse.on || !had || (!mx && !my) || RT.dragging) return false;
  const len = Math.hypot(mx, my); if (len > 240) return false;   // 鼠标瞬移（切屏等），不算
  const spd = len / Math.max(dt, 1 / 120); if (spd < 6) return false;
  const surfs = RT.winOrder.map(e => e.s); if (RT.dockS) surfs.push(RT.dockS);
  const steps = Math.max(1, Math.ceil(len / 6)); let hit = false;
  for (const s of surfs) {
    if (mouse.x < s.x - 30 && pm.x < s.x - 30) continue;
    for (let k = 1; k <= steps; k++) {   // 沿着这一帧的轨迹取样，划得快也不会漏
      const x = mouse.x - mx * (1 - k / steps), y = mouse.y - my * (1 - k / steps);
      if (x < s.x - 4 || x > s.x + s.w + 4) continue;
      const i = clamp(s.idx(x), 0, s.n - 1); if (!s.vis[i]) continue;
      const hg = s.H(i); if (hg < .6) continue;
      const top = s.y + s.base[i] - hg, bot = s.y + s.base[i] + 3;
      if (y < top - 4 || y > bot) continue;
      plow(s, x, mx / steps, my / steps, spd, clamp((y - (top - 4)) / (hg + 4), .2, 1)); hit = true;
    }
  }
  return hit;
}

export function plow(s, x, mx, my, spd, pen) {
  const h = s.hh, n = s.n, step = s.w / (n - 1), R = 9, c = clamp(s.idx(x), 0, n - 1), r = Math.ceil(R / step);
  const [v0] = s.volume(); let area = 0;
  const rate = clamp(.08 + spd / 2000, .08, .55) * pen;   // 越深、越快，拨掉越多
  for (let i = c - r; i <= c + r; i++) {
    if (i < 0 || i >= n || !s.vis[i]) continue;
    const f = 1 - Math.abs(i - c) * step / (R + step); if (f <= 0) continue;
    const t = h[i] * rate * f; h[i] -= t; area += t * step;
  }
  const jr = Math.ceil(34 / step), imp = (14 + Math.min(spd, 1500) * .018) * pen;   // 周围的雪跟着晃
  for (let i = c - jr; i <= c + jr; i++) { if (i < 0 || i >= n) continue; const d = Math.abs(i - c) * step, f = 1 - d / 36; if (f > 0) s.jv[i] += (d < R ? -imp : imp * .4) * f; }
  s.jact = true;
  if (area < .05) return;
  if (area > 3) wish('poke');
  // 大约一半顺着鼠标方向推成一小堆（推出窗口边就掉下去），另一半被拨飞成雪粉
  const dir = Math.abs(mx) > Math.abs(my) * .6 ? Math.sign(mx) : 0, push = area * .45, fly = area - push;
  const pile = (px, a) => {
    if (px < s.x + 2 || px > s.x + s.w - 2) { if (bits.length < 700 && a > 2) { const ww = clamp(Math.sqrt(a) * 1.2, 2, 8); bits.push(makeChunk(clamp(px, s.x, s.x + s.w), s.y - 2, (px < s.x ? -1 : 1) * rand(10, 30) + mx * 6, rand(-10, 5), ww, a / ww)); } }
    else s.deposit(px, a / step, 4);
  };
  if (dir) pile(x + dir * (R + 5), push); else { pile(x - R - 4, push / 2); pile(x + R + 4, push / 2); }
  const topY = s.y + s.base[c] - s.H(c), cnt = Math.min(10, Math.ceil(fly / 2));
  for (let q = 0; q < cnt && bits.length < 700; q++) bits.push({ k: 'powder', x: x + rand(-R, R), y: topY - rand(0, 3), vx: mx * 16 + rand(-30, 30), vy: -rand(20, 75) + my * 8, r: rand(1, 2.1), life: 1, spr: (Math.random() * 8) | 0, t: rand(0, 6) });
  if (fly > 28 && bits.length < 700) { const ww = clamp(Math.sqrt(fly) * .9, 3, 8); bits.push(makeChunk(x, topY + 2, mx * 10 + rand(-15, 15), -rand(10, 40), ww, clamp(fly / ww * .3, 2, 5))); }
  const [v1] = s.volume(); if (v0 > 0) s.prog *= v1 / v0;   // 拨掉的从进度里扣掉，之后按正常速度再积
}

export function crumble(s, dx, dy, stopping) {
  const [v0] = s.volume();
  if (stopping) { dx = 0; dy = 0; }
  if (RT.T - s.lastMove > .12) { s.pdx = 0; s.pdy = 0; }   // 之前是静止的
  const ax = dx - s.pdx, ay = dy - s.pdy;               // 这一下的“猛”劲
  s.pdx = dx; s.pdy = dy; s.lastMove = stopping ? -1 : RT.T;
  if (stopping) { s.pdx = 0; s.pdy = 0; }
  if (v0 < 1) return;
  const h = s.hh, n = s.n, step = s.w / (n - 1);
  const drop = (x, y, area) => {   // 一块雪从这里落下
    while (area > 1 && bits.length < 700) {
      const a = Math.min(area, rand(40, 130)); area -= a;
      const w = Math.sqrt(a) * rand(1.05, 1.35), hh = a / w;
      bits.push(makeChunk(x + rand(-4, 4), y - hh / 2, rand(-8, 8), rand(-5, 25), w, hh));
    }
  };
  // ① 水平惯性：雪相对窗口往 -ax 方向滑
  const shift = Math.round(Math.min(Math.abs(ax) * .55 + Math.abs(dx) * .06, 40) / step);
  if (shift > 0) {
    let fallen = 0;
    if (ax > 0 || (!ax && dx > 0)) {   // 窗口向右猛动，雪往左滑，左边沿掉落
      for (let i = 0; i < Math.min(shift, n); i++) fallen += h[i];
      for (let i = 0; i < n; i++) h[i] = i + shift < n ? h[i + shift] : 0;
      drop(s.x, s.y + 2, fallen * step);
    } else {                            // 向左猛动（或向右刹车），雪往右滑，右边沿掉落
      for (let i = n - 1; i >= Math.max(0, n - shift); i--) fallen += h[i];
      for (let i = n - 1; i >= 0; i--) h[i] = i - shift >= 0 ? h[i - shift] : 0;
      drop(s.x + s.w, s.y + 2, fallen * step);
    }
  }
  // ② 被震散的团块：越猛掉得越多；往下猛拉，雪直接离开窗口
  const shock = Math.abs(ax) / 90 + Math.abs(ay) / 110 + Math.max(0, ay) / 80;
  const frac = clamp(shock, 0, .4);
  if (frac > .02) {
    const spots = Math.max(1, Math.round(frac * n / 10));
    for (let q = 0; q < spots; q++) {
      const c = (Math.random() * n) | 0, half = 3 + ((Math.random() * 5) | 0); let area = 0;
      for (let i = Math.max(0, c - half); i <= Math.min(n - 1, c + half); i++) { if (!s.vis[i]) continue; const t = h[i] * clamp(frac * 1.8, 0, .9); h[i] -= t; area += t * step; }
      if (area > .5) drop(s.px(c), s.y + s.base[c] - 4, area);
    }
    // 少量雪粉，慢慢飘下
    for (let q = 0; q < Math.min(6, frac * 20) && bits.length < 700; q++) { const k = (Math.random() * n) | 0; if (s.vis[k] && h[k] > 1) bits.push({ k: 'powder', x: s.px(k), y: s.y + s.base[k] - h[k], vx: rand(-12, 12), vy: rand(-20, 10), r: rand(.8, 1.6), life: 1, spr: (Math.random() * 8) | 0, t: rand(0, 6) }); }
  }
  // 掉了多少，就从“进度”里扣掉多少，之后按正常速度再积
  const [v1] = s.volume(); if (v0 > 0) s.prog *= v1 / v0;
}
