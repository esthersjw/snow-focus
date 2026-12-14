// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// core/state.ts —— 由旧版单文件脚本拆出来的模块
import { NATIVE, store } from './util';
import { RESTS, TREES, TYPES } from '../snow/types';

// 这些在 init() 里才算出值
export let G;

// ---------- 状态 ----------
export const PRESETS = { std: [25, 5, 15], long: [50, 10, 20], fast: [1, .5, .75], custom: null };

export const saveSettings = () => store.set('settings2', G.set);

export const saveDay = () => store.set('day', { date: new Date().toDateString(), rounds: G.rounds });

export const mins = () => (G.set.preset === 'custom' ? G.set.custom : PRESETS[G.set.preset]) || PRESETS.std;

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {     // custom 用 G.set.custom
  G = {
    phase: 'idle', elapsed: 0, dur: 0, fullT: 0, restKind: null, fieldA: 0, fieldTarget: 0, brush: 16, cardMsg: '', card: false, cardStyle: 0, timeUpShown: false, isLong: false, trying: null, rounds: 0, panel: false, gallery: false, dockNote: '',
    set: Object.assign({ author: '', snowType: 'powder', rest: 'random', tree: 'brush', preset: NATIVE ? 'std' : 'fast', autoNext: true, mouse: true, onTop: true, snd: { snow: 35, fire: 0, wind: 0, music: 0 }, track: 'wintery', sndRest: false, treeX: .92, treeY: null, treeS: 1, custom: [25, 5, 15] }, store.get('settings2', {})),
  };

  if (!G.set.v4) { Object.assign(G.set, { tree: 'brush', treeX: .92, treeY: null, treeS: 1, v4: 1 }); store.set('snowmen2', []); store.set('settings2', G.set); }   // 0.6.1：树回到右下角边上，旧雪人不再默认出现
  if (!G.set.v3) { if (G.set.tree === 'fir') G.set.tree = 'brush'; G.set.autoNext = true; G.set.v3 = 1; store.set('settings2', G.set); }
     // 默认：蝴蝶结树、休息完自动开始下一个
  if (!TREES[G.set.tree] && G.set.tree !== 'none') G.set.tree = 'brush';

  if (!TYPES[G.set.snowType] || G.set.snowType === 'star') G.set.snowType = 'powder';

  if (!G.set.snd || typeof G.set.snd !== 'object') G.set.snd = { snow: 35, fire: 0, wind: 0, music: 0 };

  if (!TYPES[G.set.snowType]) G.set.snowType = 'powder';

  if (!RESTS[G.set.rest] && G.set.rest !== 'random') G.set.rest = 'random';

  (() => { const d = store.get('day', null), today = new Date().toDateString(); G.rounds = d && d.date === today ? d.rounds : 0; })();
}
