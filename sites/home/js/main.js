/* main.js: puts the room together. Picture first, then the walk, then what lies on the desk and the wall. */
import { gsap, $, $$, clamp, mix, part, smooth, json, square, project } from './lib.js';
import { STOPS, FILMS, NAME_KANA } from './stops.js';
import { createStage, sheet } from './stage.js';
import { measure, size, frame, between, zoom, DRIFT } from './view.js';
import { createWalk } from './walk.js';
import { createFilm, bend } from './film.js';
import { createObjects } from './objects.js';
import { createFace } from './face.js';
import { createMusic } from './music.js';

const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const giveUp = e => { if (e) console.warn('The still version is shown:', e.message || e); root.classList.remove('js', 'opening'); };
const stage = (() => { try { return createStage($('#room')); } catch (e) { giveUp(e); return null; } })();
if (stage) boot().catch(giveUp); else giveUp();

async function boot() {
  let dirty = true; const invalidate = () => { dirty = true; };
  $$('[data-kana]').forEach(e => { e.textContent = NAME_KANA; });
  measure(); stage.resize();
  /* a stop whose last picture is not the one the next film starts from needs a little more track to get back to it */
  const order = STOPS.filter(s => s.built); order.forEach((s, i) => { if (s.tail && !still && !size.tall && FILMS[`${s.spots}-${order[i + 1]?.spots}`]) s.len += s.tail; });
  for (const s of order) if (s.short && (still || size.tall)) Object.assign(s, s.short);
  const walk = createWalk({ still, track: $('#track') }), films = {}, live = new Map();
  /* things with a face of their own: whatever is drawn on the monitor and on the empty page is carried along by the camera */
  const surfaces = { screen: { mode: 'glow', alpha: 0, mesh: sheet(9, 9), tex: null }, page: { mode: 'ink', alpha: 0, mesh: sheet(9, 17), tex: null }, phone: { mode: 'glow', alpha: 0, mesh: sheet(9, 5), tex: null, shape: [.115, 2.2, .012, 0] } };
  const objects = createObjects({ stage, root: $('#doors'), label: $('#label'), invalidate, act });
  function act(a) { live.get(walk.at().stop?.id)?.act?.(a); }
  const lampButton = $('#lamp'), tell = on => { lampButton.setAttribute('aria-pressed', on); $('span', lampButton).textContent = on ? 'on' : 'off'; }; lampButton.addEventListener('click', () => act('lamp'));
  const room = { tell, stage, walk, surfaces, still, size, invalidate, objects, go, stops: live, music: createMusic($('#music')) };

  /* ---------- stops, loaded when the walk comes near ---------- */
  const loading = new Map();
  function need(s) {
    if (!loading.has(s.id)) loading.set(s.id, (async () => {
      const [spots, mod] = await Promise.all([json(`data/spots/${size.tall ? 'p_' : ''}${s.spots}.json`), import(`./stops/${s.file}.js`)]), el = $('#' + s.id), S = { s, el, spots };
      if (spots.page) S.bend = bend(spots.page); Object.assign(S, await mod.default(room, S)); S.doors = objects.make(spots); live.set(s.id, S); if (waiting === s.id) { waiting = null; const r = walk.here(), to = r.stop === s ? r.beat : 0; if (held && held !== s) { walk.go(walk.rests.find(x => x.stop === held), { now: true }); go(s.id, to); } } invalidate(); return S;
    })().catch(e => { loading.delete(s.id); throw e; })); return loading.get(s.id);
  }
  const film = key => films[key] ??= Object.assign(createFilm(stage, key, FILMS[key]), { onframe: invalidate });
  const needFilm = key => { const f = film(key); return f.loading ??= (f.load().then(() => { prime(); invalidate(); }).catch(e => console.warn('No film for', key, e.message))); };
  /* at rest, keep the next film waiting on the frame that equals this picture */
  function prime() { const a = walk.at(); if (!a.stop) return; for (const [k, f] of Object.entries(films)) { const [x, y] = k.split('-'); if (a.stop.spots === x) f.seek(0); if (a.stop.spots === y) f.seek(f.n - 1); f.live = false; } }

  /* ---------- the picture ---------- */
  const drift = { x: 0, y: 0, tx: 0, ty: 0 };
  const shift = (v, sway = 1) => ({ ...v, x: v.x + drift.x * DRIFT * sway, y: v.y + drift.y * DRIFT * .7 * sway });
  const lay = (k, at, a = 1) => { const q = surfaces[k]; if (!q.tex || !(q.alpha * a > 0)) return null; q.mesh.shape(at); return { ...q.mesh, tex: q.tex, mode: q.mode, alpha: q.alpha * a, shape: q.shape }; };
  /* the monitor is off at Read and Teach (s.off), and the phone lives only at Teach (s.phone) */
  const lit = (s, k) => k === 'phone' ? +!!s.phone : +!s.off;
  const onStop = (S, bare) => bare ? [] : ['screen', 'page', 'phone'].map(k => { const q = S.spots[k], a = lit(S.s, k); if (!q || !a) return null; if (k === 'page') return lay(k, (u, v, i) => q.grid[i]); const m = square(q); return lay(k, (u, v) => project(m, u, v)); });

  /* A pass through a leg is either film or crossfade from start to end; it never changes half way.
   * If the stop ahead is still loading, the visitor stays where he is, words and all, and the walk is taken when it is there. */
  let pass = null, held = null, waiting = null;
  const blocked = () => { const a = walk.at(), to = a.stop ?? (live.has(a.leg.to.id) ? a.leg.from : a.leg.to); return held && !live.has(to.id) ? to : null; };
  function render() {
    const no = blocked(); if (no) waiting = no.id; const a = no ? { stop: held, q: 0 } : walk.at();
    if (a.stop) {
      pass = null; const S = live.get(a.stop.id); if (!S) return; held = a.stop;
      const P = S.plate(a.q), v = shift(P.view, P.sway); S.seen?.(v); objects.use(cut.k > .5 || P.doors === false ? null : P.doors ?? S.doors); objects.follow(v); for (const o of live.values()) if (o !== S && o.k) words(o, 0, 0); words(S, 1, a.q);
      const plate = { ...P, view: v, mask: P.mask ?? objects.tex, lift: P.mask ? P.lift : objects.lift, on: [...onStop(S, P.bare), ...(P.on || [])] }, into = p => cut.k > 0 && !still ? { ...p, view: zoom(p.view, 1 + .05 * cut.k) } : p;
      stage.draw([plate, ...(P.over || []).map(o => ({ ...o, view: shift(o.view, P.sway) }))].map(into)); if (cut.k > 0) stage.over(cut.k, still ? 1 : 1 + .05 * (1 - cut.k));
    } else {
      const { leg, p } = a, A = live.get(leg.from.id), B = live.get(leg.to.id), film = films[leg.leg]; objects.use(null); if (pass?.leg !== leg) pass = { leg, film: !!(film?.ready && film.shown >= 0 && B && !still && !size.tall) };
      for (const o of live.values()) if (o !== A && o !== B && o.k) words(o, 0, 0); if (A) words(A, 1 - part(p, .0, .16), leg.from.len); if (B) words(B, part(p, .86, 1), 0);
      const PA = A?.plate(leg.from.len), PB = B?.plate(0); if (!PA) { if (PB) stage.draw([{ ...PB, view: shift(PB.view) }]); return; }
      if (pass.film && PB) {
        const n = film.n - 1, f = p * n; film.seek(f); if (film.shown >= 0 && Math.abs(film.shown - f) < 4) film.live = true;
        const near = film.live ? clamp(f, film.shown - 1, film.shown + 1) : f < n / 2 ? Math.min(f, 1) : Math.max(f, n - 1), first = near < n / 2, m = (a, b) => film.carry(a, b);
        const bent = A.bend && B.bend ? A.bend.map((q, i) => [mix(q[0], B.bend[i][0], p), mix(q[1], B.bend[i][1], p)]) : null, H = square(film.quad('page', near)), G = square(film.quad('screen', near)), T = square(film.quad('phone', near)), on = k => mix(lit(leg.from, k), lit(leg.to, k), smooth(k === 'phone' ? leg.to.phone ? part(p, .5, .8) : part(p, .5, .9) : part(p, .1, .6)));
        stage.draw([{ base: first ? PA.base : PB.base, video: film.tex, k: { video: film.live ? part(first ? near : n - near, 0, 1.5) : 0 }, still: m(near, first ? 0 : n), film: film.live ? m(near, film.shown) : undefined, view: shift(between(PA.view, PB.view, smooth(p))),
          on: [lay('screen', (u, v) => project(G, u, v), on('screen')), bent && lay('page', (u, v, i) => project(H, ...bent[i]), on('page')), lay('phone', (u, v) => project(T, u, v), on('phone'))] }]);
      } else { const k = still ? (p < .5 ? 0 : 1) : smooth(part(p, .3, .7)); fade.to = k; const j = still ? fade.k : k;
        const push = still ? 1 : 1 + .05 * p; stage.draw([{ ...PA, view: shift(zoom(PA.view, push)), on: onStop(A, PA.bare) }, ...(PA.over || []).map(o => ({ ...o, view: shift(zoom(o.view, push)) })), PB && { ...PB, view: shift(zoom(PB.view, still ? 1 : 1.05 - .05 * p)), alpha: j, on: j > .5 ? onStop(B, PB.bare) : [] }].filter(Boolean)); }
    }
  }
  const fade = { k: 0, to: 0 };
  function words(S, k, q) { if (S.k !== k) { S.k = k; S.el.style.setProperty('--in', k.toFixed(3)); S.el.classList.toggle('on', k > 0); S.el.inert = k < .5; if (!k) S.away?.(); } S.beat?.(q, k); }

  /* ---------- going somewhere ---------- */
  /* The next place is walked to. Anything further is one short crossfade, so nobody is dragged past everything in between. */
  const cut = { k: 0, w: 1 }, main = $('main'); let asked = 0;
  function go(id, beat = 0) { const r = walk.rests.find(r => r.stop.id === id && r.beat === +beat); if (!r) return; const from = walk.here(), n = Math.abs(walk.rests.indexOf(r) - walk.rests.indexOf(from));
    if (still || n > (from.stop === r.stop ? 2 : 1)) return leap(r);
    const key = walk.legs.find(k => k === `${from.stop.spots}-${r.stop.spots}` || k === `${r.stop.spots}-${from.stop.spots}`), f = still || size.tall || from.stop === r.stop || !FILMS[key] ? null : film(key), wait = live.has(id) && (!f || f.ready) ? null : Promise.all([need(r.stop), f && Promise.race([needFilm(key), new Promise(ok => setTimeout(ok, 2500))])]);
    /* a click before everything has arrived waits for it instead of walking into the dark */
    const me = ++asked; if (cut.w < 1) { gsap.killTweensOf(cut); cut.k = 0; cut.w = 1; main.style.opacity = ''; } wait ? wait.then(() => requestAnimationFrame(() => { if (me === asked) walk.go(r); })).catch(() => {}) : walk.go(r); }
  async function leap(r) { const me = ++asked, on = () => { main.style.opacity = cut.w === 1 ? '' : cut.w; invalidate(); }; const undo = () => { gsap.killTweensOf(cut); cut.k = 0; cut.w = 1; on(); }; try { const S = await need(r.stop); await S.ready?.(r.beat); } catch { if (me === asked) undo(); return; } if (me !== asked) return; if (walk.resting() === r) return undo(); objects.hide();
    gsap.killTweensOf(cut); gsap.to(cut, { w: 0, duration: .14, onUpdate: on, onComplete: () => { if (me !== asked) return; cut.k = 0; render(); stage.snap(); cut.k = 1; walk.go(r, { now: true }); invalidate(); gsap.to(cut, { k: 0, duration: .5, ease: 'power1.inOut', onUpdate: invalidate }); gsap.to(cut, { w: 1, duration: .3, delay: .2, onUpdate: on }); } }); }
  walk.travel = r => { if (still) leap(r); else walk.go(r); };
  /* the cue at Home and the button in the list of stops: always one step on, and it says where to */
  const next = $('.next'), tellNext = () => { const r = walk.here(), n = walk.rests[walk.rests.indexOf(r) + 1], t = !n ? '' : n.stop === r.stop ? 'Keep scrolling' : `Next: ${n.stop.en}`; if (next.textContent !== t) next.textContent = t; };
  $$('[data-next]').forEach(b => b.addEventListener('click', () => walk.step(1)));
  /* an address is a stop (#make) or one beat of a stop (#docforge) */
  const where = id => { const e = id && document.getElementById(id), sec = e?.closest?.('.stop'), s = sec && STOPS.find(x => x.id === sec.id); return s?.built ? { id: s.id, beat: e === sec ? 0 : +(e.dataset.n || 0) } : null; };
  document.addEventListener('click', e => { const l = e.target.closest?.('a[href^="#"]'); if (!l || e.ctrlKey || e.metaKey || e.shiftKey) return; const to = where(l.getAttribute('href').slice(1)); if (!to) return; e.preventDefault(); go(to.id, l.dataset.beat ?? to.beat); });
  const fromHash = () => where(location.hash.slice(1));
  addEventListener('hashchange', () => { const to = fromHash(); if (to) go(to.id, to.beat); });

  let seen; const arrive = () => { if (blocked()) return; const a = walk.at(), id = a.stop?.id ?? (a.p < .5 ? a.leg.from.id : a.leg.to.id); if (id === seen) return; seen = id; root.dataset.at = id; near(id); const item = STOPS.find(s => s.id === id).list ?? id;
    $$('.stops a[href^="#"]').forEach(l => l.getAttribute('href') === '#' + item ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')); history.replaceState(null, '', id === 'home' ? location.pathname + location.search : '#' + id); };
  /* films and heavy pictures are fetched one step ahead of the visitor */
  let quiet = true; function near(id) { if (quiet) return; const i = walk.built.findIndex(s => s.id === id); for (const j of [i, i + 1, i - 1]) live.get(walk.built[j]?.id)?.near?.(); if (!still && !size.tall) for (const k of [walk.legs[i], walk.legs[i - 1], walk.legs[i + 1]]) if (FILMS[k]) needFilm(k); }

  /* ---------- start ---------- */
  history.scrollRestoration = 'manual'; walk.layout(); walk.start();
  const saved = (() => { try { return JSON.parse(sessionStorage.getItem('room') || 'null'); } catch { return null; } })(), again = performance.getEntriesByType('navigation')[0]?.type !== 'navigate';
  const wanted = fromHash(), begin = again && saved && walk.rests[saved.at] ? walk.rests[saved.at] : wanted ? walk.rests.find(r => r.stop.id === wanted.id && r.beat === wanted.beat) : walk.rests[0]; if (begin.at) walk.go(begin, { now: true });
  addEventListener('pagehide', () => { try { sessionStorage.setItem('room', JSON.stringify({ at: walk.rests.indexOf(walk.here()) })); } catch {} });
  const play = begin.stop.id === 'home' && !still && !saved && !new URLSearchParams(location.search).has('skip'); room.play = play;
  if (!play) root.classList.remove('opening');
  room.face = await createFace(room); if (!play) room.face.full();

  let lastY = -1, was = null;
  /* a slow machine draws the moving camera a little coarser, so it stays smooth; at every stop the picture is sharp again. */
  const pace = { fine: 1, sum: 0, n: 0, busy: false };
  function keepPace(dt, moving) {
    if (!moving || !pace.busy || dt > 250) { pace.busy = moving; return; }
    pace.sum += dt; if (++pace.n < 12) return; if (pace.sum / pace.n > 21) pace.fine = Math.max(.55, pace.fine - .225); pace.sum = pace.n = 0;
  }
  gsap.ticker.lagSmoothing(0); gsap.ticker.add((t, dt) => {
    walk.lenis?.raf(t * 1000); if (scrollY !== lastY) { lastY = scrollY; dirty = true; arrive(); tellNext(); }
    const e = 1 - Math.exp(-dt / 160); for (const k of ['x', 'y']) { const d = drift['t' + k] - drift[k]; if (Math.abs(d) > .002) { drift[k] += d * e; dirty = true; } }
    if (still && Math.abs(fade.to - fade.k) > .001) { fade.k = fade.to > fade.k ? Math.min(1, fade.k + dt / 260) : Math.max(0, fade.k - dt / 260); dirty = true; }
    room.face.tick(t, dt, walk.at()); for (const S of live.values()) if (S.tick?.(t, dt)) dirty = true;
    if (!dirty) return; dirty = false; const r = walk.resting(); if (r && r !== was) { was = r; prime(); } else if (!r) was = null; keepPace(dt, !r); stage.fine = r ? 1 : pace.fine; render(); });
  if (matchMedia('(hover:hover)').matches && !still) addEventListener('pointermove', e => { drift.tx = -(e.clientX / size.W * 2 - 1); drift.ty = -(e.clientY / size.H * 2 - 1); }, { passive: true });
  const upright = size.tall, onsize = () => { measure(); if (size.tall !== upright) return location.reload();      // the other set of pictures
    stage.resize(); walk.layout(); for (const S of live.values()) S.resize?.(); invalidate(); }; addEventListener('resize', onsize); document.fonts.ready.then(onsize);
  window.__room = { pace, room, walk, films, drift, render, get state() { const a = walk.at(); return a.stop ? { stop: a.stop.id, q: a.q } : { leg: a.leg.leg, p: a.p, shown: films[a.leg.leg]?.shown }; } };

  const first = await need(begin.stop); /* while the opening plays only the bytes are fetched; decoding would cost it frames */
  const ahead = () => { room.ahead = order.slice(0, 3).filter(s => s !== begin.stop).map(s => Object.assign(new Image(), { src: `media/${size.tall ? s.tall : s.still}.webp` })); if (!still && !size.tall && FILMS[walk.legs[0]]) film(walk.legs[0]).fetch().catch(() => {}); };
  if (first.opening && play) await first.opening(ahead); root.classList.remove('opening');
  /* the rest, quietly, nearest first */
  const rest = async () => { quiet = false; const at = order.indexOf(begin.stop), by = [...order].sort((a, b) => Math.abs(order.indexOf(a) - at) - Math.abs(order.indexOf(b) - at)); near(begin.stop.id); for (const s of by) { try { await need(s); } catch (e) { console.warn(e.message); } near(root.dataset.at ?? begin.stop.id); } };
  setTimeout(rest, 60);
}
