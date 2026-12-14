// @ts-nocheck
// TODO 待补类型：照 core/util.ts 的样子给这个模块补上类型后，删掉上面那行
// ui/panel.ts —— 由旧版单文件脚本拆出来的模块
import { RT } from '../core/runtime';
import { $, NATIVE, clamp, post } from '../core/util';
import { SAFE, floorY } from '../core/canvas';
import { TREES } from '../snow/types';
import { G, mins, saveSettings } from '../core/state';
import { saveSnowman, snowmen } from '../snow/surface';
import { ACCS, addSnowman, removeSnowman, strokes } from '../rest/restModes';
import { TH, TW, closeGiftOpen, drawTreeTo, giftCount, renderAlbum, toggleAlbum } from '../gifts/gifts';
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

export function updatePanel(st) {
  $('pPhase').textContent = st.phase; $('pTime').textContent = st.time;
  if (!NATIVE) $('sfItem').textContent = st.title === '❄︎' ? '❄︎ Snow Focus' : st.title;
  const p = (G.phase === 'focus' || G.phase === 'paused' || G.phase === 'rest') ? G.elapsed / G.dur : (G.phase === 'full' ? 1 : 0);
  $('pBar').style.width = (clamp(p, 0, 1) * 100).toFixed(1) + '%';
  const main = $('pMain'); main.textContent = G.phase === 'focus' ? '暂停' : G.phase === 'paused' ? '继续' : '开始下雪';
  main.disabled = G.phase === 'rest' || G.phase === 'full'; $('pSkip').disabled = G.phase === 'idle'; $('pStop').disabled = G.phase === 'idle';
  for (const b of document.querySelectorAll('#panel [data-set]')) b.classList.toggle('on', G.set[b.dataset.set] === b.dataset.val);
  for (const b of document.querySelectorAll('[data-toggle]')) b.classList.toggle('on', !!G.set[b.dataset.toggle]);
  if (quickOpen) renderQuick(st);
  if (document.activeElement !== $('treeSize')) $('treeSize').value = Math.round((G.set.treeS || 1) * 100);
  { const m = mins(); for (const inp of document.querySelectorAll('[data-dur]')) if (document.activeElement !== inp) inp.value = Math.round(m[+inp.dataset.dur] * 10) / 10; $('durRow').classList.toggle('off', G.set.preset !== 'custom'); }
  $('dockNote').textContent = G.dockNote;
  $('pToday').textContent = [giftCount() ? '树下 ' + giftCount() + ' 个礼物没拆' : '', snowmen.length ? snowmen.length + ' 个雪人' : ''].filter(Boolean).join(' · ');
  $('pRound').textContent = G.rounds ? '今天第 ' + (G.rounds + (G.phase === 'focus' || G.phase === 'paused' ? 1 : 0)) + ' 轮' : '';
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

  for (const inp of document.querySelectorAll('[data-dur]')) {
    inp.addEventListener('focus', () => { if (G.set.preset !== 'custom') { G.set.custom = mins().map(v => Math.max(1, Math.round(v))); setSetting('preset', 'custom'); } });
    inp.addEventListener('change', () => {
      const i = +inp.dataset.dur, lim = [180, 60, 90][i], v = Math.max(1, Math.min(lim, Math.round(+inp.value || 0)));
      inp.value = v; const c = (G.set.custom || [25, 5, 15]).slice(); c[i] = v; G.set.custom = c; setSetting('preset', 'custom');
      toast(i === 0 ? `专注改成 ${v} 分钟，下一轮开始生效` : `${i === 1 ? '短' : '长'}休息改成 ${v} 分钟`);
    });
  }
   $('pcMsg').addEventListener('input', e => { G.cardMsg = e.target.value; clearTimeout(nameT); nameT = setTimeout(renderCard, 250); });

  $('pcName').addEventListener('input', e => { G.set.author = e.target.value.trim(); saveSettings(); clearTimeout(nameT); nameT = setTimeout(renderCard, 250); });

  $('gSnow').addEventListener('input', renderGallery);
   $('gRounds').addEventListener('input', renderGallery);

  document.addEventListener('click', e => {
    const t = e.target.closest('button, a[data-link]'); if (!t) return;
    if (t.dataset.q === 'more') { toggleQuick(false); togglePanel(true); }
    if (t.dataset.q === 'album') { toggleQuick(false); toggleAlbum(true); }
    if (t.dataset.cmd) { const inQ = !!t.closest('#quick'); SnowApp.command(t.dataset.cmd); if (inQ) toggleQuick(false); }
    if (t.dataset.set) { SnowApp.command('set', t.dataset.set + ':' + t.dataset.val); if (G.gallery) renderGallery(); }
    if (t.dataset.toggle) SnowApp.command('set', t.dataset.toggle + ':toggle');
    if (t.dataset.link) { if (NATIVE) post({ type: 'open', url: t.dataset.link }); else window.open(t.dataset.link, '_blank', 'noopener'); }
    if (t.dataset.try) SnowApp.command('try', t.dataset.try);
    if ((t.dataset.balls || t.dataset.face || t.dataset.acc) && !snowmen.includes(RT.sm)) addSnowman();   // 都推倒了以后再点装扮：先堆一个新的
    if (t.dataset.balls) { RT.sm.balls = +t.dataset.balls; RT.sm.anim.balls = RT.T; saveSnowman(); refreshSmCard(); }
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
    if (t.dataset.wr === 'card') { if (!strokes.length) toast('先在雪地上写点什么吧'); else showCard(true); }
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
    if (t.dataset.pc === 'save' || t.dataset.pc === 'copy' || t.dataset.pc === 'share') cardAction(t.dataset.pc);
  });

  document.addEventListener('keydown', e => { if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; if (e.key === 'z' && (e.metaKey || e.ctrlKey) && G.restKind === 'write' && !G.card) { strokes.pop(); if (RT.fw) wrRebuild(RT.fw, strokes); RT.dirty = true; return; } if (e.key === 'Escape') { if (!$('credits').classList.contains('hidden')) { toggleCredits(false); return; } if (quickOpen) { toggleQuick(false); return; } if (!$('giftOpen').classList.contains('hidden')) { closeGiftOpen(); return; } if (!$('album').classList.contains('hidden')) { toggleAlbum(false); return; } if (G.card) { showCard(false); updateCards(); return; } if (G.gallery) toggleGallery(false); else if (G.panel) togglePanel(false); } });
}
