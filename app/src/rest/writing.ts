// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// rest/writing.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from '../core/runtime';
import { clamp, mulberry } from '../core/util';
import { G } from '../core/state';
import { strokes } from './restModes';
import { ensureField, fieldTex } from '../snowman/snowman';

// 这些在 init() 里才算出值
export let LIGHT, NZ;

export let BRUSH = null;

export function brushSprite() {   // 指尖按下去的截面：底部圆、壁较陡
  if (BRUSH) return BRUSH;
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = Math.hypot(x + .5 - S / 2, y + .5 - S / 2) / (S / 2); if (u >= 1) continue;
    const v = Math.pow(1 - Math.pow(u, 2.2), .75) * 255, i = (y * S + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return (BRUSH = c);
}

export function makeWriter(w, h, s, u = 1) {   // s：每个单位多少像素；u：笔画放大倍数（贺卡里会放大）
  const pw = Math.max(1, Math.round(w * s)), ph = Math.max(1, Math.round(h * s));
  const mk = () => { const c = document.createElement('canvas'); c.width = pw; c.height = ph; return c; };
  const dC = mk(), oC = mk(), R0 = 8 * u * s;
  const wr = { pw, ph, s, u, dC, oC, dg: dC.getContext('2d', { willReadFrequently: true }), og: oC.getContext('2d'), dirty: null,
    br: Math.max(2, Math.ceil(R0 * .55)), off: Math.max(1, Math.round(R0 * .6)), S: R0 * .55, piles: new Map() };
  wr.reset = () => { const g = wr.dg; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, pw, ph); g.globalCompositeOperation = 'lighten'; wr.og.clearRect(0, 0, pw, ph); wr.dirty = null; wr.piles.clear(); };
  wr.reset();
  return wr;
}

export function wrMark(wr, x0, y0, x1, y1) { const d = wr.dirty; if (!d) wr.dirty = { x0, y0, x1, y1 }; else { d.x0 = Math.min(d.x0, x0); d.y0 = Math.min(d.y0, y0); d.x1 = Math.max(d.x1, x1); d.y1 = Math.max(d.y1, y1); } }

export function wrDab(wr, st, x, y) {
  const s = wr.s, L = st.len / wr.u, R = st.w / 2 * wr.u * s * (1 + .07 * Math.sin(L * .05 + st.ph) + .04 * Math.sin(L * .13 + st.ph * 2));
  const px = x * s, py = y * s; wr.dg.drawImage(brushSprite(), px - R, py - R, 2 * R, 2 * R); wrMark(wr, px - R, py - R, px + R, py + R);
}

export function wrLine(wr, st, ax, ay, bx, by) {
  const len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(len / Math.max(.3, st.w * wr.u * .07)));
  for (let i = 1; i <= n; i++) { const t = i / n; st.len += len / n; wrDab(wr, st, ax + (bx - ax) * t, ay + (by - ay) * t); }
}

export function wrStroke(wr, st, finish) {   // 增量地把一笔按进深度图（中点二次曲线，手写更顺）
  const p = st.pts, n = p.length, mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  if (st._k == null) { st._k = 0; st.len = 0; st._end = false; if (st.ph == null) st.ph = Math.random() * 6.28; wrDab(wr, st, p[0].x, p[0].y); }
  while (st._k <= n - 2) {
    const i = st._k;
    if (i === 0) { const m = mid(p[0], p[1]); wrLine(wr, st, p[0].x, p[0].y, m.x, m.y); }
    else {
      const a = mid(p[i - 1], p[i]), b = mid(p[i], p[i + 1]), c = p[i], L = Math.hypot(c.x - a.x, c.y - a.y) + Math.hypot(b.x - c.x, b.y - c.y), m = Math.max(2, Math.ceil(L / 3));
      let qx = a.x, qy = a.y;
      for (let j = 1; j <= m; j++) { const t = j / m, v = 1 - t, x = v * v * a.x + 2 * v * t * c.x + t * t * b.x, y = v * v * a.y + 2 * v * t * c.y + t * t * b.y; wrLine(wr, st, qx, qy, x, y); qx = x; qy = y; }
    }
    st._k++;
  }
  if (finish && !st._end && n >= 2) { st._end = true; const a = mid(p[n - 2], p[n - 1]); wrLine(wr, st, a.x, a.y, p[n - 1].x, p[n - 1].y); }
  if (finish) st._end = true;
  wrPile(wr, st);
}

