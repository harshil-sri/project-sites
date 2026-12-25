/* face.js: what the monitor shows. 見, "to see", inside the corners of a viewfinder; and what it turns into at See:
 * an eye, 目, on two legs, 儿. One canvas for every stop, so it is the same character wherever the camera goes.
 *
 * The walker is the brush glyph itself, never redrawn. data/rig.json holds its outline in three pieces. Each leg is
 * skinned: every point of its outline remembers where along a spine it sits and how far to the side, so bending the
 * spine bends the brush stroke. The eye is one warp: turned on its side, its box becomes an almond and its two inner
 * bars bow out into an iris. Units are the 109 x 109 square of KanjiVG. */
import { clamp, mix, part, smooth, json } from './lib.js';
import { brush, prepare, write } from './glyph.js';
const W = 1280, H = 720, U = 470 / 109, OX = 640 - 235, OY = 360 - 240, LIGHT = '#f7f9ff', DEEP = '#12326e';

/* ---- spines ---- */
const cat = (P, t) => { const n = P.length - 1, u = clamp(t, 0, n - 1e-6), i = Math.floor(u), f = u - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3)); };
const N = 72, trace = P => { const o = []; for (let i = 0; i <= N; i++) { const t = i / N * (P.length - 1), p = cat(P, t), q = cat(P, t + .02), r = cat(P, t - .02), dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1; o.push([p[0], p[1], dx / l, dy / l]); } return o; };
const bind = (ring, P) => { const T = trace(P); return ring.map(([x, y]) => { let b = 0, d = 1e9; for (let i = 0; i <= N; i++) { const e = (x - T[i][0]) ** 2 + (y - T[i][1]) ** 2; if (e < d) { d = e; b = i; } } const [px, py, tx, ty] = T[b]; return [b, (x - px) * tx + (y - py) * ty, (x - px) * -ty + (y - py) * tx]; }); };
const skin = (B, P, fat) => { const T = trace(P); return B.map(([i, a, s]) => { const [x, y, tx, ty] = T[i], f = mix(1, fat, clamp((i / N - .3) / .3)); return [x + tx * a * f - ty * s * f, y + ty * a * f + tx * s * f]; }); };
/* one step: u 0..1 round the cycle, hip in, ankle out, the knee found in between */
const A = 14.5, THIGH = 19.5, SHIN = 19.5, FLOOR = 100; export const STEP = 2 * A / .58;
const foot = u => { u = (u % 1 + 1) % 1; if (u < .58) return [mix(A, -A, u / .58), 0, 0]; const k = (u - .58) / .42; return [mix(-A, A, smooth(k)), Math.sin(k * Math.PI) * 9.5, Math.sin(k * Math.PI * 1.15) * (k < .5 ? .75 : -.2) + (k < .3 ? .3 : 0)]; };
const knee = (hx, hy, ax, ay) => { const d = Math.min(THIGH + SHIN - .05, Math.hypot(ax - hx, ay - hy)), a = Math.atan2(ay - hy, ax - hx), b = Math.acos(clamp((THIGH ** 2 + d * d - SHIN ** 2) / (2 * THIGH * d), -1, 1)); return [hx + Math.cos(a - b) * THIGH, hy + Math.sin(a - b) * THIGH]; };
const legs = (u, bob, go) => [[0, .5, 46], [1, 0, 54]].map(([k, off, hx]) => { const hy = 59 + bob, [fx, up, tilt] = foot(u + off), ax = hx + fx * go + (k ? 1 : -1) * (1 - go) * 8, ay = FLOOR - 4 - up * go, c = Math.cos(tilt * go), s = Math.sin(tilt * go), low = Math.max(0, ay + (k ? 18 : 3) * s + 3 * c - FLOOR), P = (x, y) => [ax + x * c - y * s, ay - low + x * s + y * c], [kx, ky] = knee(hx, hy, ax, ay - low);
  return k ? [[hx, hy - 2], [kx, ky], [mix(kx, ax, .72), mix(ky, ay, .72)], P(1.5, 1.6), P(7.5, 2.4), P(13.5, 2.2), P(18, -.4), P(19.5, -4.6)] : [[hx, hy - 1], [mix(hx, kx, .55), mix(hy, ky, .55)], [kx, ky], [mix(kx, ax, .6), mix(ky, ay, .6)], P(3, 3)]; });
