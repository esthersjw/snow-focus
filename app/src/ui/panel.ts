// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// ui/panel.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from '../core/runtime';
import { $, NATIVE, clamp, post, store } from '../core/util';
import { SAFE, floorY } from '../core/canvas';
import { TREES } from '../snow/types';
import { G, mins, saveSettings } from '../core/state';
import { saveSnowman, snowmen } from '../snow/surface';
import { sendHits } from '../input/pointer';
import { ACCS, addSnowman, removeSnowman, strokes } from '../rest/restModes';
import { ITEM, TH, TW, closeGiftOpen, col, drawTreeTo, giftCount, renderAlbum, toggleAlbum } from '../gifts/gifts';
import { FW, fwApply, safeBox } from './floatWindows';
import { WISHES, itemSrc, onWishChange, toggleWish, wish, wishCount, wishNew } from './wish';
import { drawSnowman } from '../snowman/snowman';
import { wrRebuild } from '../rest/writing';
import { addSticker, cardAction, renderCard, showCard } from '../postcard/postcard';
import { setSetting, toggleGallery, togglePanel } from './emit';
import { quickOpen, renderQuick, toggleQuick } from './quickMenu';
import { toggleCredits } from '../sound/sound';
import { toast } from './toast';

// 这些在 init() 里才算出值
export let smCard, wrCard, restPill;

export function updateCards() {
  const k = G.phase === 'rest' ? G.restKind : null;
  smCard.classList.toggle('hidden', k !== 'snowman'); wrCard.classList.toggle('hidden', k !== 'write'); restPill.classList.toggle('hidden', k !== 'melt');
  if (k === 'snowman') { positionSmCard(); refreshSmCard(); }
  if (k === 'write') { wrCard.classList.toggle('hidden', G.card); for (const b of document.querySelectorAll('[data-brush]')) b.classList.toggle('on', +b.dataset.brush === G.brush); }
}

export function positionSmCard() {
  const left = RT.sm.x + 130 > RT.W - 330 ? RT.sm.x - 140 - 300 : RT.sm.x + 110;
  smCard.style.left = clamp(left, 12, RT.W - 312) + 'px'; const fy = RT.sm.y == null ? floorY() : RT.sm.y; smCard.style.bottom = clamp(RT.H - fy + 20, SAFE.b + 12, Math.max(SAFE.b + 12, RT.H - smCard.offsetHeight - SAFE.t - 10)) + 'px';
}

export function refreshSmCard() {
  for (const b of document.querySelectorAll('[data-balls]')) b.classList.toggle('on', +b.dataset.balls === RT.sm.balls);
  for (const b of document.querySelectorAll('[data-face]')) b.classList.toggle('on', b.dataset.face === RT.sm.face);
  for (const b of document.querySelectorAll('[data-acc]')) b.classList.toggle('on', !!RT.sm.acc[b.dataset.acc]);
  $('smSize').value = Math.round((RT.sm.s || 1) * 100);
}

const flake = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}"><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/></svg>`;

