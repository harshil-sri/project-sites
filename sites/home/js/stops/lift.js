/* Lift. The walk brings a loaded bar, ready to pull. The visitor can also take the plates off and put them back on, one pair at a time.
 * Then the pull: the bar bends, leaves the floor, hangs a moment (or as long as it is held), falls, and the room shakes.
 * Both films meet this stop with all three pairs on, so bare bars are loaded again with the scroll near its two ends. */
import { $, clamp, json } from '../lib.js';
import { createFilm } from '../film.js';
import { frame, zoom } from '../view.js';
const FULL = 3, TOP = 23, FLOOR = 6.5, CROP = [900 / 2400, 844 / 2400];      // FLOOR: the frame where the plates leave the floor. CROP: the upright cut of the wide picture

export default async function lift(room, { s, el, spots }) {
  const { stage, size, still, invalidate } = room, tall = size.tall, moving = !still && !tall, mid = s.rests[0];
  const url = i => tall ? `stills/p-floor-${i}.webp` : i === FULL ? 'media/stop-floor.webp' : `media/floor-plates-${i}.webp`;
  const pics = [], main = $('[data-lift]', el), off = $('[data-off]', el), said = $('[data-said]', el); pics[FULL] = await stage.load(url(FULL)); let V; const resize = () => { V = frame(s.view); if (!tall) el.style.setProperty('--low', `${Math.round(size.P - V.y - .648 * V.S / size.ratio)}px`); }; /* the words stand on top of the ball */ resize();
  if (tall) { const f = await json('data/spots/floor.json'), x = ([a, b]) => [(a - CROP[0]) / CROP[1], b]; spots.screen = f.screen.map(x); delete spots.page; delete spots.phone; spots.objects = f.objects.map(o => ({ ...o, outlines: o.outlines.map(l => l.map(x)), box: [...x(o.box), ...x(o.box.slice(2))] })).filter(o => (o.box[0] + o.box[2]) / 2 > 0 && o.box[0] < .9); }
  spots.does = { barbell: ['lift', 'Load it, then lift it'] };

  let near, tops = []; const film = moving ? Object.assign(createFilm(stage, 'lift', { fps: 24, src: 'media/lift.mp4', n: 24 }), { onframe: invalidate }) : null;
  const need = () => near ??= Promise.all([0, 1, 2].map(async i => { pics[i] = await stage.load(url(i)); invalidate(); })).then(() => { if (film) return film.load(); return Promise.all((tall ? still ? [11] : [...Array(12).keys()] : ['top']).map(async i => { tops[tall ? i : 0] = await stage.load(tall ? `stills/p-lift-${String(i).padStart(2, '0')}.webp` : 'stills/lift-top.webp'); })); }).catch(e => { near = null; console.warn('Lift:', e.message); });

  /* the plates */
  let own = FULL, now = FULL, was = FULL, k = 1, q = 0, reps = 0; const shake = { t: 9, size: 0 };
  const hit = n => { if (!still) { shake.t = 0; shake.size = n; } };
  const set = n => { if (n === now || !pics[n]) return; was = now; now = n; k = 0; hit(n > was ? 2.6 : 1.8); invalidate(); };
  const wanted = () => { const d = Math.abs(q - mid); return Math.max(own, d > .34 ? 3 : d > .24 ? 2 : d > .14 ? 1 : 0); };
  /* the pull: f is the frame of the film */
  let act = '', f = 0, v = 0, t = 0, held = false;
  const tell = () => { main.textContent = own < FULL ? 'Add a plate' : reps ? 'Once more' : 'Lift'; off.hidden = !own; el.classList.toggle('up', !!act); };
  const add = async () => { if (act) return; await need(); if (own < FULL) { own++; set(Math.max(now, own)); said.textContent = own === FULL ? 'The bar is loaded.' : `${own} on each side.`; tell(); return; } act = 'up'; t = v = 0; tell(); invalidate(); };
  main.addEventListener('pointerdown', e => { if (e.button) return; held = own === FULL && !act; add(); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) main.addEventListener(n, () => { held = false; });
  main.addEventListener('contextmenu', e => { if (held) e.preventDefault(); }); main.addEventListener('click', e => { if (e.detail === 0) add(); });
  off.addEventListener('click', () => { if (act) return; own = 0; reps = 0; said.textContent = 'The plates are off.'; tell(); if (document.activeElement === off) main.focus({ preventScroll: true }); step(); });
  let queue; const step = () => { clearTimeout(queue); const w = wanted(); if (w === now || act) return; set(now + Math.sign(w - now)); if (wanted() !== now) queue = setTimeout(step, 130); };
  tell();

  const landed = () => { act = 'rest'; t = 0; reps++; hit(6); };
  const move = dt => { t += dt;
    if (still) { if (act === 'up') { f = clamp(t / 260) * TOP; if (t > 1300) { act = 'down'; t = 0; } } else { f = (1 - clamp(t / 260)) * TOP; if (t > 260) { f = 0; reps++; act = ''; tell(); } } return; }
    if (act === 'up') { f = Math.min(TOP, t / 1250 * TOP); if (f === TOP) { act = 'top'; t = 0; } }
    else if (act === 'top') { if (t > 280 && !held) { act = 'down'; v = 0; } }
    else if (act === 'down') { v += dt * .00042; f -= v * dt; if (f <= FLOOR) landed(); }
    else { f = 3.4 * Math.exp(-t / 95) * Math.abs(Math.cos(t / 48)); if (t > 420) { f = 0; act = ''; tell(); } } };

  return {
    resize, near() { need(); }, act(a) { if (a === 'lift') add(); },
    away() { own = FULL; reps = 0; act = ''; f = 0; held = false; clearTimeout(queue); now = was = FULL; k = 1; shake.t = 9; tell(); said.textContent = ''; },
    plate(at) { q = at; if (act && Math.abs(q - mid) > .1) { act = ''; f = 0; tell(); } if (!act) step();
      const e = shake.t < .6 && size.W ? Math.exp(-shake.t * 8.5) * shake.size : 0, z = zoom(V, 1 + e * .0035), view = e > .05 ? { ...z, y: z.y + Math.sin(shake.t * 74) * e, x: z.x + Math.sin(shake.t * 51) * e * .35 } : V, P = { base: pics[was] || pics[FULL], view, doors: act ? false : undefined };
      if (k < 1) P.over = [{ base: pics[now], view, alpha: k }]; else P.base = pics[now];
      if (f > 0) { if (film) { film.seek(f); if (film.shown >= 0) { P.video = film.tex; P.k = { video: 1 }; } } else if (still) { const p = tall ? tops[11] : tops[0]; if (p) P.over = [{ base: p, view, alpha: f / TOP }]; } else { const p = tops[clamp(Math.round((f - 1) / 2), 0, 11)]; if (p && f >= .5) P.base = p; } }
      return P; },
    beat(at, inn) { const a = inn < 1 ? 1 : clamp(1 - (Math.abs(at - mid) - .2) / .25); el.style.setProperty('--say', a.toFixed(3)); },
    tick(_, dt) { let go = false; if (k < 1) { k = Math.min(1, k + dt / (still ? 220 : 80)); go = true; } if (shake.t < .6) { shake.t += dt / 1000; go = true; } if (act) { move(Math.min(dt, 50)); go = true; } return go; }
  };
}
