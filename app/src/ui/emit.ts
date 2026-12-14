// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// ui/emit.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from '../core/runtime';
import { $, NATIVE, fmt, post } from '../core/util';
import { RESTS, TYPES } from '../snow/types';
import { G, mins, saveSettings } from '../core/state';
import { treeCache } from '../gifts/gifts';
import { fwOpen } from './floatWindows';
import { toggleQuick } from './quickMenu';
import { panelOpened, renderGallery, snowTiles, updatePanel } from './panel';
import { sendHits } from '../input/pointer';

// ---------- 状态输出 ----------
export function stateLabel() {
  const left = G.dur - G.elapsed, tr = G.trying ? '（试玩）' : '';
  switch (G.phase) {
    case 'focus': return { phase: '专注中 · ' + TYPES[G.set.snowType].name + tr, time: fmt(left), title: '❄︎ ' + fmt(left) };
    case 'paused': return { phase: '已暂停', time: fmt(left), title: '❄︎ 暂停' };
    case 'full': return { phase: '雪积满了' + tr, time: '00:00', title: '❄︎ 满了' };
    case 'rest': return { phase: (G.isLong ? '长休息 · ' : '休息 · ') + RESTS[G.restKind] + tr, time: fmt(left), title: '☃︎ ' + fmt(left) };
    default: return { phase: '准备好了吗', time: fmt(mins()[0] * 60), title: '❄︎' };
  }
}

export function emit() {
  const st = stateLabel();
  post({ type: 'state', phase: G.phase, label: st.phase, time: st.time, title: st.title, snowType: G.set.snowType, rest: G.set.rest, tree: G.set.tree, preset: G.set.preset, rounds: G.rounds, autoNext: G.set.autoNext, panel: G.panel });
  updatePanel(st);
  const t = fmt(G.dur - G.elapsed); $('smTime').textContent = '还剩 ' + t; $('restTime').textContent = t;
}

export function setSetting(k, v) { G.set[k] = v; saveSettings(); if (k === 'tree') treeCache.key = ''; RT.dirty = true; emit(); }

export function togglePanel(force) {
  G.panel = force == null ? !G.panel : !!force;
  $('panel').classList.toggle('hidden', !G.panel);
  if (!NATIVE) $('sfItem').classList.toggle('on', G.panel);
  if (G.panel) { fwOpen('panel'); toggleQuick(false); panelOpened(); } else { snowTiles(); $('panel').classList.remove('flipped'); }
  emit(); sendHits(true);
}

export function toggleGallery(force) { G.gallery = force == null ? !G.gallery : !!force; $('gallery').classList.toggle('hidden', !G.gallery); if (G.gallery) { renderGallery(); fwOpen('gallery'); } sendHits(true); }
