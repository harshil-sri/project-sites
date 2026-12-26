// Sound film. Each strip is drawn from the saved outline of one recording.
(function () {
  const peaks = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
  const VS = `attribute vec2 a;void main(){gl_Position=vec4(a*2.-1.,0.,1.);}`;
  const FS = `precision highp float;
uniform vec2 res; uniform float fh,m,head,on,off,seed,wrap,N,dim,bend; uniform vec2 cut; uniform sampler2D t;
float h_(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h_(i),h_(i+vec2(1,0)),f.x),mix(h_(i+vec2(0,1)),h_(i+vec2(1,1)),f.x),f.y);}
float pk(float u){u=wrap>0.?fract(u):clamp(u,.5/N,1.-.5/N);return mix(texture2D(t,vec2(u,.25)).r,texture2D(t,vec2(u,.75)).r,m);}
void main(){
 float s=fh/3.5, W=res.x/s; vec2 q=vec2(gl_FragCoord.x/s,(gl_FragCoord.y-res.y*.5)/s); float x=q.x+seed*3.1;
 float k=bend*.09, b=k*sin(x*.42), db=cos(x*.42); q.y-=b;
 float px=1./s, mar=wrap>0.?-9.:.25, ed=min(1.75-abs(q.y),min(q.x-mar,W-mar-q.x));
 float sh=smoothstep(.5,-.1,-min(1.75-abs(q.y+.17),min(q.x-mar-.1,W-mar-q.x+.1)))*.62;
 float X=q.x+off, pit=.475, cx=(fract(X/pit)-.5)*pit, cy=1.75-abs(q.y)-.36; vec2 d=abs(vec2(cx,cy))-vec2(.099,.14)+.05;
 float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-.05; float al=smoothstep(-px,px,ed)*smoothstep(-px,px,sd);
 float L=wrap>0.?wrap:W-2.*mar, u=(X-(wrap>0.?0.:mar))/L, w1=px*.5/L;
 float hh=max(.02,(pk(u-w1)+pk(u+w1))*.5*1.28), g=0.; for(int i=-3;i<=3;i++) g+=pk(u+float(i)*.16/L); g=g/7.*1.28;
 float tr=smoothstep(-px,px,hh-abs(q.y)); float gl=exp(-max(0.,abs(q.y)-g)*2.1)*smoothstep(0.,.35,g);
 float gone=1.-smoothstep(-px,px,(u-cut.x)*L)*(1.-smoothstep(-px,px,(u-cut.y)*L));
 float dx=(u-head)*L, near=exp(-dx*dx*.55), line=smoothstep(.055,.02,abs(dx));
 float lamp=mix(mix(.72,1.05,n_(vec2(x*.5,q.y*.7))),mix(.34,.8,smoothstep(.05,-.05,dx))+near*.95,on)*dim;
 // reflections of two soft lights on slightly bent film
 float r=x*.33+q.y*.11+db*.8*bend+n_(vec2(x*.8,q.y*1.2))*.22, a1=sin(r*1.3+.4), a2=sin(r*2.1+2.2);
 float sheen=.115*smoothstep(.35,1.,a1)+.045*smoothstep(.6,1.,a2); sheen*=.85+.3*n_(vec2(x*.4,q.y*14.)); sheen*=mix(.75,1.15,smoothstep(-1.75,1.75,q.y));
 vec3 c=vec3(.0045,.0062,.0062)+vec3(.80,.95,.92)*sheen*sheen*2.2;
 c+=vec3(.75,1.,.86)*gl*.045*lamp+vec3(1.,.93,.74)*near*on*.05*dim;
 c=mix(c,vec3(.95,1.,.9)*lamp*1.15,tr); c+=vec3(1.,.86,.6)*line*on*.8;
 c+=.055*(1.-smoothstep(0.,.05,ed)); c*=mix(1.,.16,gone);
 c=pow(1.-exp(-c*1.9),vec3(1./2.2)); float A=max(al,sh*(1.-al)); gl_FragColor=vec4(c*al,A); }`;
  let gl, U, T, cv;
  try {
    cv = document.createElement('canvas'); gl = cv.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true });
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    U = n => gl.getUniformLocation(p, n); const memo = {}; const raw = U; U = n => memo[n] || (memo[n] = raw(n));
    T = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    cv.addEventListener('webglcontextlost', () => { gl = null; });
  } catch (e) { gl = null; }

  // o: a, b outlines and m the mix between them; head 0..1; on: lamp; off: how far the film has run; wrap: length of the loop
  function draw(canvas, o) {
    const r = Math.min(window.devicePixelRatio || 1, canvas.clientWidth > 700 ? 1.5 : 2), w = Math.round(canvas.clientWidth * r), h = Math.round(canvas.clientHeight * r); if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const g = canvas.getContext('2d'), N = o.a.length, fh = h * (o.fill || .8), b = o.b || o.a, m = o.m || 0; g.clearRect(0, 0, w, h);
    if (gl) {
      if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
      gl.viewport(0, 0, w, h); const d = new Uint8Array(N * 2); d.set(o.a); d.set(b, N); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, N, 2, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, d);
      gl.uniform2f(U('res'), w, h); gl.uniform2f(U('cut'), ...(o.cut || (o.wrap ? [-99, 99] : [-1, 2]))); for (const [k, v] of Object.entries({ fh, m, N, head: o.head || 0, on: o.on || 0, off: o.off || 0, seed: o.seed || 0, wrap: o.wrap || 0, dim: o.dim == null ? 1 : o.dim, bend: o.bend == null ? 1 : o.bend })) gl.uniform1f(U(k), v);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); g.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h); return;
    }
    const y0 = (h - fh) / 2, s = fh / 3.5, L = (o.wrap || 0) * s; g.fillStyle = '#010403'; g.fillRect(0, y0, w, fh); g.fillStyle = '#16302d';
    for (let x = -((o.off || 0) * s) % (.475 * s); x < w; x += .475 * s) { g.fillRect(x, y0 + .22 * s, .2 * s, .28 * s); g.fillRect(x, y0 + fh - .5 * s, .2 * s, .28 * s); }
    for (let x = 0; x < w; x++) { let u = L ? ((x + (o.off || 0) * s) / L) % 1 : x / w; const i = Math.min(N - 1, u * N | 0), v = (o.a[i] * (1 - m) + b[i] * m) / 255, q = Math.max(.02, v * 1.28) * s; g.fillStyle = o.on && u > (o.head || 0) ? '#8b9a92' : '#eef3e6'; g.fillRect(x, h / 2 - q, 1, q * 2); }
  }
  window.dvdFilm = { draw, peaks };
})();