export function updatePanel(st) {
  $('pPhase').textContent = st.phase; $('pTime').textContent = st.time;
  if (!NATIVE) $('sfItem').textContent = st.title === '❄︎' ? '❄︎ Snow Focus' : st.title;
  const main = $('pMain'); main.textContent = G.phase === 'focus' ? '暂停' : G.phase === 'paused' ? '继续' : '开始下雪';
  main.disabled = G.phase === 'rest' || G.phase === 'full'; $('pSkip').disabled = G.phase === 'idle'; $('pStop').disabled = G.phase === 'idle';
  $('pCtl').classList.toggle('run', G.phase !== 'idle');
  for (const b of document.querySelectorAll('#panel [data-set]')) b.classList.toggle('on', G.set[b.dataset.set] === b.dataset.val);
  for (const b of document.querySelectorAll('[data-toggle]')) b.classList.toggle('on', !!G.set[b.dataset.toggle]);
  if (quickOpen) renderQuick(st);
  if (document.activeElement !== $('treeSize')) $('treeSize').value = Math.round((G.set.treeS || 1) * 100);
  // 今天的轮次：四朵雪花攒满就是长休息
  const inRound = G.phase === 'focus' || G.phase === 'paused', r = G.rounds % 4, longNow = G.rounds > 0 && r === 0 && (G.phase === 'full' || G.phase === 'rest');
  $('pDots').innerHTML = [0, 1, 2, 3].map(i => flake(longNow || i < r)).join('');
  $('pLong').textContent = longNow ? '这次是长休息' : (4 - r === 1 ? (inRound ? '这轮之后长休息' : '下一轮之后长休息') : '再 ' + (4 - r) + ' 轮长休息');
  $('pRound').textContent = G.rounds || inRound ? '今天第 ' + (G.rounds + (inRound ? 1 : 0)) + ' 轮' : '';
  // 时长：自己定
  const c = G.set.custom || [25, 5, 15];
  for (const o of document.querySelectorAll('[data-out]')) o.innerHTML = c[+o.dataset.out] + '<small>分</small>';
  $('cSum').textContent = c[0] + ' 分 · 休 ' + c[1];
  const cb = $('cBar').children; cb[0].style.flex = c[0]; cb[1].style.flex = c[1];
  $('pCustom').classList.toggle('open', G.set.preset === 'custom');
  $('dockNote').textContent = G.dockNote;
  renderCol();
}

// 收藏：冬日清单 + 收藏册
export function renderCol() {
  const got = wishCount(), fresh = wishNew().length;
  $('wishCount').textContent = `已经发现 ${got} / ${WISHES.length}`; $('wishProg').style.width = got / WISHES.length * 100 + '%';
  const doneIds = Object.keys(store.get('wish', {}) || {}), show = (doneIds.length ? WISHES.filter(w => doneIds.includes(w.id)) : WISHES).slice(0, 2);
  $('wishStack').innerHTML = show.map((w, i) => `<img src="${itemSrc(w.item)}" style="left:${i * 20}px;top:${i ? 0 : 6}px;transform:rotate(${i ? 6 : -8}deg);${doneIds.length ? '' : 'filter:brightness(0);opacity:.12'}">`).join('');
  const owned = Object.keys(col.owned || {}), n = owned.length;
  $('alCount').textContent = n ? `${n} 张邮票和贴纸` : '拆礼物得到的邮票和贴纸放在这里';
  $('alStack').innerHTML = owned.slice(-2).map((id, i) => ITEM[id] ? `<img src="${ITEM[id].src}" style="left:${i * 20}px;top:${i ? 0 : 6}px;transform:rotate(${i ? 6 : -8}deg)">` : '').join('');
  const badge = $('colBadge'); badge.textContent = fresh; badge.classList.toggle('hidden', !fresh);
  $('pToday').textContent = [giftCount() ? '树下有 ' + giftCount() + ' 个礼物没拆，点树就能拆' : '', snowmen.length ? '桌面上有 ' + snowmen.length + ' 个雪人' : ''].filter(Boolean).join(' · ');
}

// ---------- 翻面、抽屉、高度 ----------
export let openChip = null;

export function flipPanel(on) {
  const el = $('panel'); el.classList.remove('hint'); el.classList.toggle('flipped', on == null ? !el.classList.contains('flipped') : !!on); fitPanel();
}

export function setChip(k) {
  openChip = openChip === k ? null : k;
  for (const c of document.querySelectorAll('[data-chip]')) c.classList.toggle('on', c.dataset.chip === openChip);
  for (const p of document.querySelectorAll('.dPane')) p.classList.toggle('on', p.dataset.pane === openChip);
  $('pDrawer').classList.toggle('open', !!openChip);
  if (openChip === 'col') renderCol();
  snowTiles();
}