const blend = (a, b, k) => a.map((p, i) => [mix(p[0], b[i][0], k), mix(p[1], b[i][1], k)]);
/* every point of 目, about its own centre */
const CX = 48, CY = 40.5;
const eye = (rings, turn, open, lid) => { const c = Math.cos(turn * Math.PI / 2), s = Math.sin(turn * Math.PI / 2); return rings.map(r => r.map(([x0, y0]) => { let x = -(y0 - CY), y = x0 - CX;
  const bar = Math.exp(-(((Math.abs(x + 1) - 7) / 4.6) ** 4)) * smooth(clamp((15.5 - Math.abs(y)) / 3)) * open, sg = x + 1 < 0 ? -1 : 1, off = Math.abs(x + 1) - 7; x = mix(x, sg * (Math.sqrt(Math.max(0, 13.2 ** 2 - y * y)) + off), bar);
  const u = clamp(Math.abs(x) / 31), al = mix(1, .05 + .95 * Math.max(0, 1 - u ** 1.75) ** .92, open); y *= al * (1 + .16 * open); x *= 1 + .34 * open; y = y > 0 ? y * mix(1, .72 + .28 * lid, open) : mix(y, mix(y * .16 + 11.5 * al, y, lid), open);
  return [y * c + x * s, y * s - x * c]; })); };

