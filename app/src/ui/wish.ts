// ui/wish.ts —— 冬日清单：10 个藏起来的玩法，做到了就自动盖一个章
// 没做到的只显示邮票剪影和一句谜语提示，让人自己去发现
import { $, store } from '../core/util';
import { fwOpen } from './floatWindows';
import { sendHits } from '../input/pointer';
import { toast } from './toast';

type Wish = { id: string; item: string; name: string; hint: string };

export const WISHES: Wish[] = [
  { id: 'poke', item: 'sk4', name: '碰一碰窗口上的雪', hint: '窗口顶上的雪，好像可以碰一碰？' },
  { id: 'gift', item: 'bk4', name: '拆开一个礼物', hint: '专注完一轮，树下会多点什么' },
  { id: 'sm3', item: 'bs0', name: '堆一个三层雪人', hint: '雪球可不止两个' },
  { id: 'write', item: 'bs4', name: '在雪上写一句话', hint: '休息的时候，整片雪地都是你的纸' },
  { id: 'card', item: 'fs2', name: '寄出一张雪地贺卡', hint: '写好的字，可以装进明信片' },
  { id: 'bigtree', item: 'fs5', name: '让圣诞树长到最大', hint: '鼠标停在树上，右上角有个小圆点' },
  { id: 'fire', item: 'bs2', name: '在壁炉边专注一轮', hint: '听着噼啪声专注一会儿' },
  { id: 'night', item: 'ss4', name: '深夜专注', hint: '夜深了，雪会更安静' },
  { id: 'four', item: 'fs1', name: '一天专注四轮', hint: '攒满四朵雪花' },
  { id: 'xmas', item: 'ss3', name: '圣诞节的雪', hint: '某个特别的日子……' },
];

type Done = Record<string, number>;
const load = (): Done => store.get('wish', {}) || {};
const seen = (): string[] => store.get('wishSeen', []) || [];

const itemSrc = (id: string): string => {
  const it = ((window as any).SNOW_TREES?.items || []).find((o: { id: string }) => o.id === id);
  return it ? it.src : '';
};

export const wishCount = () => Object.keys(load()).length;
export const wishNew = () => { const s = seen(); return Object.keys(load()).filter(k => !s.includes(k)); };

let onChange: () => void = () => {};
export function onWishChange(f: () => void) { onChange = f; }

/** 做到了某件事：第一次时盖章并提示 */
export function wish(id: string) {
  const d = load();
  if (d[id] || !WISHES.some(w => w.id === id)) return;
  d[id] = Date.now(); store.set('wish', d);
  const w = WISHES.find(x => x.id === id)!;
  toast('冬日清单盖了一个章：' + w.name);
  onChange();
  if (!$('wishWin').classList.contains('hidden')) renderWish(true);
}

export function renderWish(stampNew = false) {
  const d = load(), s = seen(), fresh = stampNew ? Object.keys(d).filter(k => !s.includes(k)) : [];
  $('wishSub').textContent = `已经发现 ${Object.keys(d).length} / ${WISHES.length} · 没发现的只给一句提示`;
  $('wishList').innerHTML = WISHES.map(w => {
    const ok = !!d[w.id];
    return `<div class="wi ${ok ? '' : 'no'} ${fresh.includes(w.id) ? 'stamping' : ''}"><div class="im"><img src="${itemSrc(w.item)}" alt=""></div>`
      + `<b>${ok ? w.name : '？？？'}</b>${ok ? '' : `<span class="hint">${w.hint}</span>`}</div>`;
  }).join('');
  if (fresh.length) { store.set('wishSeen', Object.keys(d)); onChange(); }
}

export function toggleWish(on?: boolean) {
  const el = $('wishWin'), v = on == null ? el.classList.contains('hidden') : on;
  el.classList.toggle('hidden', !v);
  if (v) { renderWish(true); fwOpen('wishWin'); }
  sendHits(true);
}

/** 完成一轮专注时检查和时间、声音有关的几项 */
export function wishOnRound(rounds: number, fire: number) {
  const now = new Date(), h = now.getHours();
  if (fire > 0) wish('fire');
  if (h >= 22 || h < 5) wish('night');
  if (rounds >= 4) wish('four');
  if (now.getMonth() === 11 && (now.getDate() === 24 || now.getDate() === 25)) wish('xmas');
}

export { itemSrc };
