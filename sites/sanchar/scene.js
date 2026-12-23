// The road: one three.js scene that the whole first section travels through.
// Distances are metres. Traffic runs towards +z. The network is at -z, the detector at +z.
(function () {
  'use strict';
  var T = window.THREE;
  var BLUE = '#0a4da3', NIGHT = '#072a5e', RED = '#d5162b', WHITE = '#f3f7fb', AMBER = '#ffb400';
  var ROAD = 4.6, GANTRY = { diode: -100, known: -72, odd: -44 }, SIGN = { x: 6.7, y: 4.2, z: -1, r: 2.3 };

  function has(canvas) {
    try { return canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); } catch (e) { return null; }
  }

  /* ---------- drawing the sign faces ---------- */
  function face(w, h, draw, scale) {
    var c = document.createElement('canvas'), k = scale || 128;
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    var g = c.getContext('2d'); g.scale(k, k); draw(g, w, h);
    var t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter;
    return t;
  }
  function round(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  function text(g, s, x, y, size, font, color, align) {
    g.fillStyle = color; g.textAlign = align || 'center'; g.textBaseline = 'alphabetic';
    // Draw at a large size and scale down: canvas text below a few px is unreliable.
    g.save(); g.translate(x, y); g.scale(size / 100, size / 100);
    g.font = font; g.fillText(s, 0, 0); g.restore();
  }
  var OV = '800 100px Overpass', DV = '700 100px "Hind Deva"';
  // A block arrow with a notched tail, the same shape as the logo's bar. Points along +y.
  function arrowPts(w, l) {
    var a = w / 2, b = w * 0.27, n = l * 0.13, head = l * 0.44;
    return [[0, l / 2], [a, l / 2 - head], [b, l / 2 - head], [b, -l / 2], [0, -l / 2 + n], [-b, -l / 2], [-b, l / 2 - head], [-a, l / 2 - head]];
  }
  function drawArrow(g, x, y, w, l, turn, color) {
    g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = color; g.beginPath();
    arrowPts(w, l).forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], -p[1]); });
    g.closePath(); g.fill(); g.restore();
  }

  /* ---------- materials ---------- */
  // Retroreflective sheeting: honeycomb cells that throw your own light back at you.
  // uBeam is the headlight, in device pixels. It follows the pointer.
  var shared = { uBeam: { value: new T.Vector2(0, 0) }, uRes: { value: new T.Vector2(1, 1) }, uPower: { value: 0 }, uSun: { value: new T.Vector3(-0.42, 0.62, 0.66).normalize() } };
  function sheeting(tex, w, h, round) {
    return new T.ShaderMaterial({
      fog: true, side: T.FrontSide,
      uniforms: {
        map: { value: tex }, uSize: { value: new T.Vector2(w, h) }, uCell: { value: 0.085 }, uRound: { value: round ? 1 : 0 },
        uBeam: shared.uBeam, uRes: shared.uRes, uPower: shared.uPower, uSun: shared.uSun,
        fogColor: { value: new T.Color() }, fogNear: { value: 1 }, fogFar: { value: 1000 }
      },
      vertexShader: [
        'varying vec2 vUv; varying vec3 vN;', '#include <fog_pars_vertex>',
        'void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal);',
        'vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;',
        '#include <fog_vertex>', '}'].join('\n'),
      fragmentShader: [
        'uniform sampler2D map; uniform vec2 uSize, uBeam, uRes; uniform float uCell, uPower, uRound; uniform vec3 uSun;',
        'varying vec2 vUv; varying vec3 vN;', '#include <fog_pars_fragment>',
        'float rnd(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }',
        // distance to the nearest hexagon edge (x) and the cell id (yz)
        'vec3 hex(vec2 p){ vec2 s = vec2(1.0, 1.7320508); vec4 c = floor(vec4(p, p - vec2(0.5, 0.8660254)) / s.xyxy) + 0.5;',
        ' vec4 h = vec4(p - c.xy * s, p - (c.zw + 0.5) * s); vec4 r = dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, c.xy) : vec4(h.zw, c.zw + 0.5);',
        ' vec2 q = abs(r.xy); return vec3(0.5 - max(q.x, dot(q, s * 0.5)), r.zw); }',
        'void main(){',
        ' vec4 t = texture2D(map, vUv); if (t.a < 0.5) discard;',
        ' vec2 m = vUv * uSize / uCell; vec3 h = hex(m); float px = max(fwidth(m.x), fwidth(m.y));',
        ' float seen = 1.0 - smoothstep(0.10, 0.34, px);',
        ' float wall = 1.0 - smoothstep(0.035, 0.035 + max(px, 0.02), h.x);',
        ' vec2 d = (gl_FragCoord.xy - uBeam) / uRes.y; float r2 = dot(d, d);',
        ' float beam = uPower * (exp(-r2 * 16.0) + 0.35 * exp(-r2 * 3.0));',
        ' float cell = rnd(h.yz); float tw = 0.5 + 0.5 * sin(cell * 40.0 + (uBeam.x + uBeam.y) * 0.012);',
        ' float sun = 0.90 + 0.10 * max(dot(normalize(vN), uSun), 0.0);',
        ' vec3 c = t.rgb * sun;',
        ' c *= 1.0 + seen * ((cell - 0.5) * 0.045 - wall * 0.10);',
        ' c = mix(c, min(t.rgb * 1.55 + 0.05, vec3(1.0)), clamp(beam * (0.62 + seen * 0.38 * (tw * 0.8 - 0.2)), 0.0, 1.0));',
        ' c -= wall * seen * 0.10 * beam * t.rgb;',
        ' gl_FragColor = vec4(c, 1.0);',
        '#include <fog_fragment>', '#include <colorspace_fragment>', '}'].join('\n')
    });
  }
  function lam(c, o) { var m = new T.MeshLambertMaterial(Object.assign({ color: c }, o || {})); return m; }

  function build(canvas, gl, opt) {
    var R = new T.WebGLRenderer({ canvas: canvas, context: gl, antialias: true });
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
    var S = new T.Scene(), SKY_LOW = new T.Color('#3f8fe0');
    S.background = SKY_LOW; S.fog = new T.Fog(SKY_LOW, 45, 330);
    var cam = new T.PerspectiveCamera(40, 1, 0.12, 700);
    var tmp = new T.Object3D(), v = new T.Vector3();

    // Light. Up-facing surfaces in full sun come out at their own colour.
    S.add(new T.AmbientLight('#c4dcff', 1.75));
    var sun = new T.DirectionalLight('#ffffff', 2.15); sun.castShadow = true;
    sun.shadow.mapSize.set(opt.small ? 1024 : 2048, opt.small ? 1024 : 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05;
    S.add(sun, sun.target);

    /* sky: a dome with a flat step of tone, deep above, lighter where the road ends */
    var sky = new T.Mesh(new T.CylinderGeometry(400, 400, 1100, 40, 1, true), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { a: { value: new T.Color('#0a4da3') }, b: { value: SKY_LOW } },
      vertexShader: 'varying float y; void main(){ y = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 a, b; varying float y; void main(){ float k = smoothstep(-6.0, 105.0, y); gl_FragColor = vec4(mix(b, a, k), 1.0);\n#include <colorspace_fragment>\n}'
    }));
    S.add(sky);

    /* ground */
    var ground = new T.Mesh(new T.PlaneGeometry(900, 900), lam('#0b56b4')); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; S.add(ground);
    function slab(x0, x1, z0, z1, y, mat) { var m = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), mat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; S.add(m); return m; }
    var Z0 = -165, Z1 = 62;
    slab(-10.4, 10.4, Z0, Z1, 0.02, lam('#0a479a'));
    slab(-ROAD, ROAD, Z0, Z1, 0.05, lam(NIGHT));
    var paint = lam('#dfe9f6');
    slab(-ROAD + 0.28, -ROAD + 0.46, Z0, Z1, 0.07, paint); slab(ROAD - 0.46, ROAD - 0.28, Z0, Z1, 0.07, paint);
    var dash = new T.InstancedMesh(new T.PlaneGeometry(0.17, 3), paint, 27); dash.receiveShadow = true;
    for (var i = 0; i < 27; i++) { tmp.position.set(0, 0.07, Z0 + 5 + i * 8); tmp.rotation.set(-Math.PI / 2, 0, 0); tmp.updateMatrix(); dash.setMatrixAt(i, tmp.matrix); } S.add(dash);
    tmp.rotation.set(0, 0, 0);

    /* striped kerb, as painted on Indian roads */
    var KN = Math.floor((Z1 - Z0) / 1.2), kerb = new T.InstancedMesh(new T.BoxGeometry(0.34, 0.26, 1.2), lam('#ffffff'), KN * 2);
    var kw = new T.Color('#eef4fb'), kd = new T.Color('#0b1f44');
    for (i = 0; i < KN * 2; i++) { var s = i % 2 ? 1 : -1, n = i >> 1; tmp.position.set(s * (ROAD + 0.19), 0.13, Z0 + n * 1.2 + 0.6); tmp.updateMatrix(); kerb.setMatrixAt(i, tmp.matrix); kerb.setColorAt(i, n % 2 ? kw : kd); }
    kerb.receiveShadow = true; kerb.castShadow = true; S.add(kerb);

    /* crash barrier: a real W profile, pressed steel */
    var steel = lam('#a9bfd8'), steelDark = lam('#7e97b5');
    var prof = [[0, -0.16], [0.045, -0.15], [0.085, -0.10], [0.085, -0.06], [0.02, -0.02], [0.02, 0.02], [0.085, 0.06], [0.085, 0.10], [0.045, 0.15], [0, 0.16]];
    function rail(x, side, z0, z1) {
      var sh = new T.Shape(); prof.forEach(function (p, k) { sh[k ? 'lineTo' : 'moveTo'](p[0] * side * 1.3, p[1] * 1.25); });
      for (var k = prof.length - 1; k >= 0; k--) sh.lineTo((prof[k][0] * 1.3 - 0.014) * side, prof[k][1] * 1.25);
      var m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false }), lam('#b8cbe0', { side: T.DoubleSide })); m.position.set(x, 0.72, z0); m.castShadow = true; m.receiveShadow = true; S.add(m);
      var c = Math.floor((z1 - z0) / 3.2) + 1, p = new T.InstancedMesh(new T.BoxGeometry(0.11, 0.92, 0.15), steelDark, c), rf = new T.InstancedMesh(new T.BoxGeometry(0.02, 0.10, 0.13), lam(RED), c);
      for (k = 0; k < c; k++) { tmp.position.set(x - side * 0.08, 0.46, z0 + 0.2 + k * 3.2); tmp.updateMatrix(); p.setMatrixAt(k, tmp.matrix); tmp.position.set(x + side * 0.135, 0.72, z0 + 0.2 + k * 3.2); tmp.updateMatrix(); rf.setMatrixAt(k, tmp.matrix); }
      p.castShadow = true; S.add(p, rf);
    }
    rail(-9.2, 1, -128, 24); rail(10.0, -1, -128, 24);

    /* lamp posts down the left */
    (function () {
      var zs = []; for (var z = -118; z < -58; z += 23) zs.push(z);
      var post = new T.InstancedMesh(new T.CylinderGeometry(0.075, 0.14, 9, 10), steel, zs.length), arm = new T.InstancedMesh(new T.CylinderGeometry(0.05, 0.06, 3, 8), steel, zs.length), head = new T.InstancedMesh(new T.BoxGeometry(1.15, 0.13, 0.36), lam('#dfe9f6'), zs.length);
      zs.forEach(function (z, k) {
        tmp.rotation.set(0, 0, 0); tmp.position.set(-10.1, 4.5, z); tmp.updateMatrix(); post.setMatrixAt(k, tmp.matrix);
        tmp.position.set(-8.72, 9.28, z); tmp.rotation.set(0, 0, -Math.PI / 2 + 0.2); tmp.updateMatrix(); arm.setMatrixAt(k, tmp.matrix);
        tmp.position.set(-6.85, 9.62, z); tmp.rotation.set(0, 0, 0.1); tmp.updateMatrix(); head.setMatrixAt(k, tmp.matrix);
      });
      tmp.rotation.set(0, 0, 0); post.castShadow = arm.castShadow = head.castShadow = true; S.add(post, arm, head);
    })();

    /* plates: face with sheeting, a real edge, and a back with stiffening rails and clamps */
    function plate(w, h, tex, r, cell) {
      var g = new T.Group(), sh = new T.Shape(), a = w / 2, b = h / 2;
      sh.moveTo(-a + r, -b); sh.lineTo(a - r, -b); sh.absarc(a - r, -b + r, r, -Math.PI / 2, 0); sh.lineTo(a, b - r); sh.absarc(a - r, b - r, r, 0, Math.PI / 2); sh.lineTo(-a + r, b); sh.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); sh.lineTo(-a, -b + r); sh.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
      var body = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false, curveSegments: 10 }), steel); body.position.z = -0.075; body.castShadow = true; g.add(body);
      var f = new T.ShapeGeometry(sh, 10), p = f.attributes.position, uv = f.attributes.uv; for (var k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / w + 0.5, p.getY(k) / h + 0.5);
      var fm = new T.Mesh(f, sheeting(tex, w, h)); if (cell) fm.material.uniforms.uCell.value = cell; g.add(fm); g.userData.face = fm; return g;
    }
    function bar(w, h, d, x, y, z, mat, par) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; (par || S).add(m); return m; }
    function tube(r, len, mat, seg) { return new T.Mesh(new T.CylinderGeometry(r, r, len, seg || 12), mat); }

    /* overhead gantry with a lattice beam; the board faces the traffic (-z) */
    function gantry(z, w, h, draw) {
      var g = new T.Group(); g.position.z = z; S.add(g);
      var X = 8.1, Y0 = 5.7, Y1 = Y0 + h + 0.5, struts = [];
      [-X, X].forEach(function (x) {
        [-0.32, 0.32].forEach(function (dz) { var p = tube(0.12, Y1 + 0.15, steel); p.position.set(x, (Y1 + 0.15) / 2, dz); p.castShadow = true; g.add(p); });
        for (var y = 0.6; y < Y1 - 0.6; y += 1.05) { var f = ((y / 1.05) | 0) % 2 ? 1 : -1; struts.push([[x, y, -0.32 * f], [x, y + 1.05, 0.32 * f]]); }
        bar(0.9, 0.34, 1.5, x, 0.17, 0, lam('#c9d8e8'), g);
      });
      [Y0 + 0.25, Y1 - 0.25].forEach(function (y) { [-0.32, 0.32].forEach(function (dz) { var b = tube(0.085, X * 2, steel); b.rotation.z = Math.PI / 2; b.position.set(0, y, dz); b.castShadow = true; g.add(b); }); });
      for (var x = -X, k = 0; x < X - 0.1; x += 1.35, k++) {
        var ya = Y0 + 0.25, yb = Y1 - 0.25, u = k % 2;
        struts.push([[x, u ? ya : yb, 0.32], [x + 1.35, u ? yb : ya, 0.32]]); struts.push([[x, ya, -0.32], [x, ya, 0.32]]); struts.push([[x, yb, -0.32], [x, yb, 0.32]]);
      }
      var im = new T.InstancedMesh(new T.CylinderGeometry(0.045, 0.045, 1, 6), steelDark, struts.length), A = new T.Vector3(), B = new T.Vector3(), up = new T.Vector3(0, 1, 0), q = new T.Quaternion(), M = new T.Matrix4();
      struts.forEach(function (st, j) { A.fromArray(st[0]); B.fromArray(st[1]); v.subVectors(B, A); var L = v.length(); q.setFromUnitVectors(up, v.normalize()); M.compose(A.add(B).multiplyScalar(0.5), q, new T.Vector3(1, L, 1)); im.setMatrixAt(j, M); });
      im.castShadow = true; g.add(im);
      var p = plate(w, h, face(w, h, draw, 100), 0.28, 0.13); p.rotation.y = Math.PI; p.position.set(0, Y0 + h / 2 + 0.25, -0.62); g.add(p);
      for (k = -2; k <= 2; k++) bar(0.12, h * 0.94, 0.10, k * w * 0.21, 0, -0.13, steelDark, p);
      return g;
    }
    function board(fn) {
      return function (g, w, h) {
        g.fillStyle = BLUE; g.fillRect(0, 0, w, h);
        g.strokeStyle = WHITE; g.lineWidth = 0.11; round(g, 0.17, 0.17, w - 0.34, h - 0.34, 0.2); g.stroke(); fn(g, w, h);
      };
    }
    gantry(GANTRY.diode, 11.6, 3.7, board(function (g, w, h) {
      text(g, 'DATA DIODE', 4.15, 1.62, 1.2, OV, WHITE); text(g, 'एकतरफ़ा मार्ग', 4.15, 2.95, 0.95, DV, WHITE);
      g.fillStyle = WHITE; g.fillRect(8.05, 0.23, 3.32, h - 0.46);
      drawArrow(g, 9.7, 1.45, 1.5, 1.95, 0, BLUE); text(g, 'ONE WAY', 9.7, 3.1, 0.62, OV, BLUE);
    }));
    function check(en, hi) { return board(function (g, w, h) { text(g, en, w / 2, 1.5, 1.04, OV, WHITE); text(g, hi, w / 2, 2.7, 0.9, DV, WHITE); drawArrow(g, 1.02, h / 2, 0.92, 1.7, Math.PI, WHITE); drawArrow(g, w - 1.02, h / 2, 0.92, 1.7, Math.PI, WHITE); }); }
    gantry(GANTRY.known, 12.6, 3.4, check('KNOWN ATTACKS', 'ज्ञात हमले'));
    gantry(GANTRY.odd, 13.8, 3.4, check('UNUSUAL TRAFFIC', 'असामान्य ट्रैफ़िक'));

    /* the detector: a control building the road runs into */
    (function () {
      var g = new T.Group(); g.position.z = 33; S.add(g); var wall = lam('#dfe9f6'), glass = lam('#0b2a5a'), dark = lam('#123f86');
      bar(9, 6.4, 14, -10.4, 3.2, 8, wall, g); bar(9, 6.4, 14, 10.4, 3.2, 8, wall, g);
      bar(30.4, 3.4, 15, 0, 7.9, 8, wall, g); bar(31.4, 0.42, 16.4, 0, 9.8, 8, dark, g);
      bar(11.7, 6.2, 0.4, 0, 3.1, 14.8, lam('#061d42'), g);
      [-10.4, 10.4].forEach(function (x) { bar(7.4, 1.8, 0.1, x, 3.5, 0.98, glass, g); for (var k = -1; k <= 1; k++) bar(0.12, 1.8, 0.16, x + k * 1.85, 3.5, 0.95, wall, g); });
      var p = plate(13.2, 2.7, face(13.2, 2.7, board(function (c, w) { text(c, 'DETECTOR', 4.65, 1.85, 1.35, OV, WHITE); text(c, 'संसूचक', 10.35, 1.88, 1.3, DV, WHITE); }), 80), 0.25, 0.13); p.rotation.y = Math.PI; p.position.set(0, 7.95, 0.38); g.add(p);
      var mast = tube(0.09, 6, steel); mast.position.set(9, 12.8, 9); mast.castShadow = true; g.add(mast); [11.6, 13.2, 14.6].forEach(function (y, k) { bar(1.8 - k * 0.5, 0.08, 0.08, 9, y, 9, steel, g); });
    })();

    /* fields, and roadside trees with whitewashed trunks */
    (function () {
      var tones = ['#0a50aa', '#0d5cbe', '#0b53ae', '#0c59b8'], seed = 7; function rn() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
      [-1, 1].forEach(function (sd) { for (var c = 0; c < 4; c++) { var z = -150, x0 = 13 + c * 34; while (z < 70) { var d = 16 + rn() * 26, m = new T.Mesh(new T.PlaneGeometry(32.6, d - 1.4), lam(tones[(rn() * 4) | 0])); m.rotation.x = -Math.PI / 2; m.position.set(sd * (x0 + 16.5), 0.015, z + d / 2); m.receiveShadow = true; S.add(m); z += d; } } });
      function ball(r, seg, ring) { var g = new T.BufferGeometry(), P = [], I = []; for (var a = 0; a <= ring; a++) for (var b = 0; b <= seg; b++) { var th = a / ring * Math.PI, ph = b / seg * Math.PI * 2; P.push(r * Math.sin(th) * Math.cos(ph), r * Math.cos(th), r * Math.sin(th) * Math.sin(ph)); } for (a = 0; a < ring; a++) for (b = 0; b < seg; b++) { var q = a * (seg + 1) + b; I.push(q, q + 1, q + seg + 1, q + 1, q + seg + 2, q + seg + 1); } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
      var at = []; for (var z = -122; z < 26; z += 12.5) { at.push([-15.5 - rn() * 2.5, z + rn() * 4, 0.85 + rn() * 0.4]); if (z < -14 || z > 4) at.push([16 + rn() * 2.5, z + 5 + rn() * 4, 0.85 + rn() * 0.4]); }
      for (z = 0; z < 46; z++) at.push([(rn() < 0.5 ? -1 : 1) * (48 + rn() * 90), -130 + rn() * 170, 0.9 + rn() * 0.6]);
      var L = at.length, tr = new T.InstancedMesh(new T.CylinderGeometry(0.16, 0.24, 3, 8), lam('#0b3f86'), L), wh = new T.InstancedMesh(new T.CylinderGeometry(0.235, 0.255, 1.1, 8), lam('#e6eef8'), L), rd = new T.InstancedMesh(new T.CylinderGeometry(0.232, 0.236, 0.16, 8), lam(RED), L), cr = new T.InstancedMesh(ball(1, 14, 10), lam('#1560bd'), L * 4);
      at.forEach(function (p, k) {
        var s = p[2]; tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(s); tmp.position.set(p[0], 1.5 * s, p[1]); tmp.updateMatrix(); tr.setMatrixAt(k, tmp.matrix);
        tmp.position.y = 0.55 * s; tmp.updateMatrix(); wh.setMatrixAt(k, tmp.matrix); tmp.position.y = 1.18 * s; tmp.updateMatrix(); rd.setMatrixAt(k, tmp.matrix);
        [[0, 4.3, 0, 1.75], [1.05, 3.7, 0.4, 1.2], [-1.0, 3.75, -0.5, 1.25], [0.1, 3.6, -1.0, 1.15]].forEach(function (c, j) { var a = rn() * 0.5; tmp.position.set(p[0] + c[0] * s + a, c[1] * s, p[1] + c[2] * s); tmp.scale.set(c[3] * s, c[3] * s * 0.86, c[3] * s); tmp.updateMatrix(); cr.setMatrixAt(k * 4 + j, tmp.matrix); });
      });
      tmp.scale.setScalar(1); tr.castShadow = cr.castShadow = true; cr.receiveShadow = true; S.add(tr, wh, rd, cr);
    })();

    /* the network: a town of blocks behind the start of the road */
    (function () {
      var c = document.createElement('canvas'); c.width = 64; c.height = 64; var g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#a9c6ea'; g.fillRect(9, 14, 19, 30); g.fillRect(37, 14, 19, 30);
      var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
      var rows = [[-34, -160, 13, 12, 13], [-23, -146, 11, 12, 17], [-12, -158, 9, 10, 25], [-1, -160, 11, 10, 15], [10.5, -156, 10, 12, 30], [22, -147, 11, 12, 20], [35, -141, 12, 13, 12], [47, -150, 11, 12, 17], [-49, -176, 11, 14, 14], [-21, -131, 9, 8, 7], [24, -126, 12, 9, 9], [60, -166, 11, 11, 12], [60, -141, 13, 12, 9], [-17, -172, 12, 10, 20], [17, -174, 14, 12, 24], [-39, -166, 12, 12, 21], [40, -168, 12, 12, 26]];
      rows.forEach(function (b, k) {
        var geo = new T.BoxGeometry(b[2], b[4], b[3]), uv = geo.attributes.uv, nn = geo.attributes.normal;
        for (var j = 0; j < uv.count; j++) { var nx = Math.abs(nn.getX(j)) > 0.5, ny = Math.abs(nn.getY(j)) > 0.5; if (ny) uv.setXY(j, 0.01, 0.01); else uv.setXY(j, uv.getX(j) * Math.round((nx ? b[3] : b[2]) / 3), uv.getY(j) * Math.round(b[4] / 3)); }
        var m = new T.Mesh(geo, lam(['#2f74c9', '#3b82d6', '#1f63b8'][k % 3], { map: t })); m.position.set(b[0], b[4] / 2, b[1]); m.castShadow = true; m.receiveShadow = true; S.add(m);
        bar(b[2] * 0.3, 1.1, b[3] * 0.3, b[0] + b[2] * 0.18, b[4] + 0.55, b[1], lam('#2867b8'));
      });
    })();

    /* the sign */
    var sign = new T.Group(); sign.position.set(SIGN.x, 0, SIGN.z); S.add(sign);
    (function () {
      // post painted in black and white bands
      var bands = 10, bh = 0.62; for (var k = 0; k < bands; k++) { var p = tube(0.15, bh, lam(k % 2 ? '#eef4fb' : '#0b1f44'), 24); p.position.set(0, bh / 2 + k * bh, -0.26); p.castShadow = true; p.receiveShadow = true; sign.add(p); }
      var top = tube(0.15, 0.8, steel, 24); top.position.set(0, bands * bh + 0.4, -0.26); top.castShadow = true; sign.add(top);
      bar(1.1, 0.16, 1.1, 0, 0.08, -0.26, lam('#c9d8e8'), sign);
    })();
    var head = new T.Group(); head.position.set(0, SIGN.y, -0.26); sign.add(head);
    var discTex = face(SIGN.r * 2, SIGN.r * 2, function (g, w) {
      var c = w / 2; g.fillStyle = WHITE; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill(); g.fillStyle = RED; g.beginPath(); g.arc(c, c, c * 0.945, 0, 7); g.fill(); g.fillStyle = WHITE; g.fillRect(c - c * 0.70, c - c * 0.165, c * 1.40, c * 0.33);
    }, opt.small ? 180 : 260);
    (function () {
      var r = SIGN.r, body = new T.Mesh(new T.CylinderGeometry(r, r, 0.09, 96), steel); body.rotation.x = Math.PI / 2; body.position.z = 0.235; body.castShadow = true; head.add(body);
      var rim = new T.Mesh(new T.CylinderGeometry(r + 0.035, r + 0.035, 0.05, 96), lam('#d7e3f0')); rim.rotation.x = Math.PI / 2; rim.position.z = 0.25; head.add(rim);
      var f = new T.Mesh(new T.CircleGeometry(r, 96), sheeting(discTex, r * 2, r * 2)); f.material.uniforms.uCell.value = 0.10; f.position.z = 0.285; head.add(f); head.userData.face = f;
      [-0.95, 0.95].forEach(function (y) { bar(r * 1.6, 0.13, 0.08, 0, y, 0.15, steelDark, head); bar(0.46, 0.2, 0.42, 0, y, 0.0, steel, head); });
      var pt = face(3.1, 0.98, function (g, w, h) { g.fillStyle = WHITE; g.fillRect(0, 0, w, h); g.strokeStyle = '#0b1f44'; g.lineWidth = 0.05; round(g, 0.07, 0.07, w - 0.14, h - 0.14, 0.1); g.stroke(); text(g, 'NO ENTRY', w / 2, 0.44, 0.38, OV, '#0b1f44'); text(g, 'प्रवेश निषेध', w / 2, 0.83, 0.34, DV, '#0b1f44'); }, 220);
      var sub = plate(3.1, 0.98, pt, 0.12, 0.10); sub.position.set(0, -SIGN.r - 0.62, 0.29); head.add(sub); bar(1.6, 0.1, 0.12, 0, -SIGN.r - 0.62, 0.17, steelDark, head);
    })();

    /* a kilometre stone, facing the traffic */
    (function () {
      var g = new T.Group(); g.position.set(-6.5, 0, -22); g.rotation.y = Math.PI; S.add(g);
      function outline(w, h) { var s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI); s.lineTo(-w / 2, 0); return s; }
      var w = 1.16, h = 1.9, sh = outline(w, h), body = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.42, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 40 }), lam('#dfe7f1')); body.position.z = -0.42; body.castShadow = body.receiveShadow = true; g.add(body);
      var f = new T.ShapeGeometry(sh, 40), p = f.attributes.position, uv = f.attributes.uv; for (var k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / w + 0.5, p.getY(k) / h);
      var t = face(w, h, function (c) {
        c.fillStyle = '#f7f9fc'; c.fillRect(0, 0, w, h); c.fillStyle = BLUE; c.fillRect(0, 0, w, 0.62);
        text(c, 'संसूचक', w / 2, 0.37, 0.185, DV, WHITE); text(c, 'DETECTOR', w / 2, 0.55, 0.125, OV, WHITE);
        text(c, '4.5', w / 2, 1.08, 0.5, OV, '#0b1f44'); text(c, 'ms average', w / 2, 1.25, 0.135, OV, '#0b1f44');
        c.fillStyle = '#0b1f44'; c.fillRect(0.14, 1.33, w - 0.28, 0.014); text(c, '95% within', w / 2, 1.48, 0.115, OV, '#0b1f44'); text(c, '6.0 ms', w / 2, 1.67, 0.17, OV, '#0b1f44');
      }, 420);
      var m = new T.Mesh(f, new T.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.34 })); m.position.z = 0.036; m.receiveShadow = true; g.add(m);
      bar(1.7, 0.1, 0.95, 0, 0.03, -0.2, lam('#b9c9dc'), g);
    })();

    /* words beside the road, only seen from above */
    var words = [];
    function word(en, hi, x, z, w, turn, wide) {
      var h = w * 0.42, t = face(w, h, function (g) { text(g, en, w / 2, h * 0.50, w * 0.185, OV, WHITE); text(g, hi, w / 2, h * 0.88, w * 0.125, DV, '#cfe3fb'); }, 1100 / w);
      var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false })); m.rotation.set(-Math.PI / 2, 0, turn); m.position.set(x, 0.09, z); m.userData.wide = wide; m.renderOrder = 1; S.add(m); words.push(m);
    }
    // seen from the -x side the text runs along +z; seen from the detector's end it runs along +x
    word('NETWORK', 'नेटवर्क', -30, -101, 36, -Math.PI / 2, true); word('ONE WAY', 'एकतरफ़ा', -30, -47, 36, -Math.PI / 2, true); word('DETECTOR', 'संसूचक', -30, 5, 36, -Math.PI / 2, true);
    word('NETWORK', 'नेटवर्क', -25, -106, 26, 0, false); word('ONE WAY', 'एकतरफ़ा', -25, -46, 26, 0, false); word('DETECTOR', 'संसूचक', -25, -2, 26, 0, false);

    /* traffic */
    function arrowGeo(w, l, d) { var sh = new T.Shape(); arrowPts(w, l).forEach(function (p, k) { sh[k ? 'lineTo' : 'moveTo'](p[0], p[1]); }); var g = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); g.translate(0, 0, -d / 2); return g; }
    var N = 168, ag = arrowGeo(1.75, 3.3, 0.1); ag.rotateX(Math.PI / 2);
    var flow = new T.InstancedMesh(ag, [lam('#ffffff'), lam('#8f9db6')], N); flow.castShadow = true; flow.frustumCulled = false; S.add(flow);
    var cars = [], LEN = 184, ZS = -148, cw = new T.Color('#ffffff'), ca = new T.Color().setRGB(1.5, 0.67, 0.004), cc = new T.Color();
    for (i = 0; i < N; i++) { var row = Math.floor(i / 2), base = row % 3 === 0; cars.push({ z: ZS + row * (LEN / (N / 2)) + (i % 2 ? 1.05 : 0), x: i % 2 ? 2.15 : -2.15, base: base, on: base ? 1 : 0, amber: 0, w: 0, v: 0 }); flow.setColorAt(i, cw); }
    var F = { speed: 1, dense: 0, front: -999, tail: -999, amber: 0 };
    function placeCars(dt) {
      for (var k = 0; k < N; k++) {
        var c = cars[k]; c.z += dt * 7.5 * F.speed; if (c.z > ZS + LEN) c.z -= LEN;
        var inRun = c.z < F.front && c.z > F.tail, want = c.base || inRun ? 1 : 0, wa = inRun && F.amber ? 1 : 0;
        c.on += (want - c.on) * Math.min(1, dt * 9); c.w += (wa - c.w) * Math.min(1, dt * 12);
        if (dt === 0) { c.on = want; c.w = wa; }
        var edge = Math.min(1, (c.z - ZS) / 8), out = Math.min(1, Math.max(0, (ZS + LEN - c.z) / 4)), sc = Math.max(0.0001, c.on * Math.min(edge, out));
        tmp.position.set(c.x, 0.42 + 0.05 * Math.sin(c.z * 0.55 + k), c.z); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(sc); tmp.updateMatrix(); flow.setMatrixAt(k, tmp.matrix); cc.copy(cw).lerp(ca, c.w); flow.setColorAt(k, cc);
      }
      tmp.scale.setScalar(1); flow.instanceMatrix.needsUpdate = true; flow.instanceColor.needsUpdate = true;
    }

    /* the thing you throw back, and what is left of it */
    var pg = arrowGeo(0.62, 1.05, 0.14), redMat = lam('#ff3346', { emissive: RED, emissiveIntensity: 0.35 }), parcel = new T.Mesh(pg, redMat); parcel.visible = false; parcel.castShadow = true; S.add(parcel);
    var BN = 26, bits = new T.InstancedMesh(new T.BoxGeometry(0.15, 0.15, 0.09), redMat, BN), bit = []; bits.castShadow = true; bits.visible = false; bits.frustumCulled = false; S.add(bits);
    function burst(p) { bit.length = 0; for (var k = 0; k < BN; k++) { var a = Math.random() * 6.283, r = 0.8 + Math.random() * 2.6; bit.push({ p: p.clone(), v: new T.Vector3(Math.cos(a) * r, Math.sin(a) * r * 0.8 + 1.2, 1.2 + Math.random() * 3.4), r: new T.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6), w: 4 + Math.random() * 8, s: 0.6 + Math.random() * 0.9, life: 0 }); } bits.visible = true; }
    function placeBits(dt) {
      if (!bits.visible) return; var alive = false;
      bit.forEach(function (b, k) {
        b.life += dt; b.v.y -= 11 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < 0.12) { b.p.y = 0.12; b.v.y *= -0.32; b.v.x *= 0.6; b.v.z *= 0.6; b.w *= 0.5; } b.r.x += b.w * dt; b.r.y += b.w * 0.7 * dt;
        var s = b.s * Math.max(0, Math.min(1, (3.4 - b.life) / 0.5)); if (s > 0) alive = true; tmp.position.copy(b.p); tmp.rotation.set(b.r.x, b.r.y, b.r.z); tmp.scale.setScalar(Math.max(s, 0.0001)); tmp.updateMatrix(); bits.setMatrixAt(k, tmp.matrix);
      });
      tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(1); bits.instanceMatrix.needsUpdate = true; bits.visible = alive;
    }

    /* ---------- camera ---------- */
    // [x, y, z, heading, pitch, fov]. Heading 0 looks up the road at the network, 90 to the right, 180 with the traffic.
    var WIDE = [
      ['hero', 1.9, 2.55, 12.2, 0.8, 8.1, 40],
      ['mapA', -124, 101, -50, 90, -40, 45], ['mapB', -118, 95, -50, 90, -40, 45], ['swoop', -64, 48, -90, 126, -21, 44],
      ['gateA', -1.4, 3.1, -129.5, 180, 4, 44], ['gateB', -0.6, 3.1, -119, 180, 6, 44],
      ['knownA', 0, 3.1, -95, 180, 5, 44], ['knownB', 0.4, 3.1, -90, 180, 7, 44],
      ['oddA', 0.6, 3.1, -67, 180, 5, 44], ['oddB', 0.6, 3.1, -62, 180, 7, 44],
      // past the back of the no-entry sign, then round to face it
      ['pass', 0.2, 3.1, -16, 163, 6, 46], ['side', 0.4, 3.1, 1, 80, 7, 46],
      ['turnA', 3.0, 3.0, 13.5, 0, 5.5, 44], ['turnB', 3.8, 3.0, 11.5, 0, 5.5, 44],
      ['white', SIGN.x, SIGN.y, 0.95, 0, 0, 34]
    ];
    var TALL = [
      ['hero', 4.4, 2.8, 19, 4.5, 7.8, 50],
      ['mapA', -9, 150, 38, 0, -68, 50], ['mapB', -9, 142, 34, 0, -68, 50], ['swoop', -46, 44, -78, 100, -38, 54],
      ['gateA', 0, 3.2, -133, 180, 0, 56], ['gateB', 0, 3.2, -129, 180, 0, 56],
      ['knownA', 0, 3.2, -106, 180, 0, 56], ['knownB', 0, 3.2, -102.5, 180, 0, 56],
      ['oddA', 0, 3.2, -81, 180, 0, 56], ['oddB', 0, 3.2, -77.5, 180, 0, 56],
      ['pass', -0.6, 3.2, -19, 160, 2, 56], ['side', -2.2, 3.2, 3, 66, 3, 56],
      ['turnA', 5.2, 2.6, 17, 0, 0, 50], ['turnB', 5.6, 2.8, 15.5, 0, 0, 50],
      ['white', SIGN.x, SIGN.y, 0.6, 0, 0, 30]
    ];
    var keys = WIDE, at = null, tan = null, tall = false, W = 1, H = 1, dpr = 1, state = new Float32Array(6), pos = 0, sway = { x: 0, y: 0 }, swayTo = { x: 0, y: 0 };
    // Monotone cubic through the keys, so the camera never overshoots a stop.
    function track() {
      var n = keys.length; at = at && at.length === n ? at : keys.map(function (_, k) { return k; }); tan = [];
      for (var c = 0; c < 6; c++) {
        var d = [], m = []; for (var k = 0; k < n - 1; k++) d.push((keys[k + 1][c + 1] - keys[k][c + 1]) / Math.max(1, at[k + 1] - at[k]));
        m[0] = 0; m[n - 1] = 0; for (k = 1; k < n - 1; k++) m[k] = d[k - 1] * d[k] <= 0 ? 0 : 2 / (1 / d[k - 1] + 1 / d[k]); tan.push(m);
      }
    }
    function sample(px) {
      var n = keys.length, k = 0; if (px <= at[0]) px = at[0]; if (px >= at[n - 1]) px = at[n - 1]; while (k < n - 2 && px > at[k + 1]) k++;
      var h = Math.max(1e-6, at[k + 1] - at[k]), t = (px - at[k]) / h, t2 = t * t, t3 = t2 * t;
      for (var c = 0; c < 6; c++) state[c] = (2 * t3 - 3 * t2 + 1) * keys[k][c + 1] + (t3 - 2 * t2 + t) * h * tan[c][k] + (-2 * t3 + 3 * t2) * keys[k + 1][c + 1] + (t3 - t2) * h * tan[c][k + 1];
      return k + t;
    }
    function applyCam(q) {
      var a = state[3] * Math.PI / 180, p = state[4] * Math.PI / 180, near = Math.max(0, 1 - q);
      cam.position.set(state[0] + sway.x * 0.35 * near, state[1] + sway.y * 0.16 * near, state[2]);
      a += sway.x * 0.012 * near; cam.up.set(0, 1, 0);
      cam.lookAt(cam.position.x + Math.sin(a) * Math.cos(p), cam.position.y + Math.sin(p), cam.position.z - Math.cos(a) * Math.cos(p));
      if (cam.fov !== state[5]) { cam.fov = state[5]; cam.updateProjectionMatrix(); }
      sky.position.set(cam.position.x, 0, cam.position.z);
      // shadows follow the view: tight near the ground, wide from above
      var high = Math.min(1, Math.max(0, (state[1] - 6) / 60)), ext = Math.round(26 + 90 * high), ahead = 20 * (1 - high), tx = high > 0.02 ? state[0] * (1 - high) : 0, tz = (state[2] - Math.cos(a) * ahead) * (1 - high) + -48 * high;
      tz = Math.round(tz * 2) / 2; sun.target.position.set(tx, 0, tz); sun.position.copy(shared.uSun.value).multiplyScalar(130).add(sun.target.position); sun.target.updateMatrixWorld();
      var sc = sun.shadow.camera; if (sc.right !== ext) { sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.near = 10; sc.far = 290; sc.updateProjectionMatrix(); }
      S.fog.near = 45 + 150 * high; S.fog.far = 330 + 70 * high;
      var w = Math.min(1, Math.max(0, 1 - Math.abs(q - 1.5) * 1.35 + 0.35)); if (q < 0.45 || q > 2.7) w = 0;
      words.forEach(function (m) { m.material.opacity = m.userData.wide !== tall ? w : 0; m.visible = m.material.opacity > 0.01; });
    }

    function resize(w, h, d) {
      W = w; H = h; dpr = d; R.setPixelRatio(d); R.setSize(w, h, false); cam.aspect = w / h; tall = w / h < 0.82; keys = tall ? TALL : WIDE;
      if (!tall) { // between square and wide, step back so the sign stays in frame
        var a = w / h, k = Math.max(0, 1.6 - a); keys = WIDE.map(function (r) { return r.slice(); }); keys[0][3] += k * 9; keys[0][1] += k * 1.6; keys[1][1] -= k * 80; keys[2][1] -= k * 80; keys[1][2] += k * 60; keys[2][2] += k * 60; [4, 5, 6, 7, 8, 9].forEach(function (j) { keys[j][3] -= k * 8; }); keys[12][3] += k * 7; keys[13][3] += k * 7;
      }
      // short windows: aim so the sign and the painted words clear the text and the panels
      if (tall && h < 760) { keys = keys.map(function (r) { return r.slice(); }); keys[0][5] += h < 600 ? 5.5 : h < 700 ? 3.6 : 1.8; if (h < 700) keys[0][3] += 5; }
      if (!tall && h < 760) { keys = keys.map(function (r) { return r.slice(); }); keys[1][5] -= 6; keys[2][5] -= 6; }
      cam.updateProjectionMatrix(); shared.uRes.value.set(w * d, h * d); track();
    }
    var beamTo = { x: 0.72, y: 0.6 }, beamAt = { x: 0.72, y: 0.6 }, power = 0.55;
    function frame(dt, live) {
      dt = Math.min(dt, 0.05); placeCars(live ? dt : 0.00001); placeBits(dt);
      var e = 1 - Math.pow(0.0015, dt); sway.x += (swayTo.x - sway.x) * e; sway.y += (swayTo.y - sway.y) * e; beamAt.x += (beamTo.x - beamAt.x) * e; beamAt.y += (beamTo.y - beamAt.y) * e;
      shared.uBeam.value.set(beamAt.x * W * dpr, beamAt.y * H * dpr); shared.uPower.value = power;
      applyCam(sample(pos)); R.render(S, cam);
    }
    var api = {
      keys: function () { return keys.map(function (k) { return k[0]; }); }, setTrack: function (a) { at = a; track(); }, go: function (px) { pos = px; }, resize: resize, frame: frame, flow: F, head: head, parcel: parcel, sign: SIGN, burst: burst, cam: cam,
      hitPoint: function () { return head.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 0, 0.45)); },
      unproject: function (nx, ny, d) { var p = new T.Vector3(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize(); return p.multiplyScalar(d).add(cam.position); },
      signOnScreen: function () { var p = api.hitPoint().project(cam); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H }; },
      pointer: function (x, y) { beamTo.x = x; beamTo.y = 1 - y; swayTo.x = x * 2 - 1; swayTo.y = 1 - y * 2; }, power: function (p) { power = p; },
      // Fixed views for the still pictures and for checks.
      pose: function (name, o) { o = o || {}; if (o.cam) { keys = keys.concat([[name].concat(o.cam)]); } var k = keys.findIndex(function (q) { return q[0] === name; }); at = keys.map(function (_, j) { return j; }); track(); pos = k; sway.x = sway.y = swayTo.x = swayTo.y = 0; if (o.beam) { beamTo.x = beamAt.x = o.beam[0]; beamTo.y = beamAt.y = 1 - o.beam[1]; } F.front = o.run ? 999 : -999; F.tail = -999; F.amber = o.amber ? 1 : 0; placeCars(0); frame(0, false); R.render(S, cam); },
      stats: function () { return { calls: R.info.render.calls, tris: R.info.render.triangles }; }, renderer: R
    };
    placeCars(0);
    return api;
  }

  window.Road = { context: has, build: build };
})();