export async function createFace(room) {
  const screen = room.surfaces.screen, cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W; cv.height = H; const G = prepare((await brush()).chars.find(c => c.c === '見')); G.cut;
  const seen = { w: 0, frame: 0 }; let rig, L, R;                          // seen: strokes written, corners of the viewfinder
  const M = { out: 0, want: 0, u: 0, to: 0, go: 0, lid: 1, blink: 0, look: [0, 0], aim: [0, 0], hold: 0 };        // out: 0 the character, 1 the walker
  screen.tex = room.stage.texture(null); screen.alpha = 1;
  const ring = r => { r.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }, fill = rs => { g.beginPath(); rs.forEach(ring); g.fill('evenodd'); };
  function walker() {
    const o = M.out, split = smooth(part(o, 0, .66)), open = smooth(part(o, .3, .95)), stand = smooth(part(o, .1, 1)), { u, go, lid } = M, bob = -Math.abs(Math.cos(u * Math.PI * 2)) * 1.5 * go, sway = go * 1.2;
    g.save(); g.translate(OX, OY); g.scale(U, U); g.fillStyle = g.strokeStyle = LIGHT;
    /* the ground comes with the legs and runs under them */
    if (stand > .02) { const half = 128 * stand, y = FLOOR + 1.6, span = 300; g.globalAlpha = .75; g.lineWidth = .7; g.lineCap = 'round'; g.beginPath(); g.moveTo(54 - half, y); g.lineTo(54 + half, y); g.stroke();
      for (let i = 0; i < 26; i++) { const x = 54 - span / 2 + (((i * 37.7 - u * STEP) % span) + span) % span, e = 1 - Math.abs(x - 54) / half; if (e <= 0) continue; g.globalAlpha = .6 * Math.min(1, e * 4); g.lineWidth = .5 + (i % 3) * .18; const yy = y + 3 + (i * 13 % 7) * 1.5; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + 2 + (i * 7 % 5) * 1.7, yy); g.stroke(); } g.globalAlpha = 1; }
    g.shadowColor = 'rgba(190,215,255,.7)'; g.shadowBlur = 22;
    const pose = legs(u, bob, go); fill(L.map(b => skin(b, blend(rig.spineL, pose[0], stand), mix(1, .82, stand)))); fill(R.map(b => skin(b, blend(rig.spineR, pose[1], stand), mix(1, .66, stand))));
    g.save(); g.translate(mix(CX, 50.5, split) + sway, mix(CY, 41, split) - Math.sin(split * Math.PI) * 9 + bob * 1.2); const E = eye(rig.eye, split, open, lid);
    if (split > .5) { g.shadowBlur = 0; g.fillStyle = DEEP; g.globalAlpha = part(split, .5, 1); g.beginPath(); ring(E[0]); g.fill(); g.globalAlpha = 1; g.fillStyle = LIGHT; g.shadowBlur = 22; }
    fill(lid < .3 ? E.slice(0, 1) : E);                                    // shut, it is one thick stroke
    if (open > .55 && lid > .3) { const s = part(open, .55, 1), lx = M.look[0] * 5, ly = 1 + M.look[1] * 2.6; g.shadowBlur = 0; g.save(); g.beginPath(); ring(E[0]); g.clip(); g.beginPath(); g.ellipse(lx, ly, 7.8 * s, 7.8 * s * Math.min(1, lid * 1.2), 0, 0, 7); g.fill(); g.fillStyle = DEEP; g.beginPath(); g.ellipse(lx * 1.12, ly, 3.7 * s, 3.7 * s * Math.min(1, lid * 1.2), 0, 0, 7); g.fill(); g.fillStyle = LIGHT; g.beginPath(); g.ellipse(lx * 1.12 + 1.5, ly - 1.6, 1.1 * s, 1.1 * s, 0, 0, 7); g.fill(); g.restore(); }
    g.restore(); g.restore();
  }
  const draw = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); const corners = seen.frame * (1 - smooth(part(M.out, 0, .5)));
    if (M.out > 0 && rig) walker(); else { g.shadowColor = 'rgba(190,215,255,.75)'; g.shadowBlur = 34; write(g, G, seen.w, OX, OY, 470, LIGHT); }
    g.shadowColor = 'rgba(190,215,255,.75)'; g.shadowBlur = 14;
    if (corners > 0) { const a = 322 - (1 - corners) * 40, b = 268 - (1 - corners) * 26, l = 74; g.strokeStyle = `rgba(238,244,255,${.9 * corners})`; g.lineWidth = 7; g.lineCap = 'butt'; g.beginPath(); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(640 + x * a, 360 + y * (b - l)); g.lineTo(640 + x * a, 360 + y * b); g.lineTo(640 + x * (a - l), 360 + y * b); } g.stroke(); }
    g.shadowBlur = 0; screen.tex.set(cv); room.invalidate(); };
  const full = () => { seen.w = 99; seen.frame = 1; draw(); };
  /* once a frame. at: where the walk is. Away from See the character puts itself together again. */
  let again = 0, last = '', drawn = 0;
  function tick(t, dt, at) {
    if (!rig) return; const s = Math.min(dt, 60) / 1000, here = at.stop?.id === 'see', next = at.leg && (at.leg.from.id === 'see' || at.leg.to.id === 'see'), home = next && (at.leg.from.id === 'home' || at.leg.to.id === 'home');
    if (here) { M.hold += s; } else M.hold = next && !home ? M.hold : 0;
    if (again) { again += s; seen.w = clamp((again - .25) / 1.5) * 7; seen.frame = part(again, 1.9, 2.2); if (again > 2.7) { again = 0; seen.w = 99; seen.frame = 1; M.hold = 1; } }
    const want = again ? 0 : here ? (M.to > .02 || M.hold > 1.1 && !room.still ? 1 : 0) : next && !home ? M.out : 0;
    if (room.still) M.out = want; else M.out = clamp(M.out + clamp(want - M.out, -s / .55, s / 1.5));
    if (here || next) { const d = M.to - M.u, v = room.still ? d / Math.max(s, .001) : clamp(d * 3.4, -2.1, 2.1); M.u = Math.abs(d) < .002 ? M.to : M.u + v * s; const g0 = room.still ? 0 : smooth(clamp(Math.abs(v) / .55)); M.go += (g0 - M.go) * Math.min(1, s * 12); if (M.go < .004) M.go = 0; }
    if (here && M.out === 1 && !room.still) { M.blink -= s; if (M.blink < -.24) M.blink = 2.6 + 2.2 * Math.abs(Math.sin(t)); const b = -M.blink; M.lid = b < 0 ? 1 : b < .06 ? .5 : b < .15 ? 0 : .5; for (const i of [0, 1]) { const d = M.aim[i] - M.look[i]; M.look[i] = Math.abs(d) < .004 ? M.aim[i] : M.look[i] + d * Math.min(1, s * 7); } } else M.lid = 1;
    const k = [M.out, M.u, M.go, M.lid, ...M.look, seen.w, seen.frame].map(v => v.toFixed(3)).join(); if (k !== last && t - drawn > .012) { last = k; drawn = t; draw(); }   // 60 a second is plenty, also on a 144 Hz monitor
  }
  return { seen, draw, full, tick, walk: M, rig: async () => { rig ??= await json('data/rig.json').then(r => { L = r.left.map(q => bind(q, r.spineL)); R = r.right.map(q => bind(q, r.spineR)); return r; }); },
    look(x, y) { M.aim = [clamp(x, -1, 1), clamp(y, -1, 1)]; }, blink() { if (M.out === 1) M.blink = 0; }, again() { if (!again && !room.still) { again = .001; seen.w = 0; seen.frame = 0; M.out = 0; } else M.blink = 0; }, still() { again = 0; seen.w = 99; seen.frame = 1; } };
}
