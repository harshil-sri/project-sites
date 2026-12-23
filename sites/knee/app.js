(function () {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, go = root.classList.contains('go'), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const PAPER = { bg: hex('#f1e6cf'), key: hex('#0c4a50'), cor: hex('#ff6b57'), both: hex('#4a1c2c') };
const FLOOD = { bg: hex('#0c4a50'), key: hex('#f1e6cf'), cor: hex('#ff6b57'), both: hex('#ffd9c2') };
const dur = go ? 1 : 0;
// the same three layouts as the stylesheet: a phone held sideways, a narrow page, and the rest
const landQ = matchMedia('(min-width:560px) and (max-height:520px), (min-width:700px) and (max-width:960px) and (orientation:landscape)'), slimQ = matchMedia('(max-width:699px) and (min-height:521px), (max-width:559px), (max-width:960px) and (orientation:portrait) and (min-height:521px)');
const slim = () => slimQ.matches, land = () => landQ.matches, mode = () => slim() ? 'slim' : land() ? 'land' : 'wide';
gsap.registerPlugin(ScrollTrigger); gsap.config({ nullTargetWarn: false });
window.kneeReady = true;

/* ---------- scrolling ---------- */
let lenis = null;
if (go) {
  lenis = new Lenis({ duration: 1.05, anchors: false }); lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const t = a.hash === '#top' ? document.body : $(a.hash); if (!t) return; e.preventDefault(); history.replaceState(null, '', a.hash === '#top' ? location.pathname : a.hash);
  if (lenis) lenis.scrollTo(a.hash === '#top' ? 0 : t, { duration: 1.6 }); else t.scrollIntoView(); if (a.hash !== '#top') { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } }));

/* ---------- the logo: the slice line passes, the halves settle ---------- */
if (go) gsap.timeline({ delay: .3 }).from('.top .cut', { scaleX: 0, transformOrigin: '0 50%', duration: .7, ease: 'power3.inOut' }).from('.top .up', { x: -5, duration: .8, ease: 'expo.out' }, .35).from('.top .lo', { x: 5, duration: .8, ease: 'expo.out' }, .35);

/* ---------- the knee ---------- */
const host1 = $('#host1'), host2 = $('#host2'), over = $('#over'), blade = $('#blade'), leads = $('#leads'), tags = $('#tags');
const canvas = document.createElement('canvas'); let plate = null, where = null, dirty = true, quality = 2;
const HERO = { acl: 1, pcl: 1, mcl: 1, lcl: 1, mmen: 1, lmen: 1, ptendon: 1, qtendon: 1, moa: .34, loa: .34, pfoa: .34 };
const cam = { yaw: -.36, pitch: .1, x: .5, y: .5, s: 1, fy: .6, ax: 0, d: 14, blade: 0, lab: 0, leg: 0, ink: go ? 0 : 1, off: go ? 1 : 0 };
let user = 0, user2 = 0; const read = { yaw: -.42, pitch: .06, y: .5, room: 0 }, amt2 = {};
const AX = [[1, 0, 0], [0, 0, 1], [0, 1, 0]];
const LABEL = [ // name, the point it marks, where the name sits, and where it sits on a phone: out at the edge, clear of the leg
  [['Kneecap', [.25, 4.2, 4.0], [-3.4, 1.6], [-20, 1.9]], ['Cartilage', [.25, 3.0, 3.2], [-4.6, -2.8], [-20, -2.8]], ['ACL', [.25, .1, -.2], [3.6, -4.2], [20, -4.4]], ['PCL', [.25, -.2, -2.3], [3.6, -1.6], [20, -1.3]]],
  [['Inner meniscus', [2.9, -.35, -.4], [2.7, -2.6], [20, -3.4]], ['Outer meniscus', [-2.9, -.35, -.4], [-2.4, -2.9], [-20, -3]], ['MCL', [3.95, .4, -.4], [2.6, 1.7], [20, 2.4]], ['ACL', [-.2, .55, -.4], [-5.9, 3.4], [-20, 3.6]]],
  [['Kneecap', [.3, 3.1, 4.1], [5.6, -1.5], [20, -3.2]], ['Cartilage', [-1.9, 3.1, 3.0], [-4.6, -1.8], [-20, -3.6]], ['Thigh bone', [1.9, 3.1, -1.2], [4.6, 1.9], [20, 5.2]]]];
const tagEls = LABEL.map(l => l.map(([t]) => { const e = document.createElement('span'); e.className = 'tag'; e.textContent = t; if (l.some(x => x[0] === t && x[2][0] < 0)) e.classList.add('l'); tags.append(e); const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = '<path/><circle r="4.5"/>'; leads.append(g); return [e, g]; }));

