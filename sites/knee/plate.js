// Prints the knee: draws the model into two small buffers (everything, and the coral parts),
// then turns them into engraved lines, flat ink and overprint in one full-screen pass.
(function () {
'use strict';
const COMMON = `#version 300 es
precision highp float; precision highp int;
uniform vec2 uRes, uCen; uniform float uSc; uniform mat3 uR; uniform vec3 uFoc; uniform vec4 uCut; uniform float uCutOn;`;
const VS = COMMON + `
in vec4 aP; in vec4 aN; out vec3 vP; out vec3 vN;
void main(){ vP=aP.xyz*13.5; vN=uR*aN.xyz; vec3 v=uR*(vP-uFoc);
  gl_Position=vec4((uCen+uSc*vec2(v.x,-v.y))/uRes*2.-1.,-v.z/24.,1.); gl_Position.y*=-1.; }`;
const FS = COMMON + `
in vec3 vP; in vec3 vN; uniform float uId; out vec4 o;
void main(){ if(uCutOn>.5 && dot(vP,uCut.xyz)>uCut.w) discard;
  vec3 n=normalize(vN); if(!gl_FrontFacing) n=vec3(0.,0.,1.); o=vec4(n.xy*.5+.5,uId/1023.,1.); }`;
const QV = `#version 300 es
in vec2 aQ; void main(){ gl_Position=vec4(aQ,0.,1.); }`;
const QF = COMMON + `
precision highp sampler3D;
uniform sampler2D tA, dA, tB, dB; uniform sampler3D tV;
uniform vec3 uLo, uSpan, cBg, cKey, cCor, cBoth; uniform float uAmt[24]; uniform float uPx, uMix, uBase; uniform vec2 uReg, uFade; uniform float uLeg, uInv, uKeep; uniform vec3 iBg, iKey, iCor, iBoth;
out vec4 o;
vec3 P(vec2 f,float d){ vec2 v=(f-uCen)/uSc; return vec3(v.x,-v.y,-(d*2.-1.)*24.); }
vec4 vol(vec3 p){ vec3 q=(p-uLo)/uSpan; if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.)))) return vec4(1.);
  vec3 n=vec3(textureSize(tV,0)); return texture(tV,(q*(n-1.)+.5)/n)*2.-1.; }
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
// one family of engraved lines. t is darkness, S the wanted spacing in pixels
float hatch(vec3 v,vec3 n,vec3 a,float t,float S,float ph,float br){
  float nz=max(n.z,.12); vec2 g=(a.xy-a.z*n.xy/nz)/uSc; float f=uSc/S; float dens=max(length(g)*f,1e-4);
  float lv=clamp(log2(dens*S),-2.,4.), k=floor(lv), fr=lv-k; float c=dot(v,a)*f/exp2(k)+ph; float dpx=dens/exp2(k);
  float line=floor(c+.5), off=abs(c-line)/dpx; float w=.5*S*t; if(mod(line,2.)>.5) w*=1.-smoothstep(.35,1.,fr); else w*=1.+.35*smoothstep(.35,1.,fr);
  float along=dot(v,normalize(cross(a,vec3(.1,.2,1.))))*uSc/(S*3.2)+line*.37;            // light areas break into dashes
  float dash=smoothstep(.0,.12,t-.26*abs(fract(along)-.5)-.02); w*=mix(1.,dash,br);
  return smoothstep(.75,-.35,off-w)*smoothstep(.1,.42,w); }
float dots(vec2 f,float cov,float S){ vec2 q=mat2(.7071,.7071,-.7071,.7071)*f/S; vec2 c=fract(q)-.5; float r=sqrt(cov/3.1416)*S; 
  float d=length(c)*S-r; if(cov>.62){ c=fract(q+.5)-.5; d=sqrt((1.-cov)/3.1416)*S-length(c)*S; } return smoothstep(.7,-.7,d)*step(.02,cov); }
float idA(vec2 f){ return floor(texelFetch(tA,ivec2(f),0).b*1023.+.5); }
float idB(vec2 f){ return floor(texelFetch(tB,ivec2(f),0).b*1023.+.5); }
bool capAt(vec2 f,out vec3 m,out vec4 s){ m=vec3(0.); s=vec4(1.); if(uCutOn<.5) return false; vec3 nv=uR*uCut.xyz; if(nv.z<.05) return false;
  vec2 v=(f-uCen)/uSc; v.y=-v.y; float d=uCut.w-dot(uCut.xyz,uFoc); vec3 q=vec3(v,(d-dot(nv.xy,v))/nv.z); m=transpose(uR)*q+uFoc; s=vol(m);
  return min(min(s.x,s.y),min(s.z,mix(1.,s.w,uLeg)))<0.; }
void main(){
  vec2 f=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y); vec2 g=gl_FragCoord.xy; ivec2 ig=ivec2(g);
  float key=0.,cor=0.; vec3 m; vec4 s; bool cap=capAt(f,m,s); float wob=(ns(f/uPx*.045)-.5);
  float dz=texelFetch(dA,ig,0).r; float id=idA(g); vec3 v=P(f,id>.5?dz:.5); vec3 mp=transpose(uR)*v+uFoc;
  float fy=(cap?m.y:mp.y); float fade=smoothstep(uFade.x,uFade.x+3.2,fy)*smoothstep(uFade.y,uFade.y-3.2,fy); float S=4.9*uPx;
  if(!cap){
    if(id>.5){
      vec4 t=texelFetch(tA,ig,0); vec3 n; n.xy=t.xy*2.-1.; n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));
      vec3 L=normalize(vec3(-.64,.5,.58)); vec3 mn=transpose(uR)*n; vec4 a1=vol(mp+mn*.75), a2=vol(mp+mn*1.7);
      float ao=clamp(min(min(a1.x*.8,a1.y*.5),a1.z)/.55,0.,1.)*.6+clamp(min(a2.x*.8,a2.y*.5+.3)/.8,0.,1.)*.4;
      float lam=max(dot(n,L),0.); float tone=1.-pow(lam,.8); tone=tone*.74+(1.-ao)*.5; tone-=.2*smoothstep(.45,.08,n.z)*step(0.,n.x);
      bool soft=id>4.5; bool gris=id>10.5&&id<13.5; if(soft) tone=gris?tone*.62:max(tone*.6,.17); tone=clamp((tone-.1)*1.12,0.,.92)*mix(.35,1.,fade);
      vec3 ax=soft?normalize(vec3(.86,.1,.5)):normalize(vec3(.10,.80,.59)); vec3 vw=v+vec3(0.,wob*1.1/uSc*uPx*3.,0.);
      key=hatch(vw,n,ax,tone*.86,S*(soft?.8:1.),0.,soft?0.:1.);
      if(tone>.5) key=max(key,hatch(vw,n,normalize(vec3(.72,.42,-.55)),(tone-.5)*1.25,S*1.04,.3,1.));
    }
    // outlines: a jump in part or depth around this pixel
    float r=1.05*uPx*(1.+wob*.9), e=0.; float zc=dz; 
    for(int i=0;i<8;i++){ float an=float(i)*.7854; vec2 q=g+vec2(cos(an),sin(an))*r; float i2=idA(q); float z2=texelFetch(dA,ivec2(q),0).r;
      float dd=(z2-zc)*48.; if(id>.5 && ((i2!=id && dd>-.02) || dd>.55)) e+=1.; if(id<.5&&i2>.5) e+=.6; }
    key=max(key,smoothstep(1.2,3.2,e)*smoothstep(.10,.42,fade-.12*wob));
    if(id<.5) key*=step(.01,e);
    key*=smoothstep(0.,.05,fade);
  } else {
    float d1=1./uSc; float B=s.x*.8,So=s.y*.5,C=s.z*.5,G=s.w*1.6; float aa=d1*.7; vec3 nv=uR*uCut.xyz; vec2 q=f/uPx;
    vec2 e2=abs(uCut.x)>.5?m.zy:(abs(uCut.y)>.5?m.xz:m.xy);                                  // position on the cut itself
    float lw=.055+.6*d1*uPx;
    if(B<0.){ float rim=smoothstep(aa,-aa,-B-.17-.05*ns(e2*2.)); key=rim;
      vec2 c=e2*uSc/(5.6*uPx); vec2 ci=floor(c); float r=h21(ci); vec2 o2=fract(c)-.5-.55*(vec2(h21(ci+7.),h21(ci+13.))-.5); float dn=.1+.13*smoothstep(1.6,.1,-B)*r+.05*r;
      key=max(key,smoothstep(.09,-.09,length(o2*vec2(1.,.55+r))-dn)); }
    else if(C<0.) { cor=1.; key=smoothstep(aa,-aa,-C-.03); }
    else if(So<0.){ cor=1.; float l=abs(fract(e2.y*uSc/(4.6*uPx)+.6*ns(e2*1.4))-.5); key=max(smoothstep(aa,-aa,-So-lw*.8),smoothstep(.14,.06,l)*.9); }
    else { float fat=.62+.18*ns(e2*.7); float skin=smoothstep(aa,-aa,-G-lw*1.2); key=skin;
      if(-G<fat){ key=max(key,dots(q*uPx,.07,6.4*uPx)); } else {
        float edge=smoothstep(aa,-aa,abs(-G-fat)-lw*.45); vec2 w=e2+.5*vec2(ns(e2*.55),ns(e2*.55+9.)); float a=ns(e2*.33+3.)*2.4; float l=(w.x*sin(a*.35)+w.y*cos(a*.35))*uSc/(7.6*uPx);
        float k2=abs(fract(l)-.5); key=max(max(key,edge*.9),smoothstep(.95,.1,k2/max(fwidth(l),1e-4)/uPx)*.75*smoothstep(.02,.16,min(B,So)-.03)); }
      key=max(key,smoothstep(aa,-aa,abs(min(B,min(So,C)))-lw*.55)); }
    key*=smoothstep(0.,.08,fade); cor*=step(.02,fade);
  }
  // coral plate, a hair out of register
  vec2 gb=g+uReg*uPx; float b=idB(gb);
  if(!cap && b>.5){ float a=uAmt[int(b)]; float zb=texelFetch(dB,ivec2(gb),0).r, za=texelFetch(dA,ivec2(gb),0).r; bool hid=za<zb-.0011;
    vec2 nn=texelFetch(tB,ivec2(gb),0).xy*2.-1.; float hi=smoothstep(.80,.97,dot(vec3(nn,sqrt(max(0.,1.-dot(nn,nn)))),normalize(vec3(-.42,.45,.79))));
    float cv=a*(hid?uBase:1.); cv*=1.-.42*hi; float fc=max(fade,uKeep); cv*=smoothstep(.02,.5,fc+.02); cor=cv>.93?1.:dots(f,cv,4.7*uPx);
    float e=0.; for(int i=0;i<8;i++){ float an=float(i)*.7854; if(idB(gb+vec2(cos(an),sin(an))*1.3*uPx)!=b) e+=1.; }
    if(a>.05 && (!hid||uBase>.05)) cor=max(cor,smoothstep(1.,3.,e)*smoothstep(.1,.4,fc)); }
  float grain=ns(f/uPx*.9)*.5+ns(f/uPx*.23)*.5; key*=.93+.1*grain; cor*=.90+.13*grain; key=clamp(key,0.,1.); cor=clamp(cor,0.,1.);
  bool iv=f.y>uInv; vec3 kB=iv?iBg:cBg; vec3 c=mix(mix(kB,iv?iCor:cCor,cor),mix(iv?iKey:cKey,iv?iBoth:cBoth,cor),key); float al=max(key,cor); if(cap&&uLeg>.5) al=1.;
  o=vec4(max(c-kB*(1.-al),0.),al); }`;

function sh(gl, t, s) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
function prog(gl, v, f, at) { const p = gl.createProgram(); gl.attachShader(p, sh(gl, 35633, v)); gl.attachShader(p, sh(gl, 35632, f)); at.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, 35718); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return { p, u }; }

async function load(url) {
  const r = await fetch(url); if (!r.ok) throw new Error('model ' + r.status);
  const buf = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
  let o = 4 + hl; const n = head.points;
  const pos = new Int16Array(buf, o, n * 4); o += n * 8; for (let i = 4; i < pos.length; i++) pos[i] += pos[i - 4];
  const nrm = new Int8Array(buf, o, n * 4); o += n * 4; for (let i = 4; i < nrm.length; i++) nrm[i] += nrm[i - 4];
  const d = new Int32Array(buf, o, head.indices); o += head.indices * 4; for (let i = 1; i < d.length; i++) d[i] += d[i - 1];
  const [X, Y, Z] = head.vol.size, vol = new Uint8Array(buf, o, X * Y * Z * 4), row = X * 4; for (let r0 = 0; r0 < vol.length; r0 += row) for (let i = 4; i < row; i++) vol[r0 + i] += vol[r0 + i - 4];
  return { head, pos, nrm, idx: new Uint32Array(d.buffer, d.byteOffset, d.length), vol };
}

const ANAT = ['acl', 'pcl', 'mcl', 'lcl', 'mmen', 'lmen', 'moa', 'loa', 'pfoa', 'ptendon', 'qtendon'];
function Plate(canvas, D) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  const G = prog(gl, VS, FS, ['aP', 'aN']), Q = prog(gl, QV, QF, ['aQ']);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const vb = (d, i, t, sz) => { gl.bindBuffer(34962, gl.createBuffer()); gl.bufferData(34962, d, 35044); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, sz, t, t !== 5126, 0, 0); };
  vb(D.pos, 0, 5122, 4); vb(D.nrm, 1, 5120, 4); gl.bindBuffer(34963, gl.createBuffer()); gl.bufferData(34963, D.idx, 35044);
  const qao = gl.createVertexArray(); gl.bindVertexArray(qao); vb(new Float32Array([-1, -1, 3, -1, -1, 3]), 0, 5126, 2);
  const tv = gl.createTexture(), V = D.head.vol; gl.activeTexture(33988); gl.bindTexture(32879, tv); gl.pixelStorei(3317, 1); gl.texImage3D(32879, 0, 32856, V.size[0], V.size[1], V.size[2], 0, 6408, 5121, D.vol);
  for (const [k, v] of [[10240, 9729], [10241, 9729], [10242, 33071], [10243, 33071], [32882, 33071]]) gl.texParameteri(32879, k, v);
  let W = 0, H = 0, tg = [];
  function size(w, h) { if (w === W && h === H) return; W = canvas.width = w; H = canvas.height = h; tg.forEach(t => { gl.deleteTexture(t.c); gl.deleteTexture(t.d); gl.deleteFramebuffer(t.f); });
    tg = [0, 1].map(i => { const mk = (u, int, f, ty) => { const t = gl.createTexture(); gl.activeTexture(33984 + u); gl.bindTexture(3553, t); gl.texImage2D(3553, 0, int, w, h, 0, f, ty, null); for (const [k, v] of [[10240, 9728], [10241, 9728], [10242, 33071], [10243, 33071]]) gl.texParameteri(3553, k, v); return t; };
      const c = mk(i * 2, 32857, 6408, 33640), d = mk(i * 2 + 1, 33190, 6402, 5125), f = gl.createFramebuffer(); gl.bindFramebuffer(36160, f); gl.framebufferTexture2D(36160, 36064, 3553, c, 0); gl.framebufferTexture2D(36160, 36096, 3553, d, 0); return { c, d, f }; }); }
  const ids = {}; D.head.parts.forEach((p, i) => ids[p.name] = i + 1);
  let R = [1, 0, 0, 0, 1, 0, 0, 0, 1], last = null;
  function rot(yaw, pitch) { const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch); return [a, d * b, -c * b, 0, c, d, b, -d * a, c * a]; } // column major
  function common(p, s) { gl.useProgram(p.p); gl.uniform2f(p.u.uRes, W, H); gl.uniform2f(p.u.uCen, s.x * s.q, s.y * s.q); gl.uniform1f(p.u.uSc, s.scale * s.q); gl.uniformMatrix3fv(p.u.uR, false, R); gl.uniform3fv(p.u.uFoc, s.focus); gl.uniform4fv(p.u.uCut, [...s.cut.n, s.cut.d]); gl.uniform1f(p.u.uCutOn, s.cut.on ? 1 : 0); }
  // keep: the coral stays whole where the leg fades out
  // s: w,h (css px), q (pixels per css px), x,y (centre), scale, yaw, pitch, focus, cut, amt, base, reg, fade, ink
  function draw(s) {
    last = s; size(Math.round(s.w * s.q), Math.round(s.h * s.q)); R = rot(s.yaw, s.pitch); common(G, s); gl.bindVertexArray(vao); gl.viewport(0, 0, W, H); gl.disable(3042); gl.enable(2929); gl.depthFunc(513);
    const list = [D.head.parts.filter(p => p.kind === 'bone' || ANAT.includes(p.name)), D.head.parts.filter(p => p.kind === 'soft' && (s.amt[p.name] || 0) > .01)];
    list.forEach((l, i) => { gl.bindFramebuffer(36160, tg[i].f); gl.clearColor(.5, .5, 0, 0); gl.clearDepth(1); gl.clear(16640); for (const p of l) { gl.uniform1f(G.u.uId, ids[p.name]); gl.drawElements(4, p.count, 5125, p.start * 4); } });
    gl.bindFramebuffer(36160, null); gl.disable(2929); common(Q, s); gl.bindVertexArray(qao); gl.clearColor(0, 0, 0, 0); gl.clear(16384); const u = Q.u;
    gl.uniform1i(u.tA, 0); gl.uniform1i(u.dA, 1); gl.uniform1i(u.tB, 2); gl.uniform1i(u.dB, 3); gl.uniform1i(u.tV, 4); gl.uniform3fv(u.uLo, V.lo); gl.uniform3fv(u.uSpan, V.size.map(n => (n - 1) * V.step));
    gl.uniform3fv(u.cBg, s.ink.bg); gl.uniform3fv(u.cKey, s.ink.key); gl.uniform3fv(u.cCor, s.ink.cor); gl.uniform3fv(u.cBoth, s.ink.both); gl.uniform1f(u.uPx, s.q * (s.weight || 1)); gl.uniform1f(u.uBase, s.base == null ? .24 : s.base); gl.uniform2fv(u.uReg, s.reg || [1.2, -.8]); gl.uniform2fv(u.uFade, s.fade || [-13, 13]); gl.uniform1f(u.uLeg, s.leg ? 1 : 0); gl.uniform1f(u.uKeep, s.keep ? 1 : 0); const v = s.ink2 || s.ink; gl.uniform1f(u.uInv, s.inv == null ? 1e6 : s.inv * s.q); gl.uniform3fv(u.iBg, v.bg); gl.uniform3fv(u.iKey, v.key); gl.uniform3fv(u.iCor, v.cor); gl.uniform3fv(u.iBoth, v.both);
    const am = new Float32Array(24); for (const k in s.amt) if (ids[k]) am[ids[k]] = s.amt[k]; gl.uniform1fv(u.uAmt, am); gl.drawArrays(4, 0, 3);
  }
  function project(p, s = last) { const r = rot(s.yaw, s.pitch), a = p[0] - s.focus[0], b = p[1] - s.focus[1], c = p[2] - s.focus[2]; return [s.x + s.scale * (r[0] * a + r[3] * b + r[6] * c), s.y - s.scale * (r[1] * a + r[4] * b + r[7] * c), r[2] * a + r[5] * b + r[8] * c]; }
  return { draw, project, gl, parts: D.head.parts, get last() { return last; } };
}
window.KneePlate = { load, Plate, ANAT };
})();
