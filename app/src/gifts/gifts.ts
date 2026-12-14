// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// gifts/gifts.ts —— 由旧版单文件脚本拆出来的模块
import { wish } from '../ui/wish';
import { RT } from '../core/runtime';
import { $, mulberry, store } from '../core/util';
import { TREES } from '../snow/types';
import { G } from '../core/state';
import { snowCurve, tree, treeBase, treeSc, treeX } from '../snow/surface';
import { drawDots, drawFrostTree, gift, snowMound } from '../tree/legacyTree';
import { NEW_TREES, putArt, treeArt } from '../tree/artTrees';
import { GIFT_IMGS, IMG_TREES, TREE_IMGS, drawGifts, giftLayout, imgReady, treeImgs } from '../tree/imageTree';
import { renderCard } from '../postcard/postcard';
import { fwOpen } from '../ui/floatWindows';
import { toast } from '../ui/toast';
import { sendHits } from '../input/pointer';

// 这些在 init() 里才算出值
export let ITEMS, ITEM, col, TAGS, treeCache;

export function itemImg(id) { const o = ITEM[id]; if (!o) return null; if (!o._im) { o._im = new Image(); o._im.onload = () => { if (G.card) renderCard(); }; o._im.src = o.src; } return o._im; }
   // 旧数据迁移
export const giftCount = () => col.slots.filter(Boolean).length;

export const saveCol = () => store.set('collect', col);

export const treeStyle = () => (G.set.tree === 'none' ? 'fir' : G.set.tree);

export function rollItem(style) {
  let L = ITEMS.filter(o => o.style === style); if (!L.length) L = ITEMS; if (!L.length) return null;
  const kind = Math.random() < .4 ? 'stamp' : 'sticker'; let cand = L.filter(o => o.kind === kind); if (!cand.length) cand = L;
  const today = new Set(col.slots.filter(Boolean).map(g => g.item));   // 树下已经有的，尽量不重复
  const wts = cand.map(o => (today.has(o.id) ? .15 : col.owned[o.id] ? 1 : 4)); let t = Math.random() * wts.reduce((a, b) => a + b, 0);
  for (let i = 0; i < cand.length; i++) { t -= wts[i]; if (t <= 0) return cand[i].id; }
  return cand[cand.length - 1].id;
}

export function awardGift() {   // 完成一轮：往空着的格子里放一个新礼物；满了就提醒去拆
  const k = col.slots.indexOf(null);
  if (k < 0) { toast('礼物满啦，记得拆！拆掉一个才能放新的'); return false; }
  col.slots[k] = { item: rollItem(treeStyle()) }; saveCol(); treeCache.key = ''; RT.dirty = true;
  if (giftCount() >= 5) { toast('礼物满啦，记得拆！'); swayTag(); } else toast('树下多了一个礼物，点它拆开看看');
  return true;
}

export const giftBoxes = [];

// 礼物满了：树枝上挂一个同画风的吊牌，写着「礼物满啦 记得拆！」（站酷快乐体）
export const TAG_IMGS = {};

export function tagImg(st) { const t = TAGS[st]; if (!t) return null; if (!TAG_IMGS[st]) { const im = new Image(); im.onload = () => { RT.dirty = true; }; im.src = t.src; TAG_IMGS[st] = im; } return TAG_IMGS[st]; }

export let tagBox = null;
 export const tagSway = { t0: -9, until: -9 };

export const swayTag = () => { if (RT.T > tagSway.until - 1.2) { tagSway.t0 = RT.T; tagSway.until = RT.T + 2.4; } };

export function openFrontGift() { for (const i of [4, 2, 3, 0, 1]) if (col.slots[i]) { openGift(i); return; } }

export function openGift(i) {
  const gf = col.slots[i]; if (!gf) return;
  const it = ITEM[gf.item]; if (!it) { toast('礼物还没准备好'); return; }
  wish('gift'); col.slots[i] = null; const isNew = !col.owned[it.id]; col.owned[it.id] = (col.owned[it.id] || 0) + 1; saveCol(); treeCache.key = ''; RT.dirty = true;
  const lay = giftLayout(treeStyle()), go = $('giftOpen'), gimg = $('goGift'), iimg = $('goItem'), txt = $('goText');
  gimg.src = lay[i] ? lay[i].o.src : ''; iimg.src = it.src;
  gimg.className = ''; iimg.className = ''; txt.className = ''; for (const p of go.querySelectorAll('.puff')) p.remove();
  $('goKind').textContent = it.kind === 'stamp' ? '拆到了一张邮票' : '拆到了一张贴纸';
  $('goName').innerHTML = ''; $('goName').append(it.name); if (isNew) { const b = document.createElement('span'); b.className = 'new'; b.textContent = '新！'; $('goName').append(b); }
  go.classList.remove('hidden'); G.opening = true; sendHits(true);
  requestAnimationFrame(() => gimg.classList.add('shake'));
  setTimeout(() => {
    gimg.classList.add('pop'); iimg.classList.add('show');
    for (let k = 0; k < 18; k++) { const p = document.createElement('i'); p.className = 'puff'; const a = k / 18 * Math.PI * 2, r = 70 + Math.random() * 70; p.style.setProperty('--dx', Math.cos(a) * r + 'px'); p.style.setProperty('--dy', Math.sin(a) * r * .8 + 'px'); $('goBox').append(p); }
  }, 650);
  setTimeout(() => txt.classList.add('show'), 1250);
}