function pointerTurn(el, get, set) {
  let sx = 0, base = 0, on = false, v = 0, lx = 0; const tw = { v: 0 };
  el.addEventListener('pointerdown', e => { if (e.button) return; on = true; sx = lx = e.clientX; v = 0; base = get(); gsap.killTweensOf(tw); el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!on) return; v = mix(v, e.clientX - lx, .5); lx = e.clientX; set(base + (e.clientX - sx) * .0085); dirty = true; });
  const up = () => { if (!on) return; on = false; if (!go || Math.abs(v) < 1) return; tw.v = get(); gsap.to(tw, { v: tw.v + v * .06, duration: 1.1, ease: 'expo.out', onUpdate() { set(tw.v); dirty = true; } }); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  return () => gsap.killTweensOf(tw);
}
const turn = $('#turn'), hint = $('#hint'), plate1 = $('#plate1'), view = $('#view');
function sayTurn() { let d = Math.round((cam.yaw + user) * 57.3); d = ((d + 180) % 360 + 360) % 360 - 180; const n = Math.abs(d) < 45 ? 'front' : Math.abs(d) > 135 ? 'back' : d < 0 ? 'inner side' : 'outer side'; turn.setAttribute('aria-valuenow', d); turn.setAttribute('aria-valuetext', n); if (view.textContent !== n) view.textContent = n; }
const keyT = { v: 0 }; let want = 0, keyed = null;
const stopSpin = pointerTurn(turn, () => { keyed && keyed.kill(); keyed = null; return user; }, v => { user = v; sayTurn(); hint.classList.add('done'); }); pointerTurn(host2, () => user2, v => { user2 = v; });
turn.addEventListener('keydown', e => { const k = { ArrowLeft: -.2, ArrowDown: -.2, ArrowRight: .2, ArrowUp: .2 }[e.key]; if (!k && e.key !== 'Home') return; e.preventDefault(); // each press adds to the last target, so quick presses all count
  stopSpin(); want = k ? (keyed ? want : user) + k : 0; keyed && keyed.kill(); keyT.v = user; keyed = gsap.to(keyT, { v: want, duration: .35 * dur, ease: 'power2.out', onUpdate: turned, onComplete() { turned(); keyed = null; } }); if (!dur) { keyT.v = want; turned(); keyed = null; } });
function turned() { user = keyT.v; dirty = true; sayTurn(); }
function captions() { const o = slim() && go ? clamp(1 - scrollY / 150, 0, 1) : 1; plate1.style.opacity = hint.style.opacity = o; }
addEventListener('scroll', captions, { passive: true });

