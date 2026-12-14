// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// ui/toast.ts —— 由旧版单文件脚本拆出来的模块
import { $, NATIVE, post } from '../core/util';

// ---------- 提示 / 铃声 ----------
export let toastTimer = 0;

export function toast(text) { const el = $('toast'); el.textContent = text; el.classList.remove('hidden', 'fade'); clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.classList.add('fade'); setTimeout(() => el.classList.add('hidden'), 450); }, 2600); }

export let actx = null;

export function chime() {
  if (NATIVE) { post({ type: 'chime' }); return; }
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const t0 = actx.currentTime;
    [[1318.5, 0], [1760, .12], [2093, .24]].forEach(([f, d]) => { const o = actx.createOscillator(), gn = actx.createGain(); o.type = 'sine'; o.frequency.value = f; gn.gain.setValueAtTime(0, t0 + d); gn.gain.linearRampToValueAtTime(.12, t0 + d + .01); gn.gain.exponentialRampToValueAtTime(.0001, t0 + d + 1.2); o.connect(gn).connect(actx.destination); o.start(t0 + d); o.stop(t0 + d + 1.3); });
  } catch (e) {}
}
