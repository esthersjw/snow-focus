// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// snowman/snowman.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from '../core/runtime';
import { blobPath, bounce, clamp, mulberry } from '../core/util';
import { grainC } from '../core/canvas';
import { strokes } from '../rest/restModes';
import { shade } from '../tree/legacyTree';
import { makeWriter, wrRebuild } from '../rest/writing';

// =====================================================================
//  绘制：雪人
// =====================================================================
export function snowBall(g, x, y, r) {
  const gr = g.createRadialGradient(x - r * .38, y - r * .42, r * .05, x - r * .1, y - r * .1, r * 1.15);
  gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(.5, '#F7FAFE'); gr.addColorStop(.82, '#DFE8F4'); gr.addColorStop(1, '#C4D3E7');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = 'rgba(110,140,185,.3)'; g.lineWidth = 1; g.stroke();
}

export function contactShadow(g, x, y, r, clipX, clipY, clipR) {   // 上面的球压在下面的球上留下的影子
  g.save(); g.beginPath(); g.arc(clipX, clipY, clipR, 0, 7); g.clip();
  const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, 'rgba(90,120,170,.32)'); gr.addColorStop(1, 'rgba(90,120,170,0)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * .32, 0, 0, 7); g.fill(); g.restore();
}

export function drawSnowman(g, cfg, x, baseY, sc, fill, anim, now) {
  const r = ({ 1: [42], 2: [40, 27], 3: [38, 28, 20] }[cfg.balls] || [40, 27]).map(v => v * sc);
  const drop = (key, h) => { const t0 = anim && anim[key]; if (t0 == null) return 0; const p = clamp((now - t0) / .65, 0, 1); return -(1 - bounce(p)) * h; };
  const bd = drop('balls', 70 * sc), cs = [baseY - r[0] * .9];
  for (let i = 1; i < r.length; i++) cs.push(cs[i - 1] - r[i - 1] * .78 - r[i] * .8 + bd * (i / r.length));
  // 脚下的雪堆（被拎起来的时候没有）
  if (!cfg.lifted) { g.fillStyle = 'rgba(60,80,120,.14)'; g.beginPath(); g.ellipse(x, baseY + 1, r[0] * 1.05, r[0] * .16, 0, 0, 7); g.fill(); }
  for (let i = 0; i < r.length; i++) {
    snowBall(g, x, cs[i], r[i]);
    if (i + 1 < r.length) contactShadow(g, x, cs[i] - r[i] * .78, r[i + 1] * .95, x, cs[i], r[i]);
  }
  const hi = r.length - 1, hx = x, hy = cs[hi], hr = r[hi];
  const bi = r.length > 1 ? hi - 1 : 0, bx = x, by = cs[bi], br = r[bi];
  const neckY = r.length > 1 ? hy + hr * .82 : hy + hr * .5;
  const A = cfg.acc || {};
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (A.arms) { const o = drop('arms', 30 * sc); g.strokeStyle = '#6B4A34'; g.lineWidth = 3 * sc + .5; const ay = (r.length > 1 ? by - br * .3 : hy) + o;
    for (const s of [-1, 1]) { const up = s > 0 ? .95 : .55;
      g.beginPath(); g.moveTo(bx + s * br * .85, ay); g.quadraticCurveTo(bx + s * br * 1.3, ay - br * .3 * up, bx + s * br * 1.75, ay - br * .75 * up); g.stroke();
      g.lineWidth = 2.2 * sc + .4; g.beginPath(); g.moveTo(bx + s * br * 1.45, ay - br * .45 * up); g.lineTo(bx + s * br * 1.72, ay - br * .38 * up + 2); g.stroke();
      g.beginPath(); g.moveTo(bx + s * br * 1.62, ay - br * .62 * up); g.lineTo(bx + s * br * 1.66, ay - br * .95 * up); g.stroke(); g.lineWidth = 3 * sc + .5; } }
  if (A.buttons) { const o = drop('buttons', 30 * sc), list = r.length > 1 ? [by - br * .38, by - br * .02, by + br * .36] : [hy + hr * .42, hy + hr * .68];
    for (const yy of list) { g.fillStyle = '#2E2C33'; g.beginPath(); g.arc(bx, yy + o, br * .075 + .6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(bx - br * .025, yy + o - br * .025, br * .022 + .3, 0, 7); g.fill(); } }
  const scarf = (col, key) => { const o = drop(key, 40 * sc), y = neckY + o, w = hr * 1.0, th = hr * .3;
    g.fillStyle = shade(col, -.12); g.beginPath(); g.moveTo(hx + hr * .32, y); g.quadraticCurveTo(hx + hr * .62, y + hr * .6, hx + hr * .55, y + hr * 1.15); g.lineTo(hx + hr * .2, y + hr * 1.12); g.quadraticCurveTo(hx + hr * .25, y + hr * .55, hx + hr * .05, y + th * .3); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; for (const f of [.55, .75]) { g.beginPath(); g.moveTo(hx + hr * (.22 + f * .05), y + hr * f + 2); g.lineTo(hx + hr * (.5 + f * .07), y + hr * f + 4); g.stroke(); }
    g.strokeStyle = shade(col, -.12); g.lineWidth = 1.3; for (let k = 0; k < 5; k++) { const fx = hx + hr * (.22 + k * .08); g.beginPath(); g.moveTo(fx, y + hr * 1.12); g.lineTo(fx - .5, y + hr * 1.3); g.stroke(); }
    g.fillStyle = col; g.beginPath(); g.moveTo(hx - w, y - th * .55); g.quadraticCurveTo(hx, y + th * .35, hx + w, y - th * .55); g.lineTo(hx + w * .98, y + th * .4); g.quadraticCurveTo(hx, y + th * 1.35, hx - w * .98, y + th * .4); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(hx - w * .9, y - th * .05); g.quadraticCurveTo(hx, y + th * .85, hx + w * .9, y - th * .05); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1; for (let k = -4; k <= 4; k++) { const xx = hx + k * w / 5; g.beginPath(); g.moveTo(xx, y - th * .4 + Math.abs(k) * .5); g.lineTo(xx, y + th * .6 - Math.abs(k) * .8); g.stroke(); } };
  if (A.scarf) scarf('#3F8A57', 'scarf');
  if (A.muffler) scarf('#D04A3C', 'muffler');
  if (A.bow) { const o = drop('bow', 40 * sc), s = hr * .3, yy = neckY + o + (A.scarf || A.muffler ? hr * .3 : 0);
    g.fillStyle = '#D04A3C'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(hx, yy); g.quadraticCurveTo(hx + d * s * 1.2, yy - s * 1.1, hx + d * s * 1.5, yy - s * .55); g.quadraticCurveTo(hx + d * s * 1.65, yy, hx + d * s * 1.5, yy + s * .55); g.quadraticCurveTo(hx + d * s * 1.2, yy + s * 1.1, hx, yy); g.fill(); }
    g.fillStyle = '#B03A2E'; g.beginPath(); g.ellipse(hx, yy, s * .38, s * .45, 0, 0, 7); g.fill(); }
  // 脸
  const ex = hr * .3, ey = hy - hr * .14;
  if (cfg.face === 'sleepy') { g.strokeStyle = '#2E2C33'; g.lineWidth = 1.8; for (const s of [-1, 1]) { g.beginPath(); g.arc(hx + s * ex, ey - 1, hr * .1, .25, Math.PI - .25); g.stroke(); } }
  else for (const s of [-1, 1]) { g.fillStyle = '#2E2C33'; g.beginPath(); g.ellipse(hx + s * ex, ey, hr * .075 + .5, hr * .095 + .6, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(hx + s * ex - hr * .025, ey - hr * .035, hr * .025 + .3, 0, 7); g.fill(); }
  for (const s of [-1, 1]) { const cx = hx + s * hr * .55, cy = hy + hr * .16, ck = g.createRadialGradient(cx, cy, 0, cx, cy, hr * .17); ck.addColorStop(0, 'rgba(255,135,145,.5)'); ck.addColorStop(1, 'rgba(255,135,145,0)'); g.fillStyle = ck; g.beginPath(); g.arc(cx, cy, hr * .17, 0, 7); g.fill(); }
  const my = hy + hr * .36;
  if (cfg.face === 'smile') { g.strokeStyle = '#2E2C33'; g.lineWidth = hr * .055 + .4; g.beginPath(); g.arc(hx, my - hr * .22, hr * .28, .4, Math.PI - .4); g.stroke(); }
  else if (cfg.face === 'o') { g.fillStyle = '#3A2A2E'; g.beginPath(); g.ellipse(hx, my, hr * .09, hr * .12, 0, 0, 7); g.fill(); g.fillStyle = '#E87C7C'; g.beginPath(); g.ellipse(hx, my + hr * .04, hr * .05, hr * .05, 0, 0, 7); g.fill(); }
  else if (cfg.face === 'sleepy') { g.strokeStyle = '#2E2C33'; g.lineWidth = 1.6; g.beginPath(); g.arc(hx, my - hr * .05, hr * .08, .3, Math.PI - .3); g.stroke(); }
  else { g.fillStyle = '#2E2C33'; for (let k = -2; k <= 2; k++) { const a = Math.PI / 2 + k * .3; g.beginPath(); g.arc(hx + Math.cos(a) * hr * .3, my - hr * .26 + Math.sin(a) * hr * .3, hr * .04 + .5, 0, 7); g.fill(); } }
  if (A.glasses) { const o = drop('glasses', 40 * sc), gr = hr * .2; g.strokeStyle = '#33323C'; g.lineWidth = 1.7;
    for (const s of [-1, 1]) { g.beginPath(); g.arc(hx + s * ex, ey + o, gr, 0, 7); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.2; g.beginPath(); g.arc(hx + s * ex, ey + o, gr * .65, 3.6, 4.3); g.stroke(); g.strokeStyle = '#33323C'; g.lineWidth = 1.7; }
    g.beginPath(); g.moveTo(hx - ex + gr, ey + o); g.quadraticCurveTo(hx, ey - gr * .5 + o, hx + ex - gr, ey + o); g.stroke(); }
  if (A.carrot) { const o = drop('carrot', 40 * sc), nx = hx + hr * .02, ny = hy + hr * .06 + o, L = hr * .78;
    const cg = g.createLinearGradient(nx, ny - hr * .1, nx, ny + hr * .1); cg.addColorStop(0, '#FBB15A'); cg.addColorStop(1, '#E26A26');
    g.fillStyle = cg; g.beginPath(); g.moveTo(nx, ny - hr * .1); g.quadraticCurveTo(nx + L * .6, ny - hr * .05, nx + L, ny + hr * .07); g.quadraticCurveTo(nx + L * .55, ny + hr * .1, nx, ny + hr * .1); g.quadraticCurveTo(nx - hr * .04, ny, nx, ny - hr * .1); g.fill();
    g.strokeStyle = 'rgba(160,70,20,.45)'; g.lineWidth = 1; for (const f of [.3, .55]) { g.beginPath(); g.moveTo(nx + L * f, ny - hr * .06 + f * 4); g.lineTo(nx + L * f + 2, ny + hr * .05); g.stroke(); } }
  let capY = hy - hr, capW = hr * .62;
  if (A.earmuff) { const o = drop('earmuff', 40 * sc); g.strokeStyle = '#3F8A57'; g.lineWidth = hr * .12 + 1; g.beginPath(); g.arc(hx, hy + o, hr * 1.0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    for (const s of [-1, 1]) { g.fillStyle = '#F2F4F8'; blobPath(g, hx + s * hr * .95, hy + hr * .02 + o, hr * .3, mulberry(s > 0 ? 3 : 4), 10, .12); g.fill(); g.fillStyle = '#E58A9A'; g.beginPath(); g.arc(hx + s * hr * .95, hy + hr * .02 + o, hr * .18, 0, 7); g.fill(); } }
  if (A.bucket) { const o = drop('bucket', 70 * sc); g.save(); g.translate(hx + hr * .06, hy - hr * .72 + o); g.rotate(-.14);
    const bw = hr * .66, tw2 = hr * .5, h2 = hr * .9;
    g.fillStyle = '#C8402F'; g.beginPath(); g.moveTo(-bw, 0); g.lineTo(-tw2, -h2); g.lineTo(tw2, -h2); g.lineTo(bw, 0); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(-bw * .75, 0); g.lineTo(-tw2 * .72, -h2); g.lineTo(-tw2 * .45, -h2); g.lineTo(-bw * .5, 0); g.closePath(); g.fill();
    g.fillStyle = '#E0594A'; g.beginPath(); g.ellipse(0, -h2, tw2, hr * .1, 0, 0, 7); g.fill();
    g.fillStyle = '#A83426'; g.beginPath(); g.ellipse(0, 0, bw * 1.04, hr * .12, 0, 0, 7); g.fill();
    g.restore(); capY = hy - hr * .72 - hr * .9 + o - hr * .05; capW = hr * .5;
  } else if (A.beanie) { const o = drop('beanie', 70 * sc), b0 = hy - hr * .5 + o;
    g.fillStyle = '#3F8A57'; g.beginPath(); g.moveTo(hx - hr * .86, b0); g.bezierCurveTo(hx - hr * .9, b0 - hr * 1.25, hx + hr * .9, b0 - hr * 1.25, hx + hr * .86, b0); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(20,60,35,.35)'; g.lineWidth = 1.4; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(hx + k * hr * .22, b0 - 2); g.quadraticCurveTo(hx + k * hr * .2, b0 - hr * .6, hx + k * hr * .12, b0 - hr * .9 + Math.abs(k) * hr * .08); g.stroke(); }
    g.fillStyle = '#2F7347'; g.beginPath(); if (g.roundRect) g.roundRect(hx - hr * .95, b0 - hr * .22, hr * 1.9, hr * .38, hr * .18); else g.rect(hx - hr * .95, b0 - hr * .22, hr * 1.9, hr * .38); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.5; for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(hx + k * hr * .14, b0 - hr * .18); g.lineTo(hx + k * hr * .14, b0 + hr * .13); g.stroke(); }
    g.fillStyle = '#F4F6FA'; blobPath(g, hx, b0 - hr * 1.0, hr * .24, mulberry(9), 11, .14); g.fill();
    capY = b0 - hr * 1.18; capW = hr * .26; }
  if (fill > .03) { const tw3 = capW * (.6 + .4 * fill), th3 = 1.5 + 6 * fill * sc;
    g.fillStyle = '#FBFDFF'; g.beginPath(); g.moveTo(hx - tw3, capY + 2); g.bezierCurveTo(hx - tw3 * .7, capY - th3, hx + tw3 * .7, capY - th3, hx + tw3, capY + 2); g.closePath(); g.fill(); g.strokeStyle = 'rgba(110,140,185,.4)'; g.lineWidth = 1; g.stroke(); }
  const topY = Math.min(capY - 8, hy - hr - 4);
  return { x: x - r[0] * 1.4, y: topY, w: r[0] * 2.8, h: baseY - topY };
}
 export const smBoxes = [];

// 俯视的一整片雪地：柔和起伏的蓝灰阴影 + 细小闪光 + 纸纹
export function makeSnowField(w, h, seed, scale) {
  const c = document.createElement('canvas'); c.width = Math.round(w * scale); c.height = Math.round(h * scale);
  const g = c.getContext('2d'); g.scale(scale, scale); const r = mulberry(seed);
  const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#FBFCFF'); bg.addColorStop(1, '#EEF3FA'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) {   // 雪面高低起伏的影子
    const x = r() * w, y = r() * h, rr = 60 + r() * 240, gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, `rgba(165,190,226,${.07 + r() * .09})`); gr.addColorStop(1, 'rgba(165,190,226,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rr * 1.4, rr * .8, r() * 3, 0, 7); g.fill();
  }
  for (let i = 0; i < 30; i++) {   // 受光的地方更亮
    const x = r() * w, y = r() * h, rr = 40 + r() * 160, gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
  }
  const n = Math.round(w * h / 900);
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, z = r(); g.fillStyle = z > .7 ? 'rgba(255,255,255,.95)' : 'rgba(150,175,215,.35)'; g.fillRect(x, y, z > .95 ? 1.6 : 1, z > .95 ? 1.6 : 1); }
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = g.createPattern(grainC, 'repeat'); g.fillRect(0, 0, w, h);
  return c;
}

export let fieldTex = null, fieldKey = '';

export function ensureField() { const key = RT.W + 'x' + RT.H + '@' + RT.PXS.toFixed(2); if (key !== fieldKey) { fieldKey = key; fieldTex = makeSnowField(RT.W, RT.H, 23, RT.PXS); RT.fw = makeWriter(RT.W, RT.H, Math.min(RT.PXS, 1.5)); wrRebuild(RT.fw, strokes); } }

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {
  RT.smBox = null;
}
