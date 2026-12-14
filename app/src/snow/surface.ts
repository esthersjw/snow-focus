// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// snow/surface.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from '../core/runtime';
import { NATIVE, clamp, mulberry, rand, store } from '../core/util';
import { ctx, cv, grainC, layer, lctx } from '../core/canvas';
import { G } from '../core/state';
import { recomputeVisibility } from './windows';
import { groundTop } from './flakes';
import { col, treeCache } from '../gifts/gifts';
import { pushDemo } from '../demo/demo';

// 这些在 init() 里才算出值
export let ground, snowmen;

// =====================================================================
//  积雪面：每一列一个雪厚。表面形状（窗口圆角、Dock 圆角）决定雪能挂多少，
//  雪按休止角往低处滑，挂不住就受重力掉下去。窗口移动时雪跟着窗口一起走。
// =====================================================================
export const COL = 2;
 export const DOCK_R = 22;
   // 窗口圆角：macOS 26 起窗口圆角变大，由 Mac 外壳告诉我们系统版本
// 专注进度 → 积雪厚度：开头一两分钟只铺薄薄一层，越往后越厚，看得出「慢慢堆起来」
export const snowCurve = p => { p = clamp(p, 0, 1); return .75 * Math.pow(p, 1.4) + .25 * Math.pow(Math.min(1, p / .25), .6); };

export const KIND = {
  win:    { max: 22, cap: 32, repose: 1.6, sig: [8, 26] },
  dock:   { max: 16, cap: 24, repose: 1.4, sig: [8, 24] },
  ground: { max: 0,  cap: 0,  repose: 2.2, sig: [20, 60] },
};

export function shapeOff(shape, u, w) {   // 这一点的表面比最高处低多少像素
  u = clamp(u, 0, w);
  if (shape === 'ground') return 0;
  const r = Math.min(shape === 'dock' ? DOCK_R : RT.WIN_R, w / 2);
  if (u < r) return r - Math.sqrt(Math.max(0, r * r - (r - u) * (r - u)));
  if (u > w - r) return r - Math.sqrt(Math.max(0, r * r - (u - (w - r)) * (u - (w - r))));
  return 0;
}

export class Surface {
  constructor(id, kind, x, y, w, seed) { this.id = id; this.kind = kind; this.k = KIND[kind]; this.seed = seed; this.prog = 0; this.lost = 0; this.pdx = 0; this.pdy = 0; this.lastMove = -1; this.extra = 0; this.extraMax = 0; this.extraTarget = 0; this.set(x, y, w); }
  set(x, y, w) {
    const oldN = this.n, oldH = this.hh;
    this.x = x; this.y = y; this.w = w; this.x0 = x;
    const n = Math.max(3, Math.round(w / COL) + 1);
    if (n !== oldN) {
      this.n = n; this.hh = new Float32Array(n); this.vis = new Uint8Array(n).fill(1); this.sup = new Uint8Array(n);
      this.base = new Float32Array(n); this.hold = new Float32Array(n); this.tmp = new Float32Array(n);
      this.jg = new Float32Array(n); this.jv = new Float32Array(n); this.jact = false;   // 被鼠标拨过后的小晃动
      const r = mulberry(this.seed * 31 + n); this.nz = new Float32Array(n); for (let i = 0; i < n; i++) this.nz[i] = r();
      if (oldH) for (let i = 0; i < n; i++) { const f = i * (oldN - 1) / (n - 1), a = Math.floor(f), b = Math.min(oldN - 1, a + 1), t = f - a; this.hh[i] = oldH[a] * (1 - t) + oldH[b] * t; }
    }
    for (let i = 0; i < this.n; i++) {
      const u = i * w / (this.n - 1);
      this.base[i] = shapeOff(this.kind, u, w);
      const slope = (shapeOff(this.kind, u + .6, w) - shapeOff(this.kind, u - .6, w)) / 1.2;
      this.hold[i] = this.kind === 'ground' ? 1 : clamp((Math.cos(Math.atan(Math.abs(slope))) - .34) / .66, 0, 1);
      this.sup[i] = this.hold[i] > .02 ? 1 : 0;
    }
  }
  px(i) { return this.x0 + i * this.w / (this.n - 1); }
  idx(px) { return Math.round((px - this.x0) / (this.w / (this.n - 1))); }
  H(i) { const h = this.hh[i] + (this.extra ? this.extra * this.extraMax * (.95 + .05 * this.nz[i]) : 0); return this.jact ? Math.max(0, h + this.jg[i] * Math.min(1, h / 4)) : h; }
  topAt(px) { const i = this.idx(px); if (i < 0 || i >= this.n || !this.vis[i]) return null; if (!this.sup[i] && this.hh[i] < .3) return null; return this.y + this.base[i] - this.H(i); }
  reset() { this.hh.fill(0); this.prog = 0; this.lost = 0; this.jg.fill(0); this.jv.fill(0); this.jact = false; }
  wobble(dt) {   // 像果冻一样轻轻晃几下就停：阻尼弹簧 + 和左右邻居连着
    if (!this.jact) return;
    const j = this.jg, v = this.jv, n = this.n, sub = 2, h = dt / sub; let e = 0;
    for (let k = 0; k < sub; k++) {
      for (let i = 0; i < n; i++) { const l = i > 0 ? j[i - 1] : j[i], r = i < n - 1 ? j[i + 1] : j[i]; v[i] += (-170 * j[i] - 11 * v[i] + 55 * (l + r - 2 * j[i])) * h; }
      for (let i = 0; i < n; i++) { j[i] = clamp(j[i] + v[i] * h, -3, 3); }
    }
    for (let i = 0; i < n; i++) e += Math.abs(j[i]) + Math.abs(v[i]) * .03;
    if (e < .01 * n) { j.fill(0); v.fill(0); this.jact = false; }
  }

