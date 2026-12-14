// 素材：树（原图 + 三档积雪）、礼物、邮票贴纸、吊牌、手写字体
// 源文件都是普通图片 / 字体文件；构建时 Vite 把它们内联成 data URL，
// 这样画到画布上再导出贺卡时，浏览器不会因为「跨来源图片」拒绝导出
import manifest from './assets/manifest.json';

const files = import.meta.glob('./assets/**/*.{webp,woff}', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;
const url = (f: string) => {
  const u = files['./assets/' + f];
  if (!u) throw new Error('缺少素材：' + f);
  return u;
};

type Gift = { w: number; h: number; srcH: number; file: string };
type Item = { id: string; style: string; kind: 'stamp' | 'sticker'; name: string; w: number; h: number; file: string };
type Tag = { w: number; h: number; cy: number; ink: string; file: string };

const m = manifest as unknown as {
  meta: Record<string, { w: number; h: number; baseY: number }>;
  trees: Record<string, string[]>;
  gifts: Record<string, Gift[]>;
  items: Item[];
  tags: Record<string, Tag>;
};

const mapObj = <T, U>(o: Record<string, T>, f: (v: T) => U) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));

export const SNOW_TREES = {
  meta: m.meta,
  img: mapObj(m.trees, list => list.map(url)),
  gifts: mapObj(m.gifts, list => list.map(({ file, ...g }) => ({ ...g, src: url(file) }))),
  items: m.items.map(({ file, ...it }) => ({ ...it, src: url(file) })),
  tags: mapObj(m.tags, ({ file, ...t }) => ({ ...t, src: url(file) })),
  font: url('fonts/kuaile-subset.woff'),
};

// 旧代码通过 window.SNOW_TREES 读取，先保留这个入口
(window as any).SNOW_TREES = SNOW_TREES;
