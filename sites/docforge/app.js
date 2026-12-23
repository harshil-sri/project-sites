/* DocForge page behaviour. Desk and lamp, then the network scene, then the report. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches, go = root.classList.contains('go') && window.gsap && window.ScrollTrigger;
  if (!window.gsap) return;
  window.docforge = true;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; }, mix = function (a, b, t) { return a + (b - a) * t; };
  var lenis = null;
  if (go) {
    gsap.registerPlugin(ScrollTrigger);
    lenis = new Lenis({ lerp: .11, anchors: true }); lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); }); gsap.ticker.lagSmoothing(0);
  }

  // Page sizes and edit boxes in pixels of the flattened scans.
  var DOCS = [
    { k: 'rent', noun: 'receipt', w: 1594, h: 1014, box: [233, 744, 277, 798], was: [156, 667, 354, 875], from: [.42, .40], hint: 'Read the sum in words. Then read it in figures.', found: 'Found. 12,500 was changed to 18,500.', alt: 'A made-up rent receipt from Mossgable House. The sum in words is twelve thousand five hundred. The sum in figures is 18,500.', map: 'It glows in bars along the printed and handwritten lines, the stamp and the signature.', name: 'Rent receipt' },
    { k: 'receipt', noun: 'bill', w: 754, h: 1494, box: [606, 867, 626, 891], was: [543, 804, 689, 954], from: [.4, .3], hint: 'Total plus change should equal the cash tendered.', found: 'Found. 1,245.00 was changed to 1,845.00.', alt: 'A made-up shop bill. Total 1,845.00, cash tendered 2,000.00, change 755.00.', map: 'It glows over the shop name, the items and the lines at the foot, and also over blank paper below them.', name: 'Shop bill' },
    { k: 'invoice', noun: 'invoice', w: 1234, h: 1748, box: [993, 1265, 1153, 1310], was: [929, 1201, 1217, 1374], from: [.4, .3], hint: 'Add the tax to the subtotal.', found: 'Found. 16,142.40 was changed to 19,642.40.', alt: 'A made-up invoice. Subtotal 13,680.00, tax 2,462.40, total 19,642.40.', map: 'Most of it is dark. The total, the stamp and parts of the heading glow faintly.', name: 'Invoice' },
    { k: 'certificate', noun: 'certificate', w: 1694, h: 1194, box: [463, 502, 1232, 594], was: [331, 370, 1364, 726], from: [.5, .85], hint: 'There is no sum to check. Who is it for?', found: 'Found. It was made out to Tavin Oberoi-Quell.', alt: 'A made-up certificate of achievement for Maren Kestrel-Iyer.', map: 'It glows over the heading, the name, the lines of text, the seal and both signatures.', name: 'Certificate' },
    { k: 'lab', noun: 'lab report', w: 1094, h: 1544, box: [225, 350, 381, 373], was: [162, 287, 444, 436], from: [.6, .5], hint: 'The test results are fine. Look above them.', found: 'Found. 09-12-2026 was changed to 16-12-2026.', alt: 'A made-up laboratory report for Mr. Oren Palliser, collected 16-12-2026.', map: 'It glows over the headings, the stamp and the signature, and more faintly over the results.', name: 'Lab report' },
    { k: 'form', noun: 'form', w: 1234, h: 1748, box: [492, 1114, 526, 1146], was: [429, 1051, 589, 1209], from: [.6, .3], hint: 'Look at the scores in section B.', found: 'Found. The entrance score was 58, not 88.', alt: 'A made-up college application form for Ilva Sorrentine. Aggregate 71.4, entrance score 88.', map: 'It glows over the heading and the handwritten answers, and only faintly elsewhere.', name: 'College form' }
  ];
  var url = function (k, s) { return '/img/' + k + '-' + s + '.webp'; };

  /* ---------- desk ---------- */
  var stage = $('#stage'), sheet = $('#sheet'), dark = $('#dark'), lens = $('#lens'), uv = $('#uv'), was = $('#was'), status = $('#status'), noun = $('#noun');
  var bHint = $('#hint'), bShow = $('#reveal'), bNext = $('#next');
  var cur = 0, doc = DOCS[0], found = {}, G = {}, lamp = { x: 0, y: 0 }, aim = { x: 0, y: 0 }, slide = { x: 0, o: 1 }, dwell = 0, orig = false, blink = null, touched = false, demo = null;

  function layout() {
    var W = stage.clientWidth, H = stage.clientHeight, phone = W < 620, wide = doc.w > doc.h;
    var lensPx = phone ? (wide ? 208 : 232) : Math.min(clamp(W * .34, 280, 352), Math.max(210, H * .66)), pad = phone ? 14 : 26;
    var w = Math.min(W - pad * 2, (H - pad * (wide ? 1.4 : .9)) * doc.w / doc.h);
    var rot = (wide ? -1.7 : 1.3) * (phone ? .7 : 1), h = w * doc.h / doc.w;
    G = { W: W, H: H, w: w, h: h, rot: rot, r: rot * Math.PI / 180, m: (phone ? (wide ? .56 : .72) : (wide ? .86 : .85)) * doc.w / w, lens: lensPx, glass: lensPx * .765, x: (W - w) / 2 + (wide ? 0 : h * .011), y: (H - h) * .5 + (wide ? w * .014 : -w * .012) };
    lens.style.setProperty('--lens', lensPx + 'px'); lens.style.fontSize = lensPx / 22 + 'px'; sheet.style.width = w + 'px';
    var W2 = w * G.m, s = W2 / doc.w; uv.style.width = W2 + 'px'; uv.style.height = h * G.m + 'px'; was.style.width = (doc.was[2] - doc.was[0]) * s + 'px';
    paint();
  }
  function origin() { return { x: G.x + slide.x, y: G.y }; }
  function toPage(x, y) { var o = origin(), a = x - o.x, b = y - o.y, c = Math.cos(-G.r), s = Math.sin(-G.r); return { x: (a * c - b * s) / G.w, y: (a * s + b * c) / G.h }; }
  function fromPage(px, py) { var a = px * G.w, b = py * G.h, c = Math.cos(G.r), s = Math.sin(G.r); return { x: a * c - b * s + G.x, y: a * s + b * c + G.y }; }
  function paint() {
    if (!G.w) return; var o = origin(), p = toPage(lamp.x, lamp.y), g = G.glass / 2, m = G.m, r = G.rot;
    sheet.style.transform = 'translate3d(' + o.x + 'px,' + o.y + 'px,0) rotate(' + r + 'deg)'; sheet.style.opacity = slide.o;
    lens.style.transform = 'translate3d(' + (lamp.x - G.lens / 2) + 'px,' + (lamp.y - G.lens / 2) + 'px,0)';
    var ix = -p.x * G.w * m, iy = -p.y * G.h * m, k = G.w * m / doc.w, head = 'translate3d(' + g + 'px,' + g + 'px,0) rotate(' + r + 'deg) translate(';
    uv.style.transform = head + ix + 'px,' + iy + 'px)'; was.style.transform = head + (ix + doc.was[0] * k) + 'px,' + (iy + doc.was[1] * k) + 'px)';
  }
  function over() { // is the edit well inside the glass?
    var p = toPage(lamp.x, lamp.y), b = doc.box, dx = Math.max(b[0] / doc.w - p.x, 0, p.x - b[2] / doc.w) * G.w, dy = Math.max(b[1] / doc.h - p.y, 0, p.y - b[3] / doc.h) * G.h;
    return Math.hypot(dx, dy) * G.m < G.glass * .30;
  }
  function moveTo(x, y, d) { aim.x = clamp(x, 0, G.W); aim.y = clamp(y, 0, G.H); if (still) d = 0; gsap.to(lamp, { x: aim.x, y: aim.y, duration: d === undefined ? .32 : d, ease: 'power3.out', overwrite: true, onUpdate: paint, onComplete: paint }); if (d === 0) paint(); }
  function say(t, ok) { status.textContent = t; status.classList.toggle('found', !!ok); }
  function find(auto) {
    if (found[doc.k]) return; found[doc.k] = 1; dwell = 0;
    var all = Object.keys(found).length === DOCS.length;
    say(doc.found + (all ? ' That is all six.' : ''), true); orig = false; bShow.textContent = 'See original'; bNext.classList.add('go');
    if (all) { bNext.innerHTML = 'See <span class="wide">how </span>the model<span class="wide"> reads it</span>'; bHint.hidden = true; }
    if (!still) { blink = gsap.timeline().to(was, { opacity: 1, duration: .18, delay: .45 }).to(was, { opacity: 0, duration: .18, delay: .75 }).to(was, { opacity: 1, duration: .18, delay: .5 }).to(was, { opacity: 0, duration: .25, delay: .75 }); }
  }
  function stopDemo() { if (demo) { demo.kill(); demo = null; } touched = true; }
  function typeNoun(t) {
    if (still || noun.textContent === t) { noun.textContent = t; return; }
    noun.classList.add('typing'); var from = noun.textContent, o = { v: 0 }, n = from.length + t.length;
    gsap.killTweensOf(typeNoun); gsap.to(o, { v: n, duration: n * .038, ease: 'none', onUpdate: function () { var i = Math.round(o.v); noun.textContent = i < from.length ? from.slice(0, from.length - i) || '\u00a0' : t.slice(0, i - from.length) || '\u00a0'; }, onComplete: function () { noun.textContent = t; noun.classList.remove('typing'); } });
  }
  function ready(img) { return img.decode ? img.decode().catch(function () { }) : Promise.resolve(); }
  function showOrig(on, now) { orig = on; if (blink) { blink.kill(); blink = null; } gsap.killTweensOf(was); if (still || now) was.style.opacity = on ? 1 : 0; else gsap.to(was, { opacity: on ? 1 : 0, duration: .2 }); }
  function load(i) {
    stopDemo(); cur = i; var d = DOCS[i]; bNext.disabled = true;
    var a = new Image(), b = new Image(), c = new Image(); a.src = url(d.k, 'dark'); b.src = url(d.k, 'uv'); c.src = url(d.k, 'was');
    var gone = still ? Promise.resolve() : new Promise(function (ok) { gsap.to(slide, { x: -G.W * .5, o: 0, duration: .38, ease: 'power2.in', onUpdate: paint, onComplete: ok }); });
    typeNoun(d.noun);
    Promise.all([ready(a), ready(b), ready(c), gone]).then(function () {
      doc = d; showOrig(false, true); stage.classList.toggle('port', d.h > d.w); dark.src = a.src; dark.width = d.w; dark.height = d.h; dark.alt = d.alt; uv.src = b.src; was.src = c.src; layout();
      var p = fromPage(d.from[0], d.from[1]); gsap.killTweensOf(lamp); lamp.x = aim.x = p.x; lamp.y = aim.y = p.y; dwell = 0;
      if (found[d.k]) { say(d.found, true); bShow.textContent = 'See original'; } else { say('Move the lamp over the page. The edit glows.'); bShow.textContent = 'Show edit'; bNext.classList.remove('go'); }
      if (still) { slide.x = 0; slide.o = 1; paint(); } else { slide.x = G.W * .5; gsap.to(slide, { x: 0, o: 1, duration: .6, ease: 'power3.out', onUpdate: paint }); }
      bNext.disabled = false;
    });
  }
  function local(e) { var r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  stage.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { stopDemo(); var p = local(e); moveTo(p.x, p.y, .28); } });
  var grab = null;
  lens.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; stopDemo(); var p = local(e); grab = { x: lamp.x - p.x, y: lamp.y - p.y }; lens.setPointerCapture(e.pointerId); });
  lens.addEventListener('pointermove', function (e) { if (!grab) return; var p = local(e); moveTo(p.x + grab.x, p.y + grab.y, .12); });
  ['pointerup', 'pointercancel'].forEach(function (n) { lens.addEventListener(n, function () { grab = null; }); });
  stage.addEventListener('click', function (e) { stopDemo(); var p = local(e); if (!lens.contains(e.target)) return moveTo(p.x, p.y, .45); if (over()) return find(); if (!found[doc.k] && e.detail) { say('Nothing was changed here. Keep looking.'); if (!still) gsap.fromTo(lamp, { x: lamp.x - 7 }, { x: aim.x || lamp.x, duration: .5, ease: 'elastic.out(1.4,.25)', onUpdate: paint }); } });
  lens.addEventListener('keydown', function (e) { var s = e.shiftKey ? 60 : 24, d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (d) { e.preventDefault(); stopDemo(); moveTo((aim.x || lamp.x) + d[0], (aim.y || lamp.y) + d[1], .16); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); over() ? find() : say('Nothing was changed here. Keep looking.'); } });
  // Holding the lamp over the edit counts as finding it.
  gsap.ticker.add(function (t, dt) { if (!touched || found[doc.k] || slide.o < .9) return; if (over()) { dwell += Math.min(dt, 60); if (dwell > 480) find(); } else dwell = 0; });
  bHint.addEventListener('click', function () { say(doc.hint); });
  bShow.addEventListener('click', function () {
    stopDemo();
    if (found[doc.k]) { showOrig(!orig); bShow.textContent = orig ? 'Show edit' : 'See original'; }
    var b = doc.box, p = fromPage((b[0] + b[2]) / 2 / doc.w, (b[1] + b[3]) / 2 / doc.h); moveTo(p.x, p.y, .8); aim.x = p.x; aim.y = p.y;
  });
  bNext.addEventListener('click', function () { if (Object.keys(found).length < DOCS.length) return load((cur + 1) % DOCS.length); if (lenis) lenis.scrollTo(model, { duration: 1.4 }); else model.scrollIntoView(); model.focus({ preventScroll: true }); });
  layout(); (function () { var p = fromPage(.43, .42); lamp.x = p.x; lamp.y = p.y; aim.x = p.x; aim.y = p.y; paint(); })();
  if (go) { // the lamp slides in, reads the sum in words, and stops short of the edit
    var end = { x: lamp.x, y: lamp.y }, a0 = fromPage(.92, .3); lamp.x = a0.x; lamp.y = a0.y; paint();
    demo = gsap.timeline({ delay: .5 }).to(lamp, { x: end.x, duration: 1.7, ease: 'power2.inOut', onUpdate: paint }).to(lamp, { y: end.y, duration: 1.7, ease: 'sine.inOut' }, 0);
    gsap.fromTo('.top .m2', { x: 0 }, { x: 8, duration: .9, delay: .9, ease: 'elastic.out(1,.45)', clearProps: 'all' });
  }
  new ResizeObserver(function () { var p = G.w ? toPage(lamp.x + slide.x, lamp.y) : null; layout(); if (p) { var q = fromPage(p.x, p.y); if (!demo || demo.progress() === 1) { gsap.killTweensOf(lamp); lamp.x = aim.x = q.x; lamp.y = aim.y = q.y; } paint(); } }).observe(stage);
  // Anything that changes the height of this section moves the scenes below it, so their start points are measured again.
  if (go) { var desk = stage.closest('section'), deskH = desk.offsetHeight; new ResizeObserver(function () { if (desk.offsetHeight !== deskH) { deskH = desk.offsetHeight; ScrollTrigger.refresh(); } }).observe(desk); }

  /* ---------- network ---------- */
  var model = $('#model'), canvas = $('#net'), tagBox = $('#tags'), lis = $$('#steps > li'), net = null, dirty = false, seen = false, tall = false, step = -1, explore = false;
  var pin = $('.pin'), words = $('.steps'), title = $('#h-model'), say0 = $('.say'), rec = $('.rec');
  // name, words, step it belongs to, side of the stack it sits on
  var TAGS = [['pic', 'Picture', 1, .5], ['noi', 'Noise view', 1, -.5], ['n1', '64 x 64', 2, -.5], ['n2', '32 x 32', 2, -.5], ['n3', '16 x 16', 2, -.5], ['n4', '8 x 8', 2, -.5], ['e1', 'Picture', 3, .5], ['n1', 'Noise', 3, -.5], ['f1', 'Joined', 3, -.5], ['f4', '8 x 8', 4, .5], ['d3', '16 x 16', 4, .5], ['d2', '32 x 32', 4, .5], ['d1', '64 x 64', 4, .5], ['seg', 'Edited area', 5, .5], ['edge', 'Outline', 5, -.5]];
  var WEIGHTS = { e: [221952, 1116416, 6822400, 13114368], n: [221952, 1116416, 6822400, 13114368], f: [9614, 37462, 148454, 591622], d: [110784, 442752, 1770240] }, CH = [64, 128, 256, 512], PX = [64, 32, 16, 8], BEST = {};
  var SAYS = { e: 'Patterns found in the picture itself.', n: 'Patterns found in the noise view.', f: 'Both readings, weighed and joined.', d: 'The summary being enlarged again.' };
  var REST = { t: 0, pull: 0, yaw: 0, pitch: 0, dist: 0, x: 0, rail: 0, ox: 0, oy: 0 };
  // The scroll story owns base. The visitor owns hand (a drag) and hold (a picked stack). They meet only in compose().
  var base = { yaw: 0, pitch: 0, dist: 1, x: 0, rail: 0, ox: 0, oy: 0, split: 0, attn: 0, haze: 1 }, hand = { yaw: 0, pitch: 0 }, hold = Object.assign({}, REST);
  function mark() { dirty = true; }
  function compose() {
    var S = net.state, k = hold.t; ['yaw', 'pitch', 'dist', 'x', 'rail', 'ox', 'oy'].forEach(function (n) { S[n] = mix(base[n], hold[n], k); });
    S.yaw += hand.yaw; S.pitch += hand.pitch; S.split = base.split; S.attn = base.attn; S.haze = base.haze; S.pull = hold.pull; S.dim = k;
  }
  function place() {
    tagBox.childNodes.forEach(function (el, i) { var t = TAGS[i], k = t[0], plate = net.place[k][3] === 0, on = t[2] === step && net.show[k] > .75 && net.open[k] > .9 && (!plate || base.split > .6); el.style.opacity = on ? 1 : 0; if (!on) return; var w = el.offsetWidth, x, y, p, q;
      if (tall && plate) { p = net.where(k, 0, 0, -.5); x = p[0] - w / 2; y = p[1] + 22; }
      else if (tall) { var left = k[0] === 'n'; q = [-.5, .5].map(function (u) { return net.where(k, .5, left ? -.5 : .5, u); }); x = left ? Math.min(q[0][0], q[1][0]) - w - 8 : Math.max(q[0][0], q[1][0]) + 8; y = q[(q[0][0] < q[1][0]) === left ? 0 : 1][1] - 8; }
      else { p = net.where(k, 0, -.5, t[3]); q = t[3] < 0 ? net.where(k, 0, .5, -.5) : net.where(k, 1, -.5, .5); x = p[0]; y = t[3] < 0 ? Math.max(p[1], mix(p[1], q[1], clamp((w + 6) / Math.max(1, q[0] - p[0]), 0, 1))) + 12 : Math.min(p[1], mix(p[1], q[1], clamp(w / Math.max(1, q[0] - p[0]), 0, 1))) - 26; }
      x = clamp(x, 8, canvas.clientWidth - w - 8); el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; });
  }
  // What each step shows, and the angle it is seen from: w beside the words, t above them.
  var ALL4 = function (a) { return [1, 2, 3, 4].reduce(function (o, i) { return o.concat(a.map(function (g) { return g + i; })); }, []); };
  var VIEWS = [
    { n: ['doc'], w: [27, 6, 0], t: [-28, 52, 0], k: .8 },
    { n: ['pic', 'noi'], w: [33, 8, 74], t: [-28, 50, 74], k: .94 },
    { n: ALL4(['e', 'n']), w: [47, 15, 330], t: [-32, 36, 318] },
    { n: ALL4(['e', 'n', 'f']), w: [42, 14, 346], t: [-26, 36, 346] },
    { n: ['f4', 'd3', 'd2', 'd1'], w: [50, 13, 706], t: [-30, 32, 690], k: .9 },
    { n: ['seg', 'edge'], w: [17, 4, 862], t: [-14, 62, 862], k: .94 },
    { n: null, w: [48, 22, 452], t: [-30, 52, 440] }
  ];
  // The part of the scene that is free of words at each step, in CSS pixels.
  function zone(i) {
    var W = canvas.clientWidth, H = canvas.clientHeight, side = i > 0 && i < 6, z;
    if (!go) return { l: 24, r: W - 24, t: 24, b: H - 24 };
    if (tall) z = { l: [18, 22, 76, 60, 16, 22, 18][i], r: W - [18, 22, 16, 86, 78, 22, 18][i], t: i ? title.offsetTop + title.offsetHeight * .42 + 40 : title.offsetTop + title.offsetHeight + 44, b: (i ? lis[i - 1].offsetTop : say0.offsetTop) - (i === 1 || i === 5 ? 48 : 22) };
    else { var gap = clamp(W * .035, 26, 60), l = Math.max(words.offsetWidth, i ? 0 : title.offsetLeft + title.offsetWidth) + gap; z = { l: l, r: W - Math.max(28, W * .034), t: (H < 481 ? 14 : 34) + (side ? 26 : 0), b: rec.offsetTop - 24 - (side ? 30 : 0) }; }
    var k = (1 - (VIEWS[i].k || 1)) / 2, w = z.r - z.l, h = z.b - z.t; return { l: z.l + w * k, r: z.r - w * k, t: z.t + h * k, b: z.b - h * k };
  }
  function view(i) { var v = VIEWS[i], a = tall ? v.t : v.w; return net.fit(v.n || net.names, { yaw: a[0], pitch: a[1], x: a[2], rail: 0 }, zone(i)); }
  // timeline seconds at which each step's words take over
  var CUES = [0, .7, 2.1, 3.6, 4.85, 6.35, 8.15], LAST = 9.1;
  function stepAt(t) { var i = 0; CUES.forEach(function (c, k) { if (t >= c) i = k; }); return i; }
  function setStep(i) { if (i === step) return; step = i; pin.classList.toggle('intro', i === 0); lis.forEach(function (li, k) { li.classList.toggle('on', k === i - 1); li.classList.toggle('past', k < i - 1); }); explore = i === 6; pin.classList.toggle('free', explore); if (explore) pin.style.setProperty('--words', lis[5].offsetTop + 'px'); canvas.style.cursor = explore ? 'grab' : ''; if (!explore) drop(); mark(); }
  var isTall = function (w, h) { return go ? w < 901 && h > 480 : w < 700; };
  function size() { var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !net) return; tall = isTall(w, h); net.resize(w, h, tall, Math.min(devicePixelRatio || 1, tall ? 1.5 : 1.75) * quality); net.state.thin = thin(); mark(); }
  var quality = 1, slow = 0; function thin() { return (tall ? 3 : 1) * (quality < .8 ? 2 : 1); }
  function story() {
    var sh = net.show, op = net.open, tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    Object.assign(base, view(0), { split: 0, attn: 0, haze: .3 }); net.names.forEach(function (k) { sh[k] = k === 'doc' ? 1 : 0; op[k] = /\d/.test(k) ? .04 : 1; });
    var fly = function (i, at, d) { tl.to(base, Object.assign(view(i), { duration: d || .75, ease: 'sine.inOut' }), at); }, set = function (names, v, at, d) { var a = { duration: d || .3 }; names.forEach(function (k) { a[k] = v; }); tl.to(sh, a, at); };
    var unfold = function (names, at) { set(names, 1, at, .16); var b = { duration: .3, ease: 'power2.out' }; names.forEach(function (k) { b[k] = 1; }); tl.to(op, b, at); };
    // At each change the old stacks fade before the camera moves, so nothing crosses the words.
    fly(1, .6); tl.set(sh, { pic: 1, noi: 1 }, .8).to(base, { split: 1, duration: .55, ease: 'power2.inOut' }, .82); set(['doc'], 0, .85, .35);
    set(['pic', 'noi'], 0, 2.05, .25); fly(2, 2.2); tl.to(base, { haze: 1, duration: .4 }, 2.2); [1, 2, 3, 4].forEach(function (i) { unfold(['e' + i, 'n' + i], (tall ? 2.22 : 2.08) + i * .14); });
    fly(3, 3.5); tl.to(base, { attn: 1, duration: .35 }, 3.6); [1, 2, 3, 4].forEach(function (i) { unfold(['f' + i], 3.65 + i * .12); });
    set(['e1', 'n1', 'e2', 'n2', 'e3', 'n3', 'e4', 'n4', 'f1', 'f2', 'f3'], 0, 4.7, .22); fly(4, 4.84, .42); [3, 2, 1].forEach(function (i, n) { unfold(['d' + i], 4.96 + n * .13); });
    set(['f4', 'd3', 'd2', 'd1'], 0, 6.25, .25); fly(5, 6.42); set(['seg', 'edge'], 1, tall ? 6.72 : 6.4);
    fly(6, 7.7); [['d1', 'd2', 'd3'], ['f4', 'e4', 'n4', 'f3'], ['e3', 'n3', 'f2'], ['e2', 'n2', 'f1'], ['e1', 'n1', 'pic', 'noi'], ['doc']].forEach(function (g, i) { set(g, 1, 7.9 + i * .09, .22); }); tl.to({}, { duration: LAST - 8.62 }, 8.62);
    tl.eventCallback('onUpdate', function () { mark(); setStep(stepAt(tl.time())); }); return tl;
  }
  function whole() { Object.assign(base, view(6), { split: 1, attn: 1, haze: 1 }); net.names.forEach(function (k) { net.show[k] = 1; net.open[k] = 1; }); }
  var pick = { g: '', z: 3 }, slider = $('#pull'), read = $('#read'), turn = null;
  function drop() { // hand the camera back to the story
    turn = null; if (pick.g) { pick.g = ''; $$('#parts button').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); b.disabled = false; }); read.textContent = ''; $('#pull-l').textContent = 'Pull a sheet'; slider.max = 64; slider.value = 1; }
    if (!net) return; var d = still ? 0 : .5; gsap.to(hand, { yaw: 0, pitch: 0, duration: d, overwrite: true, onUpdate: mark }); gsap.to(hold, { t: 0, pull: 0, duration: d, ease: 'power2.inOut', overwrite: true, onUpdate: mark, onComplete: function () { net.pulled = null; mark(); } }); mark();
  }
  function closeUp(k) { var p = net.place[k]; return net.fit([k], tall ? { x: p[0] + p[3] * .3, rail: p[1], yaw: -24, pitch: 30 } : { x: p[0] + p[3] * .3, rail: p[1] + p[2] * .55, yaw: 34, pitch: 12 }, zone(6), true); }
  function choose(g, z, sheet) {
    if (!net) return;
    if (g === 'd' && z === 4) z = 3; var fresh = g !== pick.g || z !== pick.z; pick.g = g; pick.z = z;
    var k = g + z, n = CH[z - 1]; slider.max = n; if (sheet === undefined) sheet = fresh ? BEST[k] || 1 : +slider.value; sheet = clamp(sheet, 1, n); slider.value = sheet;
    $$('#parts [data-g]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.g === g); }); $$('#parts [data-z]').forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.z === z); b.disabled = g === 'd' && b.dataset.z === '4'; });
    net.pulled = [k, sheet - 1]; $('#pull-l').textContent = 'Sheet ' + sheet + ' of ' + n + ', from the front'; slider.setAttribute('aria-valuetext', 'Sheet ' + sheet + ' of ' + n);
    read.textContent = SAYS[g] + ' ' + PX[z - 1] + ' by ' + PX[z - 1] + ', ' + n + ' sheets, ' + WEIGHTS[g][z - 1].toLocaleString('en-US') + ' parameters.';
    if (!fresh) { gsap.killTweensOf(hold, 'pull'); hold.pull = Math.max(hold.pull, .9); gsap.to(hold, { pull: 1, duration: still ? 0 : .25, onUpdate: mark }); return mark(); }
    var to = closeUp(k); turn = null; if (still) { Object.assign(hold, to, { t: 1, pull: 1 }); hand.yaw = hand.pitch = 0; return mark(); }
    if (hold.t < .02) Object.assign(hold, to); hold.pull = 0;
    gsap.to(hand, { yaw: 0, pitch: 0, duration: .8, ease: 'power3.inOut', overwrite: true }); gsap.to(hold, Object.assign(to, { t: 1, duration: 1, ease: 'power3.inOut', overwrite: true, onUpdate: mark })); gsap.to(hold, { pull: 1, duration: .5, delay: .65, ease: 'back.out(1.6)', onUpdate: mark });
  }
  $$('#parts [data-g]').forEach(function (b) { b.addEventListener('click', function () { if (pick.g === b.dataset.g) drop(); else choose(b.dataset.g, pick.g ? pick.z : 3); }); });
  $$('#parts [data-z]').forEach(function (b) { b.addEventListener('click', function () { choose(pick.g || 'e', +b.dataset.z); }); });
  slider.addEventListener('input', function () { choose(pick.g || 'e', pick.g ? pick.z : 1, +slider.value); });
  // Tabbing into the controls brings their step into view.
  $('#parts').addEventListener('focusin', function () { if (!go || explore) return; var top = model.getBoundingClientRect().top + scrollY + (model.offsetHeight - innerHeight) * .97; lenis.scrollTo(top, { immediate: true, force: true }); });
  canvas.addEventListener('pointerdown', function (e) { if (!explore) return; turn = { x: e.clientX, y: e.clientY, yaw: hand.yaw, pitch: hand.pitch }; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
  canvas.addEventListener('pointermove', function (e) { if (!turn) return; if (!explore) { turn = null; return; } var yaw = mix(base.yaw, hold.yaw, hold.t), pitch = mix(base.pitch, hold.pitch, hold.t), lo = tall ? -75 : 6, hi = tall ? 75 : 84;
    gsap.to(hand, { yaw: clamp(turn.yaw - (e.clientX - turn.x) * .22, lo - yaw, hi - yaw), pitch: clamp(turn.pitch + (e.clientY - turn.y) * .16, -20 - pitch, 62 - pitch), duration: still ? 0 : .3, ease: 'power2.out', overwrite: true, onUpdate: mark }); mark(); });
  ['pointerup', 'pointercancel'].forEach(function (n) { canvas.addEventListener(n, function () { turn = null; canvas.style.cursor = explore ? 'grab' : ''; }); });

  function startNet() {
    var pic = function (u) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = u; }); };
    return Promise.all([fetch('/data/net.json').then(function (r) { return r.json(); }), pic('/img/atlas.webp'), pic('/img/plates.webp'), document.fonts ? document.fonts.ready : 0]).then(function (a) {
      net = new DocNet(canvas, a[0], a[1], a[2], { lost: function () { root.classList.remove('gl'); if (go) ScrollTrigger.refresh(); } });
      if (!net.draw) throw new Error('no webgl2');
      a[0].stacks.forEach(function (s) { BEST[s.k] = s.best; });
      TAGS.forEach(function (t) { var s = document.createElement('span'); s.textContent = t[1]; tagBox.appendChild(s); });
      window.docforgeNet = net; size(); var W = canvas.clientWidth, H = canvas.clientHeight;
      if (go) {
        var tl, st, build = function (time) {
          if (st) st.kill(); if (tl) tl.kill(); tl = story(); net.story = tl; if (time) tl.time(time);
          st = ScrollTrigger.create({ trigger: model, start: 'top top', end: 'bottom bottom', scrub: .6, animation: tl }); setStep(stepAt(tl.time()));
        }; build(0);
        new ResizeObserver(function () { size(); var w = canvas.clientWidth, h = canvas.clientHeight; if (w === W && h === H) return; W = w; H = h; build(tl.time()); if (pick.g) Object.assign(hold, closeUp(pick.g + pick.z)); }).observe(canvas);
      } else { whole(); explore = true; lis.forEach(function (l) { l.classList.add('on'); }); step = 6; new ResizeObserver(function () { size(); whole(); if (pick.g) Object.assign(hold, closeUp(pick.g + pick.z)); mark(); }).observe(canvas); }
      new IntersectionObserver(function (e) { seen = e[0].isIntersecting; mark(); }).observe(canvas);
      gsap.ticker.add(function (t, dt) { if (!seen || !dirty) { slow = 0; return; } dirty = false; compose(); net.draw(); if (go) place(); slow = dt > 30 ? slow + 1 : Math.max(0, slow - 1); if (slow > 24 && quality > .6) { quality -= .25; slow = 0; size(); } });
    });
  }
  // The scene takes its full height before anything below it is measured.
  var gl2 = false; try { gl2 = !!document.createElement('canvas').getContext('webgl2'); } catch (e) { }
  if (gl2 && window.DocNet) { root.classList.add('gl'); if (go) setStepText(); var begin = function () { startNet().catch(function (e) { root.classList.remove('gl'); if (go) ScrollTrigger.refresh(); }); }; if (go) new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); begin(); } }, { rootMargin: '1200px' }).observe(model); else begin(); }
  function setStepText() { pin.classList.add('intro'); }

  /* ---------- report ---------- */
  $$('.x').forEach(function (p) {
    var n = +p.dataset.x, a = document.createElement('span'), b = document.createElement('i'), put = function (k) { a.textContent = 'x'.repeat(k); b.textContent = 'x'.repeat(n - k); }; p.textContent = ''; p.append(a, b); put(n);
    if (go) { var o = { v: 0 }; put(0); gsap.to(o, { v: n, ease: 'none', scrollTrigger: { trigger: '.xs', start: 'top 85%', end: 'top 48%', scrub: .3 }, duration: n, onUpdate: function () { put(Math.round(o.v)); } }); }
  });
  if (go) {
    $$('.stop').forEach(function (s, i) { var v = +s.dataset.v; gsap.timeline({ scrollTrigger: { trigger: '#scale', start: 'top 85%', end: 'top 50%', scrub: .5 } }).fromTo(s, { x: function () { return -$('#scale').clientWidth * (v - 50) / 50 * (innerWidth <= 900 ? 0 : 1); } }, { x: 0, ease: 'none' }); });
    $$('td mark').forEach(function (m) { gsap.fromTo(m, { backgroundSize: '0% 100%' }, { backgroundSize: '100% 100%', ease: 'none', scrollTrigger: { trigger: m.closest('tr'), start: 'top 84%', end: 'top 62%', scrub: .3 } }); });
    $$('.hl').forEach(function (h) { gsap.fromTo(h, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: h.parentNode, start: 'top 88%', end: 'top 60%', scrub: .4 } }); });
  }
  // twin wipe
  var pair = $('#pair'), cut = $('#cut'), tray = $('#tray');
  function wipe(v) { v = clamp(v, 0, 100); pair.style.setProperty('--cut', v + '%'); cut.value = v; $('#t-a').style.clipPath = 'inset(0 0 0 ' + clamp((v / 100 * wt.w - wt.was[0]) / (wt.was[2] - wt.was[0]) * 100, 0, 100) + '%)'; }
  var wt = DOCS[3];
  function twin(d) {
    wt = d; var s = function (n, v) { pair.style.setProperty(n, v); }, pc = function (a, b) { return (a / b * 100).toFixed(3) + '%'; }, p = d.w * .009;
    s('--ar', d.w / d.h); s('--ol', pc(d.was[0], d.w)); s('--ot', pc(d.was[1], d.h)); s('--ow', pc(d.was[2] - d.was[0], d.w)); s('--oh', pc(d.was[3] - d.was[1], d.h));
    s('--sl', pc(d.box[0] - p, d.w)); s('--st', pc(d.box[1] - p, d.h)); s('--sw', pc(d.box[2] - d.box[0] + 2 * p, d.w)); s('--sh', pc(d.box[3] - d.box[1] + 2 * p, d.h));
    pair.classList.toggle('port', d.h > d.w); $('#twin-b').classList.toggle('port', d.h > d.w); $('#twin-b').style.setProperty('--pw', Math.round(1320 * d.w / d.h + 20) + 'px'); pair.style.maxWidth = d.w > d.h ? '' : Math.round(1320 * d.w / d.h + 20) + 'px';
    [['#t-e', 'dark', d.alt], ['#t-a', 'wasd', 'The same spot before the edit.'], ['#m-e', 'map-e', 'The checkpoint map for the edited page. ' + d.map], ['#m-a', 'map-a', 'The map for the untouched page. It looks almost the same.']].forEach(function (a) { var i = $(a[0]); if (i.getAttribute('src') !== url(d.k, a[1])) i.src = url(d.k, a[1]); i.alt = a[2]; });
    $$('button', tray).forEach(function (b, i) { b.setAttribute('aria-pressed', DOCS[i] === d); }); wipe(+cut.value);
  }
  DOCS.forEach(function (d) { var b = document.createElement('button'), i = document.createElement('img'); b.type = 'button'; b.setAttribute('aria-label', d.name); b.title = d.name; i.loading = 'lazy'; i.alt = ''; i.src = url(d.k, 'thumb'); b.append(i); b.addEventListener('click', function () { twin(d); if (go) ScrollTrigger.refresh(); }); tray.append(b); });
  twin(DOCS[3]);
  cut.addEventListener('input', function () { gsap.killTweensOf(auto); wipe(+cut.value); });
  // A finger has to move sideways first, so scrolling past the pages leaves the line where it was.
  var pull = null, sideways = false, from = null, auto = { v: 55 };
  pair.addEventListener('pointerdown', function (e) { pull = e.target.closest('.wipe'); if (!pull) return; from = { x: e.clientX, y: e.clientY }; sideways = e.pointerType !== 'touch'; if (sideways) { e.preventDefault(); gsap.killTweensOf(auto); pair.setPointerCapture(e.pointerId); slideTo(e); } });
  pair.addEventListener('pointermove', function (e) { if (!pull) return; if (!sideways) { var dx = Math.abs(e.clientX - from.x), dy = Math.abs(e.clientY - from.y); if (dx < 8 || dx <= dy) return; sideways = true; gsap.killTweensOf(auto); pair.setPointerCapture(e.pointerId); } slideTo(e); });
  ['pointerup', 'pointercancel'].forEach(function (n) { pair.addEventListener(n, function () { pull = null; }); });
  function slideTo(e) { var r = pull.getBoundingClientRect(); wipe((e.clientX - r.left) / r.width * 100); }
  if (go) { auto.v = 92; wipe(92); gsap.to(auto, { v: 50, duration: 1.8, ease: 'power2.inOut', onUpdate: function () { wipe(auto.v); }, scrollTrigger: { trigger: pair, start: 'top 60%', once: true } }); }

  if (go) { var fresh = function () { ScrollTrigger.refresh(); }; document.fonts && document.fonts.ready.then(fresh); addEventListener('load', fresh); }
})();
