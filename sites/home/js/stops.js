/* stops.js: the walk, as data. To add a stop: put its files in media/, set built: true, write js/stops/<file>.js
 * and add its section to index.html. The list of stops, the scroll track and the doors on objects follow from this. */

/* His name in katakana. He may change it to ハーシル: change it here only (and in the no-script text of index.html). */
export const NAME_KANA = 'ハーシル';

/* id     the #address and the id of the section
 * still  the picture (media/<still>.webp); spots: data/spots/<spots>.json
 * view   framing, see view.js. More than one is allowed: a stop can lean in.
 * rests  places on the scroll track where the walk comes to rest, in screen heights from the start of the stop
 * len    length of the stop on the track, in screen heights
 * list   the item of the fixed list that stands for this stop, if it is not its own (the notes and the desk are both Every day)
 * off    the monitor shows nothing here; phone: the phone does
 * short  length and rests where the clip is a still picture (phones, reduced motion)
 * tail   extra track after the last rest, only when a film follows that starts from the stop's first picture
 * phones use upright pictures of their own: media/<tall>.webp with data/spots/p_<spots>.json */
export const STOPS = [
  { id: 'home', jp: '部屋', en: 'Home', menu: false, built: true, still: 'home-all', tall: 'p-stop-home', spots: 'home', file: 'home', len: .14, rests: [0],
    view: { wide: { y: [.055, .975], ay: .6, gap: true }, tall: { x: .52, ay: .5, end: .87 } } },
  { id: 'see', jp: '研究', en: 'Research', built: true, still: 'stop-screen', tall: 'p-stop-screen', spots: 'screen', file: 'see', len: 4, rests: [0, .8, 1.6, 2.4, 3.2, 4],
    view: { wide: { y: [0, .98], ay: .5, gap: .7 }, tall: { x: .6, ay: .5 } } },
  { id: 'make', jp: '作品', en: 'Projects', built: true, still: 'stop-shelf', tall: 'p-stop-shelf', spots: 'shelf', file: 'make', len: 6.5, tail: .5, rests: [0, 1, 2, 3, 3.7, 4.4, 5.1, 5.8, 6.5],
    view: { wide: { y: [.015, .865], ay: .6, foot: 44, gap: .8 }, tall: { x: .5, ay: 0 } } },
  { id: 'every-day', jp: '毎日', en: '100 days', built: true, still: 'stop-notes', tall: 'p-stop-notes', spots: 'notes', file: 'notes', len: 4.95, rests: [0, 1.55, 2.6, 4], short: { len: 3.55, rests: [0, 1.55, 2.6] },
    view: { wide: { y: [.06, .92], ay: .4 }, tall: { fit: .64, end: .94 } } },
  { id: 'japanese', list: 'every-day', jp: '日本語', en: 'Japanese', built: true, still: 'stop-desk', tall: 'p-stop-desk', spots: 'desk', file: 'desk', len: 1, rests: [0, 1],
    view: { wide: { y: [.03, .93], ay: .5 }, tall: { x: .54, ay: 0 } },
    lean: { wide: { y: [.325, .985], ay: .4, x: 1 }, tall: { x: [.33, .95], y: .11 } } },
  { id: 'lift', jp: '筋トレ', en: 'Gym', built: true, still: 'stop-floor', tall: 'p-stop-floor', spots: 'floor', file: 'lift', len: 1, rests: [.5],
    view: { wide: { y: [.02, .93], ay: .8 }, tall: { x: .5, ay: .5, end: .93 } } },
  { id: 'read', jp: '漫画', en: 'Manga', built: true, off: true, still: 'stop-board', tall: 'p-stop-board', spots: 'board', file: 'read', len: 1, rests: [0, .55],
    view: { wide: { y: [.17, .9], ay: .5, x: 1 }, tall: { x: .5, ay: .35, end: .93 } } },
  { id: 'teach', jp: '教える', en: 'Teaching', built: true, off: true, phone: true, still: 'stop-phone', tall: 'p-stop-phone', spots: 'phone', file: 'teach', len: 1.1, rests: [0, 1.1],
    view: { wide: { y: [.02, .95], ay: .5 }, tall: { x: .51, ay: .6, end: .86 } } },
  { id: 'talk', jp: '連絡', en: 'Contact', built: true, still: 'home-all', tall: 'p-stop-home', spots: 'home', file: 'talk', len: 0, rests: [0],
    view: { wide: { y: [.055, .975], ay: .6, gap: true }, tall: { x: .52, ay: .5, end: .87 } } }
];
/* camera moves that exist as film: media/leg-<a>-<b>.mp4 with data/spots/leg-<a>-<b>.json. Any other pair of
 * neighbours is a crossfade with a small push. len is in screen heights of scrolling. */
