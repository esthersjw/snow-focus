// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// core/bridge.ts —— 由旧版单文件脚本拆出来的模块
import { flipPanel } from '../ui/panel';
import { RT } from './runtime';
import { $, post } from './util';
import { SAFE } from './canvas';
import { G, saveSettings } from './state';
import { flakes, ground, mouse, saveSnowman, snowmen, tree, wins } from '../snow/surface';
import { setDock, setWindows } from '../snow/windows';
import { instantFill, pause, skip, start, stop, tryMode } from './timer';
import { strokes } from '../rest/restModes';
import { ITEMS, awardGift, col, drawTreeTo, giftBoxes, openGift, tagBox, toggleAlbum } from '../gifts/gifts';
import { drawSnowman } from '../snowman/snowman';
import { exportCard, makeCard } from '../postcard/postcard';
import { emit, setSetting, toggleGallery, togglePanel } from '../ui/emit';
import { applySafe } from '../ui/floatWindows';
import { chans, toggleCredits } from '../sound/sound';
import { welcome } from '../ui/welcome';
import { updateCards } from '../ui/panel';
import { hoverAt, ptr } from '../input/scale';


/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {
  window.SnowApp = {
    setWindows, setDock,
    command(name, arg) {
      if (name === 'start') start(); else if (name === 'pause') pause(); else if (name === 'toggle') { G.phase === 'focus' ? pause() : start(); }
      else if (name === 'stop') stop(); else if (name === 'skip') skip();
      else if (name === 'set') { const [k, v] = String(arg).split(':'); if (k === 'autoNext' || k === 'mouse' || k === 'onTop' || k === 'sndRest') setSetting(k, v === 'toggle' ? !G.set[k] : v === 'true'); else { setSetting(k, v); if (k === 'preset' && v === 'custom') { togglePanel(true); flipPanel(true); } } }
      else if (name === 'try') tryMode(arg);
      else if (name === 'panel') togglePanel(arg === 'open' ? true : arg === 'close' ? false : null);
      else if (name === 'gallery') toggleGallery();
      else if (name === 'album') toggleAlbum(true);
      else if (name === 'welcome') welcome();
      else if (name === 'credits') toggleCredits();
      else if (name === 'treeHome') { Object.assign(G.set, { treeX: .92, treeY: null, treeS: 1 }); saveSettings(); RT.dirty = true; }
      else if (name === 'resetSnowman') { snowmen.length = 0; saveSnowman(); RT.dirty = true; }
      else if (name === 'dockAX') post({ type: 'dockAX' });
      else if (name === 'quit') post({ type: 'quit' });
      updateCards();
    },
    setMouse(x, y) { mouse.x = x; mouse.y = y; mouse.on = true; ptr.x = x; ptr.y = y; hoverAt(x, y); },
    setOS(major) { RT.WIN_R = major >= 26 ? 20 : 11; for (const e of wins.values()) e.s.set(e.s.x, e.s.y, e.s.w); RT.dirty = true; },
    setSafe(t, b, l, r) { RT.safeFromApp = true; Object.assign(SAFE, { t, b, l, r }); applySafe(); },
    setFloor(y) { RT.FLOOR = y; RT.dirty = true; if (!RT.safeFromApp) { SAFE.b = Math.max(0, RT.H - y); applySafe(); } },
    notice(text) { const n = $('pcNote'); if (n) n.textContent = text; },
    dockStatus(s) { G.dockNote = s === 'estimate' ? 'Dock 的位置是估算的。点上面的按钮并在「系统设置 → 隐私与安全性 → 辅助功能」里允许 Snow Focus，雪会严格贴着 Dock。' : s === 'none' ? 'Dock 在屏幕侧边或设置了自动隐藏，这时 Dock 上不积雪。' : ''; emit(); },
    debug: { get chans() { return chans; }, makeCard, col, ITEMS, giftBoxes, openGift, awardGift, get tagBox() { return tagBox; }, exportCard: () => exportCard(), G, wins, flakes, ground, tree, snowmen, get sm() { return RT.sm; }, strokes, instantFill, drawTreeTo, drawSnowman, get dock() { return RT.dockS; } },
  };
}
