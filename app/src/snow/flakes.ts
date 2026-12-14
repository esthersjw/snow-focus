// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// snow/flakes.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from '../core/runtime';
import { clamp, rand } from '../core/util';
import { SPR } from '../core/canvas';
import { TYPES } from './types';
import { G } from '../core/state';
import { COL, bits, flakes, ground, mouse } from './surface';

// ---------- 雪花 ----------
export function spawn(dt, typeKey, starP) {
  const tk0 = typeKey || G.set.snowType, ty0 = TYPES[tk0]; RT.spawnAcc += ty0.rate * (RT.W / 1000) * dt;
  const sp = starP != null ? starP : (ty0.stars || 0);
  while (RT.spawnAcc >= 1 && flakes.length < 900) {
    RT.spawnAccAcc--;
    const tk = sp && Math.random() < sp ? 'star' : tk0, ty = TYPES[tk];
    const sz = rand(ty.size[0], ty.size[1]);
    flakes.push({ x: ty.wind > 50 ? rand(-RT.W * .45, RT.W) : rand(-20, RT.W + 20), y: rand(-30, -6), vx: rand(-6, 6), vy: rand(ty.vy[0], ty.vy[1]) * (.7 + sz / ty.size[1] * .4),
      size: sz, sw: rand(ty.sway[0], ty.sway[1]), ss: rand(.6, 1.6), ph: rand(0, 6.28), t: 0, type: tk, spr: SPR[ty.sprite][(Math.random() * SPR[ty.sprite].length) | 0], bounced: false, a: rand(.8, 1), rot: rand(0, 6.28), vr: rand(-1.2, 1.2) });
  }
}

export function landTest(x, y0, y1) {
  for (let i = 0; i < RT.winOrder.length; i++) { const s = RT.winOrder[i].s, t = s.topAt(x); if (t != null && y0 <= t && y1 >= t) return [t, s]; }
  if (RT.dockS) { const t = RT.dockS.topAt(x); if (t != null && y0 <= t && y1 >= t) return [t, RT.dockS]; }
  return null;
}

export function updateFlakes(dt) {
  const ty0 = TYPES[G.set.snowType];
  const gust = ty0.gust ? 1 + 1.3 * Math.pow(Math.max(0, Math.sin(RT.T * .37) + .5 * Math.sin(RT.T * .91)), 2) : 1;
  for (let i = flakes.length - 1; i >= 0; i--) {
    const f = flakes[i], ty = TYPES[f.type]; f.t += dt;
    const vx = f.vx + ty.wind * (ty.gust ? gust : 1) + Math.sin(f.t * f.ss + f.ph) * f.sw;
    if (G.set.mouse && mouse.on) { const dx = f.x - mouse.x, dy = f.y - mouse.y, d2 = dx * dx + dy * dy; if (d2 < 4900) { const d = Math.sqrt(d2) || 1, k = (70 - d) / 70 * 240; f.x += dx / d * k * dt; f.y += dy / d * k * dt * .35; } }
    const py = f.y; f.x += vx * dt; f.y += f.vy * dt; if (f.bounced) f.vy += 900 * dt;
    f.vxNow = vx;
    if (f.y > RT.H + 20 || f.x > RT.W + 60 || f.x < -RT.W * .6) { flakes.splice(i, 1); continue; }
    if (f.y > 26) {
      const hit = landTest(f.x, py, f.y);
      if (hit) {
        const [t, s] = hit;
        if (ty.bounce && !f.bounced) { f.bounced = true; f.y = t - 1; f.vy = -f.vy * .25; f.vx = rand(-30, 30); continue; }
        if (f.type === 'star') { if (bits.length < 650) bits.push({ k: 'starland', x: f.x, y: t - 1, r: f.size, rot: f.rot, spr: f.spr, life: 1, dur: rand(3, 6), ph: rand(0, 6.28) }); flakes.splice(i, 1); continue; }
        if (G.phase === 'focus' || G.phase === 'full') {   // 落下来的雪花只补到当前该有的厚度，不会一开始就积很多
          let a = Math.min(f.size * f.size * .22, 6);
          if (s.k.max && s._t != null) { const room = s._t - s._v; a = room > 0 ? Math.min(a, room * .25 + .02) : .02; s._v += a; }
          s.deposit(f.x, a, Math.max(2, f.size * .8));
        }
        if (bits.length < 600) bits.push({ k: 'settle', x: f.x, y: t + 1, r: Math.min(f.size * .7, 4), life: 1, spr: (Math.random() * 8) | 0 });
        flakes.splice(i, 1);
      }
    }
  }
}

export function updateBits(dt) {
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i];
    if (b.k === 'settle') b.life -= dt * 2.4;
    else if (b.k === 'starland') b.life -= dt / b.dur;
    else if (b.k === 'chunk') {
      const py = b.y;
      b.vy = Math.min(b.vy + 980 * dt, 650); b.vx *= 1 - dt * .6; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt;
      if (b.vy > 0) {
        const hit = landTest(b.x, py + b.h / 2, b.y + b.h / 2);
        if (hit) {
          hit[1].deposit(b.x, b.w * b.h * .5 / COL, Math.max(3, b.w * .45));
          for (let k = 0; k < 4 && bits.length < 720; k++) bits.push({ k: 'powder', x: b.x + rand(-b.w / 2, b.w / 2), y: hit[0] - 1, vx: rand(-45, 45), vy: rand(-90, -25), r: rand(.8, 1.7), life: .8, spr: (Math.random() * 8) | 0, t: 0 });
          b.life = 0;
        }
      }
      if (b.y > RT.H + 30) b.life = 0;
    } else if (b.k === 'powder') {
      b.t = (b.t || 0) + dt;
      b.vy = Math.min(b.vy + 520 * dt, 170); b.vx *= 1 - dt * 1.6; b.x += (b.vx + Math.sin(b.t * 5) * 8) * dt; b.y += b.vy * dt; b.life -= dt * .7;
      if (b.vy > 0 && landTest(b.x, b.y - b.vy * dt, b.y)) b.life = Math.min(b.life, .15);
    } else if (b.k === 'drip') {
      if (b.hang > 0) { b.hang -= dt; b.len = Math.min(1, b.len + dt * 1.5); } else { b.vy += 900 * dt; b.y += b.vy * dt; }
      if (b.y > RT.H) b.life = 0;
    }
    if (b.life <= 0) bits.splice(i, 1);
  }
}

export function groundTop(x) { const t = ground.topAt(clamp(x, 0, RT.W)); return t == null ? RT.H : t; }
