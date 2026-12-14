// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// ui/welcome.ts —— 由旧版单文件脚本拆出来的模块
import { G } from '../core/state';
import { togglePanel } from './emit';
import { toggleQuick } from './quickMenu';
import { toast } from './toast';

// ---------- 第一次打开：桌面上下一场小雪，再告诉人点树就能开始 ----------
export function welcome() {
  G.welcomeT = 7; togglePanel(false);
  setTimeout(() => toast('❄︎ 下雪啦，欢迎来到 Snow Focus'), 600);
  setTimeout(() => { if (G.phase === 'idle') { toggleQuick(true); toast('点圣诞树，就能开始一场专注'); } }, 5200);
}

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {
  G.welcomeT = 0;
}