export function closeGiftOpen() { $('giftOpen').classList.add('hidden'); G.opening = false; sendHits(true); }

export function renderAlbum() {
  const total = ITEMS.length, got = ITEMS.filter(o => col.owned[o.id]).length;
  $('alSub').textContent = total ? `已经收集 ${got} / ${total}。每完成一轮专注，树下多一个礼物，点礼物就能拆开；邮票和贴纸都能用在雪地贺卡上。` : '素材还没准备好';
  for (const b of document.querySelectorAll('[data-alk]')) b.classList.toggle('on', b.dataset.alk === RT.alKind);
  const box = $('alGrid'); box.innerHTML = '';
  for (const st of Object.keys(TREES)) {
    const L = ITEMS.filter(o => o.style === st && o.kind === RT.alKind); if (!L.length) continue;
    const h = document.createElement('h4'); h.textContent = TREES[st] + '系列'; box.append(h);
    const row = document.createElement('div'); row.className = 'alRow'; box.append(row);
    for (const o of L) {
      const n = col.owned[o.id] || 0, d = document.createElement('div'); d.className = 'ai' + (n ? '' : ' no');
      d.innerHTML = '<div class="im"><img alt=""></div><b></b>' + (n > 1 ? '<span class="cnt">×' + n + '</span>' : '');
      d.querySelector('img').src = o.src; d.querySelector('b').textContent = n ? o.name : '？？？'; row.append(d);
    }
  }
}

export function toggleAlbum(on) { const el = $('album'); const v = on == null ? el.classList.contains('hidden') : on; el.classList.toggle('hidden', !v); if (v) { renderAlbum(); fwOpen('album'); } sendHits(true); }
   // 打开页面就把三棵树都预加载好
export function drawImgTree(g, style, F) {
  const m = IMG_TREES.meta[style], ims = treeImgs(style);
  const sc = Math.min(250 / m.w, 338 / m.h), w = m.w * sc, h = m.h * sc, x = -w / 2, y = -m.baseY * sc + 2;
  const L = Math.max(0, Math.min(3, F * 3)), k = Math.min(2, Math.floor(L)), f = L - k;
  if (!imgReady(ims[k])) return;
  g.drawImage(ims[k], x, y, w, h);
  if (f > .01 && imgReady(ims[k + 1])) { g.save(); g.globalAlpha = f; g.drawImage(ims[k + 1], x, y, w, h); g.restore(); }
}

export function drawTreeTo(g, style, F, rounds, giftState) {
  if (IMG_TREES && IMG_TREES.img[style]) {
    g.fillStyle = 'rgba(80,105,150,.14)'; g.beginPath(); g.ellipse(0, -1, 58, 7, 0, 0, 7); g.fill();
    drawImgTree(g, style, F);
    if (IMG_TREES.gifts && IMG_TREES.gifts[style]) drawGifts(g, style, rounds, giftState);
    return;
  }
  if (NEW_TREES[style]) {
    const [art, snowFn] = NEW_TREES[style], a = treeArt(style, art);
    g.fillStyle = 'rgba(80,105,150,.16)'; g.beginPath(); g.ellipse(0, -2, 60, 8, 0, 0, 7); g.fill();
    putArt(g, a); if (F > .02) snowFn(g, a.meta, F, mulberry(5));
    if (rounds >= 2) gift(g, -44, 22, 17, '#D94A3D', '#F3E3B3');
    if (rounds >= 3) gift(g, 46, 18, 14, '#3F8A57', '#E8B54A');
    if (rounds >= 5) gift(g, -68, 13, 10, '#6F95D8', '#FFFFFF');
    return;
  }
  if (style === 'dots') { g.fillStyle = 'rgba(80,105,150,.18)'; g.beginPath(); g.ellipse(0, -2, 52, 7, 0, 0, 7); g.fill(); drawDots(g, F, rounds); return; }
  drawFrostTree(g, style, F, rounds);
  snowMound(g, style === 'cute' ? 74 : 70);
  if (rounds >= 2) gift(g, -40, 22, 17, '#D94A3D', '#F3E3B3');
  if (rounds >= 3) gift(g, 42, 18, 14, '#3F8A57', '#E8B54A');
  if (rounds >= 5) gift(g, -64, 13, 10, '#6F95D8', '#FFFFFF');
}

export const TW = 340, TH = 374;