const F = { len: 1.7, fps: 24 };
export const FILMS = { 'home-screen': F, 'screen-shelf': F, 'shelf-notes': F, 'notes-desk': F, 'desk-floor': F, 'floor-board': F, 'board-phone': { ...F, len: 1.1 }, 'phone-home': F };
export const FADE_LEN = .8;

/* What each object says and opens. `say` is the name on the label; the stop's name stands small under it (or `jp`, `en`).
 * `beat` picks one of the rests of the stop. Without `to` it is only a thing: a label, no link. gain: how much light a
 * pointer adds. Same names as in spots.json. */
export const OBJECTS = {
  notes: { to: 'every-day', say: 'My 100-day challenge, October to December' },
  notebook: { to: 'japanese', beat: 1, jp: '書こう', en: 'Let’s write', say: 'Notebook' }, pen: { to: 'japanese', beat: 1, jp: '書こう', en: 'Let’s write', say: 'Pen' },
  kana: { to: 'japanese', say: 'Hiragana chart' }, tracker: { to: 'every-day', say: 'Habit tracker' },
  books: { say: 'Books' }, timer: { say: 'Timer' }, cup: { say: 'Cup' }, bottle: { say: 'Water' },
  monitor: { to: 'see', say: 'What I research', gain: .22 }, keyboard: { to: 'make', say: 'Things I built' },
  headphones: { to: 'make', beat: 2, say: 'Deep Voice Defender' }, docforge: { to: 'make', beat: 3, say: 'DocForge' }, quorum: { to: 'make', beat: 4, say: 'Quorum' }, backdown: { to: 'make', beat: 5, say: 'BackDown' }, sanchar: { to: 'make', beat: 6, say: 'Sanchar Sanganaka' },
  knee: { to: 'make', beat: 7, say: 'RSNA Knee' }, prometheus: { to: 'make', beat: 8, say: 'Prometheus' }, glasses: { to: 'make', beat: 1, say: 'Ego Vision' },
  board: { to: 'read', say: 'Anime and manga' }, ball: { to: 'read', say: 'Volleyball, because of Haikyu!!' }, barbell: { to: 'lift', say: 'Barbell' }, shoes: { to: 'lift', say: 'My running' }, phone: { to: 'teach', say: 'My Instagram, @harshil_ai' },
  lamp: { act: 'lamp', say: 'Lamp' }
};
/* The labels that lie on the room at Home, so nobody has to guess what can be clicked. at: where in the object's box;
 * tall: the same on a phone (null: not there). less: gone when the window is narrow. */
export const TAGS = [
  { on: 'notes', say: '100 days', at: [.5, 1], tall: [.5, 1.05], less: true }, { on: 'backdown', to: ['make', 0], say: 'Projects', at: [.5, 1.16], tall: [.5, 1.2] }, { on: 'monitor', say: 'Research', at: [.5, .93], tall: [.5, .97] },
  { on: 'board', say: 'Manga', at: [.5, 1], tall: [.4, 1.04] }, { on: 'phone', say: 'Instagram', at: [.5, -.12], tall: [.5, -.2] }, { on: 'glasses', say: 'Ego Vision', at: [.62, 1.35], tall: null, less: true }, { on: 'headphones', say: 'Deep Voice', at: [.86, 1.5], tall: null, less: true },
  { on: 'notebook', say: 'Japanese', at: [.42, 1.3], tall: [.45, 1.6] }, { on: 'barbell', say: 'Gym', at: [.56, .5], tall: null } ];
/* where an object opens its own site, once the visitor stands in front of it */
export const SITES = { docforge: 'https://docforge.harshil-sri.in', quorum: 'https://quorum.harshil-sri.in', backdown: 'https://backdown.harshil-sri.in', sanchar: 'https://sanchar.harshil-sri.in', knee: 'https://knee.harshil-sri.in', prometheus: 'https://prometheus.harshil-sri.in', glasses: 'https://ego.harshil-sri.in', headphones: 'https://deepvoice.harshil-sri.in' };
