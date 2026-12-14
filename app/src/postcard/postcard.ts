// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// postcard/postcard.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from '../core/runtime';
import { $, NATIVE, bounce, clamp, mulberry, post } from '../core/util';
import { SPR, ctx, layer, lctx, mapRect } from '../core/canvas';
import { TYPES } from '../snow/types';
import { G, mins } from '../core/state';
import { DOCK_R, bits, flakes, smSc, snowmen, tree } from '../snow/surface';
import { groundTop } from '../snow/flakes';
import { strokes } from '../rest/restModes';
import { drawBank } from '../snow/drawBank';
import { imgReady } from '../tree/imageTree';
import { ITEM, ITEMS, col, drawTree, drawTreeTo, itemImg } from '../gifts/gifts';
import { drawSnowman, makeSnowField, smBoxes } from '../snowman/snowman';
import { drawField, makeWriter, wrFlush, wrStroke } from '../rest/writing';
import { togglePanel } from '../ui/emit';
import { fitPc, fwOpen } from '../ui/floatWindows';
import { inBox, sendHits } from '../input/pointer';
import { drawKnob } from '../input/scale';

// =====================================================================
//  雪地贺卡：把写的字放进一张明信片，带上 Snow Focus 的落款
// =====================================================================
export const CARD_STYLES = [
  { name: '圣诞信封', bg: '#FBF6EC', ink: '#3B3328', sub: '#8A7E6C', frame: 'stripes' },
  { name: '雪夜蓝',   bg: '#24375E', ink: '#FFFFFF', sub: '#B9C8E4', frame: 'night' },
  { name: '晴天雪',   bg: '#E3EDF9', ink: '#2E3F5C', sub: '#6F80A0', frame: 'plain' },
];

