// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// demo/demo.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from '../core/runtime';
import { $, NATIVE, clamp } from '../core/util';
import { SAFE, mapRect, mapX, mapY } from '../core/canvas';
import { measure } from '../snow/surface';
import { setDock, setWindows } from '../snow/windows';
import { togglePanel } from '../ui/emit';
import { applySafe } from '../ui/floatWindows';

// =====================================================================
//  演示模式：假桌面
// =====================================================================
export function pushDemo() {
  measure();
  const list = [...document.querySelectorAll('.win')].filter(el => el.style.display !== 'none').map(el => Object.assign(mapRect(el.getBoundingClientRect()), { id: +el.id.slice(1), z: +el.style.zIndex })).sort((a, b) => b.z - a.z);
  setWindows(list);
  setDock(mapRect($('dock').getBoundingClientRect()));
  const mb = $('menubar').getBoundingClientRect(), dk = $('dock').getBoundingClientRect();
  const nt = Math.round(mb.bottom), nb = Math.max(0, Math.round(window.innerHeight - dk.top + 4));
  if (nt !== SAFE.t || nb !== SAFE.b) { SAFE.t = nt; SAFE.b = nb; applySafe(); }
}

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {
  if (!NATIVE) {
    let drag = null, zTop = 3;
    for (const el of document.querySelectorAll('.win')) {
      el.addEventListener('pointerdown', () => { el.style.zIndex = ++zTop; pushDemo(); });
      el.querySelector('.bar').addEventListener('pointerdown', e => { if (e.target.closest('.dots')) return; const b = mapRect(el.getBoundingClientRect()); drag = { el, dx: mapX(e.clientX) - b.x, dy: mapY(e.clientY) - b.y }; e.preventDefault(); });
      const [red, yellow] = el.querySelectorAll('.dots i');
      const closeWin = () => { el.style.display = 'none'; pushDemo(); window.markRunning && window.markRunning(); };
      red.addEventListener('click', closeWin); yellow.addEventListener('click', closeWin);
    }
    window.addEventListener('pointermove', e => { if (!drag) return; drag.el.style.left = clamp(mapX(e.clientX) - drag.dx, -200, RT.W - 80) + 'px'; drag.el.style.top = clamp(mapY(e.clientY) - drag.dy, 26, RT.H - 60) + 'px'; pushDemo(); });
    window.addEventListener('pointerup', () => { drag = null; });
    $('sfItem').addEventListener('click', () => togglePanel());
    // 点 Dock 图标把关掉的窗口重新打开（新打开的窗口上没有雪）
    const markRunning = () => { for (const ic of document.querySelectorAll('#dock i[data-open]')) ic.classList.toggle('run', $(ic.dataset.open).style.display !== 'none'); };
    window.markRunning = markRunning;
    for (const ic of document.querySelectorAll('#dock i[data-open]')) ic.addEventListener('click', () => { const w = $(ic.dataset.open); w.style.display = ''; w.style.zIndex = ++zTop; pushDemo(); markRunning(); });
    markRunning();
    const clock = () => { const d = new Date(); $('clock').textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
    clock(); setInterval(clock, 10000);
  }
}
