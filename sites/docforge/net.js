/* Draws MVSS-Net Lite as light. Every sheet is one channel of a real activation,
   read from img/atlas.webp. Plain WebGL2, no library. Nothing is drawn unless asked. */
(function () {
  'use strict';
  // name: [flow position, rail, sheet size, stack length, colour]
  var PIC = [1.0, .36, .86], NOI = [.24, .46, 1.0], JOIN = [.74, .62, 1.0], UP = [.74, .62, 1.0], PAPER = [.86, .80, 1.0];
  var PLACE = {
    doc: [0, 0, 96, 0, PAPER], pic: [74, 58, 92, 0, PIC], noi: [74, -58, 92, 0, NOI],
    e1: [128, 54, 80, 24, PIC], n1: [128, -54, 80, 24, NOI], f1: [184, 0, 80, 24, JOIN],
    e2: [232, 45, 56, 34, PIC], n2: [232, -45, 56, 34, NOI], f2: [288, 0, 56, 34, JOIN],
    e3: [344, 34, 38, 48, PIC], n3: [344, -34, 38, 48, NOI], f3: [410, 0, 38, 48, JOIN],
    e4: [476, 25, 27, 66, PIC], n4: [476, -25, 27, 66, NOI], f4: [560, 0, 27, 66, JOIN],
    d3: [652, 0, 38, 48, UP], d2: [724, 0, 56, 34, UP], d1: [784, 0, 80, 24, UP],
    seg: [862, 54, 92, 0, PAPER], edge: [862, -54, 92, 0, PAPER]
  };
  var ORDER = Object.keys(PLACE), ID = {}; ORDER.forEach(function (k, i) { ID[k] = i; });
  var LINKS = [['doc', 'pic'], ['doc', 'noi'], ['pic', 'e1'], ['noi', 'n1'], ['e1', 'e2'], ['n1', 'n2'], ['e2', 'e3'], ['n2', 'n3'], ['e3', 'e4'], ['n3', 'n4'],
    ['e1', 'f1'], ['n1', 'f1'], ['e2', 'f2'], ['n2', 'f2'], ['e3', 'f3'], ['n3', 'f3'], ['e4', 'f4'], ['n4', 'f4'],
    ['f4', 'd3'], ['d3', 'd2'], ['d2', 'd1'], ['d1', 'seg'], ['d1', 'edge'], ['f1', 'd1', 1], ['f2', 'd2', 1], ['f3', 'd3', 1]];

  var VS = '#version 300 es\nprecision highp float;' +
    'layout(location=0) in vec2 q; layout(location=1) in vec4 a; layout(location=2) in vec4 b;' + // a: stack,index,count,attention  b: u,v,size px,texture
    'uniform mat4 P; uniform vec4 A[20]; uniform vec4 B[20]; uniform vec4 C[20]; uniform vec3 F,R,U,S; uniform vec3 pull; uniform float attn,thin;' +
    'out vec2 uv; out vec2 q2; flat out vec4 o; flat out vec3 col; flat out vec3 k; flat out float gain;' +
    'void main(){ int s=int(a.x); vec4 A0=A[s], B0=B[s]; float i=a.y, n=max(a.z-1.,1.);' +
    ' float hit=(pull.x==a.x && pull.y==i)?pull.z:0.;' +
    ' gain=C[s].w; float size=A0.z*(1.+hit*.35);' +
    ' vec3 p=F*(A0.x+A0.w*i/n*B0.y)+R*A0.y; p+=U*hit*A0.z*1.32;' +
    ' p+=S*(q.x-.5)*size+U*(q.y-.5)*size;' +
    ' float front=(i==0.)?1.:0., w=mix(1.,a.w,attn);' +
    ' k=vec3(max(front*B0.z,hit), B0.w*w/n*thin, B0.x); if(a.z==1.) k=vec3(1.,0.,B0.x);' +
    ' q2=q; uv=vec2(q.x,1.-q.y); o=b; col=C[s].xyz; if(hit>0.) col=mix(col,vec3(.95,.9,1.),.5);' +
    ' gl_Position=P*vec4(p,1.); if(B0.x<.004 || (thin>1.5 && a.z>1. && mod(i,thin)>.5 && hit<=0. )) gl_Position=vec4(2.,2.,2.,1.); }';
  var FS = '#version 300 es\nprecision highp float; in vec2 uv; in vec2 q2; flat in vec4 o; flat in vec3 col; flat in vec3 k; flat in float gain; uniform sampler2D atlas,plates; out vec4 c;' +
    'void main(){ float v; if(o.w<.5){ vec2 t=(o.xy+clamp(uv,.002,.998)*o.z)/vec2(2048.,1024.); v=textureLod(atlas,t,0.).r; } else v=texture(plates,(o.xy+clamp(uv,.003,.997)*o.z)/1024.).r;' +
    ' vec2 e=min(q2,1.-q2)/max(fwidth(q2),1e-5); float line=1.-smoothstep(.6,1.6,min(e.x,e.y));' +
    ' float m=k.x*(v*.95+.03+line*.55)+k.y*(v*gain*2.5+.16+line*1.6);' +
    ' vec3 hot=mix(col,vec3(1.),smoothstep(.7,1.,v)*.4*step(.4,k.x));' +
    ' float cover=clamp(k.x*.62+k.y*1.3,0.,.9); c=vec4(hot*m,cover)*k.z; }';
  var VL = '#version 300 es\nin vec4 p; out vec2 d; void main(){ d=p.zw; gl_Position=vec4(p.xy,0.,1.); }';
  var FL = '#version 300 es\nprecision highp float; in vec2 d; uniform vec3 col; out vec4 c; void main(){ float a=1.-abs(d.x); c=vec4(col*d.y*a*a,1.); }';
  var VQ = '#version 300 es\nin vec2 q; out vec2 uv; void main(){ uv=q; gl_Position=vec4(q*2.-1.,0.,1.); }';
  var FB = '#version 300 es\nprecision highp float; in vec2 uv; uniform sampler2D t; uniform vec2 d; out vec4 c; void main(){ vec3 s=texture(t,uv).rgb*.227; s+=(texture(t,uv+d*1.385).rgb+texture(t,uv-d*1.385).rgb)*.316; s+=(texture(t,uv+d*3.231).rgb+texture(t,uv-d*3.231).rgb)*.0703; c=vec4(s,1.); }';
  var FC = '#version 300 es\nprecision highp float; in vec2 uv; uniform sampler2D a,b,g; uniform vec3 bg; uniform float haze; out vec4 c;' +
    'float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }' +
    'void main(){ vec3 s=texture(a,uv).rgb+(texture(b,uv).rgb*.40+texture(g,uv).rgb*.5)*haze; s=1.-exp(-s*1.6); vec3 r=bg+(1.-bg)*s; r+=(h(gl_FragCoord.xy)-.5)/255.; c=vec4(r,1.); }';

  function mul(a, b) { var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

  function Net(canvas, meta, atlas, plates, opt) {
    var gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep });
    if (!gl) return null;
    var me = this, tall = false, W = 0, H = 0, dpr = 1, dead = false;
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); dead = true; if (opt.lost) opt.lost(); });
    function prog(v, f) {
      var p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
      gl.linkProgram(p); var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return { p: p, u: u };
    }
    var ps = prog(VS, FS), pl = prog(VL, FL), pb = prog(VQ, FB), pc = prog(VQ, FC);
    function tex(img, filter) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
    var tA = tex(atlas, gl.NEAREST), tP = tex(plates, gl.LINEAR);
    // one instance per sheet
    var inst = [];
    [['doc', 0, 0], ['pic', 0, 0], ['noi', 512, 0], ['seg', 0, 512], ['edge', 512, 512]].forEach(function (p) { inst.push(ID[p[0]], 0, 1, 1, p[1], p[2], 512, 1); });
    var gain = {}; meta.stacks.forEach(function (s) { gain[s.k] = .22 / s.m; var per = 2048 / s.s, at = meta.attention[s.k], mean = at ? at.reduce(function (a, b) { return a + b; }, 0) / at.length : 1; for (var c = 0; c < s.n; c++) { var i = s.i + c; inst.push(ID[s.k], c, s.n, at ? at[c] / mean : 1, (i % per) * s.s, s.y + Math.floor(i / per) * s.s, s.s, 0); } });
    // farthest first, so nearer sheets cover the ones behind them
    var rows = []; for (var r = 0; r < inst.length; r += 8) rows.push(inst.slice(r, r + 8));
    rows.sort(function (a, b) { var A = PLACE[ORDER[a[0]]], B = PLACE[ORDER[b[0]]]; return (B[0] + B[3] * b[1] / b[2]) - (A[0] + A[3] * a[1] / a[2]); }); inst = [].concat.apply([], rows);
    var count = inst.length / 8, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    var bq = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bq); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    var bi = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bi); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inst), gl.STATIC_DRAW);
    [1, 2].forEach(function (l) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 1) * 16); gl.vertexAttribDivisor(l, 1); });
    var vq = gl.createVertexArray(); gl.bindVertexArray(vq); gl.bindBuffer(gl.ARRAY_BUFFER, bq); [pb, pc].forEach(function (p) { var l = gl.getAttribLocation(p.p, 'q'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); });
    var vl = gl.createVertexArray(), bl = gl.createBuffer(); gl.bindVertexArray(vl); gl.bindBuffer(gl.ARRAY_BUFFER, bl); var ll = gl.getAttribLocation(pl.p, 'p'); gl.enableVertexAttribArray(ll); gl.vertexAttribPointer(ll, 4, gl.FLOAT, false, 0, 0);
    var fb = [], soft = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); // hundreds of faint sheets need more than 8 bits
    this.soft = soft;
    function target(w, h) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, soft ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, soft ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t: t, f: f, w: w, h: h }; }

    // what the page animates
    var S = this.state = { yaw: 40, pitch: 12, dist: 420, x: 0, rail: 0, ox: .2, oy: 0, split: 0, attn: 0, pulse: 0, pull: 0, thin: 1, link: 1, dim: 0, haze: 1 };
    var show = this.show = {}, open = this.open = {}, glow = this.glow = {}; ORDER.forEach(function (k) { show[k] = 0; open[k] = 1; glow[k] = 1; }); show.doc = 1;
    this.pulled = null; this.names = ORDER; this.place = PLACE; this.links = LINKS;
    var F, R, U, Z, M;
    function axes() { if (tall) { F = [0, -1, 0]; R = [1, 0, 0]; Z = [1, 0, 0]; U = [0, 0, -1]; } else { F = [1, 0, 0]; R = [0, 1, 0]; Z = [0, 0, 1]; U = [0, 1, 0]; } }
    this.resize = function (w, h, isTall, ratio) {
      tall = isTall; axes(); dpr = ratio; var a = Math.round(w * dpr), b = Math.round(h * dpr); if (a === W && b === H) return; W = canvas.width = a; H = canvas.height = b;
      fb.forEach(function (f) { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); });
      var q = [Math.max(2, W >> 2), Math.max(2, H >> 2)], e = [Math.max(2, W >> 4), Math.max(2, H >> 4)]; fb = [target(W, H), target(q[0], q[1]), target(q[0], q[1]), target(e[0], e[1]), target(e[0], e[1])];
    };
    function camera() {
      var y = S.yaw * Math.PI / 180, p = S.pitch * Math.PI / 180, t = [0, 1, 2].map(function (i) { return F[i] * S.x + R[i] * S.rail; }), d;
      // yaw 0 looks straight along the flow in wide view; in tall view it turns around the upright flow
      if (tall) d = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)]; else d = [-Math.cos(y) * Math.cos(p), Math.sin(p), Math.sin(y) * Math.cos(p)];
      var eye = [t[0] + d[0] * S.dist, t[1] + d[1] * S.dist, t[2] + d[2] * S.dist], z = norm(sub(eye, t)), x = norm(cross([0, 1, 0], z)), u = cross(z, x);
      var V = new Float32Array([x[0], u[0], z[0], 0, x[1], u[1], z[1], 0, x[2], u[2], z[2], 0, -dot(x, eye), -dot(u, eye), -dot(z, eye), 1]);
      var f = 1 / Math.tan(15 * Math.PI / 180), n = 4, r = 9000, as = W / H;
      M = mul(new Float32Array([f / as, 0, 0, 0, 0, f, 0, 0, -S.ox, -S.oy, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]), V);
    }
    function pt(v) { var w = M[3] * v[0] + M[7] * v[1] + M[11] * v[2] + M[15]; return [(M[0] * v[0] + M[4] * v[1] + M[8] * v[2] + M[12]) / w, (M[1] * v[0] + M[5] * v[1] + M[9] * v[2] + M[13]) / w, w]; }
    function at(k, along, side, up) { var p = PLACE[k], g = k === 'pic' || k === 'noi' ? S.split : 1, x = p[0] * g + p[3] * (along || 0) * open[k], r = p[1] * g; return [0, 1, 2].map(function (i) { return F[i] * x + R[i] * r + Z[i] * (side || 0) * p[2] + U[i] * (up || 0) * p[2]; }); }
    // screen position (CSS px) of a point on a stack
    this.where = function (k, along, side, up) { camera(); var p = pt(at(k, along, side, up)); return [(p[0] * .5 + .5) * W / dpr, (.5 - p[1] * .5) * H / dpr, p[2]]; };
    // Distance and screen offset that make the named stacks fill a rectangle (CSS px) seen from a given angle.
    this.fit = function (names, angle, box, out) {
      var keep = Object.assign({}, S), pts = [], w = W / dpr, h = H / dpr, lo = 60, hi = 7000, b;
      names.forEach(function (k) { var p = PLACE[k], sz = [[.5, 0]]; if (out) sz.push([.68, 1.32]);
        sz.forEach(function (q) { [0, 1].forEach(function (a) { [-1, 1].forEach(function (i) { [-1, 1].forEach(function (j) { pts.push([0, 1, 2].map(function (n) { return F[n] * (p[0] + p[3] * a) + R[n] * p[1] + Z[n] * i * q[0] * p[2] + U[n] * (j * q[0] + q[1]) * p[2]; })); }); }); }); }); });
      Object.assign(S, angle, { ox: 0, oy: 0 });
      function see(d) { S.dist = d; camera(); b = [9, 9, -9, -9]; return pts.every(function (v) { var q = pt(v); if (q[2] < 12) return false; b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])]; return true; }) && (b[2] - b[0]) * w / 2 <= box.r - box.l && (b[3] - b[1]) * h / 2 <= box.b - box.t; }
      for (var n = 0; n < 26; n++) { var m = (lo + hi) / 2; if (see(m)) hi = m; else lo = m; }
      see(hi); var o = Object.assign({}, angle, { dist: hi, ox: (box.l + box.r) / w - 1 - (b[0] + b[2]) / 2, oy: 1 - (box.t + box.b) / h - (b[1] + b[3]) / 2 });
      Object.assign(S, keep); return o;
    };
    function strip(out, pts, px, a0, a1) {
      var s = pts.map(pt), i, L = s.length; if (s.some(function (p) { return p[2] < 4; })) return;
      for (i = 0; i < L; i++) { var a = s[Math.max(0, i - 1)], b = s[Math.min(L - 1, i + 1)], dx = (b[0] - a[0]) * W, dy = (b[1] - a[1]) * H, l = Math.hypot(dx, dy) || 1, nx = -dy / l * px / W, ny = dx / l * px / H, t = i / (L - 1), br = a0 + (a1 - a0) * (a0 ? t : t * t * t);
        if (typeof S.pulse === 'number' && S.pulse > 0) { var d = ((t - S.pulse * 1.4 + .2)); br += Math.exp(-d * d * 60) * 1.6 * a1; }
        s[i].o = [s[i][0] + nx, s[i][1] + ny, 1, br, s[i][0] - nx, s[i][1] - ny, -1, br]; }
      for (i = 0; i < L - 1; i++) { var A = s[i].o, B = s[i + 1].o; out.push(A[0], A[1], A[2], A[3], A[4], A[5], A[6], A[7], B[0], B[1], B[2], B[3], B[0], B[1], B[2], B[3], A[4], A[5], A[6], A[7], B[4], B[5], B[6], B[7]); }
    }
    function lerp(a, b, t) { return a.map(function (v, i) { return v + (b[i] - v) * t; }); }
    var uA = new Float32Array(80), uB = new Float32Array(80), uC = new Float32Array(80);
    this.draw = function () {
      if (dead || !W) return; camera();
      ORDER.forEach(function (k, i) { var p = PLACE[k], g = k === 'pic' || k === 'noi' ? S.split : 1; uA.set([p[0] * g, p[1] * g, p[2], p[3]], i * 4); uB.set([show[k] * (1 - S.dim * (me.pulled && me.pulled[0] === k ? 0 : p[3] && !(me.pulled && p[0] < PLACE[me.pulled[0]][0] - 60) ? .9 : 1)), open[k], .75 * glow[k], 1.5 * glow[k]], i * 4); uC.set(p[4], i * 4); uC[i * 4 + 3] = gain[k] || 1; });
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb[0].f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(pl.p); gl.bindVertexArray(vl); gl.bindBuffer(gl.ARRAY_BUFFER, bl);
      var groups = {}; LINKS.forEach(function (l) { var a = l[0], b = l[1], v = (l[2] ? show[b] : Math.min(show[a], show[b])) * S.link * (1 - S.dim); if (v < .01) return; var A = at(a, 1), B = at(b, 0), pts = [], i, n = 28, loose = l[2] && show[a] < .5, grow = loose ? 1 : v, c = PLACE[a === 'doc' ? b : a][4], q = groups[c] || (groups[c] = []);
        for (i = 0; i <= n; i++) { var t = i / n * grow, e = t * t * (3 - 2 * t), P = lerp(A, B, t); if (l[2]) { var h = Math.sin(t * Math.PI) * (PLACE[a][2] * .75 + 34); P = P.map(function (w, j) { return w + Z[j] * h * (tall ? 1 : 1) - U[j] * h * (tall ? 0 : .35); }); } else { var ra = PLACE[a][1] * (a === 'pic' || a === 'noi' ? S.split : 1), rb = PLACE[b][1] * (b === 'pic' || b === 'noi' ? S.split : 1), want = ra + (rb - ra) * e, have = ra + (rb - ra) * t; P = P.map(function (w, j) { return w + R[j] * (want - have); }); } pts.push(P); }
        strip(q, pts, (l[2] ? 3.2 : 4) * dpr, loose ? 0 : .34 * v, .62 * v * (loose ? v : 1)); });
      Object.keys(groups).forEach(function (c) { gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(groups[c]), gl.DYNAMIC_DRAW); gl.uniform3fv(pl.u.col, c.split(',').map(Number)); gl.drawArrays(gl.TRIANGLES, 0, groups[c].length / 4); });
      gl.useProgram(ps.p); gl.bindVertexArray(vao); gl.uniformMatrix4fv(ps.u.P, false, M); gl.uniform4fv(ps.u.A, uA); gl.uniform4fv(ps.u.B, uB); gl.uniform4fv(ps.u.C, uC); gl.uniform3fv(ps.u.F, F); gl.uniform3fv(ps.u.R, R); gl.uniform3fv(ps.u.U, U); gl.uniform3fv(ps.u.S, Z);
      gl.uniform3f(ps.u.pull, me.pulled ? ID[me.pulled[0]] : -1, me.pulled ? me.pulled[1] : -1, S.pull); gl.uniform1f(ps.u.attn, S.attn); gl.uniform1f(ps.u.thin, S.thin);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tA); gl.uniform1i(ps.u.atlas, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tP); gl.uniform1i(ps.u.plates, 1);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count); gl.disable(gl.BLEND);
      gl.useProgram(pb.p); gl.bindVertexArray(vq); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(pb.u.t, 0);
      [[0, 1, 1, 0], [1, 2, 0, 1], [2, 3, 1, 0], [3, 4, 0, 1], [4, 3, 1, 0], [3, 4, 0, 1]].forEach(function (s) { var a = fb[s[0]], b = fb[s[1]]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform2f(pb.u.d, s[2] / b.w, s[3] / b.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(pc.p); [fb[0], fb[2], fb[4]].forEach(function (f, i) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, f.t); }); gl.uniform1i(pc.u.a, 0); gl.uniform1i(pc.u.b, 1); gl.uniform1i(pc.u.g, 2); gl.uniform3f(pc.u.bg, .070, .031, .165); gl.uniform1f(pc.u.haze, S.haze); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
  }
  window.DocNet = Net;
})();
