// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// tree/artTrees.ts —— 由旧版单文件脚本拆出来的模块
import { mulberry } from '../core/util';
import { TH } from '../gifts/gifts';

// 这些在 init() 里才算出值
export let NEW_TREES;

// =====================================================================
//  三棵新树（参考手绘插画）：画笔小树 / 绘本冷杉 / 花边小树
//  静态部分画一次缓存成 3 倍图，积雪按 F 另外画在上面
// =====================================================================
export const ART = {};

export function treeArt(key, draw) {
  if (ART[key]) return ART[key];
  const S = 3, c = document.createElement('canvas'); c.width = 260 * S; c.height = TH * S;
  const g = c.getContext('2d'); g.setTransform(S, 0, 0, S, 130 * S, (TH - 8) * S);
  const meta = draw(g, mulberry(key.length * 97 + 11)) || {};
  return (ART[key] = { c, meta });
}

export const putArt = (g, a) => g.drawImage(a.c, -130, -(TH - 8), 260, TH);

export function speckle(g, r, n, x0, y0, w, h, col, sz) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = col; for (let i = 0; i < n; i++) { const s = sz * (.4 + r() * .9); g.fillRect(x0 + r() * w, y0 + r() * h, s, s); } g.restore(); }

export function star5(g, x, y, R, ri) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? ri : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); }

export function glow(g, x, y, R, rgb, a) { const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }

// 一笔：起笔圆、收笔尖、微微弯
export function brushPath(g, x, y, ang, len, w0, bend) {
  const dx = Math.cos(ang), dy = Math.sin(ang), px = -dy, py = dx, L = [], R = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, b = bend * len * 4 * t * (1 - t), cx = x + dx * len * t + px * b, cy = y + dy * len * t + py * b;
    const w = w0 * (t < .18 ? .55 + t / .18 * .45 : Math.pow(1 - (t - .18) / .82, .8)) / 2 + .3;
    L.push([cx + px * w, cy + py * w]); R.push([cx - px * w, cy - py * w]);
  }
  g.beginPath(); g.moveTo(L[0][0], L[0][1]); for (const p of L) g.lineTo(p[0], p[1]); for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]); g.closePath();
}

export function ribbonBow(g, x, y, s, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round';
  const loop = d => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(d * 4, -9, d * 15, -9, d * 14, -1); g.bezierCurveTo(d * 13, 5, d * 5, 3, 0, 0); };
  for (const d of [-1, 1]) { loop(d); g.fillStyle = 'rgba(255,238,236,.95)'; g.fill(); g.strokeStyle = '#C92A37'; g.lineWidth = 3.4; g.stroke(); g.strokeStyle = 'rgba(255,120,130,.8)'; g.lineWidth = 1.1; g.stroke(); }
  g.strokeStyle = '#C92A37'; g.lineWidth = 3; g.beginPath(); g.moveTo(-1, 1); g.bezierCurveTo(-5, 6, -1, 10, -7, 16); g.moveTo(1, 1); g.bezierCurveTo(5, 7, 2, 11, 6, 17); g.stroke();
  g.strokeStyle = 'rgba(255,120,130,.7)'; g.lineWidth = 1; g.stroke();
  g.fillStyle = '#B8202E'; g.beginPath(); g.ellipse(0, .5, 3, 2.6, 0, 0, 7); g.fill();
  g.restore();
}

