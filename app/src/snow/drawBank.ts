// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// snow/drawBank.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from '../core/runtime';
import { DOCK_R } from './surface';

// =====================================================================
//  绘制：积雪（底边严格贴着窗口 / Dock 的轮廓）
// =====================================================================
export function drawBank(g, s) {
  const n = s.n, hs = new Float32Array(n), hm = new Float32Array(n);
  for (let i = 0; i < n; i++) hs[i] = s.vis[i] ? s.H(i) : 0;
  for (let i = 0; i < n; i++) { const a = hs[Math.max(0, i - 1)], b = hs[i], c = hs[Math.min(n - 1, i + 1)]; hm[i] = b < .3 ? 0 : (a + 2 * b + c) / 4; }
  let i = 0;
  while (i < n) {
    while (i < n && hm[i] < .35) i++;
    if (i >= n) break;
    let j = i; while (j < n && hm[j] >= .35) j++;
    let maxh = 0; for (let k = i; k < j; k++) maxh = Math.max(maxh, hm[k]);
    const X0 = k => s.px(k), X = X0, bot = k => s.y + s.base[k] + .6, top = k => s.y + s.base[k] - hm[k];
    // 雪压在窗口上的一点点接触阴影（落在窗口里面，跟着圆角）
    if (s.kind === 'win' || s.kind === 'dock') {
      const R = s.kind === 'dock' ? DOCK_R : RT.WIN_R;
      g.save(); g.beginPath(); if (g.roundRect) g.roundRect(s.x, s.y, s.w, R + 6, [R, R, 0, 0]); else g.rect(s.x, s.y, s.w, R + 6); g.clip();
      const sg = g.createLinearGradient(0, s.y, 0, s.y + 4); sg.addColorStop(0, 'rgba(60,90,140,.16)'); sg.addColorStop(1, 'rgba(60,90,140,0)');
      g.fillStyle = sg; g.beginPath(); g.moveTo(X0(i), bot(i)); for (let k = i; k < j; k++) g.lineTo(X0(k), bot(k)); for (let k = j - 1; k >= i; k--) g.lineTo(X0(k), bot(k) + 4); g.closePath(); g.fill(); g.restore();
    }
    const trace = () => { g.lineTo(X(i), top(i)); for (let k = i; k < j - 1; k++) g.quadraticCurveTo(X(k), top(k), (X(k) + X(k + 1)) / 2, (top(k) + top(k + 1)) / 2); g.lineTo(X(j - 1), top(j - 1)); };
    g.beginPath(); g.moveTo(X0(i), bot(i)); trace();
    for (let k = j - 1; k >= i; k--) g.lineTo(X0(k), bot(k));
    g.closePath();
    const gr = g.createLinearGradient(0, s.y - maxh, 0, s.y + 1);
    gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(.55, '#F8FAFE'); gr.addColorStop(1, '#E3EBF6');
    g.fillStyle = gr; g.fill();
    g.beginPath(); g.moveTo(X(i), top(i)); trace(); g.strokeStyle = 'rgba(112,142,188,.38)'; g.lineWidth = .9; g.stroke();
    for (let k = i; k < j; k += 2) { const z = s.nz[k]; if (z > .86 && hm[k] > 2.5) { g.fillStyle = z > .95 ? 'rgba(255,255,255,.95)' : 'rgba(170,195,230,.6)'; g.fillRect(X(k), top(k) + hm[k] * (.25 + (z - .86) * 4), 1.1, 1.1); } }
    i = j;
  }
}