function drawKnee() {
  if (!plate) return; const vh = innerHeight, r1 = host1.getBoundingClientRect(), r2 = host2.getBoundingClientRect();
  const h = r1.bottom > 0 && r1.top < vh ? host1 : r2.bottom > -50 && r2.top < vh + 200 ? host2 : null; if (!h) return;
  if (h !== where) { h.append(canvas); where = h; dirty = true; } if (!dirty) return; dirty = false;
  const w = h.clientWidth, H = h.clientHeight, sl = slim(), q = Math.min(quality, Math.sqrt(6.2e6 / (w * H)));
  if (h === host1) {
    if (!go) { const P = sl ? { x: .5, y: .5, s: 1 } : place().hero; cam.x = P.x; cam.y = P.y; cam.s = P.s; }
    const k = sl ? Math.min(w / 13.2, H / 25) : Math.min(H / 15.6, w / 25), top = go ? clamp(scrollY / (vh * .6), 0, 1) : 0, sc = k * cam.s;
    let fade = [-13.2, 13.2]; const cy = cam.y * H;
    if (sl && go && top < 1) { const b = $('.result').getBoundingClientRect().bottom + 16, f = cam.fy + (cy - b) / sc; fade[1] = mix(f, 13.2, top); }
    if (land() && top < 1) fade[1] = mix(cam.fy + (cy - 44) / sc, 13.2, top);
    const fl = $('#flood').getBoundingClientRect(), cuts = fl.height ? fl.top - r1.top : go ? $('.cuts').getBoundingClientRect().top - r1.top : 1e6, a = {}; for (const n in HERO) a[n] = HERO[n] * cam.ink;
    plate.draw({ w, h: H, q, x: cam.x * w, y: cy, scale: sc, yaw: cam.yaw + user * (1 - top), pitch: cam.pitch, focus: [0, cam.fy, 0], cut: { on: cam.d < 13.5, n: AX[cam.ax], d: cam.d }, leg: cam.leg > .5, amt: a, base: 0, reg: [1.2 + 26 * cam.off, -.8 - 12 * cam.off], fade, ink: PAPER, ink2: FLOOD, inv: cuts });
    marks(w, H);
  } else {
    // How far the drawing reaches left and right of its middle, in model units, at this turn. The bones never pass 4.85.
    // The cyst hangs well behind the joint, so when it is printed the knee steps aside and back to keep all of it on the sheet.
    const yaw = read.yaw + user2, a = Math.cos(yaw), b = Math.sin(yaw), mid = 1.75 * a - 4.72 * b, half = Math.hypot(1.15 * a, 1.33 * b), more = v => 4.85 + Math.max(0, v - 4.85) * read.room;
    const left = more(half - mid), right = more(half + mid), k = Math.min(H / (sl ? 17 : 16), (w - 36) / (left + right));
    plate.draw({ w, h: H, q, x: w / 2 + k * (left - right) / 2, y: H * read.y, scale: k, yaw, pitch: read.pitch, focus: [0, .7, 0], cut: { on: false, n: AX[0], d: 0 }, amt: amt2, base: .54, keep: true, fade: sl ? [-7.9, 9.3] : [-13.2, 13.2], ink: PAPER, ink2: FLOOD, inv: 1e6 });
  }
}
function marks(w, H) {
  const o = cam.blade, d = cam.d, sl = slim(); over.setAttribute('viewBox', `0 0 ${w} ${H}`);
  const R = cam.ax === 0 ? [[d, 9.4, -7], [d, 9.4, 7], [d, -8.2, 7], [d, -8.2, -7]] : cam.ax === 1 ? [[-7, 9.4, d], [7, 9.4, d], [7, -8.2, d], [-7, -8.2, d]] : [[-7, d, -7], [7, d, -7], [7, d, 7], [-7, d, 7]];
  const boxes = [];
  tagEls.forEach((set, i) => set.forEach(([e, g], j) => {
    const a = i === cam.ax ? clamp(cam.lab * (set.length + 1) - j, 0, 1) : 0; e.style.opacity = a; g.style.opacity = a; if (a < .01) return;
    const [, p, wideOff, slimOff] = LABEL[i][j], off = sl && slimOff || wideOff, s = plate.last.scale, [x, y] = plate.project(p); let tx = x + off[0] * s, ty = y - off[1] * s; const tw = e.offsetWidth; const left = off[0] < 0;
    let ex = left ? tx - tw - 8 : tx + 8; ex = sl ? clamp(ex, Math.max(4, cam.x * w - 7.6 * s - tw), Math.min(w - tw - 4, cam.x * w + 7.6 * s)) : clamp(ex, 14, w - tw - 14); tx = left ? ex + tw + 2 : ex - 2;
    const th = e.offsetHeight; boxes.push([ex, ty - th / 2, ex + tw, ty + th / 2, Math.min(1, a * 3)]);
    e.style.transform = `translate(${ex.toFixed(1)}px,${(ty - th / 2).toFixed(1)}px)`; const px = mix(tx, x, a), py = mix(ty, y, a);
    g.firstChild.setAttribute('d', `M${tx} ${ty}L${px} ${py}`); g.lastChild.setAttribute('cx', px); g.lastChild.setAttribute('cy', py);
  }));
  blade.style.opacity = o; if (o > .01) blade.setAttribute('d', frame(R.map(p => plate.project(p)), boxes));
}
// The frame of the cut, open wherever a name sits on it. Each gap grows from its middle as the name appears.
function frame(c, boxes) {
  const at = v => v.toFixed(1); let d = '', pen = false;
  c.forEach(([x0, y0], i) => {
    const [x1, y1] = c[(i + 1) % 4], dx = x1 - x0, dy = y1 - y0, gaps = [];
    for (const [l, t, r, b, a] of boxes) { const span = g => { let s = 0, e = 1; for (const [p, q, lo, hi] of [[x0, dx, l - g, r + g], [y0, dy, t - g, b + g]]) { if (Math.abs(q) < 1e-6) { if (p < lo || p > hi) e = -1; continue; } const m = (lo - p) / q, n = (hi - p) / q; s = Math.max(s, Math.min(m, n)); e = Math.min(e, Math.max(m, n)); } return e > s && [s, e]; };
      if (span(0)) { const [s, e] = span(3), m = (s + e) / 2; gaps.push([mix(m, s, a), mix(m, e, a)]); } }
    let u = 0; const line = (t, draw) => { d += (draw ? 'L' : 'M') + at(x0 + dx * t) + ' ' + at(y0 + dy * t); };
    if (!pen) { line(0, false); pen = true; }
    gaps.sort((p, q) => p[0] - q[0]).forEach(([s, e]) => { if (e <= u) return; if (s > u) line(s, true); line(e, false); u = e; }); if (u < 1) line(1, true);
  });
  return d;
}
let slow = 0, lastT = 0;
gsap.ticker.add(t => { const was = dirty; drawKnee(); if (was && plate) { const dt = t - lastT; if (dt < .4) slow = slow * .9 + (dt > .034 ? 1 : 0) * .1; if (slow > .75 && quality > 1) { quality = Math.max(1, quality - .5); slow = 0; } } lastT = t; });
const poke = () => { dirty = true; }; addEventListener('resize', poke); addEventListener('scroll', () => { if (where === host1) dirty = true; }, { passive: true });

