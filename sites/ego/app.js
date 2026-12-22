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
const stage = $('stage'), drawn = $('drawn'), real = $('real'), gl = $('gl'), lens = $('lens'), lin = $('lin'), grab = $('grab'), hint = $('hint');
const wear = $('wear'), sound = $('sound'), pause = $('pause'), cap = $('cap'), prog = $('prog');
const g = { W: 0, H: 0, bw: 0, bh: 0, w0: 0, x: 0, y: 0, s: 1, tx: 0, ty: 0, ts: 1, on: false, touched: false, drag: null };
const wide = () => g.bw * g.ts, tall = () => g.bh * g.ts;
function lensPath(w) { // the two lens openings of the 520 x 232 frame, at width w
  const k = w / 520, one = x => { const X = x * k, Y = 13 * k, w = 214 * k, h = 206 * k, r = 70 * k; return `M${X + r} ${Y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`; };
  return `path("${one(22)}${one(284)}")`;
}
function fit() {
  const cx = g.W ? (g.tx + wide() / 2) / g.W : .4, cy = g.H ? (g.ty + tall() / 2) / g.H : .5;
  g.W = stage.clientWidth; g.H = stage.clientHeight;
  // Laid out at its largest size and scaled down, so it stays sharp when it grows.
  g.bw = Math.min(g.W * .98, 1180, (g.H - (small ? 90 : 60)) * 520 / 232); g.bh = g.bw * 232 / 520;
  g.w0 = clamp(g.W * .41, Math.min(262, g.W * .68), 640) / g.bw;
  gl.style.width = g.bw + 'px'; gl.style.height = g.bh + 'px';
  lens.style.clipPath = lensPath(g.bw);
  lin.style.width = g.W + 'px'; lin.style.height = g.H + 'px';
  g.ts = g.on ? 1 : g.w0; g.s = g.ts;
  aim(cx * g.W - wide() / 2, cy * g.H - tall() / 2); g.x = g.tx; g.y = g.ty; place();
}
function aim(x, y) { // keep at least a lens inside the picture
  g.tx = clamp(x, -wide() * .4, g.W - wide() * .6); g.ty = clamp(y, -tall() * .15, g.H - tall() * .85);
}
function place() {
  gl.style.transform = `translate3d(${g.x}px,${g.y}px,0) scale(${g.s})`;
  lin.style.transform = `scale(${1 / g.s}) translate3d(${-g.x}px,${-g.y}px,0)`;
  hint.style.transform = `translate(-50%,-6px) scale(${1 / g.s})`; hint.style.transformOrigin = '50% 100%';
}
let last = performance.now();
frames.add(() => {
  const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
  if (Math.abs(g.tx - g.x) + Math.abs(g.ty - g.y) < .1 && Math.abs(g.ts - g.s) < .0005) return;
  const k = still ? 1 : 1 - Math.exp(-dt * (g.drag ? 28 : 9));
  g.x += (g.tx - g.x) * k; g.y += (g.ty - g.y) * k; g.s += (g.ts - g.s) * k; place();
});
const lead = window.gsap && !still ? gsap.timeline({ paused: true }) : null;
function touched() { if (!g.touched) { g.touched = true; lead?.kill(); hint.style.opacity = 0; } }
function setWear(on) {
  touched();
  const cx = g.tx + wide() / 2, cy = g.ty + tall() / 2;
  if (on) g.back = [cx / g.W, cy / g.H];
  g.on = on; g.ts = on ? 1 : g.w0;
  if (on) aim((g.W - g.bw) / 2, Math.max(small ? 12 : 6, (g.H - g.bh) / 2 - (small ? 36 : 24)));
  else aim(g.back[0] * g.W - wide() / 2, g.back[1] * g.H - tall() / 2);
  wear.textContent = on ? 'Take them off' : 'Put them on'; wear.setAttribute('aria-pressed', on);
}
wear.onclick = () => setWear(!g.on);
grab.addEventListener('pointerdown', e => {
  if (e.button) return;
  grab.setPointerCapture(e.pointerId);
  g.drag = { x: e.clientX - g.tx, y: e.clientY - g.ty, sx: e.clientX, sy: e.clientY, moved: false, vx: 0, vy: 0, t: e.timeStamp, lx: e.clientX, ly: e.clientY };
});
grab.addEventListener('pointermove', e => {
  const d = g.drag; if (!d) return;
  if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 5 && !d.moved) { d.moved = true; touched(); }
  if (!d.moved) return;
  const dt = Math.max(1, e.timeStamp - d.t); d.vx = .6 * d.vx + .4 * (e.clientX - d.lx) / dt; d.vy = .6 * d.vy + .4 * (e.clientY - d.ly) / dt; d.t = e.timeStamp; d.lx = e.clientX; d.ly = e.clientY;
  aim(e.clientX - d.x, e.clientY - d.y);
});
const drop = e => {
  const d = g.drag; if (!d) return; g.drag = null;
  if (d.moved) { if (!still && e.timeStamp - d.t < 60) aim(g.tx + d.vx * 110, g.ty + d.vy * 110); } else if (e.type === 'pointerup') setWear(!g.on);
};
grab.addEventListener('pointerup', drop); grab.addEventListener('pointercancel', drop);
grab.addEventListener('click', e => { if (e.detail === 0) setWear(!g.on); }); // keyboard
grab.addEventListener('keydown', e => {
  const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!m) return;
  e.preventDefault(); touched(); const q = e.shiftKey ? 90 : 36; aim(g.tx + m[0] * q, g.ty + m[1] * q);
});

