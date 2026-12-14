// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// sound/sound.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from '../core/runtime';
import { $, clamp } from '../core/util';
import { G, saveSettings } from '../core/state';
import { fwOpen } from '../ui/floatWindows';
import { sendHits } from '../input/pointer';

// 这些在 init() 里才算出值
export let chans;

// =====================================================================
//  声音：下雪 / 壁炉 / 窗外的风 / 音乐，每一路可以单独调大小、叠在一起
//  每一路用两个 <audio> 交替播放，交接时交叉淡化，听不出接缝；同一路有几段录音就轮流放
//  专注时慢慢响起来，暂停、休息时慢慢变小（可以选休息时也放）
// =====================================================================
export const SND = {
  snow:  { clips: [['snow_city', 1], ['snow_light', .3]] },
  fire:  { clips: [['fire_stone', 1], ['fire_small', .5]] },
  wind:  { clips: [['wind_window', .9]] },
  music: { tracks: { wintery: [['music_wintery', .8]], winterwind: [['music_winterwind', .8]] } },
};

export const CREDITS = [
  ['下雪', [['Snowfall Ambience, City', 'Kinoton', 'CC0', 'freesound.org/s/719961'], ['Lightly snowing', 'florianreichelt', 'CC0', 'freesound.org/s/453167']]],
  ['壁炉', [['Crackeling Fireplace', 'courter', 'CC0', 'freesound.org/s/447818'], ['Fireplace crackling wood little flame', 'BonnyOrbit', 'CC0', 'freesound.org/s/484338']]],
  ['窗外的风', [['Winter wind whistling through window', 'audible-edge', 'CC0', 'freesound.org/s/69512']]],
  ['音乐', [['Wintery loop', 'Emma_MA', 'CC0 / 公有领域', 'opengameart.org/content/wintery-loop'], ['Winter Wind', 'wipics', 'CC0', 'opengameart.org/content/winter-wind']]],
];

export const SXF = 3;
   // 交接时的交叉淡化（秒）
export class Chan {
  constructor(key) { this.key = key; this.els = []; this.cur = -1; this.i = 0; this.lv = 0; this.xp = 0; this.nextAt = 0; }
  clips() { const d = SND[this.key]; return d.tracks ? d.tracks[G.set.track] || d.tracks.wintery : d.clips; }
  el(k) { if (!this.els[k]) { const a = new Audio(); a.preload = 'auto'; this.els[k] = a; } return this.els[k]; }
  play(k, ci) { const a = this.el(k), [name] = this.clips()[ci]; const src = 'sounds/' + name + '.mp3'; if (!a.src.endsWith(src)) a.src = src; a.currentTime = 0; a.dataset.ci = ci; a.volume = 0; const p = a.play(); if (p && p.catch) p.catch(() => {}); }
  stop() { for (const a of this.els) if (a) { a.pause(); } this.cur = -1; this.xp = 0; }
  restart() { this.stop(); }   // 换曲子时从头来
  tick(dt, want) {
    const user = (G.set.snd[this.key] || 0) / 100, target = want ? user : 0;
    this.lv += clamp(target - this.lv, -dt / 2.5, dt / 3);   // 起来 3 秒，落下 2.5 秒
    if (this.lv <= .002 && target === 0) { if (this.cur >= 0) this.stop(); this.lv = 0; return; }
    const cl = this.clips();
    if (this.cur < 0) { this.i = this.i % cl.length; this.cur = 0; this.play(0, this.i); this.xp = 0; }
    const a = this.el(this.cur), b = this.els[1 - this.cur];
    if (!this.xp && a.duration && a.currentTime > a.duration - SXF - .1) {   // 快放完了：另一个从下一段开头接上
      this.i = (this.i + 1) % cl.length; this.play(1 - this.cur, this.i); this.xp = .0001;
    }
    if (this.xp) { this.xp = Math.min(1, this.xp + dt / SXF); if (this.xp >= 1) { a.pause(); this.cur = 1 - this.cur; this.xp = 0; } }
    const g = ci => (cl[ci] || cl[0])[1], va = this.lv * g(+a.dataset.ci || 0) * Math.sqrt(1 - this.xp);
    a.volume = clamp(va, 0, 1);
    if (b && this.xp) b.volume = clamp(this.lv * g(+b.dataset.ci || 0) * Math.sqrt(this.xp), 0, 1);
  }
}

export let sndPreview = 0;

export function tickSound(dt) {
  const want = G.phase === 'focus' || (G.set.sndRest && (G.phase === 'rest' || G.phase === 'full')) || RT.T < sndPreview;
  for (const c of chans) c.tick(dt, want);
}

export function renderSnd() {
  for (const k of document.querySelectorAll('[data-knob]')) {
    const v = G.set.snd[k.dataset.knob] || 0;
    k.classList.toggle('on', v > 0); k.querySelector('.ring').style.setProperty('--v', v); k.querySelector('em').textContent = v ? v + '%' : '关';
  }
  for (const b of document.querySelectorAll('[data-track]')) b.classList.toggle('on', b.dataset.track === G.set.track);
  $('trackSeg').classList.toggle('off', !(G.set.snd.music > 0));
}

function setVol(key, v) {
  G.set.snd = Object.assign({}, G.set.snd, { [key]: clamp(Math.round(v), 0, 100) }); renderSnd();
  if (G.phase !== 'focus') sndPreview = RT.T + 4;   // 没在专注时调声音：先试听几秒
}

export function toggleCredits(on) {
  const el = $('credits'); const v = on == null ? el.classList.contains('hidden') : on; el.classList.toggle('hidden', !v);
  if (v) { $('crList').innerHTML = CREDITS.map(([k, list]) => `<h5>${k}</h5>` + list.map(([t, a, l, u]) => `<div class="cr"><b>${t}</b> · ${a}<br>${l} · <i>${u}</i></div>`).join('')).join('') + '<h5>字体</h5><div class="cr"><b>站酷快乐体</b> · 站酷<br>SIL Open Font License</div>'; fwOpen('credits'); }
  sendHits(true);
}

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {
  chans = ['snow', 'fire', 'wind', 'music'].map(k => new Chan(k));

  // 旋钮：点一下开 / 关，按住上下拖调大小
  let kd = null;
  document.addEventListener('pointerdown', e => { const k = e.target.closest('[data-knob]'); if (!k) return; e.preventDefault(); kd = { k: k.dataset.knob, y: e.clientY, v: G.set.snd[k.dataset.knob] || 0, moved: false, el: k }; k.setPointerCapture(e.pointerId); });
  document.addEventListener('pointermove', e => { if (!kd) return; const dy = kd.y - e.clientY; if (Math.abs(dy) > 3) kd.moved = true; if (kd.moved) setVol(kd.k, kd.v + dy * .8); });
  const up = () => {
    if (!kd) return; const k = kd.k;
    if (!kd.moved) { const v = G.set.snd[k] || 0; if (v) { G.set['sndLast_' + k] = v; setVol(k, 0); } else setVol(k, G.set['sndLast_' + k] || (k === 'snow' ? 35 : 45)); }
    if (k === 'music') chans[3].restart();
    saveSettings(); kd = null;
  };
  document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  document.addEventListener('click', e => { const b = e.target.closest('[data-track]'); if (!b) return; G.set.track = b.dataset.track; saveSettings(); chans[3].restart(); renderSnd(); if (G.phase !== 'focus') { sndPreview = RT.T + 5; if (!G.set.snd.music) { G.set.snd = Object.assign({}, G.set.snd, { music: 40 }); renderSnd(); } } });

  renderSnd();
}
