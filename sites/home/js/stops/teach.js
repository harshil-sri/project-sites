/* Teach. The phone on the desk plays one of his finished reels, whole and uncropped, with his name under it. After two seconds, or as soon as the visitor scrolls on, the clip
 * shrinks into its place in the grid of his Instagram profile, the way it does in the app. Then the camera leaves the phone.
 * The clip starts without sound. With the sound on it stays until the visitor moves on. */
import { $, $$, clamp, mix, part, smooth } from '../lib.js';
import { frame, toScreen } from '../view.js';
import { createBeats } from '../beats.js';
const W = 540, H = 1192, SHOW = 2, TILE = { x: 0, y: 602 + 241, w: 179, h: 239 }, UI = '-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';

export default async function teach(room, { s, el, spots }) {
  const { stage, size, still, invalidate, surfaces, walk, go } = room, phone = surfaces.phone, END = s.rests[1];
  const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const [base, poster, sprite] = await Promise.all([stage.load(`media/${size.tall ? s.tall : s.still}.webp`), img('media/reel.webp'), img('media/profile.webp')]); let V; const resize = () => { V = frame(s.view); }; resize();
  spots.skip = ['monitor', 'phone', 'kana', 'books'];
  const v = document.createElement('video'), tap = $('.tap', el), sound = $('[data-sound]', el), play = $('[data-play]', el), cues = $$('.say span', el).map(e => ({ e, a: +e.dataset.a, b: +e.dataset.b })); v.muted = v.loop = v.playsInline = true; v.preload = 'auto';
  const words = createBeats(el, s.rests, { still });

  /* ---------- what the phone shows ---------- */
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W; cv.height = H; phone.tex = stage.texture(null, false); phone.alpha = 1;
  const profile = (() => { const c = document.createElement('canvas'), p = c.getContext('2d'); c.width = W; c.height = H; const text = (t, x, y, f, col, al = 'left') => { p.font = `${f} ${UI}`; p.fillStyle = col; p.textAlign = al; p.fillText(t, x, y); }, box = (x, y, w, h, r, col) => { p.fillStyle = col; p.beginPath(); p.roundRect(x, y, w, h, r); p.fill(); };
    p.fillStyle = '#0b0f14'; p.fillRect(0, 0, W, H); text('harshil_ai', W / 2, 92, '700 31px', '#f5f5f5', 'center');
    p.save(); p.beginPath(); p.arc(106, 218, 72, 0, 7); p.clip(); p.drawImage(sprite, 0, 720, 180, 180, 34, 146, 144, 144); p.restore();
    text('Harshil | AI & ML', 206, 196, '700 28px', '#f5f5f5'); text('Digital creator', 206, 234, '400 24px', '#a4abb3');
    text('Everything AI & ML, explained simply', 34, 346, '400 25px', '#f5f5f5'); text('Guides · tools · news', 34, 382, '400 25px', '#f5f5f5'); text('harshil-sri.in', 34, 418, '600 25px', '#a9c4ff');
    box(34, 452, 230, 60, 14, '#4a5df9'); text('Follow', 149, 491, '700 25px', '#fff', 'center'); box(276, 452, 230, 60, 14, '#262b32'); text('Message', 391, 491, '700 25px', '#f5f5f5', 'center');
    for (let i = 0; i < 9; i++) { p.fillStyle = '#f5f5f5'; p.fillRect(78 + i % 3 * 10, 546 + (i / 3 | 0) * 10, 8, 8); } p.fillRect(0, 596, 180, 3);
    p.strokeStyle = '#8b929b'; p.lineWidth = 3; p.beginPath(); p.roundRect(255, 545, 30, 30, 8); p.stroke(); p.fillStyle = '#8b929b'; p.beginPath(); p.moveTo(265, 552); p.lineTo(278, 560); p.lineTo(265, 568); p.fill(); p.beginPath(); p.roundRect(435, 545, 30, 30, 8); p.stroke(); p.beginPath(); p.arc(450, 557, 5, 0, 7); p.stroke(); p.beginPath(); p.arc(450, 574, 9, Math.PI, 0); p.stroke();
    for (let i = 0; i < 6; i++) p.drawImage(sprite, i % 3 * 270, (i / 3 | 0) * 360, 270, 360, i % 3 * 181, 602 + (i / 3 | 0) * 241, 179, 239);
    p.fillStyle = '#0b0f14'; p.fillRect(0, 1084, W, H - 1084); p.fillStyle = '#23282f'; p.fillRect(0, 1084, W, 2); p.strokeStyle = '#f5f5f5'; p.lineWidth = 3.5; p.lineJoin = 'round';
    p.beginPath(); p.moveTo(42, 1132); p.lineTo(60, 1115); p.lineTo(78, 1132); p.lineTo(78, 1150); p.lineTo(42, 1150); p.closePath(); p.stroke(); p.beginPath(); p.arc(162, 1130, 13, 0, 7); p.moveTo(172, 1140); p.lineTo(183, 1151); p.stroke(); p.beginPath(); p.roundRect(253, 1116, 34, 34, 9); p.moveTo(270, 1125); p.lineTo(270, 1141); p.moveTo(262, 1133); p.lineTo(278, 1133); p.stroke(); p.beginPath(); p.roundRect(360, 1116, 34, 34, 9); p.stroke();
    p.save(); p.beginPath(); p.arc(480, 1133, 18, 0, 7); p.clip(); p.drawImage(sprite, 0, 720, 180, 180, 462, 1115, 36, 36); p.restore(); return c; })();
  let near, here = false, paused = still, frameAt = -1, zoom = 0, shown = '', box = '', q = 0, wait = 0, went = false;
  function draw() {
    const id = `${zoom.toFixed(3)} ${frameAt}`; if (id === shown) return; shown = id; const z = smooth(part(zoom, .04, .92)), pic = frameAt >= 0 ? v : poster, pw = pic.videoWidth || pic.naturalWidth, ph = pic.videoHeight || pic.naturalHeight; g.globalAlpha = 1;
    if (z > 0) { g.drawImage(profile, 0, 0); g.fillStyle = `rgba(0,0,0,${(.72 * (1 - z)).toFixed(3)})`; g.fillRect(0, 0, W, H); }
    if (z < 1) { const x = mix(0, TILE.x, z), y = mix(0, TILE.y, z), w = mix(W, TILE.w, z), h = mix(H, TILE.h, z), k = mix(w / pw, Math.max(w / pw, h / ph), part(z, 0, .6)), free = h - ph * k; g.save(); g.globalAlpha = 1 - part(z, .84, 1); g.beginPath(); g.roundRect(x, y, w, h, 26 * Math.sin(Math.PI * z)); g.clip(); g.fillStyle = '#000'; g.fillRect(x, y, w, h); g.drawImage(pic, x + (w - pw * k) / 2, y + free * (free > 0 ? .4 : .3), pw * k, ph * k);
      if (z < .3) { g.globalAlpha = 1 - z / .3; g.save(); g.beginPath(); g.arc(58, 1122, 27, 0, 7); g.clip(); g.drawImage(sprite, 0, 720, 180, 180, 31, 1095, 54, 54); g.restore(); g.font = `600 28px ${UI}`; g.fillStyle = '#f5f5f5'; g.textAlign = 'left'; g.fillText('harshil_ai', 100, 1132); }
      g.restore(); }
    phone.tex.set(cv);
  }
  draw();

  /* played as it arrives, so nobody waits for the whole reel */
  const need = () => near ??= new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('cannot be played')); v.src = 'media/reel.mp4'; v.load(); }).catch(e => { near = null; console.warn('No clip on the phone:', e.message ?? ''); throw e; });
  const tell = () => { const on = !v.muted && !paused, far = zoom > .5; room.music.duck(on); sound.textContent = on ? 'Sound off' : 'Play with sound'; tap.setAttribute('aria-label', far ? 'Open my Instagram profile' : on ? 'Turn the sound off' : 'Play the reel with sound'); play.textContent = paused ? 'Play' : 'Pause'; el.classList.toggle('loud', on); el.classList.toggle('quiet', paused); };
  const run = async () => { try { await need(); if (here && !paused && !document.hidden) await v.play(); } catch { if (here && !v.muted) { v.muted = true; v.play().catch(() => {}); tell(); } } };
  const loud = () => { went = true; if (!v.muted && !paused) { v.muted = true; tell(); return; } v.muted = false; paused = false; try { v.currentTime = 0; } catch {} tell(); run(); };
  tap.addEventListener('click', () => zoom > .5 ? open('https://instagram.com/harshil_ai', '_blank', 'noopener') : loud()); sound.addEventListener('click', loud); play.addEventListener('click', () => { went = true; paused = !paused; paused ? v.pause() : run(); tell(); });
  $('[data-again]', el).addEventListener('click', () => { went = true; go('teach', 0); });
  document.addEventListener('visibilitychange', () => { document.hidden ? v.pause() : here && run(); }); tell();
  const leave = () => { if (!here) return; here = false; v.pause(); v.muted = true; paused = still; tell(); };
  const set = at => { q = at; const z = still ? +(at > END / 2) : clamp(at / END), far = zoom > .5; zoom = z; if (z > .5 !== far) tell(); if (z > .5 && !v.muted) { v.muted = true; tell(); } draw(); };
  return {
    resize, near() { need().catch(() => {}); }, away() { leave(); wait = 0; went = false; if (q < END / 2) { frameAt = -1; try { v.currentTime = 0; } catch {} draw(); } for (const c of cues) c.e.classList.remove('lit'); },
    /* the walk home starts from the profile, the walk from the board from the clip */
    plate(at) { if (at !== q) set(at); return { base, view: V }; },
    beat(at, inn) { words(at); if (inn > 0 && at < END / 2 && !here) { here = true; run(); } else if (!inn || at > END * .98) leave(); if (inn < 1) wait = 0; },
    /* the button lies exactly on the glass */
    seen(w) { const p = spots.phone.map(c => toScreen(w, c)), x = p.map(c => c[0]), y = p.map(c => c[1]), b = `left:${Math.min(...x).toFixed(1)}px;top:${Math.min(...y).toFixed(1)}px;width:${(Math.max(...x) - Math.min(...x)).toFixed(1)}px;height:${(Math.max(...y) - Math.min(...y)).toFixed(1)}px`; if (b !== box) tap.style.cssText = box = b; },
    tick(_, dt) { const r = walk.resting();
      if (!still && !went && r?.stop === s && r.beat === 0 && !document.hidden) { if (frameAt >= 0) wait += dt / 1000; if (wait > SHOW) { went = true; go('teach', 1); } }
      if (!here || v.readyState < 2 || v.currentTime === frameAt || (v.paused && frameAt < 0)) return false; frameAt = v.currentTime; draw(); for (const c of cues) c.e.classList.toggle('lit', frameAt >= c.a && frameAt < c.b); return true; }
  };
}
