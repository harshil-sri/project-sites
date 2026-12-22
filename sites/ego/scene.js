// Draws the study scene on a canvas from one state object, so scrolling can run it both ways.
window.egoScene = (() => {
  const INK = '#161611', PAPER = '#fbfdfd', ORANGE = '#ed6817', LINE = '#d5d8d6';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ROWS = 25, REAL = 12;
  let real = { fine: [], said: [] };
  // 24 made-up rows around the real one. The page labels this picture as a diagram.
  const rows = Array.from({ length: ROWS }, () => Array.from({ length: 4 }, (_, k) => {
    const a = (k + .08 + rnd() * .35) / 4, w = (.18 + rnd() * .42) / 4;
    return [a, w];
  }));
  // The order in which marks go out, fixed so scrolling back brings the same ones back.
  const rank = Array.from({ length: 100 }, (_, i) => i);
  for (let i = 99; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rank[i], rank[j]] = [rank[j], rank[i]]; }
  const flight = Array.from({ length: 100 }, () => rnd());

  function bubble(c, x, y, s) { // a speech mark, centred on x, y
    const w = s, h = s * .74, r = s * .22, l = x - w / 2, t = y - h / 2 - s * .08, q = l + w * .3;
    c.beginPath(); c.moveTo(l + r, t); c.lineTo(l + w - r, t); c.quadraticCurveTo(l + w, t, l + w, t + r);
    c.lineTo(l + w, t + h - r); c.quadraticCurveTo(l + w, t + h, l + w - r, t + h);
    c.lineTo(q + s * .2, t + h); c.lineTo(q, t + h + s * .22); c.lineTo(q, t + h); c.lineTo(l + r, t + h);
    c.quadraticCurveTo(l, t + h, l, t + h - r); c.lineTo(l, t + r); c.quadraticCurveTo(l, t, l + r, t); c.closePath();
  }
  function box(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, Math.max(w, .1), Math.max(h, .1), Math.max(0, Math.min(r, w / 2, h / 2))); }

  function marks(c, x, y, size, n, show, alpha) {
    x += size * .025; y += size * .025; size *= .95;
    const cell = size / 10;
    for (let i = 0; i < 100; i++) {
      const cx = x + (i % 10 + .5) * cell, cy = y + (Math.floor(i / 10) + .5) * cell;
      const pop = clamp(show * 1.6 - rank[i] / 100 * .6), on = clamp(n - rank[i]);
      if (!pop) continue;
      const s = cell * .62 * smooth(pop);
      c.globalAlpha = alpha * .5; c.lineWidth = Math.max(1, cell * .035); c.strokeStyle = INK; bubble(c, cx, cy, s); c.stroke();
      if (on) { c.globalAlpha = alpha; c.fillStyle = INK; bubble(c, cx, cy, s * mix(.3, 1, smooth(on))); c.fill(); }
    }
    c.globalAlpha = 1;
  }
  function field(c, x, y, size, a) { c.globalAlpha = a; c.fillStyle = ORANGE; c.strokeStyle = INK; c.lineWidth = 5; box(c, x, y, size, size, 22); c.fill(); c.stroke(); c.globalAlpha = 1; }

  function draw(cv, st) {
    const d = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
    const small = W < 600, padL = small ? 20 : 56, padR = small ? 20 : 64, x0 = padL, w0 = W - padL - padR, top = small ? 16 : 88, bot = small ? 12 : 40;
    const size = Math.min(w0, H - top - bot), gx = small ? (W - size) / 2 : x0 + (w0 - size) / 2, gy = top + (H - top - bot - size) / 2;
    const label = (t, x, y, px, col = INK, al = 'center') => { c.fillStyle = col; c.textAlign = al; c.font = `900 ${px}px "Zen Maru",sans-serif`; c.fillText(t, x, y); };

    /* rows */
    if (st.g < 1) {
      const z = smooth(st.z), pitch = Math.exp(mix(Math.log(H * 1.1), Math.log((H - top - bot) / ROWS), z)), cy0 = mix(H * .5, top + (H - top - bot) / 2, z);
      const out = 1 - clamp(st.g * 3);
      for (let r = 0; r < ROWS; r++) {
        const cy = cy0 + (r - REAL) * pitch, h = mix(small ? 70 : 150, pitch * .56, z), y = cy - h / 2;
        if (cy < -h || cy > H + h) continue;
        const segs = r === REAL && real.fine.length ? real.fine : rows[r];
        if (out > 0) {
          c.globalAlpha = out; c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = mix(5, r === REAL ? 3 : 1.5, z);
          box(c, x0, y, w0, h, mix(18, 4, z)); c.fill();
          c.save(); c.clip(); c.fillStyle = LINE;
          if (r === REAL) for (const [a, w] of real.other || []) c.fillRect(x0 + a * w0, y, w * w0, h);
          c.restore();
        }
        c.globalAlpha = 1; c.save();
        if (r === REAL && !st.g) { box(c, x0, y, w0, h, mix(18, 4, z)); c.clip(); }
        segs.forEach(([a, w], k) => {
          const i = r * 4 + k, t = smooth(clamp((st.g * 1.7 - flight[i] * .5 - .15) / .8)), cell = size / 10;
          const tx = gx + (i % 10) * cell, ty = gy + Math.floor(i / 10) * cell;
          c.fillStyle = ORANGE;
          box(c, mix(x0 + a * w0, tx - .4, t), mix(y, ty - .4, t) - Math.sin(t * Math.PI) * 26, mix(w * w0, cell + .8, t), mix(h, cell + .8, t), mix(mix(6, 2, z), 0, t)); c.fill();
        });
        c.restore();
        if (out > 0) { c.globalAlpha = out; box(c, x0, y, w0, h, mix(18, 4, z)); c.stroke(); }
        if (r === REAL && out > 0) {
          const s = small ? 28 : 58, a = out * (1 - clamp(z * 2.4));
          if (a > 0) for (const p of real.said) { c.globalAlpha = a; c.fillStyle = INK; bubble(c, x0 + p * w0 + s * .2, y - s * .75, s); c.fill(); }
          c.globalAlpha = out * clamp(z * 3 - 2); c.fillStyle = INK; c.beginPath(); const ax = x0 - 6, q = small ? 9 : 16; c.moveTo(ax, cy); c.lineTo(ax - q, cy - q * .8); c.lineTo(ax - q, cy + q * .8); c.closePath(); c.fill();
        }
        c.globalAlpha = 1;
      }
    }

    /* the field of 100, then two fields */
    const fa = clamp((st.g - .9) * 10) * clamp(1 - st.b * 2);
    if (fa > 0) {
      const gap = small ? 16 : 28, half = Math.min((w0 - gap) / 2, size), p = smooth(st.p), s1 = mix(size, half, p), y1 = mix(gy, top + (H - top - bot - half) / 2, p), x1 = mix(gx, (W + padL - padR) / 2 - half - gap / 2, p);
      if (p > 0) {
        const x2 = mix(x1, (W + padL - padR) / 2 + gap / 2, p);
        field(c, x2, y1, s1, fa * clamp(p * 4)); marks(c, x2, y1, s1, st.n2, 1, fa * clamp(p * 4));
      }
      field(c, x1, y1, s1, fa); marks(c, x1, y1, s1, st.n, st.m, fa);
      if (p > .6) {
        c.globalAlpha = fa * (p - .6) / .4; const px = small ? 17 : 26, x2 = (W + padL - padR) / 2 + gap / 2;
        label('People: 29', x1 + 4, y1 - (small ? 12 : 18), px, INK, 'left'); label('ProAssist: 60', x2 + 4, y1 - (small ? 12 : 18), px, INK, 'left'); c.globalAlpha = 1;
      }
    }

    /* corrections: two odds, side by side */
    if (st.b > .5) {
      const gap = small ? 16 : 28, half = (w0 - gap) / 2, hh = Math.min(half * 1.12, H - top - bot - 50), y = top + (H - top - bot - hh) / 2 - 10, t = smooth(clamp(st.b * 2 - 1));
      [['0.99', 'while a part goes in', ORANGE], ['1', 'at any other time', PAPER]].forEach(([n, l, col], i) => {
        const x = x0 + i * (half + gap), up = (1 - t) * 40;
        c.globalAlpha = t; c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 5; box(c, x, y + up, half, hh, 22); c.fill(); c.stroke();
        c.fillStyle = INK; bubble(c, x + half / 2, y + up + hh / 2, half * .72 * (i ? 1 : .995) * mix(.6, 1, t)); c.fill();
        label(n, x + half / 2, y + up + hh / 2 + half * .02, half * .19, PAPER);
        label(l, x + half / 2, y + up + hh + (small ? 26 : 38), small ? 15 : 22);
        c.globalAlpha = 1;
      });
    }
  }
  const START = { z: 0, g: 0, m: 0, n: 100, b: 0, p: 0, n2: 29 };
  const DONE = { minute: {}, rows: { z: 1 }, full: { z: 1, g: 1, m: 1 }, ins: { z: 1, g: 1, m: 1, n: 34 }, ask: { z: 1, g: 1, m: 1, n: 40 }, fix: { z: 1, g: 1, m: 1, b: 1 }, pro: { z: 1, g: 1, m: 1, n: 29, n2: 60, p: 1 } };
  return { draw, START, DONE, setReal: r => { real = r; } };
})();