let data = null, mode = 'loop', wants = !still, holding = false;
const heroSync = follow(real, drawn);
const lineAt = t => data?.instructor.find(l => t >= l.start && t < l.end + .7 && !data.instructor.some(m => m !== l && t >= m.start && m.start > l.start));
function setCap(el, text, ai) { if (el.dataset.t === (text || '')) return; el.dataset.t = text || ''; el.hidden = !text; el.textContent = text || ''; el.classList.toggle('txt', !!ai); }
function setSrc(v, src, poster, loop) { v.poster = poster; v.loop = loop; v.src = src; v.preload = 'auto'; }
function loopMode(play) {
  mode = 'loop'; holding = false; real.muted = true;
  setSrc(real, SRC.loopReal, '/media/hero-poster.jpg', true); setSrc(drawn, SRC.loopDrawn, '/media/hero-drawn-poster.webp', true);
  sound.querySelector('span').textContent = 'Play with sound'; prog.style.transform = 'scaleX(0)';
  if (play) { go(real); go(drawn); }
}
sound.onclick = () => {
  if (mode === 'loop') {
    mode = 'minute'; wants = true;
    setSrc(real, SRC.real, '/media/poster.jpg', false); setSrc(drawn, SRC.drawn, '/media/poster-drawn.webp', false);
    real.muted = false; real.volume = 1;
    go(real); go(drawn); holding = performance.now(); // sound is unlocked here, then both wait for the drawing to load
    sound.querySelector('span').textContent = 'Sound off'; stopGame();
  } else { real.muted = !real.muted; sound.querySelector('span').textContent = real.muted ? 'Sound on' : 'Sound off'; }
};
pause.onclick = () => { wants = real.paused; if (wants) { if (!real.src) loopMode(true); else if (seen) go(real); } else real.pause(); };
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
let seen = false;
new IntersectionObserver(([e]) => {
  seen = e.isIntersecting;
  if (seen) { if (wants) { if (!real.src) loopMode(true); else go(real); } } else { real.pause(); drawn.pause(); }
}, { threshold: .15 }).observe(stage);

