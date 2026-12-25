/* stage.js: the one canvas that shows the room.
 * A plate is a picture of the room plus whatever lies on it. Lighting is mixed in linear light, because lights add up.
 *   plate = { base, lamp, screen, shelf, video,   textures (all but base optional)
 *             k: { lamp, core, spill, shelf, edge, video, warm }, view, alpha, light, still: matrix, film: matrix, lift, on: [meshes] }
 *   mesh  = { pos, uv, idx, tex, mode: 'glow' | 'ink', alpha } in picture coordinates */
import { size } from './view.js';
import { IDENT } from './lib.js';

const VERT = `#version 300 es
in vec2 p; in vec2 t; uniform vec4 view; uniform vec2 win; out vec2 uv; out vec2 px;
void main(){ px = view.xy + p * view.zw; uv = t; gl_Position = vec4(px / win * vec2(2,-2) + vec2(-1,1), 0, 1); }`;
const FADE = `
uniform vec4 edge; uniform float light, alpha; uniform vec2 win;
float fade(vec2 px, vec2 at){ float l = edge.x > 0. ? smoothstep(edge.x, edge.x + edge.y, px.x) : 1.; return l * smoothstep(edge.w, edge.z, px.y); }
float dither(vec2 s){ return fract(52.9829189 * fract(dot(s, vec2(.06711056, .00583715)))) - .5; }`;
const ROOM = `#version 300 es
precision highp float; in vec2 uv; in vec2 px; out vec4 o; ${FADE}
uniform sampler2D base, lampT, screenT, shelfT, film, mask; uniform float kLamp, kCore, kSpill, kShelf, run, kFilm, liftA, liftB, gain; uniform vec3 warm; uniform vec4 glass; uniform mat3 mS, mF; uniform float dim, stick;
vec3 L(sampler2D t, vec2 u){ vec3 c = texture(t, u, -.6).rgb; return c * c; }
void main(){
  vec3 sh = mS * vec3(uv, 1); vec2 s = sh.xy / sh.z; vec3 c = L(base, s);
  if (kLamp > 0.) c = max(vec3(0), c + (L(lampT, s) - c) * kLamp * warm);
  if (kCore + kSpill > 0.) { vec2 g = smoothstep(glass.xy - .002, glass.xy + .002, s) * smoothstep(glass.zw + .002, glass.zw - .002, s); c = mix(c, L(screenT, s), mix(kSpill, kCore, g.x * g.y)); }
  if (kShelf > 0.) c = mix(c, L(shelfT, s), kShelf * smoothstep(run, run - .38, s.x));
  if (kFilm > 0.) c = mix(c, L(film, (mF * vec3(uv, 1)).xy), kFilm);
  float any = max(liftA, liftB);
  if (any > 0.) { vec2 m = texture(mask, stick > 0. ? s : uv).rg; float h = m.r * liftA + m.g * liftB, l; vec3 n = textureLod(base, s, 5.).rgb; l = dot(n * n, vec3(.3, .6, .1));   // how dark the neighbourhood is, so ink on paper stays ink
    
    c *= mix(1. - dim * any, 1., clamp(h, 0., 1.)); float up = 1. + h * gain * (.5 + 8. * exp(-l * 30.)); c = 1. - pow(max(1. - c, 0.), vec3(up)); }
  c *= light * fade(px, uv); o = vec4(sqrt(c) + dither(gl_FragCoord.xy) / 255., 1) * alpha;
}`;
const LAY = `#version 300 es
precision highp float; in vec2 uv; in vec2 px; out vec4 o; ${FADE}
uniform sampler2D tex; uniform bool ink; uniform vec4 shape; uniform float grade;   // shape: corner radius, height, soft rim (all in widths), soft foot
void main(){ vec4 c = texture(tex, uv, -.5); float f = fade(px, uv); if (ink) o = vec4(mix(vec3(1), c.rgb, alpha), 1); else { if (shape.z > 0.) { vec2 d = abs((uv - .5) * vec2(1, shape.y)) - vec2(.5, .5 * shape.y) + shape.x; f *= smoothstep(0., -shape.z, length(max(d, 0.)) + min(max(d.x, d.y), 0.) - shape.x); } if (shape.w > 0.) f *= smoothstep(1., 1. - shape.w, uv.y);
  c.r += max(0., c.g - max(c.r, c.b)) * grade; o = c * alpha * light * f; } }`;

