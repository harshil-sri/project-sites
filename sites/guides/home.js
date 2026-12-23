/* The stall: a tied bundle opens as you scroll, covers clip themselves to the ropes, and everything hangs with a little weight. */
(function () {
  'use strict';
  var doc = document.documentElement, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  // Without these the page stays as it is: a picture of the bundle, the covers on their lines and a plain list.
  if (!window.gsap || !window.ScrollTrigger || !window.DrawSVGPlugin) return;
  gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin);
  var go = doc.classList.contains('go'), NS = 'http://www.w3.org/2000/svg';
  // On the lines, y at a share t of the way along a rope is 4t(1 - t) of the full sag.
  var curve = function (k) { return 'M0 0Q50 ' + (200 * k).toFixed(1) + ' 100 0'; };
  function Rope(el, rest) { this.p = $$('path', el); this.k = this.to = rest; this.v = 0; }
  Rope.prototype.step = function (dt) { var a = (this.to - this.k) * 190 - this.v * 8; this.v += a * dt; this.k += this.v * dt; var moving = Math.abs(this.v) + Math.abs(this.to - this.k) > .002; if (moving) { var d = curve(this.k); this.p.forEach(function (p) { p.setAttribute('d', d); }); } return moving; };
  function Swing(el) { this.el = el; this.a = this.v = 0; this.on = false; }
  Swing.prototype.push = function (v) { this.v = Math.max(-190, Math.min(190, this.v + v)); this.on = true; };
  Swing.prototype.step = function (dt) { if (!this.on) return; this.v += (-95 * this.a - 3.1 * this.v) * dt; this.a += this.v * dt; if (Math.abs(this.a) + Math.abs(this.v) < .06) { this.a = this.v = 0; this.on = false; } this.el.style.transform = this.a ? 'rotate(' + this.a.toFixed(2) + 'deg)' : ''; };
  function pegs(peg, open, now) { gsap.to($('.peg-l', peg), { rotation: open ? 13 : 0, x: open ? -1.5 : 0, svgOrigin: '7 24', duration: now ? 0 : .16, overwrite: true }); gsap.to($('.peg-r', peg), { rotation: open ? -13 : 0, x: open ? 1.5 : 0, svgOrigin: '17 24', duration: now ? 0 : .16, overwrite: true }); }

  /* ---------- smooth scrolling ---------- */
  var lenis = null;
  if (go && window.Lenis) {
    lenis = new Lenis({ lerp: .12 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- the lines ---------- */
  var hangs = $$('.shelf .hang'), ropeEls = $$('.shelf .rope'), swings = hangs.map(function (h) { return new Swing($('.cover', h)); });
  // If the visitor has moved on, or has had time to read the shelf, the covers stay where they are hanging.
  if (go) bundle(scrollY < 40 && performance.now() < 5000);

  function bundle(live) {
    var pile = $('#pile'), twine = $('.twine'), tag = $('.tag'), still = $('.still'), under = document.createElement('i'), tl, ropes = [], cols = 4, TX = 57, TZ = -30, rad = Math.PI / 180, S, T, W, H, sag = 0, rest = 0, landed = [], mix = { m: 0 };
    if (live) { under.className = 'under'; $('.hero').appendChild(under); }
    // The tilt has to happen after the turn, so covers are placed with their own transform and not with separate rotation tweens.
    var pose = hangs.map(function (h) { return { el: $('.card', h), x: 0, y: 0, tx: 0, tz: 0, s: 1 }; });
    // mix.m goes from 0 to 1 once, when the covers fly off the lines and into the bundle.
    function place(q) { var m = mix.m; q.el.style.transform = m && (q.x || q.y || q.tx || q.tz || q.s !== 1) ? 'translate3d(' + (q.x * m).toFixed(1) + 'px,' + (q.y * m).toFixed(1) + 'px,0) rotateX(' + (q.tx * m).toFixed(2) + 'deg) rotateZ(' + (q.tz * m).toFixed(2) + 'deg) scale(' + (1 + (q.s - 1) * m).toFixed(4) + ')' : ''; }
    if (live) hangs.forEach(function (h) { var e = document.createElement('i'); e.className = 'edge'; $('.card', h).insertBefore(e, $('.cover', h)); });

    var rowTop = function (i) { return hangs[Math.floor(i / cols) * cols].offsetTop + $('.lines').getBoundingClientRect().top + scrollY; };
    function build() {
      var y0 = window.scrollY, vh = innerHeight, n = hangs.length;
      if (tl) { tl.scrollTrigger.kill(); tl.kill(); }
      cols = getComputedStyle($('.lines')).gridTemplateColumns.split(' ').length;
      ropes = ropeEls.slice(0, Math.ceil(n / cols)).map(function (e, i) { return ropes[i] || new Rope(e, live ? .5 : 1); });
      // Where the page comes to rest when the bundle has been opened.
      rest = rowTop(0) - vh * .06;
      if (!live) { settle(); return; }
      W = hangs[0].offsetWidth; H = W * 4 / 3;
      var pb = pile.getBoundingClientRect(), wide = innerWidth >= 1080;
      // The still picture in styles.css is drawn from the same numbers.
      var ps = getComputedStyle(pile), num = function (k) { return parseFloat(ps.getPropertyValue(k)); };
      T = num('--t0') * num('--thin');
      var cosZ = Math.cos(TZ * rad), sinZ = Math.sin(TZ * rad), cosX = Math.cos(TX * rad);
      // The bundle takes the room it is given.
      var spanX = W * cosZ - H * sinZ, spanY = (H * cosZ - W * sinZ) * cosX;
      S = Math.min((pb.width - (wide ? 40 : 4)) / spanX, (pb.height - n * T - 26) / spanY, num('--cap'));
      var cx = pb.left + pb.width / 2, cy = pb.top + y0 + pb.height / 2 - n * T / 2;
      var P = function (u, v) { return [(u * cosZ - v * sinZ) * S, (u * sinZ + v * cosZ) * cosX * S]; };

      // Paper edges: a stack of thin shadows pushed towards the floor, which is this direction inside the tilted sheet.
      var L = (T + 1) / cosX / S, ex = sinZ, ey = cosZ, m = Math.max(4, Math.round(L / 1.6)), sh = [];
      for (var j = 1; j <= m; j++) { var q = L * j / m; sh.push((ex * q).toFixed(2) + 'px ' + (ey * q).toFixed(2) + 'px 0 ' + (j === m ? '#6b5145' : j % 3 === 2 ? '#d9c6b0' : '#fff8ea')); }
      gsap.set('.edge', { boxShadow: sh.join(',') });
      var hb = $('.hero').getBoundingClientRect(); under.style.cssText = 'width:' + W + 'px;height:' + H + 'px;left:' + (cx - hb.left - W / 2) + 'px;top:' + (cy - hb.top - y0 - H / 2) + 'px;transform:translate(' + 16 * S + 'px,' + (n * T + 12) + 'px) rotateX(' + TX + 'deg) rotateZ(' + TZ + 'deg) scale(' + S * 1.05 + ')';

      // Two turns of twine, over the top and down the two sides you can see, and a bow.
      var ku = W * .2, kv = H * .04, a = P(ku, -H / 2), b = P(ku, H / 2), c = P(W / 2, kv), d = P(-W / 2, kv), off = n * T / 2, drop = n * T, z = S * W / 300, knot = P(ku, kv);
      var M = function (p, k) { return p[0].toFixed(1) + ' ' + (p[1] - off + (k || 0)).toFixed(1); }, o = [knot[0].toFixed(1), (knot[1] - off).toFixed(1)], loop = function (v) { return 'M' + o[0] + ' ' + o[1] + 'C' + v.map(function (x, i) { return (x * z + (i % 2 ? knot[1] - off : knot[0])).toFixed(1); }).join(' '); };
      var straps = ['M' + M(a) + 'L' + M(b) + 'l0 ' + drop, 'M' + M(c) + 'L' + M(d) + 'l0 ' + drop];
      var bow = [loop([-16, -34, -46, -58, -70, -50, -98, -40, -88, -4, -58, 4, -36, 9, -14, 8, 0, 0]), loop([8, -36, 34, -70, 62, -66, 94, -60, 92, -20, 62, -8, 40, 0, 16, 4, 0, 0]), loop([-8, 14, -34, 18, -44, 52]), loop([8, 12, 24, 10, 30, 30])];
      twine.textContent = '';
      straps.concat(bow).forEach(function (D) { [['#6f4312', 7.5], ['#e9bd73', 4.6]].forEach(function (s) { var p = document.createElementNS(NS, 'path'); p.setAttribute('d', D); p.setAttribute('stroke', s[0]); p.setAttribute('stroke-width', (s[1] * (wide ? 1 : .72)).toFixed(1)); twine.appendChild(p); }); });
      var tx = Math.min(knot[0] + 24 * z, pb.width / 2 + (wide ? 0 : 10) - tag.offsetWidth), ty = knot[1] - off + (wide ? 26 : 62) * z;
      gsap.set(tag, { x: tx, y: ty, rotation: 6, transformOrigin: '10% 50%', autoAlpha: 1 });

      // One stretch of page scroll drives everything. Time in this timeline is scroll distance in pixels.
      var untie = 90, last = 0;
      tl = gsap.timeline({ defaults: { ease: 'none' } });
      tl.fromTo(twine.childNodes, { drawSVG: '0% 100%' }, { drawSVG: '100% 100%', duration: untie, ease: 'power1.in', immediateRender: false }, 4)
        .to(twine, { autoAlpha: 0, duration: 6 }, untie)
        .to(tag, { y: ty + 170, x: tx + 60, rotation: 70, autoAlpha: 0, duration: untie, ease: 'power2.in' }, 4);
      hangs.forEach(function (h, i) {
        var card = $('.card', h), at0 = (i % cols + .5) / cols, sx = h.getBoundingClientRect().left + W / 2, sy = rowTop(i) + H / 2 + sag * .52 * 4 * at0 * (1 - at0) - 7, turn = TZ + [0, 3.5, -2.5, 1.5, -4, 2.5, -1][i % 7];
        gsap.set(h, { zIndex: n + 2 - i });
        var start = 40 + i * Math.min(46, 330 / n), land = Math.max(start + 300, rowTop(i) - vh * .6 + (i % cols) * 34), D;
        // Every cover has landed by the resting place, one after the other, however many guides there are.
        land = Math.min(land, rest - 12 - (n - 1 - i) * Math.min(14, 110 / n)); start = Math.min(start, land - 220);
        D = land - start;
        landed[i] = land; last = Math.max(last, land);
        var fx = cx - sx, fy = cy + i * T - sy;
        var q = pose[i]; q.x = fx; q.y = fy; q.tx = TX; q.tz = turn; q.s = S; place(q);
        tl.to(q, { x: 0, duration: D, ease: 'sine.inOut' }, start)
          .to(q, { y: 0, duration: D, ease: 'power2.out' }, start)
          .to(q, { tx: 0, duration: D * .6, ease: 'power2.out' }, start)
          .to(q, { tz: 0, duration: D * .9, ease: 'back.out(1.7)' }, start)
          .to(q, { s: 1, duration: D, ease: 'power1.inOut' }, start)
          .fromTo($('.edge', card), { opacity: 1 }, { opacity: 0, duration: D * .3 }, start + D * .08);
      });
      tl.fromTo(under, { opacity: 1 }, { opacity: 0, duration: 90 }, Math.max(0, (n - 1) * Math.min(46, 330 / n) - 40));
      tl.to({}, { duration: 1 }, last);
      ScrollTrigger.create({ animation: tl, start: 0, end: last, scrub: .35, onUpdate: settle, onRefresh: settle });
      drawn = -1; settle();
    }

    // A cover has landed when its part of the timeline is done: shut the peg, load the rope, let it swing.
    var state = hangs.map(function () { return live ? null : true; }), drawn = -1;
    function settle() {
      if (!live) { ropes.forEach(function (r) { r.to = 1; }); return; }
      if (!tl) return;
      if (tl.time() !== drawn || mix.on) { drawn = tl.time(); pose.forEach(place); }
      var now = tl.time(), first = state[0] === null, load = ropes.map(function () { return 0; });
      hangs.forEach(function (h, i) {
        var down = now >= landed[i] - 5, k = Math.floor(i / cols);
        if (down && ropes[k]) load[k]++;
        if (state[i] === down) return;
        h.classList.toggle('fly', !down); pegs($('.peg', h), !down, first);
        if (state[i] !== null && ropes[k]) { ropes[k].v += down ? 3.2 : -1.6; if (down) swings[i].push(i % 2 ? 46 : -46); }
        state[i] = down;
      });
      ropes.forEach(function (r, k) { r.to = .52 + .48 * load[k] / Math.min(cols, hangs.length - k * cols); });
    }
    gsap.ticker.add(settle);

    // The ropes and the covers on them.
    var vis = true;
    new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }, { rootMargin: '200px' }).observe($('.shelf'));
    var measure = function () { sag = parseFloat(getComputedStyle($('.shelf .rope')).height) || 40; };
    gsap.ticker.add(function (t, ms) {
      if (!vis) return;
      var dt = Math.min(ms, 34) / 1000, sv = lenis ? lenis.velocity : 0;
      ropes.forEach(function (r, k) { r.moving = r.step(dt) || r.fresh; r.fresh = false; });
      hangs.forEach(function (h, i) {
        var k = Math.floor(i / cols), t = (i % cols + .5) / cols, r = ropes[k];
        if (r && r.moving) h.style.transform = 'translateY(' + (sag * r.k * 4 * t * (1 - t) - 7).toFixed(2) + 'px)';
        if (Math.abs(sv) > 3 && state[i]) swings[i].push(sv * .04 * (i % 2 ? 1 : -1) * (1 + i % 3 * .3));
        swings[i].step(dt);
      });
    });
    var rebuild = function () { drawn = -1; measure(); ropes.forEach(function (r) { r.fresh = true; }); build(); ropes.forEach(function (r) { r.fresh = true; r.p.forEach(function (p) { p.setAttribute('d', curve(r.k)); }); }); };
    rebuild();
    if (live) {
      // The covers leave the lines, land in the pile on the page, and the twine goes round.
      twine.style.display = 'none'; under.style.visibility = 'hidden';
      mix.on = gsap.to(mix, { m: 1, duration: .75, ease: 'power3.inOut', onComplete: function () {
        mix.on = null; drawn = -1; settle(); still.style.display = 'none'; twine.style.display = ''; under.style.visibility = '';
        if (scrollY < 2) mix.tie = gsap.fromTo(twine.childNodes, { drawSVG: '0% 0%' }, { drawSVG: '0% 100%', duration: .6, stagger: .06, ease: 'power2.inOut' });
      } });
      // Scrolling ends the flight and the tying at once, so the untying always starts from a finished bow.
      addEventListener('scroll', function done() { if (scrollY < 2) return; removeEventListener('scroll', done); if (mix.on) mix.on.progress(1); if (mix.tie) mix.tie.progress(1); }, { passive: true });
    }
    var w = innerWidth, id; addEventListener('resize', function () { if (innerWidth === w) return; w = innerWidth; clearTimeout(id); id = setTimeout(rebuild, 180); });
    document.fonts.ready.then(function () { rebuild(); if (mix.on) under.style.visibility = 'hidden'; });

    var openUp = function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault();
      var keys = !e.detail, end = function () { if (keys) $('a', hangs[0]).focus({ preventScroll: true }); };
      if (lenis) lenis.scrollTo(rest, { duration: live ? 2 : .9, onComplete: end }); else { scrollTo(0, rest); end(); }
    };
    tag.addEventListener('click', openUp); still.addEventListener('click', openUp);
    // The bundle says "open me", so a tap anywhere on it does that. After that the covers are links again.
    $('.shelf').addEventListener('click', function (e) { if (live && tl.time() < 95 && e.detail && e.target.closest('.fly')) openUp(e); });
    // With a keyboard, bring a cover to its place on the line before showing the focus ring.
    hangs.forEach(function (h, i) { $('a', h).addEventListener('focus', function () { if (!this.matches(':focus-visible') || state[i]) return; var y = Math.max(landed[i] + 20, rowTop(i) + H + 80 - innerHeight); lenis ? lenis.scrollTo(y, { duration: .7 }) : scrollTo(0, y); }); });
    // Brush past a cover and it swings.
    if (matchMedia('(hover:hover)').matches) hangs.forEach(function (h, i) { h.addEventListener('pointermove', function (e) { if (state[i]) swings[i].push(-e.movementX * .9); }); });
  }

  /* ---------- is this you? ---------- */
  // A plain list until now. Someone who is already reading the list keeps it.
  var ask = $('.ask'), people = $$('.people li'), btns = $('.btns'), slot = $('.slot'), yes = $('.yes'), no = $('.no'), num = $('.n'), at = 0;
  if (!people.length || ask.getBoundingClientRect().top < innerHeight) return;
  doc.classList.add('js'); btns.hidden = false;
  var line = new Rope($('.stage .rope', ask), 1), sway = null, stage = $('.stage', ask), leaving = false, coming = null, waiting = 0;
  function dress(i) { var src = $('.shelf .c-' + people[i].dataset.slug), peg = $('.shelf .peg'); slot.textContent = ''; slot.appendChild(peg.cloneNode(true)); $$('.peg-l,.peg-r', slot).forEach(function (g) { g.removeAttribute('style'); g.removeAttribute('transform'); }); var c = src.cloneNode(true); c.removeAttribute('style'); $('img', c).loading = 'eager'; var box = document.createElement('div'); box.className = 'card'; box.appendChild(c); slot.appendChild(box); sway = new Swing(c); }
  function show(i, round) { people.forEach(function (p, j) { p.classList.toggle('on', j === i); p.classList.remove('said'); }); ask.classList.remove('said'); no.textContent = 'Not me'; num.textContent = round ? 'That was everyone. Back to the first.' : (i + 1) + ' of ' + people.length; }
  dress(0); show(0);
  if (go) {
    var seen = false; new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(ask);
    gsap.ticker.add(function (t, ms) { if (!seen) return; var dt = Math.min(ms, 34) / 1000; if (line.step(dt)) gsap.set(slot, { y: stageSag() * line.k - 7 }); if (sway) sway.step(dt); });
    slot.addEventListener('pointermove', function (e) { if (sway && !leaving && !coming && e.pointerType === 'mouse') sway.push(-e.movementX * .8); });
  }
  function stageSag() { return $('.rope', stage).offsetHeight; }
  // A tap while the next card is still sliding in finishes that move first. Taps before that wait their turn, so none is lost.
  function settled() { if (coming) coming.progress(1); }
  function next() {
    if (leaving) { waiting = Math.min(waiting + 1, 3); return; }
    settled(); at = (at + 1) % people.length;
    var li = people[at], round = at === 0;
    if (!go) { dress(at); show(at, round); return; }
    leaving = true; var card = $('.card', slot), peg = $('.peg', slot), was = $('.people .on .is');
    pegs(peg, true); line.to = .55; line.v -= 1.5;
    gsap.timeline()
      .to(card, { y: innerHeight, x: at % 2 ? 60 : -60, rotation: at % 2 ? 28 : -24, duration: .4, ease: 'power2.in' }, .04)
      .to(was, { opacity: 0, x: -24, duration: .16, ease: 'power1.in' }, .06)
      .add(function () {
        gsap.set(was, { clearProps: 'all' }); dress(at); show(at, round); leaving = false;
        var peg2 = $('.peg', slot), swing = sway; pegs(peg2, true, true);
        coming = gsap.timeline({ onComplete: function () { coming = null; pegs(peg2, false); line.to = 1; line.v += 3; swing.push(70); } })
          .from($('.card', slot), { x: innerWidth * .55, y: -26, rotation: -14, duration: .45, ease: 'power2.out' }, 0)
          .from($('.is', li), { opacity: 0, x: 34, duration: .36, ease: 'power2.out', clearProps: 'all' }, 0);
        if (waiting) { waiting--; next(); }
      }, .4);
  }
  no.addEventListener('click', next);
  yes.addEventListener('click', function () {
    if (leaving) return; settled();
    var li = people[at], link = $('.see', li);
    li.classList.add('said'); ask.classList.add('said'); no.textContent = 'Keep looking'; link.focus({ preventScroll: true });
    // Bring the link and the button under it into view if they are cut off.
    var by = Math.min(btns.getBoundingClientRect().bottom + 16 - innerHeight, li.getBoundingClientRect().top - 16);
    if (by > 0) { if (lenis) lenis.scrollTo(scrollY + by, { duration: .7 }); else scrollBy(0, by); }
    if (!go) return;
    sway.push(-120); line.v += 4; gsap.fromTo($('.card', slot), { scale: 1, transformOrigin: '50% 0' }, { scale: 1.1, duration: .5, ease: 'back.out(3)' });
    gsap.from([$('.why', li), link], { opacity: 0, y: 18, duration: .4, stagger: .08, ease: 'power2.out' });
  });
})();
