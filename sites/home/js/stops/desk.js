/* Every day, second half: the desk. Words about studying Japanese, then the camera leans over the empty page and it is yours. */
import { $, $$, part, smooth } from '../lib.js';
import { brush } from '../glyph.js';
import { createPad } from '../pad.js';
import { frame, between, toPicture, toScreen, size } from '../view.js';

export default async function desk(room, { s, el, spots }) {
  const { stage, surfaces, invalidate, still, walk } = room, [base, data] = await Promise.all([stage.load(`media/${size.tall ? s.tall : s.still}.webp`), brush()]);
  let A, B, now, stale = true, q = 0, k = 0; const resize = () => { A = frame(s.view); B = frame(s.lean); }; resize();
  spots.skip = ['notebook', 'pen', 'monitor', 'lamp'];            // here the notebook is for writing, not a door, and the light stays on
  const say = $('.heard', el), pick = $('.pick', el), glyph = $('.char', el), mean = $('.mean', el), ui = $('.write', el), talk = $('.words', el), paper = surfaces.page;
  paper.tex = stage.texture(null); paper.alpha = 1;

  const LINES = { good: 'Good. Next stroke.', no: 'Not that way. Start at the red dot.', done: '<span lang="ja">もう一度</span> Once more, or the next one.' };
  const pad = createPad(data, { change: () => { stale = true; }, say: (what, ch) => { say.innerHTML = LINES[what]; if (what === 'done') $(`button[data-c="${ch.c}"]`, pick).classList.add('got'); },
    picked: ch => { glyph.textContent = ch.c; mean.textContent = `${ch.read}, ${ch.means}`; $$('button', pick).forEach(b => b.setAttribute('aria-pressed', b.dataset.c === ch.c)); say.textContent = 'Start at the red dot.'; } });
  const order = ['日', '毎', '見', '目', 'あ', 'み', 'る', '作', '読', '話'];
  pick.innerHTML = order.map(c => { const d = data.chars.find(x => x.c === c); return `<li><button type="button" lang="ja" data-c="${c}" aria-label="${c}, ${d.read}, ${d.means}">${c}</button></li>`; }).join('');
  await document.fonts.load('20px Dela', '1日'); pad.choose(order[0]);
  pick.addEventListener('click', e => { const c = e.target.closest('button')?.dataset.c; if (c) pad.choose(c); });
  el.addEventListener('click', e => { const b = e.target.closest('[data-b]')?.dataset.b; if (b === 'show') pad.demo(); if (b === 'clear') pad.clear(); if (b === 'next') pad.choose(order[(order.indexOf(pad.ch.c) + 1) % order.length]); });

  /* from a point on the glass to a point on the curved page: find the small triangle it falls in */
  const { grid, rows: R, cols: C } = spots.page, uv = i => [(i % C) / (C - 1), Math.floor(i / C) / (R - 1)];
  const onPage = (x, y, loose) => { const [px, py] = toPicture(now, x, y); let best = null, near = 1e9;
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) { const i = r * C + c; for (const T of [[i, i + 1, i + C], [i + C + 1, i + C, i + 1]]) { const [a, b, d] = T.map(n => grid[n]), D = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]), m = ((px - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (py - a[1])) / D, n = ((b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1])) / D, out = Math.max(0, -m, -n, m + n - 1); if (out < near) { near = out; const [A0, B0, D0] = T.map(uv); best = [A0[0] + m * (B0[0] - A0[0]) + n * (D0[0] - A0[0]), A0[1] + m * (B0[1] - A0[1]) + n * (D0[1] - A0[1])]; } } }
    return near < 1e-6 || loose ? best : null; };
  const offPage = ([u, v]) => { const x = u * (C - 1), y = v * (R - 1), c = Math.min(C - 2, x | 0), r = Math.min(R - 2, y | 0), a = x - c, b = y - r, p = (i, j) => grid[(r + j) * C + c + i], f = n => (p(0, 0)[n] * (1 - a) + p(1, 0)[n] * a) * (1 - b) + (p(0, 1)[n] * (1 - a) + p(1, 1)[n] * a) * b; return toScreen(now, [f(0), f(1)]); };

  const sheet = $('.page', el), rim = []; for (let c = 0; c < C; c++) rim.push(grid[c]); for (let r = 1; r < R; r++) rim.push(grid[r * C + C - 1]); for (let c = C - 2; c >= 0; c--) rim.push(grid[(R - 1) * C + c]); for (let r = R - 2; r > 0; r--) rim.push(grid[r * C]);
  let live = false;
  sheet.addEventListener('touchstart', e => { const t = e.touches[0], p = onPage(t.clientX, t.clientY); if (e.touches.length === 1 && p && pad.byDot(p)) e.preventDefault(); }, { passive: false });
  sheet.addEventListener('pointerdown', e => { const p = onPage(e.clientX, e.clientY); if (!p || e.button || e.pointerType === 'touch' && !pad.byDot(p)) return; e.preventDefault(); sheet.setPointerCapture(e.pointerId); live = true; pad.down(p, e.timeStamp); });
  sheet.addEventListener('pointermove', e => { if (!live) { if (e.pointerType === 'mouse') pad.hover(onPage(e.clientX, e.clientY)); return; } const many = e.getCoalescedEvents?.() ?? []; for (const m of many.length ? many : [e]) pad.move(onPage(m.clientX, m.clientY, true), m.timeStamp); });
  sheet.addEventListener('pointerup', () => { if (live) { live = false; pad.up(); } }); sheet.addEventListener('pointercancel', () => { live = false; pad.cancel(); }); sheet.addEventListener('pointerleave', () => { if (!live) pad.hover(null); });

  let shown = 0;
  const stop = {
    resize, offPage, pad,
    plate(at) { q = at; k = smooth(part(at, .12, .92)); now = between(A, B, k); return { base, view: now, sway: 1 - k }; },
    seen(v) { now = v; },
    /* the words make room as the camera leans in */
    beat(at, inn) { const w = inn < 1 ? 1 : 1 - part(at, .02, .3), u = inn < 1 ? 0 : part(at, .72, .98); talk.style.opacity = w; talk.inert = w < .5; talk.style.visibility = w ? '' : 'hidden'; ui.style.opacity = inn === 1 ? Math.max(u, .004) : u; ui.inert = u < .5; ui.style.visibility = u || inn === 1 ? '' : 'hidden';      // .004: painted while nothing moves, so its first real frame is not late
     
      sheet.style.clipPath = inn === 1 ? `polygon(${rim.map(p => toScreen(now, p).map(v => v.toFixed(1) + 'px').join(' ')).join(',')})` : 'polygon(0 0,0 0,0 0)';
      if (u === 1 && !shown && !still) { shown = 1; if (!pad.writing) pad.demo(); } },
    tick() { if (!stale) return false; stale = false; paper.tex.set(pad.page); return true; }
  };
  /* painted once while nothing moves, so that arriving here does not cost a frame */
  if (room.walk.at().stop !== s) { const warm = () => { if (!room.walk.resting()) return setTimeout(warm, 400); el.classList.add('warm'); setTimeout(() => el.classList.remove('warm'), 250); }; setTimeout(warm, 300); }
  return stop;
}