/** 面板高度跟着当前那一面走；放不下就在里面滚动 */
export function fitPanel() {
  const el = $('panel'), inner = $('pInner'), st = FW.panel; if (el.classList.contains('hidden')) return;
  if (st && st.cur && st.cur.h != null) { inner.style.height = ''; return; }   // 用户拖过大小：两面都铺满
  const face = el.classList.contains('flipped') ? $('pBack') : $('pFront'), body = face.querySelector('.fwBody');
  const nat = face.querySelector('.whead').offsetHeight + face.querySelector('.pCont').offsetHeight + (parseFloat(getComputedStyle(body).paddingBottom) || 0);
  const h = Math.ceil(Math.min(nat, safeBox().h));
  if (inner.style.height !== h + 'px') { inner.style.height = h + 'px'; if (st && st.cur) st.cur = fwApply('panel', st.cur); sendHits(true); }
}

/** 面板打开时调用：第一次打开轻轻翻一下，告诉人它能翻面 */
export function panelOpened() {
  fitPanel(); snowTiles();
  if (!store.get('flipHint', false)) { store.set('flipHint', true); const el = $('panel'); el.classList.add('hint'); setTimeout(() => el.classList.remove('hint'), 2200); }
}

// 雪的小方格：每格里真的在下那种雪（只在抽屉打开时动）
let tiles = null, tileRaf = 0, tileLast = 0;
export function snowTiles() {
  const want = G.panel && openChip === 'snow' && !$('panel').classList.contains('flipped');
  if (!want) { if (tileRaf) cancelAnimationFrame(tileRaf); tileRaf = 0; return; }
  if (!tiles) tiles = [...document.querySelectorAll('canvas[data-anim]')].map(c => {
    const k = c.dataset.anim, n = { flurry: 9, powder: 22, graupel: 14, squall: 30 }[k];
    return { c, k, ps: Array.from({ length: n }, () => ({ x: Math.random() * 140, y: Math.random() * 112, r: k === 'flurry' ? 1.6 + Math.random() * 1.4 : k === 'graupel' ? 2.2 + Math.random() : 1.4 + Math.random() * 1.6, v: 0, ph: Math.random() * 6 })) };
  });
  if (!tileRaf) { tileLast = performance.now(); tileRaf = requestAnimationFrame(tileTick); }
}
function tileTick(now) {
  const dt = Math.min(.05, (now - tileLast) / 1000); tileLast = now;
  for (const a of tiles) {
    const g = a.c.getContext('2d'); g.clearRect(0, 0, 140, 112); g.fillStyle = 'rgba(255,255,255,.92)'; g.strokeStyle = 'rgba(255,255,255,.9)';
    for (const p of a.ps) {
      p.ph += dt;
      if (a.k === 'flurry') { p.y += 14 * dt; p.x += Math.sin(p.ph * 1.3) * 10 * dt; }
      else if (a.k === 'powder') { p.y += 34 * dt; p.x += Math.sin(p.ph * 2) * 6 * dt; }
      else if (a.k === 'graupel') { p.v += 260 * dt; p.y += p.v * dt; if (p.y > 104) { p.y = 104; p.v = -p.v * .35; if (Math.abs(p.v) < 20) { p.y = -5; p.v = 60 + Math.random() * 40; p.x = Math.random() * 140; } } }
      else { p.y += 70 * dt; p.x += 95 * dt; }
      if (p.y > 118) { p.y = -6; p.x = a.k === 'squall' ? Math.random() * 140 - 60 : Math.random() * 140; }
      if (p.x > 146) p.x -= 152;
      if (a.k === 'squall') { g.lineWidth = p.r; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - 7, p.y - 5); g.stroke(); }
      else { g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
    }
  }
  tileRaf = requestAnimationFrame(tileTick);
}

