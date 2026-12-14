// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// core/timer.ts —— 由旧版单文件脚本拆出来的模块
import { wishOnRound } from '../ui/wish';
import { RT } from './runtime';
import { $ } from './util';
import { RESTS, TYPES } from '../snow/types';
import { G, mins, saveDay } from './state';
import { allSurfaces, eachSm, tree } from '../snow/surface';
import { shake } from '../snow/windows';
import { startSnowman, strokes } from '../rest/restModes';
import { awardGift, treeCache } from '../gifts/gifts';
import { ensureField } from '../snowman/snowman';
import { mins0, showCard } from '../postcard/postcard';
import { emit } from '../ui/emit';
import { chime, toast } from '../ui/toast';
import { updateCards } from '../ui/panel';

// ---------- 番茄钟 ----------
export function start() {
  if (G.phase === 'paused') { G.phase = 'focus'; emit(); return; }
  if (G.phase !== 'idle') return;
  resetSnow(); G.trying = null; G.phase = 'focus'; G.elapsed = 0; G.dur = mins()[0] * 60;
  $('demoHint').classList.add('hidden');
  toast('开始下' + TYPES[G.set.snowType].name + ' · ' + (G.dur >= 60 ? Math.round(G.dur / 60) + ' 分钟' : Math.round(G.dur) + ' 秒'));
  emit();
}

export function pause() { if (G.phase === 'focus') { G.phase = 'paused'; emit(); } }

export function stop() { if (G.phase === 'rest') cleanupRest(); G.phase = 'idle'; G.trying = null; for (const s of allSurfaces()) shake(s); resetSnow(); emit(); RT.dirty = true; }

export function skip() { if (G.phase === 'focus' || G.phase === 'paused') finishFocus(); else if (G.phase === 'full') beginRest(); else if (G.phase === 'rest') endRest(); }

export function finishFocus() {
  G.lastFocus = G.trying ? mins0() : Math.max(1, Math.round(G.dur / 60));
  if (!G.trying) { G.rounds++; saveDay(); treeCache.key = ''; awardGift(); wishOnRound(G.rounds, (G.set.snd || {}).fire || 0); }
  for (const s of allSurfaces()) s.prog = 1; tree.fill = 1; eachSm(o => o.fill = 1);
  G.phase = 'full'; G.fullT = 0;
  chime(); toast(G.trying ? '雪积满啦（试玩）' : G.rounds % 4 === 0 ? '雪积满啦！第 ' + G.rounds + ' 轮完成，长休息一下' : '雪积满啦，休息一下');
  emit();
}

export function beginRest() {
  const [, sh, lg] = mins(); G.isLong = !G.trying && G.rounds > 0 && G.rounds % 4 === 0;
  G.dur = G.trying ? 60 : (G.isLong ? lg : sh) * 60; G.elapsed = 0; G.phase = 'rest';
  let k = G.trying && RESTS[G.trying] ? G.trying : G.set.rest; if (!RESTS[k]) k = Object.keys(RESTS)[Math.floor(Math.random() * 3)];
  G.restKind = k;
  if (k === 'snowman') startSnowman();
  if (k === 'write') { G.fieldTarget = 1; strokes.length = 0; G.cardMsg = ''; G.cardStickers = []; G.timeUpShown = false; ensureField(); RT.fw.reset(); }
  emit(); updateCards();
}

export function endRest() { const was = G.trying; cleanupRest(); G.phase = 'idle'; G.trying = null; resetSnow(); emit(); if (G.set.autoNext && !was) start(); }

export function cleanupRest() { G.fieldTarget = 0; G.restKind = null; RT.drawing = null; RT.dragging = null; showCard(false); updateCards(); }

export function resetSnow() { for (const s of allSurfaces()) s.reset(); tree.fill = 0; tree.mul = 1; treeCache.key = ''; eachSm(o => o.fill = 0); RT.dirty = true; }

export function instantFill(p) {
  for (const s of allSurfaces()) { s.prog = p; for (let it = 0; it < 90; it++) { s.grow(.05); s.settle(); } }
  tree.fill = p; eachSm(o => o.fill = p); treeCache.key = ''; RT.dirty = true;
}

export function tryMode(kind) {
  if (kind === 'gift') { awardGift(); emit(); return; }
  if (G.phase === 'rest') cleanupRest();
  G.phase = 'idle'; resetSnow(); $('demoHint').classList.add('hidden');
  if (kind === 'nearfull') { G.trying = 'nearfull'; G.phase = 'focus'; G.dur = 40; G.elapsed = 28; instantFill(.7); toast('快进中：再下 12 秒就积满'); emit(); return; }
  G.trying = kind; instantFill(1); G.phase = 'full'; G.fullT = 2.2; emit();
}
