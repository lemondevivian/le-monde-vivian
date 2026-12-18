// 새틴 천: 손길(포인터)에 주름이 잡히고, 페이지를 내릴수록 아이보리에서 와인색으로 물든다.
(() => {
  const canvas = document.getElementById('satin');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: true });
  window.drape = () => {};
  if (!gl) { document.documentElement.classList.add('no-satin'); return; }

  const vs = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const fs = `precision highp float;
uniform vec2 r,m;uniform float t,c,s,k;
float pm(float x){return mod((x*34.+1.)*x,289.);}
float h1(vec2 p){p=mod(p,289.);return fract(pm(pm(p.x)+p.y)/41.);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float H(vec2 p){
 vec2 d=p-m;float g=exp(-dot(d,d)*9.)*k;
 p+=d*g*.55;
 p=mat2(.83,-.56,.56,.83)*p+s;
 vec2 q=p+.8*vec2(n(p*1.2+t),n(p*1.2+9.-t*.7));
 float w=q.x*5.2+n(q*vec2(1.1,.6)+4.)*6.;
 float a=1.-pow(max(abs(sin(w*.5)),1e-4),1.5);
 float b=sin(q.x*13.+q.y*2.4+n(q*1.8)*7.);
 float e=n(q*vec2(8.,1.6)+2.);
 return a*.2+b*.022*n(q*1.1+5.)+e*.045-g*.14;}
void main(){
 vec2 p=(gl_FragCoord.xy-.5*r)/min(r.x,r.y);
 float e=.008,h=H(p);
 vec3 N=normalize(vec3(-(H(p+vec2(e,0))-h)/e,-(H(p+vec2(0,e))-h)/e,.8));
 vec3 L=normalize(vec3(-.5+.25*sin(t*1.3),.62,.75));
 float df=max(dot(N,L),0.);
 float sp=pow(max(dot(N,normalize(L+vec3(0,0,1))),1e-4),34.);
 float sh=pow(max(1.-N.z,1e-4),1.6);
 vec3 lo=mix(vec3(.775,.655,.53),vec3(.105,.012,.03),c);
 vec3 md=mix(vec3(.925,.865,.78),vec3(.30,.05,.11),c);
 vec3 hi=mix(vec3(.99,.965,.92),vec3(.66,.27,.31),c);
 vec3 col=mix(lo,md,smoothstep(.15,.95,df));
 col=mix(col,hi,sp*mix(.85,.5,c));
 col+=hi*sh*df*.12;
 col+=(h1(gl_FragCoord.xy)-.5)*.018;
 gl_FragColor=vec4(col,1.);}`;
  const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { document.documentElement.classList.add('no-satin'); return; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['r', 'm', 't', 'c', 's', 'k'].map((x) => [x, gl.getUniformLocation(pr, x)]));

  const paint = (w, h, o) => {
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(u.r, w, h); gl.uniform2f(u.m, o.mx, o.my);
    gl.uniform1f(u.t, o.t); gl.uniform1f(u.c, o.c); gl.uniform1f(u.s, o.s); gl.uniform1f(u.k, o.k);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // 사진이 아직 없는 액자에 새틴 한 조각을 그려 넣는다
  window.drape = (box, color, seed) => {
    const w = 640, h = Math.round(640 * box.clientHeight / Math.max(1, box.clientWidth)) || 800;
    paint(w, h, { mx: 0, my: 0.05, t: 0, c: color, s: seed, k: 1 });
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    out.getContext('2d').drawImage(canvas, 0, 0); out.setAttribute('aria-hidden', 'true');
    box.prepend(out);
    size(); frame(performance.now(), true);
  };

  let W = 1, Ht = 1, mx = 9, my = 9, tx = 9, ty = 9, k = 0, tk = 0, c = 0, last = 0;
  const size = () => { const q = Math.min(1, 1100 / innerWidth); W = Math.round(innerWidth * q); Ht = Math.round(innerHeight * q); };
  const solid = () => { // 불투명한 구역이 화면을 다 덮으면 쉬어 간다
    const a = document.getElementById('perfumes'), b = document.getElementById('reviews');
    return a && b && a.getBoundingClientRect().top <= 0 && b.getBoundingClientRect().bottom >= innerHeight;
  };
  const tone = () => {
    const b = document.getElementById('contact');
    return b && b.getBoundingClientRect().top < innerHeight * 1.5 ? 1 : 0;
  };
  function frame(now, once) {
    if (!once && !still) requestAnimationFrame(frame);
    if (!once && (solid() || now - last < 30)) return;
    last = now;
    c = tone(); // 불투명한 구역 뒤에서 바뀌므로 색이 튀어 보이지 않는다
    mx += (tx - mx) * 0.09; my += (ty - my) * 0.09; k += (tk - k) * 0.05;
    paint(W, Ht, { mx, my, t: still ? 0 : now * 0.00005, c, s: 0, k });
  }
  addEventListener('pointermove', (e) => {
    const d = Math.min(innerWidth, innerHeight);
    tx = (e.clientX - innerWidth / 2) / d; ty = (innerHeight / 2 - e.clientY) / d;
    if (mx === 9) { mx = tx; my = ty; }
    tk = 1;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { tk = 0; });
  addEventListener('resize', () => { size(); if (still) frame(0, true); });
  if (still) addEventListener('scroll', () => { if (!solid()) frame(0, true); }, { passive: true });
  size(); requestAnimationFrame(frame);
})();