export function roundRectPath(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

export function makeCard(styleIdx) {
  const st = CARD_STYLES[styleIdx], CW = 1500, CH = 1000, c = document.createElement('canvas'); c.width = CW; c.height = CH;
  const g = c.getContext('2d'), FONT = '-apple-system, "PingFang SC", "Hiragino Sans GB", "Helvetica Neue", sans-serif';
  g.fillStyle = st.bg; g.fillRect(0, 0, CW, CH);
  if (st.frame === 'stripes') {   // 航空信封式的红绿斜纹边
    g.save(); g.beginPath(); g.rect(0, 0, CW, CH); g.rect(22, 22, CW - 44, CH - 44); g.clip('evenodd');
    for (let x = -CH, q = 0; x < CW + CH; x += 56, q++) { g.fillStyle = q % 2 ? '#D94A3D' : '#3F8A57'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 28, 0); g.lineTo(x + 28 - CH, CH); g.lineTo(x - CH, CH); g.closePath(); g.fill(); }
    g.restore();
  } else if (st.frame === 'night') {
    const r = mulberry(3); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${.35 + r() * .6})`; g.beginPath(); g.arc(r() * CW, r() * CH, .8 + r() * 2.6, 0, 7); g.fill(); }
  } else {
    const r = mulberry(4); for (let i = 0; i < 140; i++) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(r() * CW, r() * CH, 1 + r() * 3, 0, 7); g.fill(); }
  }
  // 雪地画面
  const px = 70, py = 70, pw = 960, ph = 860;
  g.save(); g.shadowColor = 'rgba(30,50,90,.22)'; g.shadowBlur = 24; g.shadowOffsetY = 8; roundRectPath(g, px, py, pw, ph, 26); g.fillStyle = '#F4F7FC'; g.fill(); g.restore();
  g.save(); roundRectPath(g, px, py, pw, ph, 26); g.clip();
  g.drawImage(makeSnowField(pw, ph, 41, 1), px, py);
  if (strokes.length) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, mw = 0;
    for (const s2 of strokes) { mw = Math.max(mw, s2.w); for (const p of s2.pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); } }
    const pad = mw * 1.5 + 30, bw = x1 - x0 + pad * 2, bh = y1 - y0 + pad * 2, k = Math.min(pw / bw, ph / bh, 2.4);
    const ox = px + (pw - bw * k) / 2 - (x0 - pad) * k, oy = py + (ph - bh * k) / 2 - (y0 - pad) * k;
    const list = strokes.map(s2 => ({ w: s2.w, ph: s2.ph, pts: s2.pts.map(p => ({ x: ox - px + p.x * k, y: oy - py + p.y * k })) }));
    const wr = makeWriter(pw, ph, 1, k); for (const s2 of list) wrStroke(wr, s2, true); wrFlush(wr); g.drawImage(wr.oC, px, py);
  }
  g.restore();
  if (st.frame === 'night') { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 6; roundRectPath(g, px - 3, py - 3, pw + 6, ph + 6, 28); g.stroke(); }
  // 邮票：小圣诞树
  const sx = 1222, sy = 84, sw = 188, sh = 232;
  g.save(); g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = 10; g.shadowOffsetY = 3; g.fillStyle = '#FFFFFF'; g.fillRect(sx, sy, sw, sh); g.restore();
  g.fillStyle = st.bg; for (let x = sx; x <= sx + sw; x += 14) { g.beginPath(); g.arc(x, sy, 5, 0, 7); g.arc(x, sy + sh, 5, 0, 7); g.fill(); } for (let y = sy; y <= sy + sh; y += 14) { g.beginPath(); g.arc(sx, y, 5, 0, 7); g.arc(sx + sw, y, 5, 0, 7); g.fill(); }
  const stIt = G.set.cardStamp && col.owned[G.set.cardStamp] ? ITEM[G.set.cardStamp] : null, stIm = stIt && itemImg(stIt.id);
  if (stIm && imgReady(stIm)) {   // 收集到的邮票：本身带齿孔白边，盖住默认邮票的位置
    g.fillStyle = st.bg; g.fillRect(sx - 8, sy - 8, sw + 16, sh + 16);
    const k = Math.min((sw + 10) / stIm.naturalWidth, (sh + 10) / stIm.naturalHeight), w2 = stIm.naturalWidth * k, h2 = stIm.naturalHeight * k;
    g.save(); g.translate(sx + sw / 2, sy + sh / 2); g.rotate(.03); g.shadowColor = 'rgba(0,0,0,.2)'; g.shadowBlur = 10; g.shadowOffsetY = 3; g.drawImage(stIm, -w2 / 2, -h2 / 2, w2, h2); g.restore();
  } else {
    const ig = g.createLinearGradient(0, sy + 14, 0, sy + sh - 14); ig.addColorStop(0, '#A9C2EA'); ig.addColorStop(1, '#E6EEF9'); g.fillStyle = ig; g.fillRect(sx + 14, sy + 14, sw - 28, sh - 28);
    g.save(); g.beginPath(); g.rect(sx + 14, sy + 14, sw - 28, sh - 28); g.clip(); g.translate(sx + sw / 2, sy + sh - 20); g.scale(.6, .6); drawTreeTo(g, 'fir', .5, 0); g.restore();
    g.fillStyle = '#3B4660'; g.font = `700 13px ${FONT}`; g.textAlign = 'left'; g.fillText('SNOW FOCUS', sx + 22, sy + 38); g.textAlign = 'right'; g.fillText('2026', sx + sw - 22, sy + 38);
  }
  // 邮戳
  const d = new Date(), date = d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
  g.save(); g.translate(1196, 372); g.rotate(-.18); g.strokeStyle = st.frame === 'night' ? 'rgba(255,255,255,.55)' : 'rgba(60,70,95,.5)'; g.fillStyle = g.strokeStyle; g.lineWidth = 3;
  g.beginPath(); g.arc(0, 0, 66, 0, 7); g.stroke(); g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 54, 0, 7); g.stroke();
  g.textAlign = 'center'; g.font = `700 16px ${FONT}`; g.fillText('SNOW FOCUS', 0, -10); g.font = `600 18px ${FONT}`; g.fillText(date, 0, 18);
  g.lineWidth = 2.4; for (let q = 0; q < 4; q++) { g.beginPath(); for (let x = -165; x <= -76; x += 4) g.lineTo(x, -24 + q * 16 + Math.sin(x * .08) * 4); g.stroke(); }
  g.restore();
  // 文字：自己写的话（手写体），写在横线上
  const HAND = '"Hannotate SC", "HanziPen SC", "Kaiti SC", "STKaiti", "KaiTi", cursive', LX = 1076, LW = 354, LINES = [520, 584, 648, 712];
  const msg = (G.cardMsg || '').trim();
  g.strokeStyle = st.frame === 'night' ? 'rgba(255,255,255,.25)' : 'rgba(60,70,95,.18)'; g.lineWidth = 1.5;
  for (const y of LINES) { g.beginPath(); g.moveTo(LX, y); g.lineTo(LX + LW, y); g.stroke(); }
  if (msg) {
    let fs = 34, lines = [];
    for (; fs >= 22; fs -= 2) { g.font = `500 ${fs}px ${HAND}`; lines = wrapText(g, msg, LW); if (lines.length <= LINES.length) break; }
    if (lines.length > LINES.length) { lines = lines.slice(0, LINES.length); lines[LINES.length - 1] = lines[LINES.length - 1].replace(/.$/, '…'); }
    g.fillStyle = st.ink; g.textAlign = 'left'; lines.forEach((ln, i) => g.fillText(ln, LX + 2, LINES[i] - 12));
  }
  if (G.set.author) { g.fillStyle = st.ink; g.font = `500 28px ${HAND}`; g.textAlign = 'right'; g.fillText('—— ' + G.set.author, LX + LW, 772); g.textAlign = 'left'; }
  // 落款：Snow Focus
  g.save(); g.translate(1094, 846); g.strokeStyle = st.ink; g.lineWidth = 3; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-15, 0); g.lineTo(15, 0); g.stroke(); }
  g.restore();
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = st.ink; g.font = `800 34px ${FONT}`; g.fillText('Snow Focus', 1122, 858);
  g.fillStyle = st.sub; g.font = `400 19px ${FONT}`; g.fillText('专注的时候，让桌面下一场雪', 1078, 898);
  return c;
}

export function wrapText(g, text, maxW) {   // 中文按字断行，英文按词断行，保留手动换行
  const out = [];
  for (const para of text.split('\n')) {
    const toks = para.match(/[A-Za-z0-9'’.,!?-]+\s*|\s+|./gu) || [''];
    let line = '';
    for (const tk of toks) { if (line && g.measureText(line + tk).width > maxW) { out.push(line.trimEnd()); line = tk.trimStart(); } else line += tk; }
    out.push(line.trimEnd());
  }
  return out;
}

export const mins0 = () => Math.round(mins()[0]) || 25;

export function showCard(on) {
  G.card = !!on; $('postcard').classList.toggle('hidden', !G.card); $('wrCard').classList.toggle('hidden', G.card || !(G.phase === 'rest' && G.restKind === 'write'));
  if (G.card) { if (G.panel) togglePanel(false); $('pcName').value = G.set.author || ''; $('pcMsg').value = G.cardMsg || ''; $('pcNote').textContent = ''; fwOpen('postcard'); renderCard(); fitPc(); }
  sendHits(true);
}

export let cardCanvas = null;

// 贺卡上的贴纸：坐标用贺卡画布的像素（1500×1000），预览时是一层可拖动的 DOM，导出时画进图里
export const CARD_W = 1500, CARD_H = 1000;

export function exportCard() {
  const c = makeCard(G.cardStyle), g = c.getContext('2d');
  for (const k of G.cardStickers) {
    const im = itemImg(k.id); if (!im || !imgReady(im)) continue; const h = k.w * im.naturalHeight / im.naturalWidth;
    g.save(); g.translate(k.x, k.y); g.rotate(k.r); g.shadowColor = 'rgba(30,40,70,.12)'; g.shadowBlur = 2; g.shadowOffsetY = 1; g.drawImage(im, -k.w / 2, -h / 2, k.w, h); g.restore();
  }
  return c;
}

export function renderStickerLayer() {
  const L = $('pcStkLayer'); L.innerHTML = '';
  G.cardStickers.forEach((k, idx) => {
    const d = document.createElement('div'); d.className = 'stk';
    d.style.left = (k.x - k.w / 2) / CARD_W * 100 + '%'; d.style.width = k.w / CARD_W * 100 + '%';
    const im = itemImg(k.id), h = im && im.naturalWidth ? k.w * im.naturalHeight / im.naturalWidth : k.w;
    d.style.top = (k.y - h / 2) / CARD_H * 100 + '%'; d.style.transform = `rotate(${k.r}rad)`;
    d.innerHTML = '<img alt=""><button class="sx" title="撕掉">×</button>'; d.querySelector('img').src = ITEM[k.id].src;
    d.querySelector('.sx').addEventListener('click', e => { e.stopPropagation(); G.cardStickers.splice(idx, 1); renderStickerLayer(); });
    d.addEventListener('pointerdown', e => {
      if (e.target.classList.contains('sx')) return; e.preventDefault(); d.setPointerCapture(e.pointerId);
      const r = $('pcStage').getBoundingClientRect(), sx0 = e.clientX, sy0 = e.clientY, x0 = k.x, y0 = k.y;
      d.style.cursor = 'grabbing';
      const mv = ev => { k.x = clamp(x0 + (ev.clientX - sx0) / r.width * CARD_W, 20, CARD_W - 20); k.y = clamp(y0 + (ev.clientY - sy0) / r.height * CARD_H, 20, CARD_H - 20); d.style.left = (k.x - k.w / 2) / CARD_W * 100 + '%'; d.style.top = (k.y - h / 2) / CARD_H * 100 + '%'; };
      const up = () => { d.removeEventListener('pointermove', mv); d.removeEventListener('pointerup', up); d.style.cursor = ''; };
      d.addEventListener('pointermove', mv); d.addEventListener('pointerup', up);
    });
    L.append(d);
  });
}

export function renderPcPick() {
  const stamps = ITEMS.filter(o => o.kind === 'stamp' && col.owned[o.id]), stks = ITEMS.filter(o => o.kind === 'sticker' && col.owned[o.id]);
  const A = $('pcStamps'); A.innerHTML = '';
  const def = document.createElement('button'); def.className = 'pi def' + (G.set.cardStamp && col.owned[G.set.cardStamp] ? '' : ' on'); def.textContent = '默认'; def.dataset.stamp = ''; A.append(def);
  for (const o of stamps) { const b = document.createElement('button'); b.className = 'pi' + (G.set.cardStamp === o.id ? ' on' : ''); b.dataset.stamp = o.id; b.title = o.name; b.innerHTML = '<img alt="">'; b.querySelector('img').src = o.src; A.append(b); }
  if (!stamps.length) A.insertAdjacentHTML('beforeend', '<span class="empty">拆礼物收集邮票，就能换在这里</span>');
  const B = $('pcStks'); B.innerHTML = '';
  for (const o of stks) { const b = document.createElement('button'); b.className = 'pi'; b.dataset.stk = o.id; b.title = '点一下贴到贺卡上：' + o.name; b.innerHTML = '<img alt="">'; b.querySelector('img').src = o.src; B.append(b); }
  if (!stks.length) B.innerHTML = '<span class="empty">拆礼物收集贴纸，点一下就能贴到贺卡上，拖动换位置</span>';
}

export function addSticker(id) {
  const r = Math.random;   // 随机贴在雪地画面里，稍微歪一点
  G.cardStickers.push({ id, x: 160 + r() * 780, y: 160 + r() * 680, w: 150 + r() * 30, r: (r() - .5) * .5 }); renderStickerLayer();
}

export function renderCard() {
  cardCanvas = makeCard(G.cardStyle); $('pcImg').src = cardCanvas.toDataURL('image/png'); renderPcPick(); renderStickerLayer();
  for (const b of document.querySelectorAll('[data-pcs]')) b.classList.toggle('on', +b.dataset.pcs === G.cardStyle);
}

export async function cardAction(kind) {
  if (!cardCanvas) return;
  const out = exportCard(), url = out.toDataURL('image/png'), note = $('pcNote');
  if (NATIVE) { post({ type: kind + 'Image', data: url, rect: mapRect($('postcard').getBoundingClientRect()) }); return; }
  if (kind === 'save') {
    // 在 claude.ai 里用页面的下载能力；直接用浏览器打开时用普通下载
    const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
    const blob = await new Promise(r => out.toBlob(r, 'image/png'));
    if (dl) {
      try { await dl.save({ filename: 'Snow Focus 贺卡.png', data: blob }); note.textContent = '已保存'; }
      catch (e) { note.textContent = e && e.code === 'declined' ? '' : '这里存不了，在贺卡上点右键 → 存储图像'; }
    } else {
      try { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Snow Focus 贺卡.png'; document.body.appendChild(a); a.click(); a.remove(); note.textContent = '已开始下载'; }
      catch (e) { note.textContent = '在贺卡上点右键 → 存储图像'; }
    }
  } else if (kind === 'copy') {
    try { const blob = await new Promise(r => out.toBlob(r, 'image/png')); await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); note.textContent = '已复制，可以直接粘贴到微信、小红书'; }
    catch (e) { note.textContent = '这里不能直接复制，在贺卡上点右键 → 拷贝图像'; }
  }
}

export function render() {
  const g = lctx; g.clearRect(0, 0, RT.W, RT.H);
  smBoxes.length = 0;
  const top = G.set.onTop, held = o => !!RT.dragging && ((RT.dragging.k === 'tree' && o === tree) || (RT.dragging.k === 'sm' && RT.dragging.o === o));
  if (!top) {   // 不置顶：树和雪人待在桌面上，被窗口和 Dock 挡住（正在拖的那个除外）
    drawObjs(g, o => !held(o));
    g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    for (const e of RT.winOrder) { const r = e.r; g.beginPath(); if (g.roundRect) g.roundRect(r.x, r.y, r.w, r.h, RT.WIN_R); else g.rect(r.x, r.y, r.w, r.h); g.fill(); }
    if (RT.dockR) { g.beginPath(); if (g.roundRect) g.roundRect(RT.dockR.x, RT.dockR.y, RT.dockR.w, RT.dockR.h, DOCK_R); else g.rect(RT.dockR.x, RT.dockR.y, RT.dockR.w, RT.dockR.h); g.fill(); }
    g.restore();
  }
  for (let i = RT.winOrder.length - 1; i >= 0; i--) drawBank(g, RT.winOrder[i].s);
  if (RT.dockS) drawBank(g, RT.dockS);
  drawObjs(g, top ? () => true : held);
  RT.smBox = (smBoxes.find(b => b[0] === RT.sm) || [])[1] || null;
  g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = RT.grainPat; g.fillRect(0, 0, RT.W, RT.H); g.restore();
  ctx.clearRect(0, 0, RT.W, RT.H); ctx.drawImage(layer, 0, 0, RT.W, RT.H);
  drawRest();
}

// 被窗口挡住的地方（只在「不置顶」时有用）
export const covered = (x, y) => !G.set.onTop && (RT.winOrder.some(e => inBox(e.r, x, y)) || (!!RT.dockR && inBox(RT.dockR, x, y)));

export function drawObjs(g, pick) {
  if (pick(tree)) drawTree(g);
  for (const o of snowmen) {
    if (!pick(o)) continue;
    const gy = o.y == null ? Math.min(RT.H - 10, groundTop(o.x) + 6) : clamp(o.y, 120, RT.H - 10); let by = gy, tilt = 0;
    if (o.lift) { by = clamp(o.lift.y, 120, RT.H - 10); tilt = clamp(o.lift.vx * .004, -.25, .25); }
    else if (o.fall) { const p = clamp((RT.T - o.fall.t) / .35, 0, 1); by = gy - (1 - bounce(p)) * 10; if (p >= 1) o.fall = null; }   // 放下时轻轻落一下
    if (o.hop) { const p = (RT.T - o.hop) / .5; if (p >= 1) o.hop = null; else by -= Math.sin(p * Math.PI) * 26 * (1 - p * .3); }
    o.lifted = !!o.lift || !!o.fall || !!o.hop;
    g.save(); if (tilt) { g.translate(o.x, by); g.rotate(tilt); g.translate(-o.x, -by); }
    o._by = by; const box = drawSnowman(g, o, o.x, by, smSc(o), o.fill, o.anim, RT.T); g.restore();
    smBoxes.push([o, box]);
  }
}

export function drawRest() {
  drawField(ctx);
  for (const b of bits) {
    if (b.k === 'drip') { ctx.fillStyle = 'rgba(150,185,230,.85)'; const r = 2.2 * b.len + .6; ctx.beginPath(); ctx.moveTo(b.x, b.y - r * 2.2); ctx.quadraticCurveTo(b.x + r * 1.1, b.y - r * .2, b.x, b.y + r); ctx.quadraticCurveTo(b.x - r * 1.1, b.y - r * .2, b.x, b.y - r * 2.2); ctx.fill(); continue; }
    if (b.k === 'starland') { const tw = .7 + .3 * Math.sin(RT.T * 3.2 + b.ph); ctx.globalAlpha = clamp(b.life * 2.2, 0, 1) * tw; const s = b.r; ctx.save(); ctx.translate(b.x, b.y - s * .6); ctx.rotate(b.rot); ctx.drawImage(b.spr, -s * 3, -s * 3, s * 6, s * 6); ctx.restore(); continue; }
    const spr = SPR.dot[b.spr % 8]; ctx.globalAlpha = clamp(b.life * 1.5, 0, 1);
    if (b.k === 'chunk') { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot); ctx.drawImage(spr, -b.w * 1.15, -b.h * 1.15, b.w * 2.3, b.h * 2.3); ctx.restore(); continue; }
    const d = b.r * 4.6; ctx.drawImage(spr, b.x - d / 2, b.y - d / 2, d, d);
  }
  ctx.globalAlpha = 1;
  // 雪下在桌面上、窗口后面：飘到窗口（和 Dock）范围里的雪花被挡住不画；落在窗口顶边上的照常积起来
  // 休息时整个屏幕变成雪地（写字）就不用挡了
  const hide = G.fieldA > .3 ? [] : RT.winOrder.map(e => e.r).concat(RT.dockR ? [RT.dockR] : []);
  for (const f of flakes) {
    let behind = false;
    for (const r of hide) if (f.x > r.x && f.x < r.x + r.w && f.y > r.y + 3 && f.y < r.y + r.h) { behind = true; break; }
    if (behind) continue;
    const ty = TYPES[f.type], s = f.size; ctx.globalAlpha = f.a;
    if (f.type === 'star') { f.rot += f.vr * .016; ctx.globalAlpha = f.a * (.78 + .22 * Math.sin(f.t * 4 + f.ph)); ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.drawImage(f.spr, -s * 3, -s * 3, s * 6, s * 6); ctx.restore(); continue; }
    if (ty.streak) { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(Math.atan2(f.vy, f.vxNow || 0) - Math.PI / 2); ctx.drawImage(f.spr, -s * 1.6, -s * 4.5, s * 3.2, s * 9); ctx.restore(); }
    else ctx.drawImage(f.spr, f.x - s * 2, f.y - s * 2, s * 4, s * 4);
  }
  ctx.globalAlpha = 1;
  drawKnob(ctx);
}

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {   G.cardStickers = [];
}
