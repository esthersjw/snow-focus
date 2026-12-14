// core/util.ts —— 和画面无关的小工具：运行环境判断、和 Mac 外壳通信、随机数、存取设置
// （这是第一个补全了类型的模块，其他模块可以照这个样子一个个补）

/* =====================================================================
   Snow Focus 画面引擎
   浏览器里：演示模式，自带假桌面、假窗口和假 Dock
   Mac 应用里：透明覆盖层，由 Swift 外壳传入真实窗口和 Dock 的位置
   ===================================================================== */

/** Mac 外壳注入的消息通道（只在 Mac 应用里存在） */
interface NativeBridge { messageHandlers: { snow: { postMessage(msg: unknown): void } } }
declare global { interface Window { webkit?: NativeBridge } }

/** 是不是在 Mac 应用里运行（否则是浏览器里的演示桌面） */
export const NATIVE: boolean = !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.snow);

/** 给 Mac 外壳发消息；浏览器里什么也不做 */
export const post = (msg: { type: string; [k: string]: unknown }): void => {
  if (NATIVE) { try { window.webkit!.messageHandlers.snow.postMessage(msg); } catch (e) {} }
};

/** document.getElementById 的简写（页面里这些元素都一定存在） */
export const $ = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;

// ---------- 小工具 ----------
export const rand = (a: number, b: number): number => a + Math.random() * (b - a);

export const clamp = (v: number, a: number, b: number): number => v < a ? a : v > b ? b : v;

/** 可复现的伪随机数：同一个种子每次得到同一串数 */
export function mulberry(seed: number): () => number {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/** 弹跳缓动（0→1），雪人落地、雪球落下时用 */
export function bounce(t: number): number {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375;
  return n * (t -= 2.625 / d) * t + .984375;
}

/** 秒数 → 「mm:ss」 */
export const fmt = (s: number): string => {
  s = Math.max(0, Math.ceil(s));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
};

/** 本地保存设置（键名统一加 sf_ 前缀）；读写失败时安静地退回默认值 */
export const store = {
  get<T = any>(k: string, d: T): T { try { const v = localStorage.getItem('sf_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k: string, v: unknown): void { try { localStorage.setItem('sf_' + k, JSON.stringify(v)); } catch (e) {} },
};

/** 画一个边缘有点不规则的圆（雪花、雪团的形状） */
export function blobPath(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, rng: () => number, n = 9, j = .14): void {
  const p: [number, number][] = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, rr = r * (1 - j + rng() * j * 2); p.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  g.beginPath(); g.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
  for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  g.closePath();
}

/** 启动：给页面打上「Mac 应用 / 浏览器演示」的标记 */
export function init(): void {
  document.documentElement.classList.add(NATIVE ? 'native' : 'demo');
}