/* ---------- 2: when would you speak? ---------- */
const gd = $('gdrawn'), gr = $('greal'), speak = $('speak'), speakt = $('speakt'), rows = $('rows'), try_ = $('try'), gcap = $('gcap'), result = $('result'), keys = $('keys'), skip = $('skip'), gline = $('gline');
let game = 'idle', mine = [];
const NS = 'http://www.w3.org/2000/svg', LEN = 60;
const pc = t => (t / LEN * 100).toFixed(3) + '%';
function rect(svg, a, b, cls, y, h, r) { const e = document.createElementNS(NS, 'rect'); for (const [k, v] of Object.entries({ x: pc(a), width: pc(b - a), y, height: h, rx: r, class: cls })) e.setAttribute(k, v); svg.append(e); return e; }
function bub(svg, t, cls) { // a speech mark whose tail points at the moment
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('x', pc(t)); s.setAttribute('overflow', 'visible');
  const q = document.createElementNS(NS, 'g'), p = document.createElementNS(NS, 'path'); p.setAttribute('d', 'M0 34V11q0-5 5-5h11q5 0 5 5v8q0 5-5 5H9z'); p.setAttribute('class', 'bub ' + cls); q.append(p); s.append(q); svg.append(s); return q;
}
function buildRows() {
  for (const s of data.segments) if (s.state !== 'idle') rect($('r-hands'), s.start, s.end, 'sg' + (s.state === 'fine' ? ' fine' : ''), 8, 24, 5);
  for (const l of data.instructor) bub($('r-ins'), l.start, 'ins');
  for (const l of data.proassist) bub($('r-pro'), l.start, 'ai');
  const all = [...data.instructor.map(l => [l.start, 'Instructor', l.text]), ...data.proassist.map(l => [l.start, 'ProAssist', l.text])].sort((a, b) => a[0] - b[0]);
  for (const r of all) { const li = document.createElement('li'); r.forEach((v, i) => { const s = document.createElement('span'); s.textContent = i ? v : v.toFixed(1) + ' s'; li.append(s); }); $('lines').append(li); }
}
function stopGame() { gd.pause(); gr.pause(); if (game === 'on') { game = 'held'; speakt.textContent = 'Resume'; } }
function start() {
  real.pause(); if (mode === 'minute') wants = false;
  if (game !== 'held') { mine = []; $('r-you').replaceChildren(); if (!gd.src) { gd.src = SRC.drawn; } gd.currentTime = 0; }
  gr.pause(); gr.hidden = true; setCap(gcap, ''); try_.classList.add('wait'); rows.setAttribute('aria-label', 'Timeline of the minute, filling with your marks');
  game = 'on'; go(gd); speakt.textContent = 'Speak'; skip.textContent = 'Stop and compare';
  keys.innerHTML = 'or press <kbd>Space</kbd>'; gline.style.opacity = 1; remeasure();
}
function mark() {
  const t = gd.currentTime; if (mine.length && t - mine[mine.length - 1] < .35) return;
  mine.push(t); const b = bub($('r-you'), t, 'me');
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
  try_.classList.remove('wait'); speak.hidden = keys.hidden = skip.hidden = true; result.hidden = false;
  const inFine = t => data.segments.some(s => s.state === 'fine' && t >= s.start && t < s.end), fine = mine.filter(inFine).length;
  const near = mine.filter(t => data.instructor.some(l => Math.abs(l.start - t) <= 1.5)).length;
  const h = mine.length ? `You spoke ${word(mine.length, 'time', 'times')}, ${fine ? word(fine, 'time', 'times') + ' while a part was going in' : 'never while a part was going in'}` : 'The instructor spoke 8 times';
  const p = mine.length ? `${near ? word(near, 'mark', 'marks') + ' landed within a second and a half of the instructor.' : 'None of your marks landed within a second and a half of the instructor.'}${watched && watched < 58 ? ` You stopped at ${Math.round(watched)} s.` : ''} The instructor spoke 8 times and ProAssist 6.` : 'ProAssist, the AI assistant, spoke 6 times.';
  result.innerHTML = `<h3></h3><p></p><p>Going by the sound, neither the instructor nor the ProAssist run shown started a line while a part was going in. That is about 16 of these 60 seconds, so one minute proves little. The next part uses all the recordings.</p><p class="go"><button class="big" id="again" type="button">Watch it with the voice</button><button class="btn" id="redo" type="button">${mine.length ? 'Try again' : 'Try it yourself'}</button></p>`;
  result.children[0].textContent = h; result.children[1].textContent = p; $('again').onclick = replay; $('redo').onclick = () => { result.hidden = true; speak.hidden = keys.hidden = skip.hidden = false; game = 'idle'; start(); };
  rows.setAttribute('aria-label', `Timeline of the minute. ${h}. Every instructor and ProAssist line is listed below.`); result.focus({ preventScroll: true });
  remeasure();
  const low = rows.getBoundingClientRect().bottom + 16 - innerHeight; // bring all four rows into view before they fill
  if (low > 0) { if (lenis) { lenis.resize(); lenis.scrollTo(scrollY + low, { duration: .6 }); } else scrollTo({ top: scrollY + low, behavior: 'instant' }); }
  if (!still) gsap.timeline({ delay: low > 0 ? .4 : 0 }).from('#r-hands rect', { scaleX: 0, transformOrigin: '0% 50%', duration: .35, stagger: .03, ease: 'power2.out' }).from('#r-ins g', { scale: 0, y: 12, transformOrigin: '0% 100%', duration: .4, stagger: .06, ease: 'back.out(2.4)' }, '-=.2').from('#r-pro g', { scale: 0, y: 12, transformOrigin: '0% 100%', duration: .4, stagger: .06, ease: 'back.out(2.4)' }, '-=.2');
}
skip.onclick = reveal; gd.addEventListener('ended', reveal);
function replay() {
  const b = $('again');
  if (game === 'replay' && !gr.paused) { gr.pause(); b.textContent = 'Keep watching'; return; }
  real.pause(); if (mode === 'minute') wants = false; if (!gr.src) gr.src = SRC.real; gr.hidden = false; gr.muted = false; gr.volume = 1; if (game !== 'replay' || gr.ended) gr.currentTime = 0;
  game = 'replay'; go(gr); b.textContent = 'Pause'; gline.style.opacity = 1;
}
gr.addEventListener('ended', () => { const b = $('again'); if (b) b.textContent = 'Watch it again'; gline.style.opacity = 0; setCap(gcap, ''); });
const lit = new Set();
frames.add(() => {
  if (game !== 'on' && game !== 'replay') return;
  const v = game === 'on' ? gd : gr; gline.style.transform = `translateX(${v.currentTime / LEN * 100}%)`;
  if (game === 'replay' && !gr.paused) {
    const t = gr.currentTime, l = lineAt(t), a = data.proassist.find(p => t >= p.start && t < p.start + 3.4);
    setCap(gcap, l ? l.text : a ? 'ProAssist, text only: ' + a.text : '', !l);
    if (!still) document.querySelectorAll('#r-ins g').forEach((p, i) => { const on = Math.abs(t - data.instructor[i].start) < .2; if (on && !lit.has(i)) { lit.add(i); gsap.fromTo(p, { y: -10 }, { y: 0, duration: .5, ease: 'bounce.out', onComplete: () => lit.delete(i) }); } });
  }
});
new IntersectionObserver(([e]) => { if (!e.isIntersecting) { stopGame(); if (game === 'replay') { const b = $('again'); if (b && !gr.ended) b.textContent = 'Keep watching'; } } }).observe($('screen'));