function place() { // where the knee stands in each part of the first act
  if (land()) return { hero: { x: .75, y: .54, s: .97 }, side: { x: .77, y: .5, s: .92 }, front: { x: .29, y: .5, s: .92 }, top: { x: .7, y: .47, s: 1 } };
  return slim() ? { hero: { x: .5, y: .8, s: 1 }, side: { x: .53, y: .33, s: .74 }, front: { x: .5, y: .37, s: .72 }, top: { x: .5, y: .34, s: .84 } }
    : { hero: { x: innerWidth <= 1240 ? .52 : .478, y: .54, s: .97 }, side: { x: .68, y: .5, s: .92 }, front: { x: .33, y: .5, s: .92 }, top: { x: .68, y: .47, s: 1.12 } };
}
let act = null;
function fitStage() { $('.stage').style.height = !go && land() ? $('.hero').offsetHeight + 'px' : ''; } // without the pinned scene the drawing is as tall as the first screen
function buildAct() {
  if (!go) return; act && (act.scrollTrigger.kill(), act.kill()); const P = place(), W = mode() === 'wide'; Object.assign(cam, P.hero, { yaw: -.36, pitch: .1, fy: .6, ax: 0, d: 14, blade: 0, lab: 0, leg: 0 });
  const t = act = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.act', start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: false }, onUpdate: poke });
  // One unit is one hundredth of the window. A wide page holds the first pose for 30 more, until the headline has left.
  const N = W ? 30 : land() ? $('.hero').offsetHeight / innerHeight * 100 - 100 : 0, at = t => t + N, io = 'power2.inOut', T = $$('.cut .txt'); gsap.set(T, { opacity: 1 });
  if (W) t.to(cam, { s: P.hero.s * .92, duration: 22, ease: 'power1.inOut' }, 1).to(cam, { yaw: -1.12, pitch: .08, duration: 50, ease: io }, 64).to(cam, { ...P.side, duration: 38, ease: io }, 76);
  else t.to(cam, { yaw: -1.12, pitch: .08, duration: 78, ease: io }, at(6)).to(cam, { ...P.side, duration: 42, ease: io }, at(46));
  t.set(cam, { ax: 0, d: 7.4, leg: 1 }, at(80)).to(cam, { blade: 1, duration: 8 }, at(80)).to(cam, { d: .25, duration: 56, ease: 'power1.inOut' }, at(82)).to(cam, { lab: 1, duration: 16 }, at(134)).to(cam, { lab: 0, duration: 7 }, at(164)).to(T[0], { opacity: 0, duration: 8 }, at(162)).to(cam, { d: 7.4, duration: 26, ease: 'power1.in' }, at(172)).to(cam, { blade: 0, duration: 6 }, at(194))
    .to(cam, { ...P.front, yaw: .16, pitch: .06, duration: 44, ease: io }, at(194))
    .set(cam, { ax: 1, d: 7.4 }, at(230)).to(cam, { blade: 1, duration: 8 }, at(232)).to(cam, { d: -.4, duration: 48, ease: 'power1.inOut' }, at(236)).to(cam, { lab: 1, duration: 18 }, at(282)).to(cam, { lab: 0, duration: 7 }, at(334)).to(T[1], { opacity: 0, duration: 8 }, at(332)).to(cam, { d: 7.4, duration: 26, ease: 'power1.in' }, at(342)).to(cam, { blade: 0, duration: 6 }, at(364))
    .to(cam, { ...P.top, yaw: -.3, pitch: 1.02, fy: 1.6, duration: 46, ease: io }, at(364))
    .set(cam, { ax: 2, d: 13 }, at(408)).to(cam, { blade: 1, duration: 8 }, at(408)).to(cam, { d: 3.1, duration: 52, ease: 'power1.inOut' }, at(410)).to(cam, { lab: 1, duration: 18 }, at(460)).to({}, { duration: 1 }, at(509));
}

const POSE = { ACL: [-.42, .05], MCL: [-1.05, .1], 'Medial Meniscus': [-.62, .3], 'Lateral Meniscus': [.55, .3], 'Medial OA': [-.6, .06], 'Lateral OA': [.62, .06], 'PF OA': [1.2, .1], Effusion: [.5, .12], Synovitis: [.45, .12], "Baker's": [2.78, .1], Contusion: [.85, .08], Fracture: [.4, .14] };
const PART = { ACL: 'acl', MCL: 'mcl', 'Medial Meniscus': 'mmen', 'Lateral Meniscus': 'lmen', 'Medial OA': 'moa', 'Lateral OA': 'loa', 'PF OA': 'pfoa', Effusion: 'effusion', Synovitis: 'synovitis', "Baker's": 'baker', Contusion: 'contusion', Fracture: 'fracture' };
const NAME = { ACL: 'ACL', MCL: 'MCL', 'Medial Meniscus': 'Inner meniscus', 'Lateral Meniscus': 'Outer meniscus', 'Medial OA': 'Inner arthritis', 'Lateral OA': 'Outer arthritis', 'PF OA': 'Kneecap arthritis', Effusion: 'Effusion (fluid)', Synovitis: 'Synovitis (lining)', "Baker's": 'Baker’s cyst', Contusion: 'Bone bruise', Fracture: 'Fracture' };
Object.values(PART).forEach(k => amt2[k] = 0);

