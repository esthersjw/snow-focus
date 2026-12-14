// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// core/canvas.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from './runtime';
import { $, NATIVE, blobPath, mulberry } from './util';

// 这些在 init() 里才算出值
export let cv, ctx, layer, lctx, SAFE, grainC;

export const floorY = () => RT.FLOOR == null ? RT.H : RT.FLOOR;

export const mapX = cx => (cx - RT.OX) * RT.KX, mapY = cy => (cy - RT.OY) * RT.KY;

export const mapRect = b => ({ x: mapX(b.left), y: mapY(b.top), w: b.width * RT.KX, h: b.height * RT.KY });

export function makeSprite(kind, seed) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const draw = (fill, dx, dy) => { const rr = mulberry(seed * 7 + 1); g.fillStyle = fill;
    if (kind === 'pellet') { g.beginPath(); g.arc(32 + dx, 32 + dy, 13, 0, 7); g.fill(); }
    else { blobPath(g, 32 + dx, 32 + dy, 14, rr, 9, .13); g.fill(); } };
  draw('rgba(105,135,180,.40)', 1.4, 1.9); draw('#FFFFFF', 0, 0);
  if (kind === 'pellet') { const gr = g.createRadialGradient(27, 26, 2, 32, 32, 14); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(190,208,232,.55)'); g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 13, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(27, 26, 3, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = g.createPattern(grainC, 'repeat'); g.fillRect(0, 0, 64, 64);
  return c;
}

export const SPR = { dot: [], pellet: [], star: [] };

// 小星星：暖黄色、五个角、角是圆润的，外面一圈很淡的光
export function makeStar(seed) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = mulberry(seed);
  const R = 15, ri = R * (.5 + r() * .06), rot = -Math.PI / 2 + (r() - .5) * .3;
  const path = () => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = rot + k * Math.PI / 5, rr = k % 2 ? ri : R; g[k ? 'lineTo' : 'moveTo'](32 + Math.cos(a) * rr, 32 + Math.sin(a) * rr); } g.closePath(); };
  const halo = g.createRadialGradient(32, 32, 2, 32, 32, 30); halo.addColorStop(0, 'rgba(255,226,140,.45)'); halo.addColorStop(1, 'rgba(255,226,140,0)');
  g.fillStyle = halo; g.fillRect(0, 0, 64, 64);
  const hues = [['#FFE58A', '#F4BF45'], ['#FFF0A8', '#F7CB5A'], ['#FFE07A', '#EEB43C']][seed % 3];
  const gr = g.createRadialGradient(29, 28, 1, 32, 32, R); gr.addColorStop(0, hues[0]); gr.addColorStop(1, hues[1]);
  g.lineJoin = 'round'; g.lineWidth = 4.2; g.strokeStyle = hues[1]; path(); g.stroke(); g.fillStyle = gr; g.fill();
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(29, 27, 3.2, 2, -.5, 0, 7); g.fill();
  return c;
}

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {
  // ---------- 画布与坐标 ----------
  // 所有位置都换算到画布自己的坐标里，页面被缩放时雪和窗口也不会错位
  cv = $('snow');
  ctx = cv.getContext('2d');

  layer = document.createElement('canvas');
  lctx = layer.getContext('2d');

  RT.W = 0;
  RT.H = 0;
  RT.DPR = 1;
  RT.FLOOR = null;
  RT.T = 0;
  RT.dirty = true;
  RT.KX = 1;
  RT.KY = 1;
  RT.OX = 0;
  RT.OY = 0;
  RT.PXS = 1;

  // 屏幕上真正能放东西的范围（去掉菜单栏和 Dock），单位是 CSS 像素
  SAFE = { t: NATIVE ? 38 : 26, b: 0, l: 0, r: 0 };

  grainC = document.createElement('canvas');
   grainC.width = grainC.height = 160;

  (() => { const g = grainC.getContext('2d'), id = g.createImageData(160, 160); for (let i = 0; i < id.data.length; i += 4) { const r = Math.random(); if (r < .45) { id.data[i] = 85; id.data[i + 1] = 105; id.data[i + 2] = 145; id.data[i + 3] = Math.random() * 22; } else if (r < .55) { id.data[i] = id.data[i + 1] = id.data[i + 2] = 255; id.data[i + 3] = Math.random() * 60; } } g.putImageData(id, 0, 0); })();

  RT.grainPat = null;

  for (let i = 0; i < 8; i++) { SPR.dot.push(makeSprite('dot', 11 + i)); SPR.pellet.push(makeSprite('pellet', 51 + i)); }

  for (let i = 0; i < 6; i++) SPR.star.push(makeStar(101 + i));
}