/* ---------- 3: from one minute to the whole study ---------- */
const cv = $('cv'), steps = [...document.querySelectorAll('.steps li')], st = { ...scene.START };
function paint() { scene.draw(cv, st); }
function study() {
  scene.setReal({ fine: data.segments.filter(s => s.state === 'fine').map(s => [s.start / LEN, (s.end - s.start) / LEN]), other: data.segments.filter(s => !['fine', 'idle'].includes(s.state)).map(s => [s.start / LEN, (s.end - s.start) / LEN]), said: data.instructor.map(l => l.start / LEN) });
  if (still) { // every step gets its own finished picture
    const all = steps.map(li => { const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); li.prepend(c); return [c, { ...scene.START, ...scene.DONE[li.dataset.k] }]; });
    const f = () => all.forEach(([c, s]) => scene.draw(c, s)); f(); addEventListener('resize', f); document.fonts.ready.then(f); return;
  }
  const tl = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: () => { paint(); words(tl.time()); }, scrollTrigger: { trigger: '#study', start: 'top top', end: 'bottom bottom', scrub: .35 } });
  // The words are worked out from the time alone, so scrolling up shows exactly what scrolling down did.
  const words = t => steps.forEach((li, i) => {
    const at = i * 2 - 1, a = i ? clamp((t - at - .25) / .4, 0, 1) : 1, z = i < steps.length - 1 ? clamp((t - at - 1.9) / .33, 0, 1) : 0;
    li.style.opacity = a * (1 - z); li.style.visibility = a * (1 - z) > .01 ? 'visible' : 'hidden'; li.style.transform = `translateY(${(1 - a) * 36 - z * 36}px)`;
  });
  // each step: one unit to change the picture, one to read it
  const to = { rows: { z: 1 }, full: { g: 1 }, ins: { n: 34 }, ask: { n: 40 }, fix: { b: 1 }, pro: { b: 0 } };
  steps.forEach((li, i) => {
    const at = i * 2 - 1;
    if (i) tl.to(st, { ...to[li.dataset.k], duration: 1 }, at);
    if (li.dataset.k === 'fix') tl.to(st, { p: 1, n: 29, n2: 60, duration: .2 }, at + 1.2); // swapped while the field is out of sight
    if (li.dataset.k === 'full') tl.to(st, { m: 1, duration: .5 }, at + 1);
  });
  tl.to({}, { duration: .9 });
  words(0); paint(); addEventListener('resize', paint); document.fonts.ready.then(paint);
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
  data = d; buildRows(); study(); consoleScene();
  if (!still) document.fonts.ready.then(() => ScrollTrigger.refresh());
  document.body.dataset.ready = '1';
}).catch(() => { root.classList.remove('go'); });
try_.classList.add('wait');
fit(); if (still) { drawn.pause(); syncPause(); }
addEventListener('resize', fit); document.fonts.ready.then(fit); new ResizeObserver(fit).observe(stage);
if (lead) { // the glasses arrive once, stop on the first controller, then follow the work to the second
  const at = (x, y) => () => aim(x * g.W - wide() / 2, y * g.H - tall() / 2);
  g.tx = g.x = -g.W * .5; g.y = g.ty = g.H * .5; place();
  lead.call(at(small ? .42 : .4, small ? .42 : .46), null, .5).call(at(small ? .6 : .62, small ? .4 : .4), null, 5).play();
  gsap.timeline({ delay: .3 }).to('.lockup rect', { scaleX: .5, scaleY: 1.1, duration: .3, ease: 'power2.inOut' }).to('.lockup rect', { scaleX: 1, scaleY: 1, duration: .5, ease: 'back.out(2)', clearProps: 'transform' }, '+=.5');
}
window.ego = { real, drawn, gd, gr, g, st };