export function snowDab(g, x, y, w, h, ang = 0) {   // 一小团蓬松的积雪：底平、顶上几个鼓包，底下一点蓝影
  const r = mulberry(((x * 73 + y * 151) | 0) + 999), n = Math.max(2, Math.round(w / 6)), base = h * .35;
  g.save(); g.translate(x, y); g.rotate(ang);
  g.fillStyle = 'rgba(100,130,175,.32)'; g.beginPath(); g.ellipse(0, base + 1, w * .48, h * .32 + 1, 0, 0, 7); g.fill();
  g.fillStyle = '#FBFDFF'; g.beginPath(); g.moveTo(-w / 2, base);
  let px = -w / 2, py = base - h * .35;
  g.lineTo(px, py);
  for (let i = 0; i < n; i++) {
    const x1 = -w / 2 + (i + 1) * w / n, k = Math.sin(Math.PI * (i + .5) / n), bh = h * (.55 + .5 * r()) * (.55 + .45 * k), y1 = i === n - 1 ? base - h * .3 : base - h * (.35 + .25 * r()) * (.5 + .5 * k);
    g.bezierCurveTo(px, py - bh, x1, y1 - bh, x1, y1); px = x1; py = y1;
  }
  g.lineTo(w / 2, base); g.quadraticCurveTo(0, base + h * .35, -w / 2, base); g.fill();
  g.fillStyle = 'rgba(210,225,245,.6)'; g.beginPath(); g.ellipse(w * .05, base - h * .05, w * .38, h * .16, 0, 0, 7); g.fill();
  g.restore();
}

