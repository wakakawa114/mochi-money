// 麻糬：單一 WebGL canvas，用 SDF raymarching 畫出會轉身、變形、換表情的角色
const Mascot = (() => {
  const SIZE = 320; // canvas 的 CSS 尺寸；身體寬約為 0.62 倍
  const cv = document.getElementById('mascot');
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  // 臉有兩種（換裝裡的眼睛可以選），兩種都有全部的表情
  // 其他表情用 look 編號：1 嚇到 2 傻眼 3 愛心眼 4 大哭 5 生氣 6 眨眼 7 睡著 8 癢到不行 9 得意；mk 是換過去的程度
  const EYES = { /* 兩顆小橢圓，沒有嘴巴，表情都靠眼睛和眉毛 */ plain: `  vec2 ck=(vec2(m.x,q.y)-vec2(.4,-.06))/vec2(.122,.08);float pk=1.-smoothstep(.2,1.2,dot(ck,ck));c=mix(c,vec3(1.,.62,.62),.4*pk);
  vec2 g=vec2(q.x-s*.2,q.y-.1),e=vec2(m.x-.2,g.y);
  float open=dt(g,vec2(.058,.097*n1),w)*mix(1.,smoothstep(-w,w,.03-g.y-g.x*s*.6),sad);
  c=mix(c,INK,mix(open,ar(e-vec2(0.,.05),-9.8,.079,.014,w),smoothstep(.35,.65,happy)));
  if(mk>.01){vec3 z=c0;float I=0.;
   if(look<1.5){z=mix(z,vec3(1.,.62,.62),.3*pk);I=dt(e,vec2(.06,.107*n1),w)+ar(e-vec2(.02,.197),-2.6,.075,.014,w);}
   else if(look<2.5){z=mix(z,vec3(1.,.62,.62),.4*pk);I=dt(e,vec2(.061,.082),w)*(1.-smoothstep(-w,w,g.y-.012+.1*blink))+sg(e,vec2(-.07,.012),vec2(.075,.012),.014,w);}
   else if(look<3.5){z=mix(z,vec3(1.,.55,.58),.6*pk);vec2 k=e/(.1+.006*sin(t*7.));k.y=k.y*1.08-.72*sqrt(abs(k.x)+.02)+.3;z=mix(z,vec3(1.,.4,.45),1.-smoothstep(1.-w*10.,1.+w*10.,length(k)));z=mix(z,vec3(1.),dt(g-vec2(-.037,.036),vec2(.018,.015),w));}
   else if(look<4.5){z=mix(z,vec3(1.,.55,.58),.6*pk);I=ar(e-vec2(0.,-.01),6.5,.07,.016,w)+sg(e,vec2(-.075,.13),vec2(.04,.09),.013,w);float d=fract(t*.55);
    z=mix(z,vec3(.62,.83,1.),(1.-smoothstep(.034-w,.034+w,abs(e.x-.008)))*smoothstep(-w,w,-.0-e.y+6.5*e.x*e.x)*smoothstep(-.33-w,-.33+w,e.y));z=mix(z,vec3(.62,.83,1.),dt(e-vec2(.008,-.33),vec2(.047,.036+.008*sin(t*6.)),w));z=mix(z,vec3(1.),.7*dt(e-vec2(.008,-.05-.25*d),vec2(.012,.028),w));}
   else if(look<5.5){z=mix(z,vec3(1.,.45,.42),.75*pk);I=dt(e,vec2(.06,.092*n1),w)*(1.-smoothstep(-w,w,e.y-.028-.6*e.x))+sg(e,vec2(-.075,.004),vec2(.07,.094),.017,w);}
   else if(look<6.5){z=mix(z,vec3(1.,.6,.6),.5*pk);if(s<0.)I=dt(e,vec2(.058,.097*n1),w);else I=ar(e-vec2(0.,.04),-9.,.079,.015,w);}
   else if(look<7.5){z=mix(z,vec3(1.,.62,.62),.45*pk);I=ar(e-vec2(0.,-.03),6.,.07,.015,w);}
   else if(look<8.5){z=mix(z,vec3(1.,.55,.55),.6*pk);I=max(sg(e,vec2(.065,.07),vec2(-.055,.0),.017,w),sg(e,vec2(.065,-.07),vec2(-.055,.0),.017,w));}
   else{z=mix(z,vec3(1.,.62,.62),.45*pk);I=dt(g-vec2(.022,.0),vec2(.05,.085),w)*(1.-smoothstep(-w,w,g.y-.026+.1*blink))+sg(g,vec2(-.07,.026),vec2(.08,.026),.015,w);}
   z=mix(z,INK,clamp(I,0.,1.));c=mix(c,z,mk);}
`, /* 大橢圓、有亮點，還有嘴巴 */ big: `  vec2 ck=(vec2(m.x,q.y)-vec2(.46,-.1))/vec2(.122,.08);float pk=1.-smoothstep(.2,1.2,dot(ck,ck));c=mix(c,vec3(1.,.62,.62),.4*pk);
  vec2 g=vec2(q.x-s*.27,q.y-.1),e=vec2(m.x-.27,g.y);
  float open=dt(g,vec2(.09,.146*n1),w)*mix(1.,smoothstep(-w,w,.03-g.y-g.x*s*.6),sad);
  c=mix(c,INK,mix(open,ar(e-vec2(0.,.05),-6.3,.09,.02,w),smoothstep(.35,.65,happy)));
  c=mix(c,vec3(1.),dt(g-vec2(.02,.061-.09*sad),vec2(.034,.04),w)*open*(1.-happy)*(1.-smoothstep(.3,.6,blink)));
  vec2 o=vec2(q.x,q.y+.085);c=mix(c,INK,ar(o,mix(4.,-3.2,sad),.085,.015,w)*(1.-happy));
  vec4 y=om(o-vec2(0.,.016),vec2(.105,.115),w);c=mix(c,y.rgb,y.a*happy);
  if(mk>.01){vec3 z=c0;float I=0.;vec4 M=vec4(0.);vec2 v=o;float lit=0.;
   if(look<1.5){z=mix(z,vec3(1.,.62,.62),.3*pk);I=dt(e,vec2(.094,.16*n1),w)+ar(e-vec2(.02,.246),-2.6,.075,.014,w);lit=dt(g-vec2(.02,.067),vec2(.036,.042),w);M=vec4(.62,.2,.25,dt(o+vec2(0.,.035),vec2(.048,.062),w));}
   else if(look<2.5){z=mix(z,vec3(1.,.62,.62),.4*pk);I=dt(e,vec2(.095,.124),w)*(1.-smoothstep(-w,w,g.y-.012+.1*blink))+sg(e,vec2(-.115,.012),vec2(.125,.012),.017,w)+sg(o,vec2(-.055,-.02),vec2(.065,.012),.015,w);}
   else if(look<3.5){z=mix(z,vec3(1.,.55,.58),.6*pk);vec2 k=e/(.125+.008*sin(t*7.));k.y=k.y*1.08-.72*sqrt(abs(k.x)+.02)+.3;z=mix(z,vec3(1.,.4,.45),1.-smoothstep(1.-w*8.,1.+w*8.,length(k)));lit=0.;z=mix(z,vec3(1.),dt(g-vec2(-.045,.045),vec2(.024,.02),w));M=om(o-vec2(0.,.01),vec2(.095,.115),w);}
   else if(look<4.5){z=mix(z,vec3(1.,.55,.58),.6*pk);I=ar(e-vec2(0.,-.01),4.5,.1,.02,w)+sg(e,vec2(-.1,.15),vec2(.05,.105),.014,w);float d=fract(t*.55);
    z=mix(z,vec3(.62,.83,1.),(1.-smoothstep(.042-w,.042+w,abs(e.x-.012)))*smoothstep(-w,w,-.0-e.y+4.5*e.x*e.x)*smoothstep(-.33-w,-.33+w,e.y));z=mix(z,vec3(.62,.83,1.),dt(e-vec2(.012,-.33),vec2(.055,.04+.008*sin(t*6.)),w));z=mix(z,vec3(1.),.7*dt(e-vec2(.012,-.05-.25*d),vec2(.014,.03),w));
    M=vec4(.62,.2,.25,dt(o+vec2(0.,.03),vec2(.075,.055),w)*smoothstep(-w,w,o.y+.075-.9*abs(o.x)*abs(o.x)*8.));}
   else if(look<5.5){z=mix(z,vec3(1.,.45,.42),.75*pk);I=dt(e,vec2(.088,.132*n1),w)*(1.-smoothstep(-w,w,e.y-.035-.5*e.x))+sg(e,vec2(-.115,.0),vec2(.1,.105),.018,w)+ar(o+vec2(0.,.0),-6.5,.065,.016,w);lit=dt(g-vec2(-.02,.0),vec2(.022),w);}
   else if(look<6.5){z=mix(z,vec3(1.,.6,.6),.5*pk);if(s<0.){I=dt(e,vec2(.09,.146*n1),w);lit=dt(g-vec2(.02,.061),vec2(.034,.04),w);}else I=ar(e-vec2(0.,.035),-5.,.105,.02,w);
    vec2 k=o-vec2(.035,-.035);z=mix(z,vec3(1.,.55,.55),dt(k,vec2(.04,.052),w)*(1.-smoothstep(-w,w,k.y-.012)));I+=ar(o,4.,.09,.015,w);}
   else if(look<7.5){z=mix(z,vec3(1.,.62,.62),.45*pk);I=ar(e-vec2(0.,-.03),4.,.095,.018,w);M=vec4(.62,.2,.25,dt(o+vec2(0.,.03),vec2(.028)*(1.+.25*sin(t*1.8)),w));}
   else if(look<8.5){z=mix(z,vec3(1.,.55,.55),.6*pk);I=max(sg(e,vec2(.09,.085),vec2(-.075,.0),.02,w),sg(e,vec2(.09,-.085),vec2(-.075,.0),.02,w));M=om(o-vec2(0.,.01),vec2(.09,.1),w);}
   else{z=mix(z,vec3(1.,.62,.62),.45*pk);I=dt(g-vec2(.05,.0),vec2(.066,.09),w)*(1.-smoothstep(-w,w,g.y-.03+.1*blink))+sg(g,vec2(-.115,.03),vec2(.125,.03),.018,w)+ar(o-vec2(.02,-.015),5.,.1,.016,w);}
   z=mix(z,INK,clamp(I,0.,1.));z=mix(z,vec3(1.),clamp(lit,0.,1.)*(1.-smoothstep(.3,.6,blink)));z=mix(z,M.rgb,M.a);c=mix(c,z,mk);}
` };
  // 身體之外的造型一件一段：'d(p)' 是形狀（p 是身體的座標，臉在 z 正面，半徑約 0.9），編號決定顏色。只把穿在身上的編進著色器，沒穿的不花效能
  // 身體在一個壓扁的座標裡（高度 0.94 倍），造型跟著一起壓；臉和臉上的東西不壓，用 fp／fq（真正的比例，眼睛在 x ±0.2、y 0.1）
  const FS = L => { const w = WEAR(L), fc = LOOKS.fac[L?.fac], ws = fc?.eye && L?.eye === 'big' ? 'm.x=max(m.x-.075,0.);' : '', /* 大眼睛隔得比較開，眼鏡和腮紅跟著往外 */ E = w.map(q => q.d ? q === fc ? `{vec3 p=fp,m=vec3(abs(fp.x),fp.yz);${ws}${q.d}}` : q.d : '').join('\n'), C = w.map(q => q.c ? q === fc ? `{vec3 q=fq,m=vec3(abs(fq.x),fq.yz);${ws}${q.c}}` : q.c : '').join('\n'), F = w.map(q => q.f ? `{${q === fc ? ws : ''}${q.f}}` : '').join('\n'); return `precision highp float;
uniform float res,t,yaw,pitch,roll,d8,happy,sad,blink,look,mk,ids; uniform vec2 sq; uniform vec3 shd;
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hs(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}
vec3 loc(vec3 p){p.xy=R(roll)*p.xy;p.xy/=sq;p.yz=R(pitch)*p.yz;p.xz=R(yaw)*p.xz;return p/vec3(1.01,.94,1.);}
vec3 fac(vec3 p){return p*vec3(.9487,.94,1.)+vec3(0.,.1,0.);}
float el(vec3 p,vec3 r){float k=length(p/r);return k<.001?-min(r.x,min(r.y,r.z)):k*(k-1.)/length(p/(r*r));}
float cap(vec3 p,vec3 a,vec3 b,float r,float q){vec3 e=p-a,d=b-a;float h=clamp(dot(e,d)/dot(d,d),0.,1.);return length(e-d*h)-mix(r,q,h);}
float cone(vec3 p,float h,float a,float b,float r){vec2 q=vec2(length(p.xz),p.y);float k=clamp(q.y/h,0.,1.);float e=(q.x-mix(a,b,k))*h/length(vec2(h,a-b));return length(max(vec2(e,abs(q.y-h*.5)-h*.5),0.))+min(max(e,abs(q.y-h*.5)-h*.5),0.)-r;}
float tor(vec3 p,float r,float q){return length(vec2(length(p.xz)-r,p.y))-q;}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float dt(vec2 p,vec2 r,float w){return 1.-smoothstep(-w,w,(length(p/r)-1.)*min(r.x,r.y));}
float ar(vec2 p,float k,float l,float q,float w){float x=clamp(p.x,-l,l);return 1.-smoothstep(q-w,q+w,length(vec2(p.x-x,(p.y-k*x*x)/sqrt(1.+4.*k*k*x*x))));}
float sg(vec2 p,vec2 a,vec2 b,float q,float w){vec2 e=p-a,d=b-a;return 1.-smoothstep(q-w,q+w,length(e-d*clamp(dot(e,d)/dot(d,d),0.,1.)));}
// 張開的嘴：上緣平的半圓，裡面有舌頭
vec4 om(vec2 p,vec2 r,float w){return vec4(mix(vec3(.62,.2,.25),vec3(1.,.52,.5),smoothstep(-r.y*.35,-r.y*.7,p.y)),dt(p,r,w)*(1.-smoothstep(-w,w,p.y+2.*p.x*p.x-.012)));}
vec2 U(vec2 a,float d,float i){return d<a.x?vec2(d,i):a;}
// f2 裡面：身體是一團有點像雲的麻糬，圓圓的底加上頭頂鼓起的三個弧，弧會慢慢地一脹一縮
vec2 f2(vec3 w){vec3 p=loc(w),m=vec3(abs(p.x),p.yz),fp=fac(p);float r=length(p.xy),a=atan(p.x,p.y),u=d8+.008*sin(t*1.5);
 float b=(length((p+vec3(0.,.16,0.))/vec3(.94,.72,.68))-1.)*.5;
 b=sm(b,(length((p-vec3(0.,.36,0.))*vec3(1.,1.,.87))-.5-u)*.72,.09);b=sm(b,(length((m-vec3(.46,.13,0.))*vec3(1.,1.,.87))-.45+u*.6)*.72,.09);vec2 h=vec2(b,0.);
${E}
 return h;}
float f(vec3 w){return f2(w).x;}
void main(){
 vec2 u=(gl_FragCoord.xy/res*2.-1.)*1.62; float px=3.24/res;
 if(dot(u,u)>2.6){gl_FragColor=vec4(0);return;}
 vec3 p=vec3(u,1.35),best=p;float m_=9.,d;
 for(int i=0;i<${w.length ? 72 : 60};i++){d=f(p);if(d<m_){m_=d;best=p;}if(d<.0012||p.z<-1.35)break;p.z-=d*${w.length ? '.8' : '.95'};}
 float al=1.-smoothstep(.002,.002+px*.9,m_);
 if(al<=0.){gl_FragColor=vec4(0);return;}
 p=best;vec2 e=vec2(.006,0);
 vec3 n=normalize(vec3(f(p+e.xyy)-f(p-e.xyy),f(p+e.yxy)-f(p-e.yxy),f(p+e.yyx)-f(p-e.yyx)));
 float l=dot(n,normalize(vec3(-.45,.75,.6)));
 vec3 q=loc(p);float w=px*1.3,id=f2(p).y,s=q.x<0.?-1.:1.;vec3 m=vec3(abs(q.x),q.yz),fq=fac(q);
 vec3 INK=vec3(.2,.251,.42),K=vec3(1.,.988,.972),D=shd;float dk=.8;
${C}
 // 暗面撒細顆粒，白的麻糬顏色跟著天空，有顏色的用自己的深色
 vec3 c=mix(K,D,dk*smoothstep(0.,.8,.36-l+(hs(gl_FragCoord.xy)-.5)*.55));
 if(q.z>0.&&id<.5){q=fq;m=vec3(abs(q.x),q.yz);
  vec3 c0=c;float n1=1.-blink*.9;
${EYES[LOOKS.eye[L?.eye] ? L.eye : 'plain']}${F}
 }
 if(ids>.5){gl_FragColor=al<.5?vec4(0):vec4(floor(id+.5)*16./255.,0.,0.,1.);return;}
 gl_FragColor=vec4(min(c,1.)*al,al);
}`; };
  const NAMES = ['res','t','yaw','pitch','roll','d8','happy','sad','blink','look','mk','sq','shd','ids'], ext = gl && gl.getExtension('KHR_parallel_shader_compile'), PR = {}, keyOf = L => Object.keys(LOOKS).map(s => LOOKS[s][L?.[s]] && L[s] !== 'plain' ? L[s] : '').join();
  let U = {}, now_ = null, want = '', wish = {};
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  // 一套造型一個著色器，第一次穿才編；手機支援的話在背景編好才換上，畫面不會頓
  function prog(L) { const k = keyOf(L); if (PR[k]) return PR[k]; const p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'), b = sh(gl.FRAGMENT_SHADER, FS(L));
    gl.attachShader(p, a); gl.attachShader(p, b); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return PR[k] = { k, p, b }; }
  const ready = q => !ext || gl.getProgramParameter(q.p, ext.COMPLETION_STATUS_KHR);
  function use(q) { if (!q.U) { if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) { console.error(gl.getShaderInfoLog(q.b)); q.bad = true; return false; } q.U = {}; for (const k of NAMES) q.U[k] = gl.getUniformLocation(q.p, k); } gl.useProgram(q.p); U = q.U; now_ = q; return true; }
  function wear(L, sync) { wish = { ...L }; if (!gl) return; const q = prog(L); want = q.k; if ((sync || !now_) && !q.bad) use(q); }
  if (gl) {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  } else cv.style.background = 'radial-gradient(circle,#fff 0 58%,transparent 60%)';

  // 每個參數都是一條彈簧
  const S = {}; const sp = (k, v, stiff = 120, damp = 15) => S[k] = { v, to: v, vel: 0, stiff, damp };
  sp('x',195,95,16); sp('y',270,95,16); sp('s',.9,95,16);
  sp('yaw',0,60,12); sp('pitch',0,60,12); sp('roll',0,80,9);
  sp('d8',0,110,9); sp('sx',1,170,9); sp('sy',1,170,9); sp('happy',0,200,24); sp('sad',0,200,24); sp('mk',0,260,30);
  // look 是著色器裡的表情編號；沒寫的是平常、開心、難過這三張基本的
  const F = (sx, sy, look = 0, o) => ({ d8: 0, sx, sy, happy: 0, sad: 0, mk: look ? 1 : 0, look, ...o });
  const FACE = {
    normal: F(1, 1), sad: F(1.07, .9, 0, { sad: 1 }), happy: F(1, 1, 0, { d8: .02, happy: 1 }),
    wow: F(.95, 1.08, 1), meh: F(1.04, .95, 2), love: F(1, 1.02, 3, { d8: .025 }), cry: F(1.07, .91, 4), mad: F(1.06, .97, 5, { d8: .03 }),
    wink: F(1, 1, 6, { d8: .015 }), sleep: F(1.07, .91, 7), tick: F(1.03, .97, 8, { d8: .02 }), smug: F(1.02, .99, 9),
  };
  let shade = [1, .8, .72], face = 'normal', look = [0, 0], turns = 0, nextBlink = 2, blink = 0, last = 0, T = 0, faceTimer;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let kind = 0; function setFace(n, ms) { face = n; for (const k in FACE[n]) if (S[k]) S[k].to = FACE[n][k]; if (FACE[n].look) kind = FACE[n].look; /* 換回平常時，舊的那張先留著慢慢淡掉 */
    clearTimeout(faceTimer); if (ms) faceTimer = setTimeout(() => setFace('normal'), ms); }
  function place(x, y, s, spin = 0) { S.x.to = x; S.y.to = y; S.s.to = s;
    if (spin && !calm) turns += spin; }
  function snap() { for (const k of ['x','y','s']) { S[k].v = S[k].to; S[k].vel = 0; } }
  function poke() { S.sx.vel = 2.2; S.sy.vel = -2.6; S.roll.vel = (Math.random() - .5) * 3; }
  function sizePx() { const k = Math.min(2, (devicePixelRatio || 1) * (window.PHONE_SCALE || 1)); const n = Math.round(SIZE * k * (S.s.to < .5 ? .5 : 1)); /* 縮在頂端時不用畫那麼細 */ if (cv.width !== n) cv.width = cv.height = n; }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.034, (now - last) / 1000 || .016); last = now; T += calm ? 0 : dt;
    S.yaw.to = turns * Math.PI * 2 + look[0]; S.pitch.to = look[1];
    for (const k in S) { const p = S[k]; for (let i = 0; i < 2; i++) { p.vel += ((p.to - p.v) * p.stiff - p.vel * p.damp) * dt / 2; p.v += p.vel * dt / 2; } }
    if (T > nextBlink) { blink = T; nextBlink = T + 2.2 + Math.random() * 3; }
    const b = Math.max(0, 1 - Math.abs((T - blink) - .08) / .08);
    const bob = calm ? 0 : Math.sin(T * 1.9) * 5 * S.s.v;
    cv.style.transform = `translate(${S.x.v - SIZE/2}px,${S.y.v - SIZE/2 + bob}px) scale(${Math.max(.01, S.s.v)})`;
    if (!gl) return; if (!now_) wear(wish); if (want !== now_?.k && PR[want] && !PR[want].bad && ready(PR[want])) use(PR[want]); if (!now_) return;
    sizePx(); gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform1f(U.res, cv.width); gl.uniform1f(U.t, T);
    gl.uniform1f(U.look, kind); for (const k of ['yaw','pitch','d8','happy','sad','mk']) gl.uniform1f(U[k], S[k].v);
    gl.uniform1f(U.roll, S.roll.v + (face === 'happy' || face === 'love' || face === 'tick' ? Math.sin(T * 5) * .07 : face === 'mad' ? Math.sin(T * 26) * .012 : Math.sin(T * 1.1) * .025));
    gl.uniform1f(U.blink, blink ? b : 0); gl.uniform2f(U.sq, S.sx.v, S.sy.v); gl.uniform3fv(U.shd, shade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // 拍一張固定姿勢的（tools/looks.html 做縮圖用）
  function shot(L) { wear(L, true); sizePx(); gl.viewport(0, 0, cv.width, cv.height); gl.uniform1f(U.res, cv.width); gl.uniform1f(U.t, .4); for (const [k, v] of Object.entries({ yaw: -.2, pitch: .04, roll: 0, d8: 0, happy: 0, sad: 0, blink: 0, look: 0, mk: 0 })) gl.uniform1f(U[k], v); gl.uniform2f(U.sq, 1, 1); gl.uniform3fv(U.shd, shade); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  // 照目前的穿著拍一張（o.ids：不拍顏色，拍每一塊的編號，doodle.js 描線用），複製到別的 canvas（分享圖片用）；畫面上的下一格就會畫回原來的樣子
  function photo(n, f = 'normal', o = {}) { if (!gl || !now_) return null; const c = document.createElement('canvas'), F = FACE[f]; c.width = c.height = n; cv.width = cv.height = n; gl.viewport(0, 0, n, n); gl.uniform1f(U.res, n); gl.uniform1f(U.t, .4); for (const [k, v] of Object.entries({ yaw: -.12, pitch: .03, roll: 0, d8: F.d8 * .3, happy: F.happy, sad: F.sad, blink: 0, look: F.look, mk: F.mk, ids: 0, ...o })) gl.uniform1f(U[k], v); gl.uniform2f(U.sq, 1 + (F.sx - 1) * .2, 1 + (F.sy - 1) * .2); /* 不會動的圖裡壓扁只會看起來矮，留一點點就好 */ gl.uniform3fv(U.shd, shade); gl.drawArrays(gl.TRIANGLES, 0, 3); c.getContext('2d').drawImage(cv, 0, 0); gl.uniform1f(U.ids, 0); return c; }
  requestAnimationFrame(frame);
  const nod = () => { S.sx.vel = .9; S.sy.vel = -1.1; }; // 按數字時輕輕點一下
  return { nod, face: () => face, photo, shot, SIZE, el: cv, wear, tall: () => !!(LOOKS.hat[wish.hat] || LOOKS.ear[wish.ear]), top: () => topOf(wish), setFace, place, snap, poke, tint: c => shade = c, look: (x, y) => look = [x, y], pos: () => ({ x: S.x.v, y: S.y.v, s: S.s.v }) };
})();
