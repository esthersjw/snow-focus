// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// boot.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from './core/runtime';
import { NATIVE, post, store } from './core/util';
import { resize } from './snow/surface';
import { loop } from './core/loop';
import { emit, togglePanel } from './ui/emit';
import { welcome } from './ui/welcome';
import { pushDemo } from './demo/demo';


/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {
  resize();

  if (!NATIVE) { pushDemo(); togglePanel(true); }

  if (!store.get('welcomed', false)) { store.set('welcomed', true); setTimeout(welcome, NATIVE ? 1200 : 900); }

  emit();

  post({ type: 'ready' });

  requestAnimationFrame(t => { RT.last = t; loop(t); });
}