export function renderGallery() {
  const box = $('gTrees'), F = +$('gSnow').value / 100, R = +$('gRounds').value;
  if (!box.children.length) for (const k of Object.keys(TREES)) box.insertAdjacentHTML('beforeend', '<div class="tc" data-tree="' + k + '"><canvas width="' + TW * 2 + '" height="' + TH * 2 + '"></canvas><b>' + TREES[k] + '</b><button class="btn" data-set="tree" data-val="' + k + '">用这棵</button></div>');
  for (const el of box.children) {
    const k = el.dataset.tree, c = el.querySelector('canvas'), g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(2, 0, 0, 2, TW, (TH - 8) * 2);
    drawTreeTo(g, k, F, R); el.classList.toggle('on', G.set.tree === k);
  }
}

export let nameT = 0;

/** 启动时按原来的顺序执行（由 main.ts 依次调用） */
export function init() {
  // ---------- 面板与卡片 ----------
  smCard = $('smCard');
  wrCard = $('wrCard');
  restPill = $('restPill');

  for (const [key, name] of ACCS) {
    const b = document.createElement('button'); b.className = 'acc'; b.dataset.acc = key;
    const c = document.createElement('canvas'); c.width = 88; c.height = 92; b.appendChild(c);
    const t = document.createElement('span'); t.textContent = name; b.appendChild(t); $('accGrid').appendChild(b);
    const g = c.getContext('2d'); g.scale(2, 2); drawSnowman(g, { balls: 2, acc: { [key]: true }, face: 'dots' }, 22, 43, .36, 0, null, 0);
  }

  // 背面的卡片和抽屉高度变化时，面板跟着变
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => fitPanel()); for (const c of document.querySelectorAll('#panel .pCont')) ro.observe(c); }
  window.addEventListener('resize', () => fitPanel());
  onWishChange(() => { renderCol(); });
  { const it = (window.SNOW_TREES?.items || []).find(o => o.id === 'bs4'); if (it) $('pStamp').src = it.src; const d = new Date(); $('pPostmark').innerHTML = 'SNOW<br>FOCUS<br>' + (d.getMonth() + 1) + '·' + d.getDate(); }
   $('pcMsg').addEventListener('input', e => { G.cardMsg = e.target.value; clearTimeout(nameT); nameT = setTimeout(renderCard, 250); });

  $('pcName').addEventListener('input', e => { G.set.author = e.target.value.trim(); saveSettings(); clearTimeout(nameT); nameT = setTimeout(renderCard, 250); });

  $('gSnow').addEventListener('input', renderGallery);
   $('gRounds').addEventListener('input', renderGallery);

  document.addEventListener('click', e => {
    const t = e.target.closest('button, a[data-link]'); if (!t) return;
    if (t.dataset.q === 'more') { toggleQuick(false); togglePanel(true); }
    if (t.dataset.pflip != null) flipPanel();
    if (t.dataset.chip) setChip(t.dataset.chip);
    if (t.dataset.wish === 'open') toggleWish(true);
    if (t.dataset.wish === 'close') toggleWish(false);
    if (t.dataset.step) {
      const [i, d] = t.dataset.step.split(':').map(Number), lim = [[5, 180, 5], [1, 60, 1], [5, 90, 5]][i], c = (G.set.custom || [25, 5, 15]).slice();
      c[i] = Math.max(lim[0], Math.min(lim[1], Math.round(c[i] / lim[2]) * lim[2] + d * lim[2])); G.set.custom = c; setSetting('preset', 'custom');
    }
    if (t.dataset.q === 'album') { toggleQuick(false); toggleAlbum(true); }
    if (t.dataset.cmd) { const inQ = !!t.closest('#quick'); SnowApp.command(t.dataset.cmd); if (inQ) toggleQuick(false); }
    if (t.dataset.set) { SnowApp.command('set', t.dataset.set + ':' + t.dataset.val); if (G.gallery) renderGallery(); }
    if (t.dataset.toggle) SnowApp.command('set', t.dataset.toggle + ':toggle');
    if (t.dataset.link) { if (NATIVE) post({ type: 'open', url: t.dataset.link }); else window.open(t.dataset.link, '_blank', 'noopener'); }
    if (t.dataset.try) SnowApp.command('try', t.dataset.try);
    if ((t.dataset.balls || t.dataset.face || t.dataset.acc) && !snowmen.includes(RT.sm)) addSnowman();   // 都推倒了以后再点装扮：先堆一个新的
    if (t.dataset.balls) { if (+t.dataset.balls >= 3) wish('sm3'); RT.sm.balls = +t.dataset.balls; RT.sm.anim.balls = RT.T; saveSnowman(); refreshSmCard(); }
    if (t.dataset.face) { RT.sm.face = t.dataset.face; saveSnowman(); refreshSmCard(); RT.dirty = true; }
    if (t.dataset.acc) {
      const k = t.dataset.acc, on = !RT.sm.acc[k];
      if (on && k === 'bucket') RT.sm.acc.beanie = false; if (on && k === 'beanie') RT.sm.acc.bucket = false;
      if (on && k === 'scarf') RT.sm.acc.muffler = false; if (on && k === 'muffler') RT.sm.acc.scarf = false;
      RT.sm.acc[k] = on; if (on) RT.sm.anim[k] = RT.T; saveSnowman(); refreshSmCard(); RT.dirty = true;
    }
    if (t.dataset.sm === 'new') { addSnowman(); toast('又堆了一个，现在有 ' + snowmen.length + ' 个雪人'); }
    if (t.dataset.sm === 'remove') removeSnowman(RT.sm);
    if (t.dataset.wr === 'clear') { strokes.length = 0; if (RT.fw) RT.fw.reset(); RT.dirty = true; }
    if (t.dataset.wr === 'undo') { strokes.pop(); if (RT.fw) wrRebuild(RT.fw, strokes); RT.dirty = true; }
    if (t.dataset.wr === 'card') { if (!strokes.length) toast('先在雪地上写点什么吧'); else { wish('write'); showCard(true); } }
    if (t.dataset.brush) { G.brush = +t.dataset.brush; updateCards(); }
    if (t.dataset.pcs) { G.cardStyle = +t.dataset.pcs; renderCard(); }
    if (t.dataset.stamp != null && t.closest('#pcStamps')) { G.set.cardStamp = t.dataset.stamp; saveSettings(); renderCard(); }
    if (t.dataset.stk) addSticker(t.dataset.stk);
    if (t.dataset.al === 'open') toggleAlbum(true);
    if (t.dataset.al === 'close') toggleAlbum(false);
    if (t.dataset.alk) { RT.alKind = t.dataset.alk; renderAlbum(); }
    if (t.dataset.go === 'close') closeGiftOpen();
    if (t.dataset.go === 'album') { closeGiftOpen(); toggleAlbum(true); }
    if (t.dataset.pc === 'close' || t.dataset.pc === 'again') { showCard(false); updateCards(); }
    if (t.dataset.pc === 'save' || t.dataset.pc === 'copy' || t.dataset.pc === 'share') { wish('card'); cardAction(t.dataset.pc); }
  });

  document.addEventListener('keydown', e => { if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; if (e.key === 'z' && (e.metaKey || e.ctrlKey) && G.restKind === 'write' && !G.card) { strokes.pop(); if (RT.fw) wrRebuild(RT.fw, strokes); RT.dirty = true; return; } if (e.key === 'Escape') { if (!$('credits').classList.contains('hidden')) { toggleCredits(false); return; } if (!$('wishWin').classList.contains('hidden')) { toggleWish(false); return; } if (quickOpen) { toggleQuick(false); return; } if (!$('giftOpen').classList.contains('hidden')) { closeGiftOpen(); return; } if (!$('album').classList.contains('hidden')) { toggleAlbum(false); return; } if (G.card) { showCard(false); updateCards(); return; } if (G.gallery) toggleGallery(false); else if (G.panel) togglePanel(false); } });
}
