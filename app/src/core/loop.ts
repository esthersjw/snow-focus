// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// core/loop.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from './runtime';
import { clamp, rand } from './util';
import { G } from './state';
import { allSurfaces, bits, eachSm, flakes, mouse, snowmen, tree } from '../snow/surface';
import { crumble, pokeSnow } from '../snow/mousePlay';
import { beginRest, endRest, finishFocus } from './timer';
import { spawn, updateBits, updateFlakes } from '../snow/flakes';
import { strokes } from '../rest/restModes';
import { swayTag, tagBox, tagSway, treeCache } from '../gifts/gifts';
import { render } from '../postcard/postcard';
import { emit } from '../ui/emit';
import { quickTick } from '../ui/quickMenu';
import { tickSound } from '../sound/sound';
import { toast } from '../ui/toast';
import { inBox, sendHits } from '../input/pointer';

// =====================================================================
//  主循环
// =====================================================================
export function updateRest(dt) {
  if (G.restKind === 'melt') {
    const p = G.elapsed / (G.dur * .8);
    for (const s of allSurfaces()) { const rate = (s.k.max || 1) / (G.dur * .8) * dt; for (let i = 0; i < s.n; i++) if (s.hh[i] > 0) s.hh[i] = Math.max(0, s.hh[i] - rate * (.55 + s.nz[i] * .9)); }
    const nm = Math.max(0, 1 - p); if (Math.abs(nm - tree.mul) > .02) { tree.mul = nm; treeCache.key = ''; } eachSm(o => o.fill = Math.min(o.fill, nm));
    if (nm > .05 && Math.random() < dt * 8) {
      const list = allSurfaces().filter(s => s.kind !== 'ground'); if (list.length) { const s = list[(Math.random() * list.length) | 0], k = (Math.random() * s.n) | 0; if (s.vis[k] && s.sup[k] && s.hh[k] > 1) bits.push({ k: 'drip', x: s.px(k), y: s.y + s.base[k] + 3, vy: 0, hang: rand(.4, 1.2), len: 0, life: 1 }); }
    }
  }
}

export let emitT = 0, hitT = 0;

export function loop(now) {
  const dt = Math.min(.05, (now - RT.last) / 1000); RT.last = now; RT.T += dt;
  if (G.phase === 'focus') {
    G.elapsed += dt; const inc = dt / G.dur;
    for (const s of allSurfaces()) { s.prog = Math.min(1, s.prog + inc); s.grow(dt); }
    const tf = Math.min(1, tree.fill + inc); if (Math.round(tf * 40) !== Math.round(tree.fill * 40)) treeCache.key = ''; tree.fill = tf;
    eachSm(o => o.fill = Math.min(1, o.fill + inc));
    if (G.elapsed >= G.dur) finishFocus();
  } else if (G.phase === 'full') { G.fullT += dt; for (const s of allSurfaces()) s.grow(dt); if (G.fullT > 2.8) beginRest(); }
  else if (G.phase === 'rest') {
    if (!G.card) G.elapsed += dt;
    updateRest(dt);
    if (G.elapsed >= G.dur) {
      // 正在写字或做贺卡时不打断，提醒一下，等你点「休息好了」
      if (G.restKind === 'write' && (strokes.length || G.card)) { G.elapsed = G.dur; if (!G.timeUpShown) { G.timeUpShown = true; toast('休息时间到啦，写完点「休息好了」'); } }
      else endRest();
    }
  }
  for (const s of allSurfaces()) { s.settle(); s.wobble(dt); }
  const poked = pokeSnow(dt);
  if (tagBox && mouse.on && G.set.mouse !== undefined && inBox(tagBox, mouse.x, mouse.y)) swayTag();   // 鼠标碰到吊牌，它就晃一晃
  // 窗口突然停下：雪还想往前冲，会从前沿滑掉一些
  for (const e of RT.winOrder) { const s = e.s; if ((s.pdx || s.pdy) && RT.T - s.lastMove > .07) { crumble(s, 0, 0, true); } }
  if (G.welcomeT > 0) { G.welcomeT -= dt; spawn(dt * (G.welcomeT > 1.5 ? .8 : .3), 'flurry', 0); }
  if (G.phase === 'focus') spawn(dt * (.15 + .85 * Math.min(1, G.elapsed / 90) ** 1.4));   // 刚开始只飘几片，一分半钟里慢慢下密
  else if (G.phase === 'rest' && G.restKind === 'write') spawn(dt * .35, 'flurry');   // 写字时飘一点小雪
  updateFlakes(dt); updateBits(dt); tickSound(dt);
  const fa0 = G.fieldA; G.fieldA += clamp(G.fieldTarget - G.fieldA, -dt * 1.6, dt * 2.2);
  if (G.fieldA <= 0 && G.fieldTarget === 0 && strokes.length) { strokes.length = 0; if (RT.fw) RT.fw.reset(); }
  const busy = G.phase !== 'idle' || poked || RT.T < tagSway.until || allSurfaces().some(s => s.jact) || flakes.length || bits.length || fa0 !== G.fieldA || (RT.hov && RT.T - RT.hovT < 1.4) || snowmen.some(o => o.lift || o.fall || o.hop || (RT.T - Math.max(0, ...Object.values(o.anim))) < 1);
  if (busy || RT.dirty) { render(); RT.dirty = false; }
  emitT += dt; if (emitT > .25) { emitT = 0; emit(); }
  hitT += dt; if (hitT > .1) { hitT = 0; sendHits(); quickTick(); }
  requestAnimationFrame(loop);
}

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {  RT.last = performance.now();
  RT.lastHit = '';
}