// 手指推着雪走，雪会堆在最后一笔落下的地方：笔画越长，堆得越多
export function wrPile(wr, st) {
  const p = st.pts, n = p.length, key = n + (st._end ? 'e' : '');
  if (st._pk === key && wr.piles.has(st)) return; st._pk = key;
  const old = wr.piles.get(st); if (old) wrMark(wr, old.x0, old.y0, old.x1, old.y1);
  wr.piles.delete(st);
  const s = wr.s, R = st.w / 2 * wr.u * s, Lpx = st.len * s; if (n < 2 || Lpx < R * 1.2) return;
  const e = p[n - 1]; let q = p[n - 2];
  for (let i = n - 2; i >= 0; i--) { q = p[i]; if (Math.hypot(e.x - q.x, e.y - q.y) * s > R * 2.2) break; }
  let ux = e.x - q.x, uy = e.y - q.y; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
  const amt = Math.min(1, Lpx / (R * 20)) * .7 + .3, ext = R * 2.4, cx = e.x * s, cy = e.y * s;
  const pl = { cx, cy, ux, uy, R, amt, x0: cx - ext, y0: cy - ext, x1: cx + ext, y1: cy + ext };
  wr.piles.set(st, pl); wrMark(wr, pl.x0, pl.y0, pl.x1, pl.y1);
}

export function wrRebuild(wr, list) { wr.reset(); for (const st of list) { st._k = null; wrStroke(wr, st, st !== RT.drawing); } wrFlush(wr); }

export function wrFlush(wr) {
  const d = wr.dirty; if (!d) return; wr.dirty = null;
  const m = wr.br * 2 + wr.off + 4;
  wrShade(wr, Math.max(0, Math.floor(d.x0) - m), Math.max(0, Math.floor(d.y0) - m), Math.min(wr.pw, Math.ceil(d.x1) + m), Math.min(wr.ph, Math.ceil(d.y1) + m));
}

export function boxH(a, o, w, h, r) { const k = 1 / (2 * r + 1); for (let y = 0; y < h; y++) { const row = y * w; let s = 0; for (let x = 0; x <= r && x < w; x++) s += a[row + x]; for (let x = 0; x < w; x++) { o[row + x] = s * k; const xa = x + r + 1, xr = x - r; if (xa < w) s += a[row + xa]; if (xr >= 0) s -= a[row + xr]; } } }

export function boxV(a, o, w, h, r) { const k = 1 / (2 * r + 1); for (let x = 0; x < w; x++) { let s = 0; for (let y = 0; y <= r && y < h; y++) s += a[y * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = s * k; const ya = y + r + 1, yr = y - r; if (ya < h) s += a[ya * w + x]; if (yr >= 0) s -= a[yr * w + x]; } } }

