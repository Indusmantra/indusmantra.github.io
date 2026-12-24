/* Indus Mantra: the living Earth.
   One still picture (bg.jpg on desktop, bg-m.jpg on phones), brought to life in a WebGL2 shader.
   If anything is missing or fails, the plain picture is shown instead. */
(function () {
  var root = document.documentElement, cv = document.getElementById('sky');
  var calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  var small = matchMedia('(max-width:700px)');

  // Earth's edge in each picture: centre, radius and a small correction curve; then Delhi (first lights) and Gwalior (pulse)
  var WIDE = { src: 'bg.jpg', w: 1920, h: 1080, c: [1579.44, 845.9, 881.78], k: [6.329, -.171, -38.974, 35.249, -1.961, -1.432],
               lim: [-.27, 1.22], first: [1049, 478], home: [1062, 528], tint: [.74, .87, 1] };
  var TALL = { src: 'bg-m.jpg', w: 1080, h: 1920, c: [1158.33, 1184.62, 1055.3], k: [-10.087, 34.106, -1.289, -37.455, 2.783, 5.444],
               lim: [-.76, 1.5], first: [539, 822], home: [548, 885], tint: [1, .84, .52] };

  var VS = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FS = `#version 300 es
precision highp float;
uniform sampler2D T,B; uniform vec2 R,I,M,F,H; uniform vec3 C,G; uniform vec2 L; uniform float K[6];
uniform float t,s,z; uniform vec2 pu;
out vec4 o;
float h1(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 tx(vec2 p){return texture(T,p/I).rgb;}
vec3 tl(vec2 p,float l){return textureLod(T,p/I,l).rgb;}
// sharper enlargement on big screens (Catmull-Rom)
vec3 cr(vec2 p){vec2 c=floor(p-.5)+.5,f=p-c;
  vec2 a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),d=f*(.5+f*(2.-1.5*f)),e=f*f*(-.5+.5*f);
  vec2 w=b+d,m=c+d/w,q=c-1.,r=c+2.;
  vec3 v=tl(vec2(m.x,q.y),0.)*w.x*a.y+tl(vec2(q.x,m.y),0.)*a.x*w.y+tl(m,0.)*w.x*w.y+tl(vec2(r.x,m.y),0.)*e.x*w.y+tl(vec2(m.x,r.y),0.)*w.x*e.y;
  return max(v/(w.x*a.y+a.x*w.y+w.x*w.y+e.x*w.y+w.x*e.y),0.);}
void main(){
  vec2 fc=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
  float cover=max(R.x/I.x,R.y/I.y);
  vec2 drift=vec2(sin(t*.071),sin(t*.053+1.3))*6.;
  vec2 p=(fc-.5*R)/(cover*z)+.5*I+drift+M*9.;
  // distance to the Earth's edge
  vec2 v=p-C.xy; float ph=atan(-v.y,-v.x),q=clamp(ph,L.x,L.y);
  float d=length(v)-C.z-(((((K[0]*q+K[1])*q+K[2])*q+K[3])*q+K[4])*q+K[5]);
  float px=1./(cover*z);
  float earth=1.-smoothstep(-1.5,2.5,d), limb=smoothstep(-75.,-14.,d)*(1.-smoothstep(8.,60.,d));
  // the sky sits further back than the Earth; the surface turns very slightly under its own edge
  float rr=clamp(length(v)/C.z,0.,1.), dep=sqrt(1.-rr*rr);
  vec2 ed=min(p,I-p); float safe=smoothstep(0.,70.,min(ed.x,ed.y));
  vec2 turn=vec2(sin(t*.045),.35*sin(t*.037+.8))*C.z*.017*dep*smoothstep(0.,.09,1.-rr)*safe;
  vec2 back=-(drift*.6+M*6.)*smoothstep(6.,150.,d);
  vec2 u=p+turn*earth+back;
  vec3 c=px<.92?cr(u):tx(u);
  float lum=max(c.r,max(c.g,c.b));
  // stars twinkle, haze breathes
  vec3 g=texture(B,u/I).rgb;
  float star=smoothstep(.05,.22,lum-g.b*1.1)*(1.-earth)*(1.-limb);
  float tw=.5+.5*sin(t*(.7+2.1*h1(floor(u/19.)))+6.283*h1(floor(u/19.)+7.));
  vec3 sky=c*mix(1.+.16*(vn(u/210.+vec2(t*.03,-t*.02))-.5),.4+1.15*tw,star);
  // city lights shimmer
  float li=smoothstep(.16,.5,lum)*earth*(1.-limb*.8);
  float sh=vn(u/8.+vec2(t*.33,-t*.21))*.6+vn(u/21.-vec2(t*.17,t*.24))*.4;
  vec3 land=c*(1.+li*(sh-.5)*1.05);
  // warm glow around the cities
  float br=(g.r*.45+g.g*.75)*.4;
  land+=br*vec3(1.,.74,.36)*(.23+.07*sin(t*.42))*(1.-limb)*(.75+.5*vn(u/120.+t*.05));
  // a quiet pulse leaving Gwalior
  for(int i=0;i<2;i++){float e=i==0?pu.x:pu.y; if(e>=0.&&e<1.){float w=distance(u,H)-e*1050.;
    float ring=exp(-w*w/(w>0.?500.:9000.))*pow(1.-e,1.4)*smoothstep(0.,.04,e);
    land+=(c*li*.85*(1.-.8*smoothstep(.1,.45,g.g))+br*vec3(1.,.74,.36)*.16)*ring;}}
  vec3 col=mix(sky,land,earth);
  // the edge: a slow light travels along the atmosphere
  float core=exp(-abs(d)/max(1.5,px*1.1)), halo=d>0.?exp(-d/26.):exp(d/34.);
  float hp=mix(L.x-.7,L.y+.7,fract(t/24.+.15)), hl=exp(-pow((ph-hp)/.21,2.));
  col+=G*(core*.55+halo*.17)*hl+G*halo*(.022+.012*sin(t*.31));
  // opening
  if(s<8.){
    float e=clamp((s-.15)/2.15,0.,1.); e=1.-pow(1.-e,2.6);
    float hd=mix(L.x-.12,L.y+.35,e), rv=smoothstep(hd+.015,hd-.3,ph);
    float dl=distance(u,F), st=.95+dl/800.+.55*vn(u/46.)+.4*(1.-smoothstep(.1,.75,lum));
    float ig=smoothstep(st,st+.8,s), fl=ig*exp(-max(s-st-.4,0.)*2.4);
    vec3 a=mix(col*smoothstep(1.5,4.,s),col*(ig+fl*li*(1.-.75*smoothstep(.08,.4,g.g))),earth);
    a=mix(a,col*rv*smoothstep(.5,2.6,s),limb*(1.-smoothstep(3.,6.,s)));
    float ln=1.-smoothstep(1.9,4.2,s);
    a+=G*(core*1.15+halo*.16)*rv*ln;
    a+=mix(G,vec3(1.),.5)*(core*1.3+halo*.55)*exp(-pow((ph-hd)/.05,2.))*(1.-smoothstep(1.7,2.3,s))*smoothstep(.1,.4,s);
    col=mix(a,col,smoothstep(6.,8.,s));
  }
  o=vec4(col+(h1(gl_FragCoord.xy+fract(t)*61.)-.5)/255.,1.);
}`;

  // run once per picture: a small, smooth map of the city glow (tight, wide) and of the soft sky light
  var GS = `#version 300 es
precision highp float; uniform sampler2D T; uniform vec2 R,I; out vec4 o;
float w(vec3 c){return max(c.r-c.b*.6-.03,0.);}
void main(){vec2 p=vec2(gl_FragCoord.xy)/R*I; vec3 a=vec3(0.); vec3 n=vec3(0.);
  for(int y=-9;y<=9;y++)for(int x=-9;x<=9;x++){vec2 k=vec2(x,y); float r=dot(k,k);
    float g1=exp(-r/9.),g2=exp(-r/32.);
    vec3 c=textureLod(T,(p+k*3.)/I,1.5).rgb,e=textureLod(T,(p+k*8.)/I,3.).rgb;
    a+=vec3(w(c)*g1,w(e)*g2,max(c.r,c.b)*g1); n+=vec3(g1,g2,g1);}
  a/=n; o=vec4(min(a.xy*2.5,1.),a.z,1.);}`;

  var P, gl, prog, glowProg, tex, glowTex, U = {}, live = false, raf = 0, t0 = 0, last = 0, seen = 0, started = false;
  var mx = 0, my = 0, tx = 0, ty = 0, open = 0, extra = -99, q = 1, n = 0, sum = 0, token = 0;
  var OPENING = 8, GAP = 15, PULSE = 7;

  function go() {
    root.classList.add('go');               // the words, line and button arrive (see index.html)
    if (!calm) { setTimeout(function () { root.classList.add('lap'); }, 4400); setTimeout(function () { root.classList.remove('lap'); }, 7900); }
  }
  function still() { live = false; cancelAnimationFrame(raf); root.classList.add('still'); go(); }

  function build(fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].forEach(function (x) {
      var sh = gl.createShader(x[0]); gl.shaderSource(sh, x[1]); gl.compileShader(sh); gl.attachShader(p, sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(sh));
    });
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  }

  function texture(min) {
    var x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return x;
  }

  function glow() {
    var w = Math.round(P.w / 4), h = Math.round(P.h / 4), fb = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, glowTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, glowTex, 0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.useProgram(glowProg); gl.viewport(0, 0, w, h);
    gl.uniform2f(gl.getUniformLocation(glowProg, 'R'), w, h); gl.uniform2f(gl.getUniformLocation(glowProg, 'I'), P.w, P.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb);
    gl.useProgram(prog); gl.viewport(0, 0, cv.width, cv.height);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, glowTex);
    gl.activeTexture(gl.TEXTURE0);
  }

  function setup() {
    gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    prog = build(FS); glowProg = build(GS);
    if (!prog || !glowProg) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    ['R', 'I', 'M', 'F', 'H', 'C', 'G', 'L', 'K', 't', 's', 'z', 'pu'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    gl.uniform1i(gl.getUniformLocation(prog, 'B'), 1);
    glowTex = texture(gl.LINEAR); tex = texture(gl.LINEAR_MIPMAP_LINEAR);
    return true;
  }

  function picture() {                     // load the right picture for this screen
    var want = small.matches ? TALL : WIDE, id = ++token, im = new Image();
    im.src = want.src;
    return im.decode().then(function () {
      if (id !== token) return;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      gl.generateMipmap(gl.TEXTURE_2D);
      P = want; glow();
      gl.uniform2f(U.I, P.w, P.h); gl.uniform3fv(U.C, P.c); gl.uniform3fv(U.G, P.tint); gl.uniform2fv(U.L, P.lim);
      gl.uniform1fv(U.K, P.k); gl.uniform2fv(U.F, P.first); gl.uniform2fv(U.H, P.home);
    });
  }

  function size() {
    var d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
    d *= Math.min(1, Math.sqrt(2.8e6 / (w * h * d * d))) * q;
    w = Math.max(1, Math.round(w * d)); h = Math.max(1, Math.round(h * d));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(U.R, w, h);
  }

  function draw(s, t) {
    var e = Math.min(1, s / 5.2); e = 1 - Math.pow(1 - e, 3);
    var g = s < OPENING ? -1 : ((s - OPENING) % GAP) / PULSE, x = (s - extra) / PULSE;
    size();
    gl.uniform1f(U.t, t); gl.uniform1f(U.s, s);
    gl.uniform1f(U.z, 1.042 + .085 * (1 - e) + .018 * open);
    gl.uniform2f(U.M, mx, my);
    gl.uniform2f(U.pu, g < 1 ? g : -1, x < 1 ? x : -1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function frame(now) {
    if (!live) return;
    raf = requestAnimationFrame(frame);
    var raw = now - seen; seen = now;
    // if the device struggles, quietly lower the resolution; as a last resort show the still picture
    if (raw < 200) { sum += raw; if (++n === 45) { var avg = sum / n; n = sum = 0; if (avg > 26) { if (q > .5) q = Math.max(.5, q * .8); else if (avg > 55) return still(); } } }
    var s = (now - t0) / 1000;
    if (now - last < (fine || s < OPENING ? 15 : 31)) return;
    var dt = Math.min(.1, (now - last) / 1000); last = now;
    var k = 1 - Math.exp(-dt * 2.6);
    mx += (tx - mx) * k; my += (ty - my) * k;
    open += ((document.getElementById('dock').classList.contains('open') ? 1 : 0) - open) * (1 - Math.exp(-dt * 1.7));
    if (fine) { root.style.setProperty('--mx', (mx * 5).toFixed(2) + 'px'); root.style.setProperty('--my', (my * 4).toFixed(2) + 'px'); }
    draw(s, s);
  }

  function begin() {
    if (started) return; started = true;
    go();
    if (calm) { draw(99, 6); return; }
    live = true; t0 = last = seen = performance.now(); raf = requestAnimationFrame(frame);
  }

  try { if (!setup()) return still(); } catch (e) { return still(); }

  // wait for the lettering, but never longer than 2.5 seconds
  var fonts = new Promise(function (done) {
    setTimeout(done, 2500);
    var link = document.getElementById('fonts');
    function ready() { link.media = 'all'; document.fonts.load('400 40px "Cormorant Garamond"').then(done, done); }
    if (!link || !document.fonts) return done();
    if (link.sheet && link.media === 'all') ready(); else { link.addEventListener('load', ready); link.addEventListener('error', done); }
  });
  var slow = setTimeout(function () { if (!started) { started = true; still(); } }, 9000);
  Promise.all([picture(), fonts]).then(function () { clearTimeout(slow); begin(); }).catch(function () { clearTimeout(slow); started = true; still(); });

  small.addEventListener('change', function () { picture().then(function () { if (calm) draw(99, 6); }).catch(still); });
  addEventListener('resize', function () { if (calm && started && P) draw(99, 6); });
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); still(); });
  addEventListener('im:pulse', function () { extra = (performance.now() - t0) / 1000; });
  if (fine && !calm) {
    addEventListener('pointermove', function (e) { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    document.addEventListener('mouseleave', function () { tx = ty = 0; });
  }
})();
