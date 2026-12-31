// Cover art. Every cover is geometry: one object built from repeated stripes and circles on a 300 x 400 sheet.
// The top 150 units are kept clear for the title, which is real text laid over the art by the page.
const f = n => +n.toFixed(2);
const rng = seed => { let s = 2166136261; for (const c of String(seed)) s = Math.imul(s ^ c.charCodeAt(0), 16777619); return () => { s = Math.imul(s ^ (s >>> 15), 2246822507); s ^= s >>> 13; return (s >>> 0) / 4294967296; }; };
const circle = (x, y, r, fill, more = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}"${more}/>`;
const path = (d, fill, more = '') => `<path d="${d}" fill="${fill}"${more}/>`;
const line = (d, stroke, w, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}"${more}/>`;
const poly = (pts, fill, more = '') => path('M' + pts.map(p => p.map(f).join(' ')).join('L') + 'Z', fill, more);

// Every title is at least 4.5:1 on its background.
// c = [background, title, 1, 2, 3, 4, ink]
export const PALETTES = {
  leaf: ['#27ad63', '#10233f', '#ffb822', '#f0442c', '#fff4dd', '#0f6d45', '#10233f'],
  sky: ['#6cc9ee', '#10233f', '#f0442c', '#ffb822', '#fff4dd', '#1c5fae', '#10233f'],
  navy: ['#12284f', '#ffb6cb', '#2f7fd0', '#6cc9ee', '#ffb822', '#0a1734', '#071026'],
  marigold: ['#ffb822', '#10233f', '#1c5fae', '#f0442c', '#fff4dd', '#164a8c', '#10233f'],
  cream: ['#fff4dd', '#10233f', '#ff7a2f', '#ff5c93', '#38b06a', '#3f8fe0', '#10233f'],
  sea: ['#0b7277', '#fff4dd', '#ffb822', '#ff8fb0', '#fff4dd', '#085157', '#10233f'],
  tomato: ['#cf2e19', '#fff4dd', '#ffb822', '#6cc9ee', '#fff4dd', '#981f0f', '#3b0f14'],
  peach: ['#ffd9a8', '#7a1f3d', '#f0442c', '#ff8a2a', '#0f8f94', '#0a6a70', '#7a1f3d'],
};

const DIGIT = {
  0: '.###.#...##...##...##...#.###.', 1: '..#...##....#....#....#...###.', 2: '.###.#...#...#...#...#...#####', 3: '####.....#.###.....#....#####.', 4: '#...##...######....#....#....#',
  5: '######....####.....##...#.###.', 6: '.###.#....####.#...##...#.###.', 7: '#####....#...#...#...#....#...', 8: '.###.#...#.###.#...##...#.###.', 9: '.###.#...##...#.####....#.###.', '+': '.......#....#..#####..#....#..',
};