export function drawTree(g) {
  const style = G.set.tree; if (style === 'none') { tree.box = null; return; }
  const sc = treeSc(), F = snowCurve(tree.fill) * tree.mul;
  const key = [style, Math.round(F * 60), G.rounds, sc.toFixed(2), RT.PXS.toFixed(2), (TREE_IMGS[style] || []).filter(imgReady).length, (GIFT_IMGS[style] || []).filter(o => imgReady(o.im)).length, col.slots.map(o => (o ? 1 : 0)).join('')].join('|');
  const c = treeCache.c;
  if (key !== treeCache.key) {
    treeCache.key = key; c.width = Math.ceil(TW * sc * RT.PXS); c.height = Math.ceil(TH * sc * RT.PXS);
    const tg = c.getContext('2d'); tg.setTransform(RT.PXS * sc, 0, 0, RT.PXS * sc, TW / 2 * sc * RT.PXS, (TH - 8) * sc * RT.PXS); drawTreeTo(tg, style, F, 0, col.slots);
    try {   // 找到树真正的最高点（每棵树高矮不一样），点击范围和缩放圆点跟着它
      const cw = c.width, ch = c.height, x0 = Math.floor(cw * .3), d = tg.getImageData(x0, 0, Math.ceil(cw * .4), ch).data, rw = Math.ceil(cw * .4);
      let top = 0; outer: for (let yy = 0; yy < ch; yy += 2) for (let xx = 0; xx < rw; xx += 2) if (d[(yy * rw + xx) * 4 + 3] > 40) { top = yy; break outer; }
      treeCache.top = top / (RT.PXS * sc);
    } catch (e) { treeCache.top = 20; }
  }
  const x = treeX(), base = treeBase();   // 放在地上时：正前方有礼物就抬一点，别被屏幕底边挡住；也可以拖到桌面任何地方
  const bx = x - TW / 2 * sc, by = base - (TH - 8) * sc;
  g.drawImage(c, bx, by, TW * sc, TH * sc);
  const vt = by + Math.max(0, (treeCache.top || 20) - 6) * sc; tree.box = { x: x - 100 * sc, y: vt, w: 200 * sc, h: base - vt };
  giftBoxes.length = 0;
  if (IMG_TREES && IMG_TREES.gifts && IMG_TREES.gifts[style]) {
    const lay = giftLayout(style);
    for (let i = 0; i < Math.min(5, lay.length); i++) { if (!col.slots[i]) continue; const s = lay[i], gy = (s.y || 0) + 2; giftBoxes.push({ i, box: { x: x + (s.x - s.w / 2) * sc, y: base + (gy - s.h - 8) * sc, w: s.w * sc, h: (s.h + 8) * sc } }); }
  }
  tagBox = null;
  const tg = TAGS[style], tim = tg && tagImg(style);
  if (giftCount() >= 5 && tim && imgReady(tim)) {   // 礼物满了：挂在左下方树枝上的吊牌，会晃一晃
    const TP = { brush: [-50, -138], fir: [-46, -138], scallop: [-58, -146] }[style] || [-50, -138];   // 吊牌顶边的位置（直接贴在树上，不要绳子）   // 每棵树挂吊牌的那根树枝
    const th = 60 * sc, tw = th * tg.w / tg.h, ax = x + TP[0] * sc, ay = base + TP[1] * sc;
    const left = tagSway.until - RT.T, sw = left > 0 ? Math.sin((RT.T - tagSway.t0) * 5.5) * .2 * Math.min(1, left / 1.6) : 0;
    g.save(); g.translate(ax, ay); g.rotate(-.05 + sw); g.drawImage(tim, -tw / 2, 0, tw, th);
    const fs = Math.max(8, tw * .19); g.font = `${fs}px KuaiLe, "Hannotate SC", "HanziPen SC", cursive`; g.fillStyle = tg.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('礼物满啦', 0, th * tg.cy - fs * .64); g.fillText('记得拆！', 0, th * tg.cy + fs * .64); g.restore();
    tagBox = { x: ax - tw / 2 - 4, y: ay - 4, w: tw + 8, h: th + 8 };
  }
}

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {
  // ---------------------------------------------------------------------
  //  礼物里装着邮票或贴纸：跟着当时那棵树的画风；没收集到的更容易拆到
  // ---------------------------------------------------------------------
  ITEMS = (IMG_TREES && IMG_TREES.items) || [];
  ITEM = Object.fromEntries(ITEMS.map(o => [o.id, o]));

  setTimeout(() => ITEMS.forEach(o => itemImg(o.id)), 0);

  col = Object.assign({ owned: {}, slots: [null, null, null, null, null] }, store.get('collect', {}));

  if (col.gifts) { col.gifts.filter(o => !o.opened).slice(0, 5).forEach((o, i) => { col.slots[i] = { item: o.item }; }); delete col.gifts; delete col.day; }
  TAGS = (IMG_TREES && IMG_TREES.tags) || {};

  setTimeout(() => Object.keys(TAGS).forEach(tagImg), 0);

  if (IMG_TREES && IMG_TREES.font && window.FontFace) { try { new FontFace('KuaiLe', `url(${IMG_TREES.font})`).load().then(f => { document.fonts.add(f); RT.dirty = true; }).catch(() => {}); } catch (e) {} }

  RT.alKind = 'stamp';

  if (IMG_TREES) setTimeout(() => Object.keys(IMG_TREES.img).forEach(treeImgs), 0);

  treeCache = { key: '', c: document.createElement('canvas') };
}
