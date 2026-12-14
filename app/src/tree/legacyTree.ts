// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// tree/legacyTree.ts —— 由旧版单文件脚本拆出来的模块
import { clamp, mulberry } from '../core/util';

// 这些在 init() 里才算出值
export let DOTS;

// =====================================================================
//  绘制：圣诞树
// =====================================================================
export const TSTYLE = {
  classic: { N: 4, H: 296, base: 236, trunk: 34, lt: '#8CC063', mid: '#4F9250', dk: '#2C6440', snow: .35, lights: true, star: true },
  cute:    { N: 3, H: 250, base: 238, trunk: 36, lt: '#A6D873', mid: '#62AE5A', dk: '#3B8647', snow: .3,  lights: true, star: true, face: true },
  frost:   { N: 5, H: 300, base: 210, trunk: 30, lt: '#D2DDE7', mid: '#9FB3C7', dk: '#748AA3', snow: .6,  lights: false, star: false },
};

export function tiersOf(st) {
  const out = [], top = -st.H, bot = -st.trunk, span = bot - top;
  for (let k = 0; k < st.N; k++) {
    const t1 = (k + 1) / st.N, b = top + span * t1;
    const a = k === 0 ? top : top + span * k / st.N - span / st.N * .55;
    const w = st.base / 2 * (.3 + .7 * t1), tw = k === 0 ? 0 : out[k - 1].w * .42;
    out.push({ a, b, w, tw, m: 3 + k + (st.N < 4 ? 1 : 0) });
  }
  return out;
}

export function tierPath(g, t, inf = 0) {
  const { a, b, tw, m } = t, w = t.w + inf;
  g.beginPath();
  if (!tw) { g.moveTo(-3, a + 5 - inf); g.quadraticCurveTo(0, a - 2 - inf, 3, a + 5 - inf); } else { g.moveTo(-tw, a); g.lineTo(tw, a); }
  g.quadraticCurveTo(w * .4 + tw * .5, a + (b - a) * .6, w, b - 4);
  const seg = 2 * w / m;
  for (let i = 0; i < m; i++) { const x0 = w - i * seg, x1 = x0 - seg; g.quadraticCurveTo((x0 + x1) / 2, b + 10 + inf, x1, b - 4); }
  g.quadraticCurveTo(-w * .4 - tw * .5, a + (b - a) * .6, tw ? -tw : -3, tw ? a : a + 5 - inf);
  g.closePath();
}

export function snowCap(g, t, S, seed) {
  if (S < .02) return;
  const r = mulberry(seed), ys = t.a + (t.b - t.a) * (.14 + .32 * S);
  const drips = []; for (let q = 0; q < 2 + (t.m >> 1); q++) drips.push([(r() * 2 - 1) * t.w * .75, (3 + r() * 9) * S, 3 + r() * 3]);
  const yAt = x => ys + Math.sin(x * .12 + seed) * 2 * S + drips.reduce((acc, d) => acc + d[1] * Math.exp(-((x - d[0]) ** 2) / (2 * d[2] * d[2])), 0) + Math.abs(x) / t.w * (t.b - t.a) * .06;
  g.save(); tierPath(g, t, 2.2); g.clip();
  const edge = () => { for (let x = -t.w - 6; x <= t.w + 6; x += 2) g.lineTo(x, yAt(x)); };
  g.beginPath(); g.moveTo(-t.w - 6, yAt(-t.w - 6) + 2.5); for (let x = -t.w - 6; x <= t.w + 6; x += 2) g.lineTo(x, yAt(x) + 2.5); g.strokeStyle = 'rgba(10,40,25,.18)'; g.lineWidth = 3; g.stroke();
  g.beginPath(); g.moveTo(-t.w - 6, t.a - 24); g.lineTo(-t.w - 6, yAt(-t.w - 6)); edge(); g.lineTo(t.w + 6, t.a - 24); g.closePath();
  const gr = g.createLinearGradient(-t.w, 0, t.w, 0); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(.6, '#F6F9FD'); gr.addColorStop(1, '#DDE6F2');
  g.fillStyle = gr; g.fill();
  g.beginPath(); g.moveTo(-t.w - 6, yAt(-t.w - 6)); edge(); g.strokeStyle = 'rgba(110,140,185,.35)'; g.lineWidth = 1; g.stroke();
  g.restore();
}

export function glossBall(g, x, y, r, col) {
  const gr = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(.25, col); gr.addColorStop(1, shade(col, -.28));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}