/* The page grows when the knee arrives, after the browser has already jumped to a linked section. Go there again unless the visitor has moved. */
let moved = false; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(n => addEventListener(n, () => { moved = true; }, { once: true, passive: true }));
function landOnHash() { const t = !moved && location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (!t || t.id === 'top') return; if (lenis) { lenis.resize(); lenis.scrollTo(t.getBoundingClientRect().top + scrollY, { immediate: true, force: true }); } else t.scrollIntoView(); }

KneePlate.load('/data/knee.bin').then(D => {
  plate = KneePlate.Plate(canvas, D); canvas.addEventListener('webglcontextlost', () => root.classList.remove('gl')); root.classList.add('gl'); fitStage(); buildAct(); ScrollTrigger.refresh(); poke(); landOnHash();
  if (go) { const i = gsap.timeline({ onUpdate: poke }); i.from('#flood', { scaleY: 0, duration: .8, ease: 'power3.inOut' }, 0).to(cam, { ink: 1, duration: .5, ease: 'power2.out' }, .35).to(cam, { off: 0, duration: 1.15, ease: 'expo.out' }, .4); }
  window.kneeDrawn = true;
}).catch(e => { console.warn('The drawing stays still:', e.message); ScrollTrigger.refresh(); });

/* ---------- the pile ---------- */
(function () {
  const c = $('#wall'), g = c.getContext('2d'), N = 4407, G = 58; let W = 0, H = 0, cells = [], gold = [], st = { p: go ? 0 : 1, in: go ? 0 : 1 }, seed = 58; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = new Set(); while (pick.size < G) pick.add(Math.floor(rnd() * N)); const jit = Array.from({ length: N }, () => rnd());
  function layout() {
    const q = Math.min(devicePixelRatio || 1, 2); W = c.clientWidth; H = c.clientHeight; c.width = W * q; c.height = H * q; g.setTransform(q, 0, 0, q, 0, 0);
    const slim = W < 700, rows2 = slim ? 4 : 2, band = slim ? 128 : clamp(H * .24, 96, 150), h = H - band, cols = Math.ceil(Math.sqrt(N * W / h * 1.22)), rows = Math.ceil(N / cols), cw = W / cols, ch = h / rows;
    cells = Array.from({ length: N }, (_, i) => [(i % cols) * cw, band + Math.floor(i / cols) * ch, cw, ch]); const per = Math.ceil(G / rows2), gw = W / (per - .26), gh = (band - 22) / rows2; let k = 0;
    gold = [...pick].sort((a, b) => a - b).map(i => { const j = k++; return [i, (j % per) * gw, Math.floor(j / per) * gh, gw * .74, gh * .84]; }); draw();
  }
  function sheet(x, y, w, h, fill) { const f = Math.min(w, h) * .3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w - f, y); g.lineTo(x + w, y + f); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); fill ? g.fill() : g.stroke(); }
  function draw() {
    if (!cells.length) return; g.clearRect(0, 0, W, H); const p = st.p; g.lineWidth = 1; g.strokeStyle = g.fillStyle = '#f1e6cf';
    for (let i = 0; i < N; i++) { const a = clamp(st.in * 1.6 - jit[i] * .6, 0, 1); if (!a || pick.has(i)) continue; const [x, y, w, h] = cells[i], ww = w * .68, hh = h * .72; g.globalAlpha = a * mix(.95, .62, p); sheet(x + .5, y + .5, ww, hh, false);
      const L = clamp(p * 2.2 - jit[i], 0, 1); if (L > 0 && hh > 5) { g.fillRect(x + ww * .22, y + hh * .42, ww * .55 * L, 1); if (hh > 8) g.fillRect(x + ww * .22, y + hh * .68, ww * .42 * L, 1); } }
    g.fillStyle = '#ff6b57'; g.globalAlpha = 1;
    gold.forEach(([i, gx, gy, gw, gh], j) => { const [x, y, w, h] = cells[i], t0 = clamp(p * 1.9 - j / G * .8, 0, 1), t = t0 < .5 ? 4 * t0 ** 3 : 1 - (-2 * t0 + 2) ** 3 / 2; g.globalAlpha = clamp(st.in * 1.6, 0, 1); const arc = Math.sin(t * Math.PI) * -26; sheet(mix(x, gx, t), mix(y, gy, t) + arc, mix(w * .84, gw, t), mix(h * .88, gh, t), true); });
    g.globalAlpha = 1;
  }
  new ResizeObserver(layout).observe(c); if (!go) return;
  gsap.to(st, { in: 1, ease: 'none', onUpdate: draw, scrollTrigger: { trigger: '#pile', start: 'top 75%', end: 'top 5%', scrub: true } });
  gsap.to(st, { p: 1, ease: 'none', onUpdate: draw, scrollTrigger: { trigger: '#pile', start: 'top -12%', end: 'bottom 118%', scrub: true } });
  gsap.fromTo('.pile .s2', { opacity: .28 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: '#pile', start: 'top -10%', end: 'top -50%', scrub: true } });
})();