  volume() { let v = 0, c = 0; for (let i = 0; i < this.n; i++) if (this.vis[i]) { v += this.hh[i]; c += this.hold[i]; } return [v, c]; }
  deposit(px, amount, sigma) {
    const c = this.idx(px), step = this.w / (this.n - 1), r = Math.ceil(sigma * 2 / step); let sum = 0;
    for (let i = c - r; i <= c + r; i++) if (i >= 0 && i < this.n && this.vis[i]) sum += Math.exp(-(((i - c) * step) ** 2) / (2 * sigma * sigma));
    if (!sum) return;
    for (let i = c - r; i <= c + r; i++) if (i >= 0 && i < this.n && this.vis[i]) this.hh[i] += amount * Math.exp(-(((i - c) * step) ** 2) / (2 * sigma * sigma)) / sum;
  }
  settle() {
    const R = this.k.repose, h = this.hh, b = this.base, n = this.n, vis = this.vis;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < n - 1; i++) {
        if (!vis[i] || !vis[i + 1]) continue;
        const d = (h[i] - b[i]) - (h[i + 1] - b[i + 1]);
        if (d > R && h[i] > 0) { const m = Math.min(h[i], (d - R) * .3); h[i] -= m; h[i + 1] += m; }
        else if (d < -R && h[i + 1] > 0) { const m = Math.min(h[i + 1], (-d - R) * .3); h[i + 1] -= m; h[i] += m; }
      }
    }
    const tm = this.tmp; tm.set(h);
    for (let i = 1; i < n - 1; i++) if (vis[i - 1] && vis[i] && vis[i + 1]) h[i] = Math.max(0, tm[i] + .1 * (tm[i - 1] + tm[i + 1] - 2 * tm[i]));
    const cap = this.k.cap;
    for (let i = 0; i < n; i++) { const lim = cap * this.hold[i]; if (h[i] > lim) { const ex = h[i] - lim; h[i] = lim; this.shed(i, ex); } }
  }
  shed(i, amt) {
    if (this.kind === 'ground') return;
    this.lost += amt;
    if (this.lost < 2.5 || bits.length > 700) return;
    const side = i < this.n / 2 ? -1 : 1, x = this.px(i) + side, y = this.y + this.base[i] - 1;
    if (this.lost > 9) bits.push(makeChunk(x, y, side * rand(10, 35), rand(-5, 10), clamp(this.lost * .5, 3, 8), clamp(this.lost * .35, 2, 5)));
    else for (let k = 0; k < 2; k++) bits.push({ k: 'powder', x, y, vx: side * rand(12, 40), vy: rand(-8, 8), r: rand(.8, 1.6), life: 1, spr: (Math.random() * 8) | 0, t: rand(0, 6) });
    this.lost = 0;
  }
  grow(dt) {
    const [v, c] = this.volume(); if (!c || !this.k.max) return;
    const target = snowCurve(this.prog) * this.k.max * c, deficit = target - v; this._v = v; this._t = target;
    if (deficit > .2) {
      const budget = deficit * Math.min(1, dt * 1.6) + .05;
      for (let k = 0; k < 5; k++) {
        let i = 0, tries = 0; do { i = (Math.random() * this.n) | 0; tries++; } while ((!this.vis[i] || this.hold[i] < .6) && tries < 12);
        if (this.vis[i] && this.hold[i] >= .6) this.deposit(this.px(i), budget / 5, rand(this.k.sig[0], this.k.sig[1]));
      }
    }
  }
}