export function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = c => clamp(Math.round(c + (k < 0 ? c * k : (255 - c) * k)), 0, 255); return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; }

export function star(g, x, y, r, lit, col = '#F6C445') {
  if (lit) { const gl = g.createRadialGradient(x, y, 2, x, y, r * 3.4); gl.addColorStop(0, 'rgba(255,225,130,.8)'); gl.addColorStop(1, 'rgba(255,225,130,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 3.4, 0, 7); g.fill(); }
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .5 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath();
  const gr = g.createLinearGradient(x, y - r, x, y + r); gr.addColorStop(0, shade(col, .25)); gr.addColorStop(1, shade(col, -.12));
  g.fillStyle = gr; g.strokeStyle = gr; g.lineJoin = 'round'; g.lineWidth = r * .32; g.stroke(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(x - r * .22, y - r * .3, r * .16, r * .3, -.5, 0, 7); g.fill();
}

export function gift(g, x, w, h, body, ribbon) {
  g.fillStyle = body; g.fillRect(x - w / 2, -h, w, h); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x + w * .12, -h, w * .38, h);
  g.fillStyle = shade(body, .12); g.fillRect(x - w / 2 - 1.5, -h - 4, w + 3, 5);
  g.fillStyle = ribbon; g.fillRect(x - 2, -h - 4, 4, h + 4);
  g.beginPath(); g.ellipse(x - 4.5, -h - 6, 4.5, 3, -.5, 0, 7); g.ellipse(x + 4.5, -h - 6, 4.5, 3, .5, 0, 7); g.fill();
}

export function snowMound(g, w) {
  g.beginPath(); g.moveTo(-w, 0); g.bezierCurveTo(-w * .7, -13, -w * .25, -15, 0, -14); g.bezierCurveTo(w * .3, -15, w * .7, -11, w, 0); g.closePath();
  const gr = g.createLinearGradient(0, -15, 0, 0); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(1, '#DCE5F2'); g.fillStyle = gr; g.fill();
  g.strokeStyle = 'rgba(110,140,185,.35)'; g.lineWidth = 1; g.stroke();
}

export const ORN = ['#D94A3D', '#E8B54A', '#6F95D8', '#D94A3D', '#E8B54A', '#F2F4F8', '#D94A3D', '#6F95D8', '#E8B54A', '#D94A3D', '#F2F4F8', '#E8B54A'];

export function drawFrostTree(g, key, F, rounds) {
  const st = TSTYLE[key], tiers = tiersOf(st), S = st.snow + (1 - st.snow) * F;
  // 树干
  const tw = key === 'cute' ? 13 : 10; const tg = g.createLinearGradient(-tw, 0, tw, 0); tg.addColorStop(0, '#8A5A3C'); tg.addColorStop(1, '#5A3524');
  g.fillStyle = tg; g.beginPath(); if (g.roundRect) g.roundRect(-tw, -st.trunk - 14, tw * 2, st.trunk + 14, 3); else g.rect(-tw, -st.trunk - 14, tw * 2, st.trunk + 14); g.fill();
  for (let k = tiers.length - 1; k >= 0; k--) {
    const t = tiers[k];
    if (k < tiers.length - 1) { g.save(); tierPath(g, tiers[k + 1]); g.clip(); g.translate(0, 7); tierPath(g, t); g.fillStyle = 'rgba(10,40,25,.22)'; g.fill(); g.restore(); }
    const gr = g.createLinearGradient(-t.w, 0, t.w, 0); gr.addColorStop(0, st.lt); gr.addColorStop(.46, st.mid); gr.addColorStop(.56, shade(st.mid, -.12)); gr.addColorStop(1, st.dk);
    tierPath(g, t); g.fillStyle = gr; g.fill();
    // 几道柔和的枝条纹理
    g.save(); tierPath(g, t); g.clip(); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1.6; g.lineCap = 'round';
    for (let q = -2; q <= 2; q++) { const x = q * t.w * .32; g.beginPath(); g.moveTo(x * .6, t.a + (t.b - t.a) * .45); g.quadraticCurveTo(x * .9, t.a + (t.b - t.a) * .75, x * 1.08, t.b - 2); g.stroke(); }
    g.restore();
    snowCap(g, t, S, 7 + k * 13);
  }
  if (st.face) { const t = tiers[1], fy = t.a + (t.b - t.a) * .7;
    g.fillStyle = '#26301F'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 11, fy, 2.6, 3.2, 0, 0, 7); g.fill(); }
    g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 11 - .8, fy - 1.2, .9, 0, 7); g.fill(); }
    g.strokeStyle = '#26301F'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.arc(0, fy + 4, 4.5, .25, Math.PI - .25); g.stroke();
    const ck = g.createRadialGradient(0, 0, 0, 0, 0, 7); ck.addColorStop(0, 'rgba(255,130,140,.55)'); ck.addColorStop(1, 'rgba(255,130,140,0)');
    for (const s of [-1, 1]) { g.save(); g.translate(s * 20, fy + 6); g.fillStyle = ck; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.restore(); } }
  if (st.lights) {
    for (let k = 1; k < tiers.length; k++) { const t = tiers[k], y0 = t.a + (t.b - t.a) * .62, x0 = -t.w * .78, x1 = t.w * .8, y1 = y0 - 8, cy = y0 + 12;
      g.strokeStyle = 'rgba(30,50,35,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(0, cy, x1, y1); g.stroke();
      for (let q = 1; q < 8; q++) { const u = q / 8, x = (1 - u) * (1 - u) * x0 + u * u * x1, y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1;
        const gl = g.createRadialGradient(x, y + 1, .5, x, y + 1, 6); gl.addColorStop(0, 'rgba(255,232,160,.8)'); gl.addColorStop(1, 'rgba(255,232,160,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y + 1, 6, 0, 7); g.fill();
        g.fillStyle = '#FFF4CC'; g.beginPath(); g.arc(x, y + 1.5, 2, 0, 7); g.fill(); } }
  }
  // 装饰球挂在垂枝下面，每完成一轮多一个
  const spots = []; tiers.forEach((t, k) => { if (k === 0) return; const seg = 2 * t.w / t.m; for (let i = 0; i < t.m; i++) spots.push([t.w - (i + .5) * seg, t.b + 1.5]); });
  const order = spots.map((p, i) => [p, (i * 7919) % 101]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
  for (let q = 0; q < Math.min(rounds, 12, order.length); q++) { const [x, y] = order[q]; g.strokeStyle = 'rgba(70,50,40,.5)'; g.lineWidth = .8; g.beginPath(); g.moveTo(x, y - 3); g.lineTo(x, y + 2); g.stroke(); glossBall(g, x, y + 7, 5.5, key === 'frost' ? ['#E8B54A', '#F2F4F8', '#6F95D8'][q % 3] : ORN[q]); }
  if (st.star) star(g, 0, tiers[0].a - 9, key === 'cute' ? 15 : 16, rounds >= 4);
}

export function drawDots(g, F, rounds) {
  g.fillStyle = '#3B3B3F'; g.fillRect(-2.5, -30, 5, 30);
  const show = Math.floor(DOTS.length * (.5 + .5 * F));
  for (let i = 0; i < show; i++) { const [x, y, r] = DOTS[i]; g.fillStyle = 'rgba(70,100,150,.38)'; g.beginPath(); g.arc(x + .6, y + .9, r, 0, 7); g.fill(); }
  for (let i = 0; i < show; i++) { const [x, y, r] = DOTS[i]; g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  for (let q = 0; q < Math.min(rounds, 12); q++) { const p = DOTS[(q * 97 + 40) % 600]; glossBall(g, p[0], p[1], 3.4, ORN[q]); }
  g.save(); g.translate(0, -308); g.strokeStyle = '#D2453A'; g.lineWidth = 2.2; g.lineCap = 'round';
  if (rounds >= 4) { const gl = g.createRadialGradient(0, 0, 1, 0, 0, 22); gl.addColorStop(0, 'rgba(255,150,130,.6)'); gl.addColorStop(1, 'rgba(255,150,130,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.fill(); }
  for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, 0); g.stroke(); }
  g.restore();
}

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {
  DOTS = (() => {
    const r = mulberry(5), pts = [], Ht = 300, base = 150, N = 5;
    const widthAt = y => { const t = (y + Ht) / (Ht - 24); if (t < 0 || t > 1) return 0; const k = Math.min(N - 1, Math.floor(t * N)), local = t * N - k; return base / 2 * (.18 + .82 * (k + 1) / N) * (.55 + .45 * local); };
    while (pts.length < 1300) { const y = -Ht + r() * (Ht - 24), x = (r() * 2 - 1) * base / 2; if (Math.abs(x) <= widthAt(y)) pts.push([x, y, .9 + Math.pow(r(), 2) * 3.4, r()]); }
    pts.sort((p, q) => p[3] - q[3]); return pts;
  })();
}