const motifs = {
  // A striped snake that uses nothing but straight runs and half circles.
  python(c) {
    const body = 'M-40 367H221A41 41 0 0 0 221 285H79A41 41 0 0 1 79 203H184';
    return line(body, c[6], 72) + line(body, c[2], 62) + line(body, c[3], 40, ' stroke-dasharray="26 26" stroke-dashoffset="6"') + line(body, c[4], 11)
      + line('M250 206h22l11 -8M272 206l11 8', c[3], 5, ' stroke-linejoin="round" stroke-linecap="round"')
      + path('M166 167H194C234 167 259 186 259 205C259 226 234 239 194 239H166Z', c[6])
      + path('M166 172H194C230 172 253 188 253 205C253 222 230 234 194 234H166Z', c[2])
      + circle(210, 193, 11, c[4]) + circle(213, 193, 6, c[6]) + circle(242, 200, 2.4, c[6]);
  },
  // Four stripes across the trunk are the stages. Then the trunk splits, one line for each field.
  roadmap(c, { count = 10 }) {
    const col = [c[2], c[3], c[4], c[5]], w = 104 / count, o = [];
    for (let i = 0; i < count; i++) {
      const k = i - (count - 1) / 2, x = 150 + k * w, n = k / ((count - 1) / 2), ex = 150 + n * 128, ey = 176 + 74 * n * n;
      o.push({ k: Math.abs(k), s: line(`M${f(x)} 410V${f(330 - Math.abs(n) * 8)}C${f(x)} ${f(276)} ${f(ex)} ${f(ey + 74)} ${f(ex)} ${f(ey)}`, col[i % 4], f(w + .3)), e: circle(ex, ey, 12.5, c[6]) + circle(ex, ey, 7.5, col[i % 4]) });
    }
    o.sort((a, b) => b.k - a.k);
    const bars = [0, 1, 2, 3].map(i => `<rect x="${88 - i * 0}" y="${386 - i * 18}" width="124" height="9" rx="4.5" fill="${c[6]}"/>`).join('');
    return o.map(q => q.s).join('') + o.map(q => q.e).join('') + bars;
  },
  // A well with three levels, seen from the rim.
  levels(c, { count = 3 }) {
    const n = Math.min(5, Math.max(2, count)), floor = [c[3], c[2], '#1c5298', '#163f78', c[5]], wall = ['#3f8fc4', '#1f5796', '#0e2c5c', '#0a1f45', c[6]];
    let o = circle(150, 280, 134, c[5]) + circle(150, 276, 130, c[4]) + circle(150, 276, 121, c[6]), x = 150, y = 276, R = 119;
    // Each level is a wall (dark, seen on the far side) and a floor (light, shifted towards you).
    for (let i = 0; i < n; i++) {
      const drop = 9 - i, id = `w${i}`;
      o += `<clipPath id="${id}">${circle(x, y, R, '#fff')}</clipPath><g clip-path="url(#${id})">${circle(x, y, R, wall[i])}${circle(x, y + drop * 2, R, floor[i])}</g>`;
      y += drop + 1; R -= 88 / n;
    }
    o += circle(x, y, R + 4, c[6]) + circle(x, y + 3, R - 3, c[4]);
    const P = t => [150 - 25 * (1 - t) - 7 * t, 150 + 25 * (1 - t) + 7 * t, 152 + (y - 146) * t];
    const [l0, r0, y0] = P(0), [l1, r1, y1] = P(1);
    let rung = '';
    for (let i = 0; i < 9; i++) { const t = 1 - Math.pow(1 - (i + .6) / 9.2, 1.45), [a, b, q] = P(t); rung += line(`M${f(a)} ${f(q)}H${f(b)}`, '#fff4dd', f(6.5 - 4 * t)); }
    // The whole well sits 16 units lower than drawn, so its rim stays clear of a three-line title.
    return '<g transform="translate(0 16)">' + o + rung + poly([[l0 - 4, y0], [l0 + 4, y0], [l1 + 1.2, y1], [l1 - 1.2, y1]], '#fff4dd') + poly([[r0 - 4, y0], [r0 + 4, y0], [r1 + 1.2, y1], [r1 - 1.2, y1]], '#fff4dd') + '</g>';
  },
  // A Connect Four board. The red discs make the number in the title.
  board(c, { digit = '+' }) {
    const d = DIGIT[digit] || DIGIT['+']; let o = `<rect x="4" y="172" width="292" height="260" rx="16" fill="${c[6]}"/><rect x="4" y="166" width="292" height="260" rx="16" fill="${c[2]}"/>`;
    for (let r = 0; r < 6; r++) for (let k = 0; k < 7; k++) {
      const x = 33 + k * 39, y = 191 + r * 37.6, on = k > 0 && k < 6 && d[r * 5 + k - 1] === '#';
      const alt = !on && r === 5;
      o += circle(x, y, 16.2, c[5]) + circle(x, y + 1.6, 14.6, on ? '#b52a17' : alt ? '#e2cfa6' : c[6]);
      if (on || alt) o += circle(x, y - .6, 13.8, on ? c[3] : c[4]) + `<circle cx="${x}" cy="${f(y - .6)}" r="8.5" fill="none" stroke="${on ? '#b52a17' : '#e2cfa6'}" stroke-width="2"/>`;
    }
    return o;
  },
  // Lines of text that open into an eye. Three rings, three passes. Some lines have been highlighted.
  eye(c) {
    const cy = 274, R = 128, A = 82, p = 16; let o = '';
    const Y = (d, x, s) => { const u = (x - 150) / 150, g = Math.pow(Math.max(0, Math.cos(u * Math.PI / 2)), 1.6), D = Math.abs(d); return cy + s * (D + A * g * (1 - D / R)); };
    const hi = { '-1:2': [c[3], 40, 190], '-1:5': [c[2], 120, 300], '1:1': [c[4], 0, 120], '1:3': [c[5], 90, 262], '1:6': [c[3], 30, 170] };
    const band = (d0, d1, s, x0, x1, fill) => { const a = [], b = []; for (let i = 0; i <= 24; i++) { const x = x0 + (x1 - x0) * i / 24; a.push([x, Y(d0, x, s)]); b.unshift([x, Y(d1, x, s)]); } return poly([...a, ...b], fill); };
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
      const d = 3 + i * p, h = hi[`${s}:${i}`], end = [300, 268, 300, 236, 300, 282, 300, 214][(i + (s > 0 ? 3 : 0)) % 8];
      if (h) o += band(d - 4.5, d + 11, s, h[1], h[2], h[0]);
      o += band(d, d + 6.4, s, -4, i ? end : 304, c[6]);
    }
    return o + circle(150, cy, 63, c[6]) + circle(150, cy, 56, c[2]) + circle(150, cy, 42, c[3]) + circle(150, cy, 27, c[6]) + circle(161, cy - 12, 7.5, c[0]);
  },
  // One badge for each course, smallest first.
  badges(c, { count = 3 }) {
    const n = Math.min(4, Math.max(2, count)), spots = [[238, 196, 40], [166, 246, 58], [84, 306, 78], [250, 330, 50]].slice(0, n); let o = '';
    spots.forEach(([x, y, r], i) => {
      const w = 28, a = c[2 + i % 3], b = i % 3 === 2 ? c[3] : c[6];
      o += poly([[x - r * .62, y + r * .5], [x - r * .1, y + r * .8], [x - r * .42, y + r * 1.75], [x - r * .62, y + r * 1.45], [x - r * .96, y + r * 1.5]], c[5]) + poly([[x + r * .62, y + r * .5], [x + r * .1, y + r * .8], [x + r * .42, y + r * 1.75], [x + r * .62, y + r * 1.45], [x + r * .96, y + r * 1.5]], c[6]);
      o += circle(x, y + r * .05, r * 1.05, c[6]) + circle(x, y, r, a);
      for (let k = 0; k < w; k += 2) { const p = t => [x + Math.cos(t) * r, y + Math.sin(t) * r], q = k / w * Math.PI * 2; o += poly([[x, y], p(q), p(q + Math.PI * 2 / w)], b); }
      o += circle(x, y, r * .6, c[6]) + circle(x, y, r * .53, a);
      o += line(`M${f(x - r * .24)} ${f(y + r * .02)}l${f(r * .17)} ${f(r * .18)}l${f(r * .33)} ${f(-r * .37)}`, c[6], f(r * .12), ' stroke-linecap="round" stroke-linejoin="round"');
    });
    return o;
  },
  // Three blocks, each standing on the one before: a row of nodes, a strip of letters, and a page that writes itself.
  blocks(c) {
    const H = 78, dx = 24, dy = 15, B = [[20, 236, c[2], c[5]], [48, 180, c[3], '#a82413'], [76, 124, c[4], '#dcc79c']]; let o = '';
    B.forEach(([x, w, face, side], i) => {
      const y = 402 - (i + 1) * H, r = x + w, m = y + H / 2;
      o += poly([[r, y], [r + dx, y - dy], [r + dx, y + H - dy], [r, y + H]], side) + poly([[x, y], [x + dx, y - dy], [r + dx, y - dy], [r, y]], c[6]) + `<rect x="${x}" y="${y}" width="${w}" height="${H}" fill="${face}"/>`;
      if (i === 0) { o += line(`M${x + 30} ${m}H${r - 30}`, c[6], 7); for (let k = 0; k < 4; k++) o += circle(x + 34 + k * 56, m, 21, c[6]) + circle(x + 34 + k * 56, m, 14, [c[4], c[0], c[4], c[3]][k]); }
      if (i === 1) for (let k = 0; k < 5; k++) o += `<rect x="${x + 13 + k * 32}" y="${m - 22}" width="26" height="44" rx="4" fill="${k === 4 ? c[0] : c[4]}"/>` + (k === 4 ? '' : line(['M8 32 13 12 18 32M10 25h6', 'M9 12v20M9 12h5a5 5 0 0 1 0 10H9M14 22l4 10', 'M18 12H9v20h9M9 22h7', 'M8 12v20M8 12l10 20V12'][k], c[6], 3.4, ` transform="translate(${x + 13 + k * 32} ${m - 22})" stroke-linejoin="round" stroke-linecap="round"`));
      if (i === 2) o += [[0, 86], [1, 64], [2, 92]].map(([k, l]) => line(`M${x + 16} ${y + 21 + k * 18}h${l}`, c[6], 6.5)).join('') + `<rect x="${x + 16 + 40}" y="${y + 47}" width="60" height="20" fill="${face}"/><rect x="${x + 60}" y="${y + 48}" width="11" height="18" fill="${c[3]}"/>`;
    });
    return o;
  },
  // A table whose top is a table. One row's cell has been picked.
  table(c) {
    const cx = 150, cy = 168, a = 31, U = [a * .98, a * .5], V = [-a * .98, a * .5], N = 5, M = 4, top = c[4], P = (u, v, z = 0) => [cx - 15 + u * U[0] + v * V[0], cy + u * U[1] + v * V[1] - z];
    const leg = (u, v) => { const w = .42, L = -116; return poly([P(u, v + w), P(u + w, v + w), P(u + w, v + w, L), P(u, v + w, L)], c[5]) + poly([P(u + w, v + w), P(u + w, v), P(u + w, v, L), P(u + w, v + w, L)], c[6]); };
    let o = poly([P(-.3, .2, -118), P(N + .2, .2, -118), P(N + .2, M + .5, -118), P(-.3, M + .5, -118)], c[5]);
    o += leg(.1, .1) + leg(N - .5, .1) + leg(.1, M - .5) + leg(N - .5, M - .5);
    const t = -12;
    o += poly([P(0, M), P(N, M), P(N, M, t), P(0, M, t)], c[2]) + poly([P(N, M), P(N, 0), P(N, 0, t), P(N, M, t)], c[6]) + poly([P(0, 0), P(N, 0), P(N, M), P(0, M)], c[6]);
    for (let u = 0; u < N; u++) for (let v = 0; v < M; v++) { const g = .06; o += poly([P(u + g, v + g), P(u + 1 - g, v + g), P(u + 1 - g, v + 1 - g), P(u + g, v + 1 - g)], u === 0 ? c[3] : top); if (u && !(u === 3 && v === 1)) o += line(`M${P(u + .5, v + .24).map(f).join(' ')}L${P(u + .5, v + (v % 2 ? .62 : .78)).map(f).join(' ')}`, '#d9bd8b', 4); }
    const h = 30, b = [[3, 1], [4, 1], [4, 2], [3, 2]];
    o += poly([P(3, 2), P(4, 2), P(4, 2, h), P(3, 2, h)], '#e08e00') + poly([P(4, 2), P(4, 1), P(4, 1, h), P(4, 2, h)], c[6]) + poly(b.map(([u, v]) => P(u, v, h)), c[2]);
    return o + line(`M${P(3.32, 1.5, h).map(f).join(' ')}L${P(3.5, 1.72, h).map(f).join(' ')}L${P(3.66, 1.22, h).map(f).join(' ')}`, c[6], 4, ' stroke-linejoin="round" stroke-linecap="round"');
  },
  // Three steps up to a sun over striped sea.
  steps(c, { count = 3 }) {
    let o = circle(150, 262, 104, c[3]) + circle(150, 262, 84, c[2]);
    for (let i = 0; i < 8; i++) { const y = 262 + i * 19; o += `<rect x="0" y="${y}" width="300" height="${f(5 + i * 1.9)}" fill="${i % 2 ? c[5] : c[4]}"/>`; }
    const n = Math.min(5, Math.max(2, count)), h = 118 / n;
    for (let i = 0; i < n; i++) {
      const yb = 408 - i * h, w = 132 - i * (74 / n), w2 = w - 26 / n - 6;
      o += poly([[150 - w, yb - h * .56], [150 + w, yb - h * .56], [150 + w, yb], [150 - w, yb]], c[6]) + poly([[150 - w, yb - h * .56], [150 + w, yb - h * .56], [150 + w2, yb - h], [150 - w2, yb - h]], '#fff4dd');
    }
    return o;
  },
  // For any topic without its own drawing: a sheet of quarter circles that always joins up.
  arcs(c, { rand }) {
    let o = ''; const s = 75;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const X = x * s, Y = 160 + y * s, k = rand() > .5, w = [[58, c[2]], [44, c[6]], [31, c[4]], [17, c[3]]], cor = k ? [[X, Y], [X + s, Y + s]] : [[X + s, Y], [X, Y + s]];
      o += `<svg x="${X}" y="${Y}" width="${s + 1.5}" height="${s + 1.5}" viewBox="${X} ${Y} ${s + 1.5} ${s + 1.5}">` + cor.map(([a, b]) => w.map(([r, q]) => circle(a, b, r, q)).join('')).join('') + '</svg>';
    }
    return o;
  },
};