export function makeChunk(x, y, vx, vy, w, h) { return { k: 'chunk', x, y, vx, vy, w, h, rot: rand(-.3, .3), vr: rand(-1.2, 1.2), life: 1, spr: (Math.random() * 8) | 0 }; }
   // 只在“雪上写字”时变成雪地
export const wins = new Map();

export const tree = { fill: 0, mul: 1, box: null };

// 可以堆很多个雪人，每个都能随时拖到桌面任意位置（像小宠物）；sm 指向正在装扮的那个
export const newSm = (x, o = {}) => Object.assign({ x, s: 1, balls: 2, acc: { carrot: true, muffler: true, arms: true }, face: 'dots', anim: {}, fill: 0, lift: null, fall: null, hop: null, y: null }, o);

export const saveSnowman = () => store.set('snowmen2', snowmen.map(o => ({ x: Math.round(o.x), y: o.y == null ? null : Math.round(o.y), balls: o.balls, acc: o.acc, face: o.face, s: Math.round((o.s || 1) * 100) / 100 })));

export const eachSm = f => snowmen.forEach(f);

export const flakes = [], bits = [];

export const mouse = { x: -999, y: -999, on: false };

export const allSurfaces = () => { const a = RT.winOrder.map(e => e.s); if (RT.dockS) a.push(RT.dockS); a.push(ground); return a; };

export const TREE_S = [.5, 2.2], SM_S = [.5, 2.5];

export const treeSc = () => clamp(RT.H / 900, .78, 1.12) * clamp(G.set.treeS || 1, TREE_S[0], TREE_S[1]);

export const smSc = o => clamp(RT.H / 900, .85, 1.15) * clamp(o.s || 1, SM_S[0], SM_S[1]);

export function treeGround(x, sc) { return Math.min(RT.H - 6 - (col.slots[4] ? 12 : 4) * sc, groundTop(x) + 8); }

export function treeBase() { const sc = treeSc(), x = treeX(), g = treeGround(x, sc); return G.set.treeY == null ? g : Math.min(G.set.treeY, g); }

export const treeX = () => clamp(G.set.treeX, .05, .95) * RT.W;

export function measure() {
  const c = cv.getBoundingClientRect();
  RT.W = cv.offsetWidth || window.innerWidth; RT.H = cv.offsetHeight || window.innerHeight;
  RT.KX = c.width ? RT.W / c.width : 1; RT.KY = c.height ? RT.H / c.height : 1; RT.OX = c.left; RT.OY = c.top;
  RT.DPR = Math.min(window.devicePixelRatio || 1, 2);
  return c;
}

export function resize() {
  const c = measure();
  RT.PXS = (c.width || RT.W) * RT.DPR / RT.W;   // 每个画布坐标单位对应多少真实像素
  for (const cc of [cv, layer]) { cc.width = Math.round(RT.W * RT.PXS); cc.height = Math.round(RT.H * RT.PXS); }
  ctx.setTransform(RT.PXS, 0, 0, RT.PXS, 0, 0); lctx.setTransform(RT.PXS, 0, 0, RT.PXS, 0, 0);
  RT.grainPat = lctx.createPattern(grainC, 'repeat');
  ground.set(0, RT.H, RT.W); ground.extraMax = clamp(RT.H * .22, 120, 200);
  for (const o of snowmen) if (!o.x || o.x > RT.W - 40) o.x = Math.round(RT.W * .1);
  recomputeVisibility(); treeCache.key = ''; RT.dirty = true;
}

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {
  RT.WIN_R = 14;

  ground = new Surface('ground', 'ground', 0, 0, 100, 7);
   RT.winOrder = [];

  RT.dockS = null;
  RT.dockR = null;

  snowmen = (() => {
    let list = store.get('snowmen2', null);
    if (!list) { const old = store.get('snowman', null); list = old && old.exists ? [old] : []; }
    return list.map(o => newSm(o.x, { balls: o.balls === 3 ? 3 : 2, acc: o.acc || {}, face: o.face || 'dots', y: typeof o.y === 'number' ? o.y : null, s: typeof o.s === 'number' ? o.s : 1 }));
  })();

  RT.sm = snowmen[snowmen.length - 1] || newSm(0);

  RT.spawnAcc = 0;

  window.addEventListener('resize', () => { resize(); if (!NATIVE) pushDemo(); });
}
