const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger, scene = window.egoScene;
const root = document.documentElement; root.classList.add('js'); // boot.js drops it if the scripts are slow
const $ = id => document.getElementById(id);
const still = !root.classList.contains('go') || !gsap;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const small = matchMedia('(max-width: 900px)').matches;
const SRC = {
  loopDrawn: small ? '/media/hero-drawn-s.mp4' : '/media/hero-drawn.mp4', loopReal: small ? '/media/hero-real-s.mp4' : '/media/hero-real.mp4',
  drawn: small ? '/media/minute-drawn-s.mp4' : '/media/minute-drawn.mp4', real: small ? '/media/minute-real-s.mp4' : '/media/minute-real.mp4',
};
const LOOP_AT = 34.9; // where the loop starts inside the minute
const say = document.createElement('p'); say.className = 'sr'; say.setAttribute('aria-live', 'polite'); document.body.append(say);

/* ---------- smooth scrolling ---------- */
let lenis = null;
if (gsap) gsap.registerPlugin(ScrollTrigger);
if (!still) {
  lenis = new window.Lenis({ autoRaf: false, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const frames = new Set();
(function loop() { for (const f of frames) f(); requestAnimationFrame(loop); })();
const go = v => { const p = v.play(); if (p) p.catch(() => {}); return p; };

/* ---------- keeps two videos on the same frame. The clock is the one with sound. ---------- */
function follow(clock, other) {
  let seekAt = 0;
  return () => {
    if (other.readyState < 1) return;
    let d = other.currentTime - clock.currentTime;
    const D = other.duration;
    if (clock.loop && D) d -= Math.round(d / D) * D;
    if (clock.paused) {
      if (!other.paused) other.pause();
      if (Math.abs(d) > .02 && !other.seeking) other.currentTime = clock.currentTime;
      return;
    }
    if (other.paused && !other.ended) go(other);
    const now = performance.now();
    if (Math.abs(d) > .5) { if (!other.seeking && now - seekAt > 900) { seekAt = now; other.currentTime = Math.min(D, clock.currentTime + .12); } return; }
    const r = Math.abs(d) < .008 ? 1 : clamp(1 - d * 1.6, .75, 1.3);
    if (Math.abs(r - other.playbackRate) > .012) other.playbackRate = r;
  };
}

/* ---------- 1: the view and the glasses ---------- */
const stage = $('stage'), drawn = $('drawn'), real = $('real'), lens = $('lens'), grab = $('grab'), hint = $('hint');
const wear = $('wear'), sound = $('sound'), pause = $('pause'), cap = $('cap'), prog = $('prog');
const [halo, solid] = $('frame').children;
const mix = (a, b, t) => a + (b - a) * t;
// x, y: the middle of the glasses in px. tx, ty: where they are heading. w: their width. p: 0 held out in front, 1 worn.
const g = { W: 0, H: 0, w: 0, x: 0, y: 0, tx: 0, ty: 0, p: 0, on: false, moved: false, drag: null };
const HOME = () => small ? [.47, .5] : g.H < 450 ? [.515, .46] : [.5, .47]; // the hands stay inside the lenses here for the whole loop and most of the minute
const round = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const openings = (x, y, k) => [29, 291].map(u => [x + u * k, y + 20 * k, 200 * k, 192 * k, 63 * k]); // of the 520 x 232 frame, at scale k
function fit() {
  const cx = g.W ? g.tx / g.W : 0, cy = g.H ? g.ty / g.H : 0;
  g.W = stage.clientWidth; g.H = stage.clientHeight;
  g.w = Math.min(g.W * (small ? .93 : .8), g.H * .655 * 520 / 232, 960);
  // show the hands, not the empty table: they sit near the middle of the frame, lower when the window is short
  const seenPart = g.H / (g.W * 9 / 16); stage.style.setProperty('--oy', seenPart < .99 ? clamp(((seenPart < .6 ? .55 : .47) - seenPart / 2) / (1 - seenPart) * 100, 0, 100) + '%' : '50%');
  if (g.moved) aim(cx * g.W, cy * g.H); else home();
  if (arriving) g.tx = -g.w * .6;
  g.x = g.tx; g.y = g.ty; place();
}
let arriving = !still;
function home() { const [x, y] = HOME(); aim(x * g.W, y * g.H); }
function aim(x, y) { // keep at least a lens inside the picture
  const h = g.w * 232 / 520; g.tx = clamp(x, g.w * .1, g.W - g.w * .1); g.ty = clamp(y, h * .35, g.H - h * .35);
}
function box(el, x, y, w, h, r) { el.setAttribute('x', x); el.setAttribute('y', y); el.setAttribute('width', w); el.setAttribute('height', h); el.setAttribute('rx', r); }
function place() {
  const k = g.w / 520, h = 232 * k, X = g.x - g.w / 2, Y = g.y - h / 2, p = g.p;
  // Worn, both eyes see one picture: the two openings grow past the edges and merge, and only the rim is left in the corners.
  const vw = Math.min(g.W * 1.03, 1120), V = [(g.W - vw) / 2, -g.H * .05, vw, g.H * 1.1, Math.min(g.H * .46, vw * .3)];
  const rim = mix(14 * k, small ? 60 : 54, p), O = openings(X, Y, k).map((o, i) => {
    const q = p * p, a = [mix(o[0], V[0], i ? q : p), mix(o[1], V[1], p), 0, mix(o[3], V[3], p), Math.max(0, mix(o[4], V[4], p))];
    a[2] = mix(o[0] + o[2], V[0] + V[2], i ? p : q) - a[0]; a[4] = Math.min(a[4], a[2] / 2, a[3] / 2); return a;
  });
  lens.style.clipPath = `path("${O.map(o => round(...o)).join('')}")`;
  const L = O[0][0] - rim, R = O[1][0] + O[1][2] + rim, ay = mix(Y + 62 * k, g.H * .2, p), arm = mix(11 * k, 400, p * p), th = mix(18 * k, 46, p);
  const wire = `M${O[0][0] + O[0][4] * .3} ${ay}H${L - arm}M${O[1][0] + O[1][2] - O[1][4] * .3} ${ay}H${R + arm}M${X + 238 * k} ${Y + 104 * k - p * g.H}q${22 * k} ${-34 * k} ${44 * k} 0`;
  for (const [set, more] of [[halo, 6 * k], [solid, 0]]) {
    const [path, a, b] = set.children; path.setAttribute('d', wire); path.setAttribute('stroke-width', th + more * 2);
    [a, b].forEach((el, i) => { const o = O[i], e = rim + more; box(el, o[0] - e, o[1] - e, o[2] + 2 * e, o[3] + 2 * e, o[4] + e); });
  }
  if (g.on) { grab.style.transform = 'none'; grab.style.width = g.W + 'px'; grab.style.height = g.H + 'px'; }
  else { grab.style.width = g.w + 'px'; grab.style.height = h + 'px'; grab.style.transform = `translate(${X}px,${Y}px)`; }
  hint.style.transform = `translate(${g.x}px,${Y - 8}px) translate(-50%,-100%)`;
}
let last = performance.now(), drawnP = 0;
frames.add(() => {
  const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
  if (Math.abs(g.tx - g.x) + Math.abs(g.ty - g.y) < .1 && g.p === drawnP) return;
  const k = still ? 1 : 1 - Math.exp(-dt * (g.drag ? 28 : 9));
  g.x += (g.tx - g.x) * k; g.y += (g.ty - g.y) * k; drawnP = g.p; place();
});
let used = false;
function touched() { if (!used) { used = true; hint.style.opacity = 0; } }
function setWear(on) {
  touched(); g.on = on; g.drag = null; grab.classList.toggle('on', on);
  if (still) { g.p = on ? 1 : 0; } else gsap.to(g, on ? { p: 1, duration: .95, ease: 'back.out(1.1)', overwrite: true } : { p: 0, duration: .7, ease: 'power3.inOut', overwrite: true });
  place(); wear.textContent = on ? 'Take them off' : 'Put them on'; wear.setAttribute('aria-pressed', on);
}
wear.onclick = () => setWear(!g.on);
grab.addEventListener('pointerdown', e => {
  if (e.button || g.on) return;
  grab.setPointerCapture(e.pointerId);
  g.drag = { x: e.clientX - g.tx, y: e.clientY - g.ty, sx: e.clientX, sy: e.clientY, from: [g.tx, g.ty, g.moved], moved: false, vx: 0, vy: 0, t: e.timeStamp, lx: e.clientX, ly: e.clientY };
});
grab.addEventListener('pointermove', e => {
  const d = g.drag; if (!d) return;
  if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 5 && !d.moved) { d.moved = g.moved = true; touched(); }
  if (!d.moved) return;
  const dt = Math.max(1, e.timeStamp - d.t); d.vx = .6 * d.vx + .4 * (e.clientX - d.lx) / dt; d.vy = .6 * d.vy + .4 * (e.clientY - d.ly) / dt; d.t = e.timeStamp; d.lx = e.clientX; d.ly = e.clientY;
  aim(e.clientX - d.x, e.clientY - d.y);
});
let dragEnd = 0;
const drop = e => {
  const d = g.drag; if (!d) return; g.drag = null;
  if (d.moved) { dragEnd = performance.now(); if (!still && e.timeStamp - d.t < 60) aim(g.tx + d.vx * 110, g.ty + d.vy * 110); }
};
grab.addEventListener('pointerup', drop);
grab.addEventListener('pointercancel', () => { // the browser took the swipe to scroll the page, so the glasses go back
  const d = g.drag; if (!d) return; g.drag = null;
  if (d.moved) { const [x, y, moved] = d.from; g.moved = moved; if (moved) aim(x, y); else home(); }
});
grab.addEventListener('click', () => { if (performance.now() - dragEnd > 80) setWear(!g.on); }); // a tap, or Enter
grab.addEventListener('keydown', e => {
  const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!m || g.on) return;
  e.preventDefault(); touched(); g.moved = true; const q = e.shiftKey ? 90 : 36; aim(g.tx + m[0] * q, g.ty + m[1] * q);
});

let data = null, mode = 'loop', wants = !still, holding = false;
const heroSync = follow(real, drawn);
const lineAt = t => data?.instructor.find(l => t >= l.start && t < l.end + .7 && !data.instructor.some(m => m !== l && t >= m.start && m.start > l.start));
function setCap(el, text, ai) {
  if (el.dataset.t === (text || '')) return; el.dataset.t = text || ''; el.hidden = !text; el.classList.toggle('txt', !!ai); el.style.width = '';
  const line = document.createElement('span'); line.textContent = text || ''; el.replaceChildren(line);
  if (text) { const c = getComputedStyle(el); el.style.width = Math.ceil(line.getBoundingClientRect().width + parseFloat(c.paddingLeft) + parseFloat(c.paddingRight)) + 1 + 'px'; } // the box fits the wrapped words
}
function label(t) { sound.querySelector('span').textContent = t; sound.classList.toggle('mute', t === 'Unmute'); }
function setSrc(v, src, poster, loop) { v.poster = poster; v.loop = loop; v.src = src; v.preload = 'auto'; }
function loopMode(play) {
  mode = 'loop'; holding = false; real.muted = true;
  setSrc(real, SRC.loopReal, '/media/hero-poster.jpg', true); setSrc(drawn, SRC.loopDrawn, '/media/hero-drawn-poster.webp', true);
  label('Play with sound'); prog.style.transform = 'scaleX(0)';
  if (play) { go(real); go(drawn); }
}
sound.onclick = () => {
  if (mode === 'loop') {
    mode = 'minute'; wants = true;
    setSrc(real, SRC.real, '/media/poster.jpg', false); setSrc(drawn, SRC.drawn, '/media/poster-drawn.webp', false);
    real.muted = false; real.volume = 1;
    go(real); go(drawn); holding = performance.now(); // sound is unlocked here, then both wait for the drawing to load
    label('Mute'); stopGame(); hush(); if (!g.moved) home();
  } else { real.muted = !real.muted; label(real.muted ? 'Unmute' : 'Mute'); }
};
pause.onclick = () => { wants = real.paused; paused = !wants; if (wants) { if (!real.src) loopMode(true); else if (seen) go(real); } else real.pause(); };
real.addEventListener('ended', () => { loopMode(seen); say.textContent = 'The minute is over.'; });
const syncPause = () => { stage.classList.toggle('pause-on', real.paused); pause.setAttribute('aria-label', real.paused ? 'Play the video' : 'Pause the video'); };
real.addEventListener('play', syncPause); real.addEventListener('pause', () => { if (!holding) syncPause(); });
frames.add(() => {
  if (!seen) return;
  if (holding) {
    const ready = drawn.readyState >= 3 && real.readyState >= 3, late = performance.now() - holding > 9000;
    if (!ready && !late) { if (!real.paused && real.readyState >= 2) real.pause(); return; }
    holding = false; if (wants) go(real);
  }
  heroSync();
  const t = mode === 'loop' ? real.currentTime + LOOP_AT : real.currentTime, l = lineAt(t);
  setCap(cap, l && (mode === 'minute' || !real.paused) ? l.text : '');
  if (mode === 'minute') prog.style.transform = `scaleX(${real.currentTime / (real.duration || 60)})`;
});
let seen = false, paused = false; // paused: by the visitor
new IntersectionObserver(l => {
  const e = l.at(-1); seen = e.isIntersecting; hand();
  if (seen) { if (wants) { if (!real.src) loopMode(true); else go(real); } } else { real.pause(); if (!lent) drawn.pause(); }
}, { threshold: .15 }).observe(stage);

/* ---------- 2: when would you speak? ---------- */
const gd = $('gdrawn'), speak = $('speak'), speakt = $('speakt'), rows = $('rows'), try_ = $('try'), result = $('result'), keys = $('keys'), skip = $('skip'), gline = $('gline');
let game = 'idle', mine = [];
const NS = 'http://www.w3.org/2000/svg', LEN = 60;
const pc = t => (t / LEN * 100).toFixed(3) + '%';
function rect(svg, a, b, cls, y, h, r) { const e = document.createElementNS(NS, 'rect'); for (const [k, v] of Object.entries({ x: pc(a), width: pc(b - a), y, height: h, rx: r, class: cls })) e.setAttribute(k, v); svg.append(e); return e; }
function marks(svg, ts, cls) { // speech marks whose tails point at the moment. Close ones face apart, so every one can be counted.
  const w = svg.clientWidth || 1, k = w < 420 ? .66 : 1, f = scene.faces(ts.map(t => t / LEN * w), 22 * k);
  svg.replaceChildren(...ts.map((t, i) => {
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('x', pc(t)); s.setAttribute('overflow', 'visible');
    const q = document.createElementNS(NS, 'g'), p = document.createElementNS(NS, 'path'); p.setAttribute('d', f[i].lift ? 'M0 46V4q0-4 4-4h13q4 0 4 4v9q0 4-4 4H3z' : 'M0 46V24q0-4 4-4h13q4 0 4 4v10q0 4-4 4H8z');
    p.setAttribute('class', 'bub ' + cls); p.setAttribute('transform', `translate(0 46) scale(${f[i].dir * k} ${k}) translate(0 -46)`); q.append(p); s.append(q); return s;
  }));
  return svg.lastChild?.firstChild;
}
function drawRows() { marks($('r-you'), mine, 'me'); marks($('r-ins'), data.instructor.map(l => l.start), 'ins'); marks($('r-pro'), data.proassist.map(l => l.start), 'ai'); }
function buildRows() {
  for (const s of data.segments) if (s.state !== 'idle') rect($('r-hands'), s.start, s.end, 'sg' + (s.state === 'fine' ? ' fine' : ''), 12, 26, 5);
  drawRows(); let was = 0; new ResizeObserver(() => { const w = rows.clientWidth; if (w !== was) { was = w; drawRows(); } }).observe(rows);
  const all = [...data.instructor.map(l => [l.start, 'Instructor', l.text]), ...data.proassist.map(l => [l.start, 'ProAssist', l.text])].sort((a, b) => a[0] - b[0]);
  for (const r of all) { const li = document.createElement('li'); r.forEach((v, i) => { const s = document.createElement('span'); s.textContent = i ? v : v.toFixed(1) + ' s'; li.append(s); }); $('lines').append(li); }
}
function stopGame() { gd.pause(); if (game === 'on') { game = 'held'; speakt.textContent = 'Resume'; } }
function start() {
  real.pause(); if (mode === 'minute') wants = false; hush();
  if (game !== 'held') { mine = []; $('r-you').replaceChildren(); if (!gd.src) { gd.src = SRC.drawn; } gd.currentTime = 0; }
  try_.classList.add('wait'); rows.setAttribute('aria-label', 'Timeline of the minute, filling with your marks');
  game = 'on'; go(gd); speakt.textContent = 'Speak'; skip.textContent = 'Stop and compare';
  keys.innerHTML = 'or press <kbd>Space</kbd>'; gline.style.opacity = 1; remeasure(); frame();
}
function frame() { // bring the picture, the track under it and the button into one view
  const deck = $('deck').getBoundingClientRect(), low = Math.max(deck.bottom, $('side').getBoundingClientRect().bottom), head = $('try-h').getBoundingClientRect().top, room = innerHeight - 32;
  if (deck.top >= 8 && low <= innerHeight - 8) return;
  glide(scrollY + (low - head <= room ? head - Math.min(40, (innerHeight - low + head) / 2) : Math.max(low + 16 - innerHeight, Math.min(deck.top - 16, low + 16 - innerHeight))));
}
let gliding = 0;
function glide(y) { gliding = performance.now() + 900; if (lenis) { lenis.resize(); lenis.scrollTo(y, { duration: .6 }); } else scrollTo({ top: y, behavior: 'instant' }); }
function mark() {
  const t = gd.currentTime; if (mine.length && t - mine[mine.length - 1] < .35) return;
  mine.push(t); const b = marks($('r-you'), mine, 'me');
  if (!still) { gsap.from(b, { scale: 0, y: 14, transformOrigin: '0% 100%', duration: .35, ease: 'back.out(3)' }); speak.classList.add('hitme'); setTimeout(() => speak.classList.remove('hitme'), 110); }
}
speak.onclick = () => game === 'on' ? mark() : start();
addEventListener('keydown', e => {
  if (e.code !== 'Space' || game !== 'on' || e.repeat) { if (e.code === 'Space' && game === 'on') e.preventDefault(); return; }
  if (e.target.closest('button,a,summary,input') && e.target !== speak) return;
  e.preventDefault(); mark();
}, true);
speak.addEventListener('keyup', e => { if (e.code === 'Space' && game === 'on') e.preventDefault(); }); // no second mark from the button itself
const remeasure = () => { if (!still) ScrollTrigger.refresh(); }; // the pinned scene sits below, so its place moves when this part grows
document.querySelector('.lines').addEventListener('toggle', remeasure);
const word = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function reveal() {
  const watched = game === 'on' || game === 'held' ? gd.currentTime : 0; game = 'done'; gd.pause(); gline.style.opacity = 0;
  try_.classList.remove('wait'); drawRows(); speak.hidden = keys.hidden = skip.hidden = true; result.hidden = false;
  const inFine = t => data.segments.some(s => s.state === 'fine' && t >= s.start && t < s.end), fine = mine.filter(inFine).length;
  const near = mine.filter(t => data.instructor.some(l => Math.abs(l.start - t) <= 1.5)).length;
  const early = watched && watched < 58, secs = Math.max(1, Math.round(watched));
  const busy = Math.round(data.segments.reduce((n, s) => n + (s.state === 'fine' ? Math.max(0, Math.min(s.end, watched) - s.start) : 0), 0)); // seconds with a part going in, out of what was watched
  const h = early ? `${mine.length ? `You spoke ${word(mine.length, 'time', 'times')} in` : 'You stayed quiet for'} ${word(secs, 'second', 'seconds')}. A part was going in for about ${busy} of those seconds.` : mine.length ? `You spoke ${word(mine.length, 'time', 'times')}, ${fine ? word(fine, 'time', 'times') + ' while a part was going in' : 'never while a part was going in'}` : 'The instructor spoke 8 times';
  const p = early ? `${fine ? `${word(fine, 'mark', 'marks')} landed in that time. ` : ''}Watch the whole minute to compare. The instructor spoke 8 times in it and ProAssist 6.` : mine.length ? `${near ? word(near, 'mark', 'marks') + ' landed within a second and a half of the instructor.' : 'None of your marks landed within a second and a half of the instructor.'} The instructor spoke 8 times and ProAssist 6.` : 'ProAssist, the AI assistant, spoke 6 times.';
  result.innerHTML = `<h3></h3><p></p><p>Going by the sound, neither the instructor nor the ProAssist run shown started a line while a part was going in. That is about 16 of these 60 seconds, so one minute proves little. The study further down uses all the recordings.</p><p class="go">${early ? '<button class="big" id="redo" type="button">Keep going</button><button class="btn" id="again" type="button">Hear the two helpers</button>' : `<button class="big" id="again" type="button">Hear the two helpers</button><button class="btn" id="redo" type="button">${mine.length ? 'Try again' : 'Try it yourself'}</button>`}</p>`;
  result.children[0].textContent = h; result.children[1].textContent = p; $('again').onclick = () => { talk('ins'); toHear(); }; $('redo').onclick = () => { result.hidden = true; speak.hidden = keys.hidden = skip.hidden = false; game = early ? 'held' : 'idle'; start(); };
  rows.setAttribute('aria-label', `Timeline of the minute. ${h}. Every instructor and ProAssist line is listed below.`); result.focus({ preventScroll: true });
  remeasure();
  const low = rows.getBoundingClientRect().bottom + 16 - innerHeight; // bring all four rows into view before they fill
  if (low > 0) glide(scrollY + low);
  if (!still) gsap.timeline({ delay: low > 0 ? .4 : 0 }).from('#r-hands rect', { scaleX: 0, transformOrigin: '0% 50%', duration: .35, stagger: .03, ease: 'power2.out' }).from('#r-ins g', { scale: 0, y: 12, transformOrigin: '0% 100%', duration: .4, stagger: .06, ease: 'back.out(2.4)' }, '-=.2').from('#r-pro g', { scale: 0, y: 12, transformOrigin: '0% 100%', duration: .4, stagger: .06, ease: 'back.out(2.4)' }, '-=.2');
}
skip.onclick = reveal; gd.addEventListener('ended', reveal);
frames.add(() => { if (game === 'on') gline.style.transform = `translateX(${gd.currentTime / LEN * 100}%)`; });
let shown = false;
function away() { // nothing plays once the picture has left the screen. A scroll that the page makes itself is checked when it ends.
  const wait = gliding - performance.now(); if (shown) return; if (wait > 0) { setTimeout(away, wait + 50); return; }
  stopGame();
}
new IntersectionObserver(l => { shown = l.at(-1).isIntersecting; away(); }).observe($('screen'));

/* ---------- 3: the same minute with either voice ---------- */
// The picture is the clock. The assistant's voice is one minute-long track that runs next to it, silent while the instructor talks.
const hv = $('hreal'), hcap = $('hcap'), hplay = $('hplay'), hline = $('hline'), hrows = $('hrows'), VO = new Audio(), voices = { ins: $('v-ins'), pro: $('v-pro') }, bars = { ins: [], pro: [] };
VO.preload = 'none'; VO.src = '/media/minute-proassist.m4a';
let who = '', voSeek = 0;
function buildHear() {
  for (const s of data.segments) if (s.state !== 'idle') rect($('h-hands'), s.start, s.end, 'sg' + (s.state === 'fine' ? ' fine' : ''), 12, 26, 5);
  bars.ins = data.instructor.map(l => rect($('h-ins'), l.start, l.end, 'talk', 12, 26, 6));
  bars.pro = data.proassist.map(l => rect($('h-pro'), l.start, l.voice_end - .12, 'talk ai', 13, 24, 6));
}
function hush() { hv.pause(); VO.pause(); }
function setWho(w) {
  who = w; hv.muted = w !== 'ins'; VO.muted = w !== 'pro'; hrows.dataset.on = w;
  for (const k in voices) voices[k].setAttribute('aria-pressed', k === w);
}
function talk(w) {
  if (!data) return;
  if (w === who && !hv.paused) { hush(); return; } // the voice you hear also pauses
  real.pause(); if (mode === 'minute') wants = false; stopGame();
  if (!hv.src) hv.src = SRC.real; if (hv.ended) { hv.currentTime = 0; VO.currentTime = 0; }
  setWho(w); go(hv); go(VO); // both start inside the tap, so a phone lets both make sound
}
function toHear() { const h = $('hear-h').getBoundingClientRect(), r = hrows.getBoundingClientRect(); glide(scrollY + (r.bottom - h.top < innerHeight - 48 ? h.top - 24 : r.bottom + 16 - innerHeight)); }
voices.ins.onclick = () => talk('ins'); voices.pro.onclick = () => talk('pro');
$('hscreen').onclick = () => talk(who || 'ins'); // the picture and its button do the same
hrows.addEventListener('click', e => { // jump along the minute
  const b = $('h-ins').getBoundingClientRect(), t = (e.clientX - b.left) / b.width * LEN; if (!data || t < 0 || t > LEN) return;
  if (!who || hv.paused) talk(who || (e.target.closest('.row')?.dataset.who ?? 'ins')); hv.currentTime = Math.min(t, 59.5); VO.currentTime = hv.currentTime;
});
const hState = () => { const p = hv.paused; $('hear').classList.toggle('pause-on', p); hplay.setAttribute('aria-label', p ? 'Play' : 'Pause'); $('hkeys').textContent = hv.ended ? 'Now try the other one' : p ? 'Paused. Pick a voice to go on' : 'Tap the other voice to switch'; hline.style.opacity = who ? 1 : 0; };
for (const e of ['play', 'pause', 'ended', 'loadedmetadata']) hv.addEventListener(e, hState);
hv.addEventListener('pause', () => VO.pause());
let capKey = '';
function hearCap(l, t) {
  const key = l ? who + l.start : '';
  if (key !== capKey) {
    capKey = key; hcap.hidden = !l; hcap.classList.toggle('ai', who === 'pro');
    if (l) hcap.replaceChildren(...l.text.split(' ').flatMap((w, i) => { const s = document.createElement('span'); s.textContent = w; return i ? [' ', s] : [s]; }));
    if (l && !still) gsap.fromTo(hcap, { scale: .86, y: 14 }, { scale: 1, y: 0, duration: .35, ease: 'back.out(2.2)' });
  }
  if (l) [...hcap.children].forEach((s, i, a) => s.classList.toggle('said', t >= l.start + (l.voice_words ? l.voice_words[i] : (l.end - l.start) * i / a.length)));
}
frames.add(() => {
  if (!who || !data) return; const t = hv.currentTime; hline.style.transform = `translateX(${t / LEN * 100}%)`;
  if (!hv.paused && VO.readyState > 1) { // keep the voice on the picture
    if (hv.readyState < 3) { if (!VO.paused) VO.pause(); }
    else { if (VO.paused && !VO.ended && t < 59.5) go(VO); const now = performance.now(); if (Math.abs(VO.currentTime - t) > .18 && !VO.seeking && now - voSeek > 700) { voSeek = now; VO.currentTime = t; } }
  }
  const all = data[who === 'ins' ? 'instructor' : 'proassist'], i = all.findLastIndex(l => t >= l.start && t < (l.voice_end ?? l.end) + .25), on = i >= 0 && !hv.ended;
  hearCap(on ? all[i] : null, t);
  const loud = on && !hv.paused && t < (all[i].voice_end ?? all[i].end);
  for (const k in voices) voices[k].classList.toggle('talking', k === who && loud);
  bars[who].forEach((b, j) => b.classList.toggle('on', on && j === i));
});
new IntersectionObserver(l => { if (!l.at(-1).isIntersecting) hush(); }).observe($('hscreen'));

/* ---------- 4: from one minute to the whole study ---------- */
const cv = $('cv'), steps = [...document.querySelectorAll('.steps li')], st = { ...scene.START }, pin = $('pin'), thread = $('thread'), slot = $('slot'), specs = $('specs');
const stacked = matchMedia('(max-width: 1000px)');
let area = null, room = null; // where the picture and the example glasses go
function lay() {
  const W = pin.clientWidth, H = pin.clientHeight, q = specs.getBoundingClientRect(), o = pin.getBoundingClientRect(), pic = parseFloat(getComputedStyle($('study')).getPropertyValue('--pic')) / 100;
  room = { W, H, s: { x: specs.offsetLeft + slot.offsetLeft, y: specs.offsetTop + slot.offsetTop, w: specs.offsetWidth } };
  area = stacked.matches ? { x: 0, w: W, h: H * pic, ft: room.s.y + specs.offsetHeight + 16 } : { x: W * .38, w: W * .62, h: H };
}
function show(R, clip, zoom = 1) { // put the 16:9 video over the box R, cropped to it
  const { W } = room, bh = W * 9 / 16, s = Math.max(R.w / W, R.h / bh) * zoom, x = R.x + (R.w - W * s) / 2, y = R.y + (R.h - bh * s) / 2;
  thread.style.transform = `translate(${x}px,${y}px) scale(${s})`; thread.style.clipPath = clip((R.x - x) / s, (R.y - y) / s, s);
}
function paint() {
  if (!room) lay();
  scene.draw(cv, st, area); const { W, H, s } = room, a = st.v > 0 ? 1 : 1 - clamp((st.s - .45) / .3, 0, 1);
  if (a > 0) { // the drawn video fills the screen, then shrinks into its own place in the minute
    const b = scene.bar(area), t = 1 - st.v, e = t * t * (3 - 2 * t), F = [0, 0, W, stacked.matches ? Math.min(H * .62, W * 1.1) : H], T = [b.x + b.w * 4 / 6, b.y, b.w / 6, b.h], [x, y, w, h] = F.map((f, i) => mix(f, T[i], e)), r = 22 * Math.min(1, e * 5) * (1 - e);
    thread.style.opacity = a; show({ x, y, w, h }, (l, u, k) => `inset(${u}px ${W - l - w / k}px ${W * 9 / 16 - u - h / k}px ${l}px round ${r / k}px)`);
    const c = cv.getContext('2d'), d = cv.width / W; c.setTransform(d, 0, 0, d, 0, 0); c.globalAlpha = a; c.fillStyle = '#161611'; c.beginPath(); c.roundRect(x - 5, y - 5, w + 10, h + 10, r + 5); c.fill(); c.globalAlpha = 1;
  } else if (st.f > 0) { // later it comes back inside the glasses, next to the orange field
    const z = mix(.7, 1, st.f), k = s.w / 520 * z, x = s.x + s.w * (1 - z) / 2, h = s.w * 232 / 520, y = s.y + h * (1 - z) / 2;
    thread.style.opacity = clamp(st.f * 2, 0, 1); show({ x: x + 26 * k, y: y + 17 * k, w: 468 * k, h: 198 * k }, (l, u, c) => `path("${openings(l - 26 * k / c, u - 17 * k / c, k / c).map(o => round(...o)).join('')}")`, small ? 1.3 : 1.12);
    specs.style.transform = `scale(${z})`;
  } else thread.style.opacity = 0;
  slot.style.opacity = clamp(st.f * 2, 0, 1); slot.style.visibility = st.f > .01 ? 'visible' : 'hidden';
}
/* There is one drawn video on the page. The hero lends it to this scene, so nothing is loaded twice. */
let lent = false, clipOn = true;
const FROM = 3.9, TO = 9.05; // the part of the loop where, by the dataset's labels, a part is going in the whole time
function lend(on) {
  if (still || lent === on || (on && seen)) return; lent = on;
  if (on) { if (!drawn.src) loopMode(false); thread.append(drawn); clipOn = !paused; syncClip(); } else { drawn.pause(); drawn.playbackRate = 1; stage.prepend(drawn); }
}
const cpause = $('cpause');
function syncClip() { cpause.classList.toggle('pause-on', !clipOn); cpause.setAttribute('aria-label', clipOn ? 'Pause the example' : 'Play the example'); }
cpause.onclick = () => { clipOn = !clipOn; if (clipOn) go(drawn); else drawn.pause(); syncClip(); };
frames.add(() => {
  if (!lent || drawn.readyState < 1 || drawn.seeking) return;
  const at = mode === 'minute' ? LOOP_AT : 0, t = drawn.currentTime - at; if (t < FROM - .1 || t > TO) drawn.currentTime = at + FROM;
});
let near = false;
function hand() { // the two observers can report in either order, so both end here
  if (still) return; if (seen) return lend(false); if (near) lend(true); if (!lent) return;
  if (!near || !clipOn) drawn.pause(); else if (drawn.paused) go(drawn);
}
if (!still) new IntersectionObserver(l => { near = l.at(-1).isIntersecting; hand(); }, { rootMargin: '10% 0px' }).observe($('study'));
function study() {
  scene.setReal({ fine: data.segments.filter(s => s.state === 'fine').map(s => [s.start / LEN, (s.end - s.start) / LEN]), other: data.segments.filter(s => !['fine', 'idle'].includes(s.state)).map(s => [s.start / LEN, (s.end - s.start) / LEN]), said: data.instructor.map(l => l.start / LEN) });
  const strip = new Image(); strip.src = '/media/minute-strip.webp';
  if (still) { // every step gets its own finished picture
    const all = steps.map(li => { const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); li.prepend(c); return [c, { ...scene.START, ...scene.DONE[li.dataset.k] }]; });
    const f = () => all.forEach(([c, s]) => scene.draw(c, s)); f(); addEventListener('resize', f); document.fonts.ready.then(f); strip.onload = () => { scene.setStrip(strip); f(); }; return;
  }
  strip.onload = () => { scene.setStrip(strip); paint(); };
  Object.assign(st, { v: 1, s: 0, c: 0, f: 0 }); const OFF = 1.5; // the video shrinks into the minute first, then the steps begin
  const tl = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: () => { paint(); words(tl.time()); }, scrollTrigger: { trigger: '#study', start: 'top top', end: 'bottom bottom', scrub: .35 } });
  // The words are worked out from the time alone, so scrolling up shows exactly what scrolling down did.
  const words = t => steps.forEach((li, i) => {
    const at = i * 2 - 1 + OFF, a = i ? clamp((t - at - .25) / .4, 0, 1) : stacked.matches ? 1 : clamp((t - .75) / .35, 0, 1), z = i < steps.length - 1 ? clamp((t - at - 1.9) / .33, 0, 1) : 0;
    li.style.opacity = a * (1 - z); li.style.visibility = a * (1 - z) > .01 ? 'visible' : 'hidden'; li.style.transform = `translateY(${(1 - a) * 36 - z * 36}px)`;
  });
  // each step: one unit to change the picture, one to read it
  const to = { rows: { z: 1 }, full: { g: 1 }, ins: { n: 34 }, ask: { n: 40 }, fix: { b: 1 }, pro: { b: 0 } };
  tl.to(st, { v: 0, duration: .8 }, .12).to(st, { s: 1, duration: .45 }, .82).to(st, { c: 1, duration: .5 }, 1.15);
  steps.forEach((li, i) => {
    const at = i * 2 - 1 + OFF;
    if (i) tl.to(st, { ...to[li.dataset.k], duration: 1 }, at);
    if (li.dataset.k === 'fix') tl.to(st, { p: 1, n: 29, n2: 60, duration: .2 }, at + 1.2); // swapped while the field is out of sight
    if (li.dataset.k === 'full') tl.to(st, { m: 1, duration: .5 }, at + 1).to(st, { f: 1, duration: .35 }, at + .75);
  });
  tl.to({}, { duration: .9 });
  const again = () => { lay(); paint(); }; words(0); again(); addEventListener('resize', again); document.fonts.ready.then(again);
}