// topic: [drawing, first palette, plain name]
export const TOPICS = {
  python: ['python', 'leaf', 'Python'], roadmap: ['roadmap', 'sky', 'Roadmap'], 'deep-learning': ['levels', 'navy', 'Deep learning'], projects: ['board', 'marigold', 'Projects'],
  papers: ['eye', 'cream', 'Research papers'], courses: ['badges', 'sea', 'Courses'], builds: ['blocks', 'marigold', 'Builds'], internships: ['table', 'tomato', 'Internships'], research: ['steps', 'peach', 'Research abroad'], other: ['arcs', 'sea', 'Guide'],
};

// How big the title can be: 1 is the largest. Decided by the longest word and the total length.
export const titleSize = t => { const w = Math.max(...t.split(/\s+/).map(x => x.length)); return w <= 8 && t.length <= 15 ? 1 : w <= 9 && t.length <= 24 ? 2 : w <= 11 && t.length <= 34 ? 3 : 4; };

export function drawCover(g, all) {
  const [motif, first] = TOPICS[g.topic], same = all.filter(x => x.topic === g.topic), nth = same.indexOf(g), rand = rng(g.slug);
  const names = Object.keys(PALETTES), before = all[all.indexOf(g) - 1];
  let name = g.palette || (nth ? names[Math.floor(rand() * names.length)] : first);
  if (!g.palette) while (before && before.palette === name) name = names[(names.indexOf(name) + 1) % names.length];
  const c = PALETTES[name], num = /\d+/.exec(g.short || g.title)?.[0], count = g.count || undefined;
  const art = motifs[motif](c, { rand, count, digit: num?.length === 1 ? num : undefined });
  const flip = nth % 2 && !['board', 'badges', 'table', 'blocks'].includes(motif) ? ` transform="matrix(-1 0 0 1 300 0)"` : '';
  return { palette: name, colours: { bg: c[0], text: c[1] }, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" width="300" height="400"><rect width="300" height="400" fill="${c[0]}"/><g${flip}>${art}</g></svg>\n` };
}