// ---------- ① 画笔小树：一笔一笔往下刷的针叶，红蝴蝶结 + 粉色小球 ----------
export function drawBrushArt(g, r) {
  const top = -312, bot = -22, H0 = bot - top;
  const half = y => { const t = Math.max(0, (y - top) / H0), tier = (t * 4.3) % 1; return 6 + t * 116 * (.84 + .22 * tier); };
  g.fillStyle = '#5B3B2A'; g.fillRect(-6, bot - 6, 12, 28);
  g.fillStyle = '#4F8B3E'; g.beginPath(); g.moveTo(0, top); for (let y = top; y <= bot; y += 3) g.lineTo(half(y) * .86, y); for (let y = bot; y >= top; y -= 3) g.lineTo(-half(y) * .86, y); g.closePath(); g.fill();
  const cols = ['#2A632B', '#356F2F', '#3F7B34', '#5E9447', '#6FA453', '#2A632B'], snow = [];
  for (let y = top + 2; y <= bot + 4; y += 6.5) {
    const hw = half(Math.min(y, bot)), n = Math.max(1, Math.round(hw / 8.5));
    for (let k = 0; k < n; k++) {
      const u = n === 1 ? (r() - .5) * .4 : ((k + .15 + r() * .7) / n) * 2 - 1, x = u * hw * .96, side = u >= 0 ? 1 : -1, sp = Math.abs(u);
      const ang = Math.PI / 2 - side * (.22 + sp * .95) + (r() - .5) * .3, len = 15 + r() * 15 + sp * 12, w = 5 + r() * 4.5;
      g.fillStyle = cols[(r() * cols.length) | 0]; brushPath(g, x, y - 5, ang, len, w, (r() - .5) * .25 * side); g.fill();
      if (r() < .2) snow.push([x + Math.cos(ang) * len * .3, y - 5 + Math.sin(ang) * len * .3 - 2, ang - Math.PI / 2 * (ang > Math.PI / 2 ? 1 : 1) + Math.PI / 2, 9 + r() * 6]);
    }
  }
  speckle(g, r, 2600, -130, top - 6, 260, H0 + 30, 'rgba(255,255,255,.30)', 1.3);
  speckle(g, r, 1200, -130, top - 6, 260, H0 + 30, 'rgba(20,60,25,.25)', 1.2);
  const balls = [[.2, .19], [-.55, .3], [.05, .4], [.48, .44], [-.4, .62], [.42, .68], [-.6, .82], [.1, .8], [.62, .87]];
  for (const [u, t] of balls) { const y = top + H0 * t, x = u * half(y); g.fillStyle = '#F2A79E'; g.beginPath(); g.arc(x, y, 4.6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,235,.85)'; g.beginPath(); g.arc(x - 1.4, y - 1.5, 1.5, 0, 7); g.fill(); }
  const bows = [[.38, .27], [-.48, .41], [.0, .53], [.55, .58], [-.62, .74], [.62, .76], [-.1, .9]];
  bows.forEach(([u, t], i) => { const y = top + H0 * t; ribbonBow(g, u * half(y), y, .88, (i % 2 ? .12 : -.1)); });
  ribbonBow(g, 0, top + 2, 1.35, 0);
  return { snow };
}

export function drawBrushSnow(g, meta, F, r) {
  const list = meta.snow, n = Math.round(list.length * Math.min(1, F * 1.25));
  for (let i = 0; i < n; i++) { const [x, y, , w] = list[i]; snowDab(g, x, y, w * (.7 + .5 * F), 3 + 3.5 * F, (r() - .5) * .3); }
}

// ---------- ② 绘本冷杉：层层下垂的枝条，一串暖黄小灯，发光的星星 ----------
export function drawFirArt(g, r) {
  const top = -318, bot = -30, NT = 9, tiers = [];
  g.fillStyle = '#4A372C'; g.beginPath(); g.moveTo(-8, 2); g.lineTo(-6, -46); g.lineTo(6, -46); g.lineTo(8, 2); g.closePath(); g.fill();
  for (let i = 0; i < NT; i++) {
    const t1 = (i + 1) / NT, yT = i === 0 ? top : top + (bot - top) * (i / NT) - 30, yB = top + (bot - top) * t1, hw = 18 + 104 * Math.pow(t1, 1.02);
    const n = Math.max(2, Math.round(hw / 13)), tips = [];
    for (let k = 0; k <= n; k++) { const u = k / n * 2 - 1; tips.push([u * hw + (r() - .5) * 3, yB + (1 - Math.abs(u)) * 5 + r() * 4 - (Math.abs(u) > .99 ? 6 : 0)]); }
    tiers.push({ yT, yB, hw, tips, d: 3 + hw * .03 });
  }
  for (let i = NT - 1; i >= 0; i--) {
    const T = tiers[i], p = new Path2D(), tp = T.tips;
    p.moveTo(0, T.yT); p.quadraticCurveTo(T.hw * .62, T.yT + (T.yB - T.yT) * .42, tp[tp.length - 1][0], tp[tp.length - 1][1]);
    for (let k = tp.length - 1; k > 0; k--) { const a = tp[k], b = tp[k - 1]; p.quadraticCurveTo((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - T.d * 1.9, b[0], b[1]); }
    p.quadraticCurveTo(-T.hw * .62, T.yT + (T.yB - T.yT) * .42, 0, T.yT);
    g.save(); g.shadowColor = 'rgba(10,30,20,.4)'; g.shadowBlur = 7; g.shadowOffsetY = 4;
    const gr = g.createLinearGradient(0, T.yT, 0, T.yB); gr.addColorStop(0, '#2E5A3E'); gr.addColorStop(.55, '#3B6B49'); gr.addColorStop(1, '#2A5038');
    g.fillStyle = gr; g.fill(p); g.restore();
    g.save(); g.clip(p); g.lineCap = 'round';
    for (let k = 0; k < tp.length; k++) {   // 每根下垂枝条上的针叶纹理
      const [tx, ty] = tp[k], bx = tx * .45, by = T.yT + (T.yB - T.yT) * .35;
      for (let q = 0; q < 5; q++) { const o = (q - 2) * 3.2; g.strokeStyle = q % 2 ? 'rgba(18,42,28,.45)' : 'rgba(95,140,100,.35)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(bx + o * 1.6, by + o); g.quadraticCurveTo((bx + tx) / 2 + o, (by + ty) / 2 - 6 + o * .4, tx + o * .3, ty - 2); g.stroke(); }
    }
    g.fillStyle = 'rgba(120,165,120,.18)'; g.fillRect(-T.hw, T.yT, T.hw * .9, T.yB - T.yT);
    g.restore();
  }
  speckle(g, r, 3200, -130, top - 10, 260, bot - top + 50, 'rgba(255,255,255,.16)', 1.1);
  speckle(g, r, 1800, -130, top - 10, 260, bot - top + 50, 'rgba(0,20,10,.22)', 1.1);
  // 小灯串
  for (let j = 0; j < 4; j++) {
    const yc = top + (bot - top) * (.2 + .2 * j), hw = (16 + 106 * ((yc - top) / (bot - top))) * .86, tilt = (j % 2 ? 1 : -1) * 9, sag = 9 + j * 2;
    const pt = t => [-hw + 2 * hw * t, yc - tilt * (t - .5) * 2 + Math.sin(t * Math.PI) * sag];
    g.strokeStyle = 'rgba(80,70,40,.55)'; g.lineWidth = .8; g.beginPath(); for (let i = 0; i <= 30; i++) { const [x, y] = pt(i / 30); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    const nb = 5 + j * 2;
    for (let i = 0; i <= nb; i++) { const [x, y] = pt((i + .5) / (nb + 1)); glow(g, x, y + 1, 8, '255,214,120', .5); g.fillStyle = '#FFF0B5'; g.beginPath(); g.ellipse(x, y + 1.5, 2, 2.6, 0, 0, 7); g.fill(); }
  }
  glow(g, 0, top - 6, 34, '255,220,120', .55);
  g.fillStyle = '#FFE27A'; star5(g, 0, top - 6, 15, 6.5); g.fill(); g.fillStyle = 'rgba(255,250,215,.9)'; star5(g, 0, top - 6, 7, 3); g.fill();
  return { tiers };
}

export function drawFirSnow(g, meta, F) {
  for (const T of meta.tiers) {
    const tp = T.tips;
    for (let k = 0; k < tp.length - 1; k++) {
      const a = tp[k], b = tp[k + 1], mid = Math.abs((a[0] + b[0]) / 2) / T.hw, need = .15 + mid * .7;   // 外侧的枝条先积雪
      const jr = mulberry((k * 31 + T.yB * 7) | 0)(); if (F < need + jr * .25 || jr > .82) continue; const f = Math.min(1, (F - need) / .45);
      const xm = (a[0] + b[0]) / 2 + (jr - .5) * 4, w = Math.abs(b[0] - a[0]) * (.5 + .4 * f) * (.75 + .5 * jr), y = Math.min(a[1], b[1]) - T.d * 1.6 - 2;
      snowDab(g, xm, y, w, 3 + 4 * f, (b[1] - a[1]) / (b[0] - a[0]) * .5);
    }
  }
}

// ---------- ③ 花边小树：一层层带波浪花边的浅绿树冠，彩点、小旗、黄十字、闪光 ----------
export function drawScallopArt(g, r) {
  const top = -300, bot = -40, NT = 5, tiers = [];
  g.fillStyle = '#2E2E34'; g.beginPath(); g.roundRect ? g.roundRect(-15, bot - 4, 30, 40, 3) : g.rect(-15, bot - 4, 30, 40); g.fill();
  for (let i = 0; i < NT; i++) { const t1 = (i + 1) / NT, yB = top + (bot - top) * t1, yT = i === 0 ? top : top + (bot - top) * (i / NT) - 30, hw = 26 + 92 * t1; tiers.push({ yT, yB, hw, n: 2 + Math.round(i * .8) }); }
  const tierPath = (T, inset) => {
    const p = new Path2D(), hw = T.hw - inset, yB = T.yB - inset * .9, n = T.n, R = hw / n;
    p.moveTo(0, T.yT + inset * .6); p.quadraticCurveTo(hw * .55, T.yT + (yB - T.yT) * .55, hw + 4, yB - R * .3);
    for (let k = n; k > 0; k--) { const xa = -hw + k / n * 2 * hw, xb = -hw + (k - 1) / n * 2 * hw, xm = (xa + xb) / 2; p.bezierCurveTo(xa, yB + R * .9, xm + R * .2, yB + R * 1.05, xm, yB + R * .55); p.bezierCurveTo(xm - R * .2, yB + R * 1.05, xb, yB + R * .9, xb, yB - (k === 1 ? R * .3 : 0)); }
    p.lineTo(-hw - 4, yB - R * .3); p.quadraticCurveTo(-hw * .55, T.yT + (yB - T.yT) * .55, 0, T.yT + inset * .6); return p;
  };
  for (let i = NT - 1; i >= 0; i--) {
    const T = tiers[i];
    g.save(); g.shadowColor = 'rgba(40,70,20,.28)'; g.shadowBlur = 6; g.shadowOffsetY = 3; g.fillStyle = '#A9CF72'; g.fill(tierPath(T, 0)); g.restore();
    g.fillStyle = '#7FAE4E'; g.fill(tierPath(T, 14));
    g.fillStyle = '#6C9A42'; g.save(); g.clip(tierPath(T, 14)); g.globalAlpha = .5; g.fill(tierPath({ ...T, yB: T.yB - 14, hw: T.hw - 8 }, 18)); g.restore();
  }
  speckle(g, r, 1600, -130, top - 10, 260, bot - top + 40, 'rgba(255,255,240,.22)', 1.2);
  const inTree = (x, y) => { for (const T of tiers) if (y > T.yT + 8 && y < T.yB) { const w = T.hw * (.25 + .7 * (y - T.yT) / (T.yB - T.yT)); if (Math.abs(x) < w) return true; } return false; };
  const items = []; let guard = 0;
  while (items.length < 26 && guard++ < 3000) { const x = (r() - .5) * 220, y = top + 22 + r() * (bot - top - 20); if (!inTree(x, y) || items.some(o => Math.hypot(o[0] - x, o[1] - y) < 19)) continue; items.push([x, y, items.length % 5]); }
  for (const [x, y, k] of items) {
    if (k === 0) { g.fillStyle = '#F59AB0'; g.beginPath(); g.arc(x, y, 4.2, 0, 7); g.fill(); }
    else if (k === 1) { g.fillStyle = '#EE7444'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,220,190,.8)'; g.beginPath(); g.arc(x - 2, y - 2, 1.6, 0, 7); g.fill(); }
    else if (k === 2) { g.save(); g.translate(x, y); g.rotate((r() - .5) * .8); g.fillStyle = '#FFF8EE'; g.beginPath(); g.moveTo(-6, -5); g.lineTo(7, -4); g.lineTo(0, 7); g.closePath(); g.fill(); g.restore(); }
    else if (k === 3) { g.save(); g.translate(x, y); g.rotate(.35); g.strokeStyle = '#F3CB4E'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.moveTo(0, -5); g.lineTo(0, 5); g.stroke(); g.restore(); }
    else { g.fillStyle = '#F59AB0'; g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); }
  }
  for (let s = 0; s < 3; s++) {   // 斜着绕的小闪光
    for (let i = 0; i < 22; i++) { const t = i / 21, y = top + 40 + s * 78 + t * 60, x = (t - .5) * 2 * (40 + s * 30) * (s % 2 ? -1 : 1); if (!inTree(x, y)) continue; glow(g, x, y, 5, '255,236,140', .7); g.fillStyle = '#FFF6C2'; g.fillRect(x - .9, y - .9, 1.8, 1.8); }
  }
  glow(g, 0, top - 8, 40, '255,236,150', .6);
  g.fillStyle = '#FFF1A6'; star5(g, 0, top - 8, 17, 7.5); g.fill(); g.strokeStyle = 'rgba(255,255,235,.9)'; g.lineWidth = 1.5; g.stroke();
  return { tiers };
}

export function drawScallopSnow(g, meta, F) {
  for (const T of meta.tiers) {
    const n = T.n, R = T.hw / n;
    for (let k = 0; k < n; k++) {
      const jr = mulberry((k * 17 + T.yB * 5) | 0)(), xm = -T.hw + (k + .5) / n * 2 * T.hw + (jr - .5) * R * .4, need = .1 + (1 - Math.abs(xm) / T.hw) * .5 + jr * .2; if (F < need) continue; const f = Math.min(1, (F - need) / .4);
      snowDab(g, xm, T.yB - R * .35, R * (.9 + .6 * f) * (.8 + .4 * jr), 3.5 + 4 * f);
    }
  }
}

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {
  NEW_TREES = {
    brush: [drawBrushArt, drawBrushSnow],
    fir: [drawFirArt, drawFirSnow],
    scallop: [drawScallopArt, drawScallopSnow],
  };
}
