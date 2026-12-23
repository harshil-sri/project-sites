// Flat label art. Every drawing has a colour plate and a black key plate; the page nudges the colour plate off register.
export const INK = { red: '#c92712', deep: '#a31a0c', soot: '#17100c', cream: '#f8e8c4', kraft: '#e6b765', yellow: '#ffc421', ember: '#ff7a1a', ash: '#5b4a40' };
const I = INK, n = v => Math.round(v * 10) / 10;
// A gouge mark: a sliver, thick in the middle, pointed at both ends.
export const cut = (x1, y1, x2, y2, w = 4, bend = 0) => {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, mx = (x1 + x2) / 2 + nx * bend, my = (y1 + y2) / 2 + ny * bend;
  return `M${n(x1)},${n(y1)}Q${n(mx + nx * w)},${n(my + ny * w)} ${n(x2)},${n(y2)}Q${n(mx - nx * w)},${n(my - ny * w)} ${n(x1)},${n(y1)}Z`;
};
const P = (d, fill, x = '') => `<path d="${d}" fill="${fill}"${x}/>`;
const S = (d, w = 5, col = I.soot, x = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${x}/>`;
export const plates = (colour, key) => `<g class="cp">${colour}</g><g class="kp">${key}</g>`;

const HEAD = 'M0,-31C15,-31 24,-17 23,1C22,18 14,26 12,36L-12,36C-14,26 -22,18 -23,1C-24,-17 -15,-31 0,-31Z';
export const flamePaths = {
  outer: 'M2,40C-36,40 -58,12 -53,-24C-50,-50 -30,-66 -30,-98C-18,-92 -11,-80 -11,-66C6,-92 8,-134 -8,-176C36,-150 60,-98 52,-58C62,-64 66,-76 65,-88C80,-50 76,40 2,40Z',
  mid: 'M2,34C-28,34 -42,10 -37,-16C-34,-36 -20,-48 -17,-70C-8,-62 -4,-52 -4,-42C10,-62 16,-90 11,-120C36,-94 46,-64 38,-34C44,-38 48,-44 50,-52C58,-20 48,34 2,34Z',
  core: 'M1,30C-18,30 -26,12 -21,-6C-17,-20 -8,-26 -4,-42C10,-34 26,-16 24,6C22,22 14,30 1,30Z',
};
export const flame = (o = {}) => `<g class="flame">${P(flamePaths.outer, I.ember, ' class="f1"')}${P(flamePaths.mid, I.yellow, ' class="f2"')}${P(flamePaths.core, I.cream, ' class="f3"')}</g>`;

const stick = (len, from = 34) => `M-12,${from}L12,${from}L12.5,${len}L-12,${len - 3}Z`;
// origin: centre of the head; the stick hangs down. state: fresh | lit | dud | burnt
export function match(len = 330, state = 'fresh') {
  const grain = [[-5, 70, -6, 150], [2, 110, 1, 175], [-6, 190, -5, len - 60], [1, 230, 2, len - 30]].filter(g => g[3] > g[1] + 20 && g[3] < len).map(g => cut(...g, 1.7)).join('');
  const shade = `M4,34L12,34L12.5,${len}L4,${len - 1}Z`;
  if (state === 'burnt') {
    // Charred, bowed over to one side, the unburnt end still pale.
    const b = `M-12,${len}L12.5,${len - 2}C13,${len * .72} 10,${len * .5} 20,${len * .32}C28,${len * .16} 44,40 62,26C72,18 74,2 62,-7C50,-16 32,-8 28,6C20,34 2,60 -5,${len * .3}C-14,${len * .5} -12,${len * .75} -12,${len}Z`;
    const pale = `M-12,${len}L12.5,${len - 2}L12,${len * .7}C6,${len * .68} 4,${len * .74} -2,${len * .7}C-6,${len * .66} -9,${len * .72} -12.4,${len * .69}Z`;
    return plates(P(b, '#5d493d') + P(pale, I.cream) + P(`M4,${len * .73}L12,${len * .7}L12.5,${len - 2}L4,${len}Z`, I.kraft),
      S(b, 5) + P([cut(-6, len * .62, 8, len * .59, 2.4), cut(-6, len * .52, 9, len * .5, 2.6), cut(-3, len * .42, 13, len * .4, 2.6), cut(2, len * .31, 18, len * .3, 2.6), cut(10, len * .21, 25, len * .22, 2.6), cut(22, 44, 38, 54, 2.6)].join(''), I.soot)
      + P([cut(38, 0, 56, 0, 3.4, -4), cut(-6, len * .57, -7, len * .47, 1.8), cut(1, len * .36, 8, len * .26, 1.8, -2)].join(''), '#c2a68c'));
  }
  const lit = state === 'lit';
  const headFill = lit ? I.ember : state === 'dud' ? '#7a2417' : I.red;
  return plates(
    P(stick(len), I.cream) + P(shade, I.kraft) + (lit ? P(`M-12,34L12,34L12,72C4,64 -4,84 -12,70Z`, '#6b4327') : '') + P(HEAD, headFill),
    S(stick(len), 5) + P(grain, I.soot) + S(HEAD, 5)
    + P([cut(15, -14, 13, 20, 3, 3), cut(8, -6, 8, 24, 1.8, 2)].join(''), I.soot)
    + P(cut(-13, -12, -9, 12, 3.2, 3), lit ? I.cream : state === 'dud' ? '#b98a72' : I.cream)
    + (state === 'dud' ? P([cut(-14, 14, 4, 22, 2.4, -3), cut(-4, -20, 12, -12, 2.2, 2)].join(''), I.soot) : ''));
}
export const smoke = `<path class="smoke" d="M62,-22C40,-52 92,-74 66,-106C44,-134 84,-150 74,-186" fill="none" stroke="${I.cream}" stroke-width="5" stroke-linecap="round"/><path class="smoke" d="M74,-34C62,-56 104,-80 90,-108" fill="none" stroke="${I.cream}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