export function wrShade(wr, ix0, iy0, ix1, iy1) {
  const iw = ix1 - ix0, ih = iy1 - iy0; if (iw <= 0 || ih <= 0) return;
  const m = wr.br * 2 + wr.off + 3;
  const ex0 = Math.max(0, ix0 - m), ey0 = Math.max(0, iy0 - m), ex1 = Math.min(wr.pw, ix1 + m), ey1 = Math.min(wr.ph, iy1 + m), ew = ex1 - ex0, eh = ey1 - ey0, N = ew * eh;
  const src = wr.dg.getImageData(ex0, ey0, ew, eh).data, dn = new Float32Array(N), b = new Float32Array(N), t = new Float32Array(N), h = new Float32Array(N);
  for (let y = 0; y < eh; y++) for (let x = 0; x < ew; x++) {
    const i = y * ew + x, d = src[i * 4] / 255; if (d <= 0) continue;
    const e = 4 * d * (1 - d), nz = NZ[((y + ey0) & 255) * 256 + ((x + ex0) & 255)]; dn[i] = Math.min(1, Math.max(0, d + (nz - .5) * .45 * e));
  }
  const r = Math.max(1, Math.ceil(wr.br / 2)); boxH(dn, t, ew, eh, r); boxV(t, b, ew, eh, r); boxH(b, t, ew, eh, r); boxV(t, b, ew, eh, r);
  for (let y = 0; y < eh; y++) for (let x = 0; x < ew; x++) {   // 槽里压实的雪和两边推起的雪都有点疙疙瘩瘩
    const i = y * ew + x, d = dn[i], q = 1 - d, nz = NZ[((y + ey0) & 255) * 256 + ((x + ex0) & 255)];
    h[i] = -d * (.94 + .12 * nz) + .75 * b[i] * q * q * (.7 + .6 * nz);
  }
  for (const pl of wr.piles.values()) {   // 末端的雪堆（带一点团块感）
    if (pl.x1 < ex0 || pl.x0 > ex1 || pl.y1 < ey0 || pl.y0 > ey1) continue;
    const X0 = Math.max(ex0, Math.floor(pl.x0)), X1 = Math.min(ex1, Math.ceil(pl.x1)), Y0 = Math.max(ey0, Math.floor(pl.y0)), Y1 = Math.min(ey1, Math.ceil(pl.y1));
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
      // 绕着笔画末端的一道月牙形雪沿：和两边推起的雪连在一起，正前方稍厚一点
      const dx = x - pl.cx, dy = y - pl.cy, dist = Math.hypot(dx, dy) || 1, cs = (dx * pl.ux + dy * pl.uy) / dist;
      const wa = Math.min(1, Math.max(0, (cs + .25) / 1.05)), wsm = wa * wa * (3 - 2 * wa); if (wsm <= 0) continue;
      const nz = NZ[(y & 255) * 256 + (x & 255)], r0 = pl.R * (1.12 + .22 * pl.amt * cs), sg = pl.R * (.34 + .1 * pl.amt), t = (dist - r0) / sg;
      if (t * t > 9) continue;
      const i = (y - ey0) * ew + (x - ex0); h[i] += pl.amt * .62 * wsm * Math.exp(-t * t * .5) * (.75 + .5 * nz) * (1 - dn[i]);
    }
  }
  const out = wr.og.createImageData(iw, ih), od = out.data, S = wr.S, [L0, L1, L2] = LIGHT, lh = Math.hypot(L0, L1);
  const sx = Math.round(L0 / lh * wr.off), sy = Math.round(L1 / lh * wr.off);
  for (let y = iy0; y < iy1; y++) {
    const ey = y - ey0, yu = Math.max(0, ey - 1) * ew, ym = ey * ew, yd = Math.min(eh - 1, ey + 1) * ew;
    for (let x = ix0; x < ix1; x++) {
      const ex = x - ex0, xl = Math.max(0, ex - 1), xr = Math.min(ew - 1, ex + 1), i = ym + ex;
      const bb = b[i]; if (bb < .002 && dn[i] <= 0 && h[i] <= 0) continue;
      const gx = ((h[ym + xr] - h[ym + xl]) * 2 + h[yu + xr] - h[yu + xl] + h[yd + xr] - h[yd + xl]) / 8;
      const gy = ((h[yd + ex] - h[yu + ex]) * 2 + h[yd + xl] - h[yu + xl] + h[yd + xr] - h[yu + xr]) / 8;
      const nx = -gx * S, ny = -gy * S, lam = (nx * L0 + ny * L1 + L2) / Math.sqrt(nx * nx + ny * ny + 1), diff = lam - L2, d = dn[i];
      const cx = Math.min(ew - 1, Math.max(0, ex + sx)), cy = Math.min(eh - 1, Math.max(0, ey + sy)), cast = Math.max(0, h[cy * ew + cx] - h[i] - .12);
      const nz = NZ[(y & 255) * 256 + (x & 255)];
      let as = Math.min(.75, Math.max(0, -diff * 1.0 + cast * .3 + d * .16) * (d > 0 ? .9 + .2 * nz : 1));
      let ah = Math.min(.95, Math.max(0, diff * 1.6 + Math.max(0, h[i]) * .5));
      const a = ah + as * (1 - ah); if (a < .004) continue;
      const o = ((y - iy0) * iw + (x - ex0 - (ix0 - ex0))) * 4, sw = as * (1 - ah) / a, hw = ah / a;
      od[o] = 255 * hw + 108 * sw; od[o + 1] = 255 * hw + 134 * sw; od[o + 2] = 255 * hw + 178 * sw; od[o + 3] = a * 255;
    }
  }
  wr.og.putImageData(out, ix0, iy0);
}

export function drawField(c) {
  if (G.fieldA <= 0) return;
  ensureField();
  const a = clamp(G.fieldA, 0, 1), e = a * a * (3 - 2 * a);
  c.save(); c.globalAlpha = e;
  const drop = (1 - e) * 40; c.drawImage(fieldTex, 0, -drop, RT.W, RT.H + drop);   // 像一大片雪轻轻盖下来
  for (const st of strokes) wrStroke(RT.fw, st, st !== RT.drawing); wrFlush(RT.fw);
  c.drawImage(RT.fw.oC, 0, -drop, RT.W, RT.H + drop);
  c.restore();
}

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {
  // ---------------------------------------------------------------------
  //  手指在雪上写字：先把每一笔"按"进一张深度图（重叠处取最深，不会叠出描边），
  //  再按坡度打光——光从左上来：凹槽左上壁背光、右下壁受光，槽底有一点投影，
  //  被挤到两边的雪会微微隆起；边缘用固定噪声弄得有点碎，像真的雪
  // ---------------------------------------------------------------------
  LIGHT = (() => { const x = -.5, y = -.72, z = .85, m = Math.hypot(x, y, z); return [x / m, y / m, z / m]; })();

  NZ = (() => {   // 平滑的"团块"噪声：两层，大的 ~10px、小的 ~4px，没有逐像素的颗粒
    const N = 256, r = mulberry(77), a = new Float32Array(N * N);
    const layer = (cell, wgt) => {
      const M = N / cell, g = new Float32Array(M * M); for (let i = 0; i < M * M; i++) g[i] = r();
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = x / cell, fy = y / cell, x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0, x1 = (x0 + 1) % M, y1 = (y0 + 1) % M;
        const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        a[y * N + x] += wgt * ((g[y0 * M + x0] * (1 - sx) + g[y0 * M + x1] * sx) * (1 - sy) + (g[y1 * M + x0] * (1 - sx) + g[y1 * M + x1] * sx) * sy);
      }
    };
    layer(16, .45); layer(8, .35); layer(4, .2);
    return a;
  })();

  RT.fw = null;
}