/* ---------- 4: the console snaps together, then shows the result ---------- */
function consoleScene() {
  if (still) return;
  const m = gsap.timeline({ scrollTrigger: { trigger: '#console', start: 'top 85%', end: 'top 30%', scrub: .4 } });
  m.from('.p1', { x: -140, y: 60, duration: 1, ease: 'power3.in' }, 0).from('.p2', { x: 140, y: -60, duration: 1, ease: 'power3.in' }, .15);
  gsap.timeline({ scrollTrigger: { trigger: '#glass', start: 'top 62%', toggleActions: 'play none none reverse' } })
    .from('#iv', { scaleX: 0, transformOrigin: '71% 50%', duration: .9, ease: 'power3.out' }).from('#pt', { scale: 0, transformOrigin: '50% 50%', duration: .5, ease: 'back.out(2.5)' }, '-=.5').from('.n', { opacity: 0, duration: .3 }, '-=.2');
}

/* ---------- start ---------- */
fetch('/data/clip.json').then(r => r.json()).then(d => {
  data = d; buildRows(); buildHear(); study(); consoleScene();
  if (!still) document.fonts.ready.then(() => ScrollTrigger.refresh());
  document.body.dataset.ready = '1';
}).catch(() => { root.classList.remove('go'); });
try_.classList.add('wait');
fit(); if (still) { drawn.pause(); syncPause(); }
addEventListener('resize', fit); document.fonts.ready.then(fit); new ResizeObserver(fit).observe(stage);
const opens = [...document.querySelectorAll('.lockup, .bigmark')];
for (const m of opens) { const open = () => m.classList.add('open'); m.addEventListener('pointerenter', open); m.addEventListener('focus', open); m.addEventListener('animationend', () => m.classList.remove('open')); }
if (!still) { // the glasses arrive once and settle over the work
  setTimeout(() => { arriving = false; if (!g.moved) home(); }, 450);
  setTimeout(() => opens[0].classList.add('open'), 500);
}
window.ego = { real, drawn, gd, hv, VO, g, st };