/* ---------- reading a report ---------- */
const LINES = [
  ['ACL tear', 'The ACL is torn. Large joint effusion.'],
  ['Side not given', 'Meniscal tear, side not stated. Small effusion.'],
  ['Spanish', 'Desgarro del menisco medial. Derrame articular leve.'],
  ['German', 'Riss des Außenmeniskus. Ausgeprägter Gelenkerguss.'],
  ['Greek', 'Ρήξη στον πρόσθιο χιαστό σύνδεσμο μετά από πτώση.'],
  ['Whole joint', 'Tricompartmental osteoarthritis with a Baker’s cyst.'],
  ['Hard landing', 'Fracture of the lateral tibial plateau with a bone bruise.'],
  ['One that fools it', 'The ACL is torn and the PCL is intact.']];
fetch('/data/rules.json').then(r => { if (!r.ok) throw new Error('rules ' + r.status); return r.json(); }).then(data => {
  const R = KneeRules(data), box = $('#line'), ghost = $('#ghost'), why = $('#why'), list = $('#inks'), row = $('#lines');
  const rows = {}; data.labels.forEach(l => { const li = document.createElement('li'); li.className = 'ink'; li.innerHTML = `<svg viewBox="0 0 34 24" aria-hidden="true"><g></g></svg><span></span><span class="v">0</span>`; li.children[1].textContent = NAME[l]; list.append(li); rows[l] = { li, g: $('g', li), v: li.lastChild, o: { a: 0 } }; });
  function swatch(g, a) { if (a < .02) { g.replaceChildren(); return; } if (a > .985) { g.innerHTML = '<rect width="34" height="24" fill="#ff6b57"/>'; return; }
    const inv = a > .62, r = Math.sqrt((inv ? 1 - a : a) * 25 / 3.1416), s = 5; let h = inv ? '<rect width="34" height="24" fill="#ff6b57"/>' : ''; for (let y = 0; y < 7; y++) for (let x = 0; x < 9; x++) h += `<circle cx="${x * s + (y % 2) * 2.5 - 1}" cy="${y * 4.3 - .5}" r="${r.toFixed(2)}" fill="${inv ? '#fbf5e6' : '#ff6b57'}"/>`; g.innerHTML = h; }
  const list2 = a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1], low = l => /^(ACL|MCL|Baker)/.test(NAME[l]) ? NAME[l] : NAME[l].replace(/ \(.*/, '').toLowerCase();
  function explain(text, res) {
    const on = data.labels.filter(l => res.labels[l] > 0), no = res.why.find(w => w.kind === 'no'), out = [];
    if (text === LINES[7][1]) return '“Intact” is about the PCL, but the rules read a whole sentence at once. One reassuring word cancels the tear, so a torn ACL prints nothing. This is why the 58 mattered.';
    if (!on.length) return no ? 'A word like “no”, “normal” or “intact” switched the sentence off, so nothing prints.' : text.trim() ? 'No rule fired. The words named nothing the rules know.' : 'Type a line, or pick one below.';
    const full = on.filter(l => res.labels[l] === 1); if (full.length) out.push(`Clear wording for ${list2(full.map(low))}, so solid ink.`);
    if (on.some(l => res.labels[l] === .5)) out.push('Something is damaged but the side is missing, so both sides get half ink.');
    if (on.some(l => res.labels[l] === .9)) out.push('One word covers all three compartments, so each gets 0.9.');
    if (res.labels.Effusion === .6) out.push('A small amount of fluid gets 0.6.'); if (res.labels.Effusion === .8) out.push('Fluid with no size given gets 0.8.'); if (res.labels.Synovitis === .6) out.push('Fluid in a pouch is only a hint of an inflamed lining, so 0.6.');
    if (no && out.length < 3) out.push('A “no” word switched off the other part.'); return out.join(' ');
  }
  function paint(text, spans) { const m = []; spans.sort((a, b) => a[0] - b[0] || b[1] - a[1]).forEach(s => { const l = m[m.length - 1]; if (l && s[0] < l[1]) { l[1] = Math.max(l[1], s[1]); l[2] = l[2] || s[2]; } else m.push([...s]); });
    ghost.replaceChildren(); ghost.classList.remove('on'); let p = 0; m.forEach(([a, b, n]) => { ghost.append(text.slice(p, a)); const i = document.createElement('i'); if (n) i.className = 'no'; i.textContent = text.slice(a, b); ghost.append(i); p = b; }); ghost.append(text.slice(p)); void ghost.offsetWidth; ghost.classList.add('on'); }
  let tl = null;
  function run() {
    const text = box.value, res = R.read(text); paint(text, R.spans(text, res.why)); why.textContent = explain(text, res); $$('button', row).forEach((b, i) => b.setAttribute('aria-pressed', LINES[i][1] === text));
    box.style.height = 'auto'; box.style.height = box.scrollHeight + 'px';
    const on = data.labels.filter(l => res.labels[l] > 0).sort((a, b) => res.labels[b] - res.labels[a]); tl && tl.kill(); tl = gsap.timeline({ onUpdate: poke, onComplete: poke });
    const off = {}, tgt = {}; data.labels.forEach(l => { const v = res.labels[l]; (v < amt2[PART[l]] ? off : tgt)[PART[l]] = v; });
    tl.to(amt2, { ...off, duration: .25 * dur }, 0); const wind = () => { user2 = Math.atan2(Math.sin(user2), Math.cos(user2)); }; wind(); const u = { v: user2 };
    { const [yaw, pitch] = POSE[on[0] || 'ACL']; tl.to(read, { yaw, pitch, duration: .95 * dur, ease: 'power3.inOut' }, 0); } tl.to(u, { v: 0, duration: .8 * dur, ease: 'power3.inOut', onUpdate() { user2 = u.v; } }, 0);
    { const cyst = res.labels["Baker's"] > 0; tl.to(read, { room: cyst ? 1 : 0, duration: .5 * dur, ease: 'power2.inOut' }, cyst ? 0 : .25 * dur); } // room first, then ink
    tl.to(amt2, { ...tgt, duration: .55 * dur, ease: 'power2.out' }, .5 * dur);
    data.labels.forEach(l => { const w = rows[l], v = res.labels[l]; w.li.classList.toggle('on', v > 0); w.v.textContent = v === 1 ? '1.0' : v; tl.to(w.o, { a: v, duration: .5 * dur, ease: 'power2.out', onUpdate() { swatch(w.g, w.o.a); }, onComplete() { swatch(w.g, v); } }, (v > 0 ? .55 : 0) * dur); });
    if (!dur) { tl.progress(1); poke(); }
  }
  LINES.forEach(([n, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.addEventListener('click', () => { box.value = t; run(); if (row.scrollWidth > row.clientWidth) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: go ? 'smooth' : 'auto' }); }); row.append(b); });
  let wait; box.addEventListener('input', () => { clearTimeout(wait); paint(box.value, []); wait = setTimeout(run, 380); });
  if (go) ScrollTrigger.create({ trigger: '#read', start: 'top 45%', once: true, onEnter: () => run() }); else run();
  document.fonts.ready.then(() => { box.style.height = box.scrollHeight + 'px'; });
  window.kneeRead = run;
}).catch(e => { $('#why').textContent = 'The rules did not load, so this part is resting. Reload to try again.'; console.warn(e.message); });