const SNAP = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D tex; uniform float alpha; void main(){ o = vec4(texture(tex, vec2(uv.x, 1. - uv.y)).rgb, 1) * alpha; }`;

export function createStage(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const make = (fs) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 't'); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const room = make(ROOM), lay = make(LAY), snapped = make(SNAP), aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const buf = [gl.createBuffer(), gl.createBuffer(), gl.createBuffer()]; gl.enable(gl.BLEND); gl.clearColor(0, 0, 0, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const texture = (src, mips = true) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (mips && aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    const T = { t, set(s) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); if (mips) gl.generateMipmap(gl.TEXTURE_2D); return T; }, free() { gl.deleteTexture(t); } };
    if (src) T.set(src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return T;
  };
  const none = texture(null, false), QUAD = { pos: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), uv: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), idx: new Uint16Array([0, 1, 2, 0, 2, 3]) };
  const m3 = m => [m[0], m[3], m[6] || 0, m[1], m[4], m[7] || 0, m[2], m[5], m[8] ?? 1];
  const load = async url => { const i = new Image(); i.src = url; await i.decode(); const b = self.createImageBitmap ? await createImageBitmap(i) : i, t = texture(b); b.close?.(); return t; };
  const put = m => { gl.bindBuffer(gl.ARRAY_BUFFER, buf[0]); gl.bufferData(gl.ARRAY_BUFFER, m.pos, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf[1]); gl.bufferData(gl.ARRAY_BUFFER, m.uv, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf[2]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.DYNAMIC_DRAW); };
  const common = (u, P) => { const v = P.view, D = canvas.width / size.W, end = size.tall ? Math.min(size.P, v.y + v.end * v.S / size.ratio) : size.P + 6 - (v.foot || 0); gl.uniform2f(u.win, size.W, size.H); gl.uniform4f(u.view, v.x, v.y, v.S, v.S / size.ratio); gl.uniform4f(u.edge, v.left, Math.min(v.S * .16, 300), end - (size.tall ? size.P * .15 : v.foot ? 46 : 74), end); gl.uniform1f(u.light, P.light ?? 1); gl.uniform1f(u.alpha, P.alpha ?? 1); return D; };
  const shot = texture(null, false);
  let fine = 1;
  return {
    /* how finely the canvas is drawn: 1 is every pixel, less only while the camera moves on a machine that cannot keep up */
    get fine() { return fine; }, set fine(v) { if (v === fine) return; fine = v; this.resize(); },
    /* the picture on screen right now, kept for a crossfade: call snap() straight after draw() */
    snap() { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shot.t); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, canvas.width, canvas.height, 0); },
    over(alpha, z = 1) { const u = snapped.u, w = size.W * z, h = size.H * z; gl.useProgram(snapped.p); gl.uniform2f(u.win, size.W, size.H); gl.uniform4f(u.view, (size.W - w) / 2, (size.H - h) / 2, w, h); gl.uniform1f(u.alpha, alpha); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shot.t); gl.uniform1i(u.tex, 0); put(QUAD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); },
    gl, texture, load, none,
    resize() { const D = Math.min(devicePixelRatio || 1, 2, 2560 / size.W) * fine, w = Math.round(size.W * D), h = Math.round(size.H * D); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } },
    draw(plates) {
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT);
      for (const P of plates) {
        if ((P.alpha ?? 1) <= 0 || !P.base) continue; const k = P.k || {}, u = room.u; gl.useProgram(room.p); common(u, P); put(QUAD);
        [[u.base, P.base], [u.lampT, P.lamp], [u.screenT, P.screen], [u.shelfT, P.shelf], [u.film, P.video], [u.mask, P.mask]].forEach(([l, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, (t || none).t); gl.uniform1i(l, i); });
        gl.uniform1f(u.kLamp, P.lamp ? k.lamp || 0 : 0); gl.uniform1f(u.kCore, P.screen ? k.core || 0 : 0); gl.uniform1f(u.kSpill, P.screen ? k.spill || 0 : 0); gl.uniform1f(u.kShelf, P.shelf ? k.shelf || 0 : 0); gl.uniform1f(u.run, k.edge ?? 2); gl.uniform1f(u.kFilm, P.video ? k.video || 0 : 0);
        gl.uniform3fv(u.warm, k.warm || [1, 1, 1]); gl.uniform4fv(u.glass, P.glass || [0, 0, 0, 0]); gl.uniform1f(u.liftA, P.mask ? P.lift?.a || 0 : 0); gl.uniform1f(u.liftB, P.mask ? P.lift?.b || 0 : 0); gl.uniform1f(u.gain, P.lift?.gain ?? 1); gl.uniform1f(u.dim, P.lift?.dim ?? .5); gl.uniform1f(u.stick, P.lift?.stick ? 1 : 0);
        gl.uniformMatrix3fv(u.mS, false, m3(P.still || IDENT)); gl.uniformMatrix3fv(u.mF, false, m3(P.film || IDENT));
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
        gl.activeTexture(gl.TEXTURE0);
        for (const m of P.on || []) { if (!m || !(m.alpha > 0)) continue; gl.useProgram(lay.p); common(lay.u, P); gl.uniform1f(lay.u.alpha, m.alpha * (P.alpha ?? 1)); gl.uniform1i(lay.u.ink, m.mode === 'ink' ? 1 : 0); gl.uniform4fv(lay.u.shape, m.shape || [0, 0, 0, 0]); gl.uniform1f(lay.u.grade, m.grade || 0); gl.bindTexture(gl.TEXTURE_2D, m.tex.t); gl.uniform1i(lay.u.tex, 0); put(m);
          m.mode === 'ink' ? gl.blendFunc(gl.DST_COLOR, gl.ZERO) : gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawElements(gl.TRIANGLES, m.idx.length, gl.UNSIGNED_SHORT, 0); }
      }
    }
  };
}

/* a sheet of rows x cols points; at(u,v) gives the picture position of each */
export function sheet(rows, cols) {
  const pos = new Float32Array(rows * cols * 2), uv = new Float32Array(rows * cols * 2), idx = new Uint16Array((rows - 1) * (cols - 1) * 6); let n = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c; uv[i * 2] = c / (cols - 1); uv[i * 2 + 1] = r / (rows - 1); if (r < rows - 1 && c < cols - 1) { idx.set([i, i + 1, i + cols, i + 1, i + cols + 1, i + cols], n); n += 6; } }
  return { pos, uv, idx, rows, cols, shape(at) { for (let i = 0; i < rows * cols; i++) { const p = at(uv[i * 2], uv[i * 2 + 1], i); pos[i * 2] = p[0]; pos[i * 2 + 1] = p[1]; } } };
}
