/* Make. First the whole shelf, then Ego Vision (the glasses on the desk), then a slow walk along the shelf. leg-shelf-track.mp4 is the walk; it comes to rest on six frames.
 * Phones, reduced motion, and moments when the film is not ready use the same six frames as pictures (stills/).
 * tools/shelf-track.py made the pictures, the outlines at each rest and the points that carry the film between two frames. */
import { $, part, smooth, mix, clamp, json } from '../lib.js';
import { createFilm } from '../film.js';
import { createBeats } from '../beats.js';
import { frame, zoom } from '../view.js';
import { SITES } from '../stops.js';
const ORDER = ['docforge', 'quorum', 'backdown', 'sanchar', 'knee', 'prometheus'], AT = [0, 0, 10, 25, 40, 55, 70, 86, 95];

export default async function make(room, { s, el, spots }) {
  const { stage, size, still, invalidate, objects } = room, tall = size.tall, R = s.rests, EGO = 1, moving = !still && !tall;
  const [base, beats, glasses] = await Promise.all([stage.load(`media/${tall ? s.tall : s.still}.webp`), tall ? null : json('data/spots/shelf-beats.json'), tall ? null : json('data/spots/glasses.json')]);
  spots.objects = spots.objects.filter(o => ORDER.includes(o.name));                                       // here only the shelf matters
  const doors = tall ? [] : [null, objects.make({ objects: glasses.objects.filter(o => o.name === 'glasses') }, { keys: false, here: 'glasses', site: SITES.glasses }), ...beats.map(b => objects.make(b, { keys: false, here: b.here, site: SITES[b.here] }))];
  let V; const resize = () => { V = frame(s.view); el.style.setProperty('--clear', `${Math.round(V.x + .25 * V.S)}px`); }; /* right of the books, in the picture with the glasses */ resize();
  const pics = [base], asked = [], url = i => i === EGO ? (tall ? 'stills/p-ego.webp' : 'media/shelf-ego.webp') : `stills/${tall ? 'p-' : ''}${ORDER[i - 2]}.webp`;
  const pic = i => asked[i] ??= i ? stage.load(url(i)).then(t => { pics[i] = t; invalidate(); return t; }).catch(() => { asked[i] = null; }) : Promise.resolve(base);
  const film = moving ? Object.assign(createFilm(stage, 'shelf-track', { fps: 24 }), { onframe: invalidate }) : null; let q = 0;
  const words = createBeats(el, R, { still, names: $('.names', el) });
  const place = at => { let i = 0; while (i < R.length - 1 && at >= R[i + 1]) i++; const next = R[i + 1] ?? s.len; return [i, next > R[i] ? clamp((at - R[i]) / (next - R[i])) : 0]; };

  return {
    resize, sway: 1,
    /* what the visitor is about to need, called when the walk comes near */
    near() { if (film) { film.go ??= film.load().then(() => { const [i, k] = place(q); film.seek(frameAt(i, k)); invalidate(); }).catch(e => console.warn('No film along the shelf:', e.message)); pic(EGO); } else (async () => { for (const i of [1, 2, 3, 4, 5, 6, 7]) await pic(i); })(); },
    /* before a jump: have the picture of that beat */
    ready(b) { return Promise.race([pic(b).then(() => { if (film?.ready && b > EGO) film.seek(AT[b]); }), new Promise(r => setTimeout(r, 2500))]); },
    plate(at) {
      q = at; const [i, k] = place(at), P = { base, view: V, sway: 1, bare: at > .02, doors: k < .06 ? doors[i] : k > .94 ? doors[i + 1] : at ? false : undefined }; if (!moving) P.doors = i || k > .5 ? false : undefined;
      const ego = a => ({ base: pics[EGO], light: 1.6, view: zoom(V, still ? 1 : 1.06 - .06 * a), alpha: still ? +(a > .5) : a });
      if (i === 0) { pic(EGO); if (k && pics[EGO]) P.over = [ego(smooth(part(k, .2, .85)))]; return P; }
      const f = frameAt(i, k), live = film?.ready && film.shown >= 0 && Math.abs(film.shown - f) < 4, leaving = i === EGO && pics[EGO] ? [ego(1 - smooth(part(k, .2, .8)))] : null;
      if (film?.ready) film.seek(f);
      if (live) { const g = clamp(f, film.shown - 1, film.shown + 1); P.video = film.tex; P.film = film.carry(g, film.shown); P.still = film.carry(g, 0); P.k = { video: Math.min(part(g, 0, 1), i === 7 ? 1 - part(g, 94, 95) : 1) }; if (i === 7 && g > 94) P.still = undefined; P.over = leaving; return P; }
      /* pictures: one gives way to the next with a small push. After the last one the whole shelf comes back */
      if (i === EGO) { pic(2); P.base = pics[2] || base; P.over = leaving; return P; }
      const e = still ? (k < .5 ? 0 : 1) : smooth(part(k, .22, .78)), a = pics[i] || base, b = i === 7 ? base : pics[i + 1]; pic(i); if (i < 7) pic(i + 1); P.view = zoom(V, still ? 1 : 1 + .05 * k); P.base = a; P.over = b && e ? [{ base: b, view: zoom(V, still ? 1 : 1.05 - .05 * k), alpha: e }] : null; return P;
    },
    beat(at, inn) { words(at); el.classList.toggle('lit', inn === 1 && Math.abs(at - R[EGO]) < .3); }
  };
  function frameAt(i, k) { return i === EGO ? AT[2] : mix(AT[i], AT[i + 1], k); }
}