/* ---------- keep it or drop it ---------- */
fetch('/data/runs.json').then(r => r.json()).then(({ start, runs }) => {
  const S = $('#ladder'), q = $('#q'), pick = $('#pick'), told = $('#told'), NS = 'http://www.w3.org/2000/svg'; let i = 0, agree = 0, best = start.score;
  const TALL = { h: 575, y5: 500, span: 440, n: 40, sub: 62, low: 36 }, FLAT = { h: 376, y5: 292, span: 226, n: 36, sub: 72, low: 34 }; const flatQ = matchMedia('(max-width:960px)'); let G = TALL; // the chart is flatter on a phone, so the question fits under it
  const X0 = 74, X1 = 610, Y = v => G.y5 - (v - .5) / .3 * G.span, X = n => X0 + 30 + n * (X1 - X0 - 50) / runs.length, el = (t, a, p = S) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); p.append(e); return e; }, f3 = v => v.toFixed(3);
  let path, mark, pts;
  function setup() { G = flatQ.matches ? FLAT : TALL; S.setAttribute('viewBox', '0 0 640 ' + G.h); S.replaceChildren(); best = start.score; [.5, .6, .7, .8].forEach(v => { el('line', { x1: X0, x2: X1 + 20, y1: Y(v), y2: Y(v), class: 'axis' + (v === .5 ? ' base' : '') }); el('text', { x: X0 - 14, y: Y(v) + 6, 'text-anchor': 'end' }).textContent = v.toFixed(1); });
    el('text', { x: X1 + 20, y: Y(.5) - 11, 'text-anchor': 'end' }).textContent = '0.5 is guessing'; el('text', { x: X0, y: 22 }).textContent = 'Score on the 58 (macro-AUC)'; path = el('path', { class: 'best' }); pts = [[X(0), Y(start.score)]]; path.setAttribute('d', 'M' + pts[0]); el('circle', { cx: X(0), cy: Y(start.score), r: 10, class: 'kept' }); el('text', { x: X(0) - 12, y: G.y5 + G.n, class: 'num' }).textContent = f3(start.score); el('text', { x: X(0) - 12, y: G.y5 + G.sub }).textContent = 'the 58 alone'; mark = el('circle', { r: 11, class: 'ask1' });
    for (let k = 0; k < i; k++) plot(k, 0); wait(); }
  function wait() { if (i >= runs.length) { mark.style.opacity = 0; return; } mark.setAttribute('cx', X(i + 1)); mark.setAttribute('cy', Y(best)); if (go) gsap.fromTo(mark, { opacity: 0 }, { opacity: 1, duration: .4 }); }
  function buttons(html) { pick.innerHTML = html; }
  function ask() { q.textContent = runs[i].idea; told.className = 'told'; told.replaceChildren(); buttons('<button class="btn" type="button" data-v="1">Keep it</button><button class="btn" type="button" data-v="0">Drop it</button>'); wait(); if (go) gsap.from(q, { x: 24, opacity: 0, duration: .5, ease: 'expo.out' }); }
  function plot(n, time) { // draws run n: a kept one climbs the line, a dropped one falls off it
    const r = runs[n], x = X(n + 1), y0 = Y(best), y = Y(r.score), g = G;
    const c = el('circle', { cx: x, cy: y0, r: 10, class: r.kept ? 'kept' : 'drop' }), t = (S.querySelectorAll('.num').forEach((n, k) => k && !n.classList.contains('peak') && n.classList.add('old')), el('text', { x: r.kept ? x - 13 : x, y: r.kept ? y - 13 : y + g.low, 'text-anchor': r.kept ? 'end' : 'middle', class: r.score === .769 ? 'num peak' : 'num' })); const o = { y: y0 };
    let fall; if (!r.kept) { fall = el('line', { x1: x, x2: x, y1: y0, y2: y0, class: 'fall' }); S.insertBefore(fall, c); }
    const end = r.kept ? [x, y] : [x, y0], before = [...pts], line = path;
    function step() { c.setAttribute('cy', o.y); t.textContent = f3(.5 + (g.y5 - o.y) / g.span * .3); if (fall) fall.setAttribute('y2', Math.max(y0, o.y - 12)); if (pts.length === before.length + 1) line.setAttribute('d', 'M' + [...before, r.kept ? [x, o.y] : end].map(p => p.join(' ')).join('L')); }
    pts.push(end); if (r.kept) best = r.score; if (time) gsap.to(o, { y, duration: time, ease: r.kept ? 'expo.out' : 'bounce.out', onUpdate: step, onComplete: step }); else { o.y = y; step(); }
  }
  function reveal(v) {
    const r = runs[i], ok = (v === 1) === r.kept, was = best; agree += ok ? 1 : 0; mark.style.opacity = 0; plot(i, .9 * dur);
    const b = document.createElement('b'), p = document.createElement('p'); b.textContent = `${r.kept ? 'Kept' : 'Dropped'}. ${f3(r.score)}, ${r.score > was ? 'up from' : 'down from'} ${f3(was)}.`; p.textContent = `${ok ? 'Same as us.' : 'We went the other way.'} ${r.say}`; told.replaceChildren(b, p); told.className = 'told on'; i++;
    buttons(`<button class="btn" type="button" data-next>${i < runs.length ? 'Next idea' : 'See how you did'}</button>`); $('button', pick).focus({ preventScroll: true }); if (go) gsap.from(told.children, { y: 12, opacity: 0, duration: .5, stagger: .08, ease: 'expo.out' });
  }
  function finish() { q.textContent = `You agreed with the log on ${agree} of ${runs.length}.`; const b = document.createElement('b'), p = document.createElement('p'); b.textContent = 'Best of our runs in the log: 0.769.'; p.textContent = 'Two of the seven ideas made up most of the climb: more of the scans, and better labels. Extra training passes helped once in three tries.'; told.replaceChildren(b, p); told.className = 'told on'; buttons('<button class="btn" type="button" data-again>Start again</button>'); $('button', pick).focus({ preventScroll: true }); }
  pick.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if ('v' in b.dataset) reveal(+b.dataset.v); else if ('next' in b.dataset) { if (i < runs.length) { ask(); $('button', pick).focus({ preventScroll: true }); } else finish(); } else { i = 0; agree = 0; setup(); ask(); $('button', pick).focus({ preventScroll: true }); } });
  setup(); flatQ.addEventListener('change', setup);
}).catch(() => {});

/* ---------- the leaderboard: the run is drawn along the ruler, and the two plates of the last score come into register ---------- */
if (go) { const st = { trigger: '#scale', start: 'top 78%', end: 'top 34%', scrub: .4 };
  gsap.from('#scale .run', { [innerWidth < 700 ? 'scaleY' : 'scaleX']: 0, ease: 'none', scrollTrigger: st }); gsap.fromTo('.v956 b', { '--px': '.34em', '--py': '.16em' }, { '--px': '.04em', '--py': '.035em', ease: 'power2.out', scrollTrigger: { ...st } });
  gsap.from('.bigmark .up', { x: -9, scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } }); gsap.from('.bigmark .lo', { x: 9, scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } }); }

document.fonts.ready.then(() => { fitStage(); ScrollTrigger.refresh(); poke(); });
let lw = innerWidth, lm = mode(); addEventListener('resize', () => { fitStage(); if (innerWidth !== lw || mode() !== lm) { lw = innerWidth; lm = mode(); const s = scrollY; buildAct(); ScrollTrigger.refresh(); scrollTo(0, s); } captions(); poke(); });
})();
