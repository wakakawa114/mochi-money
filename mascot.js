// 麻糬：單一 WebGL canvas，用 SDF raymarching 畫出會轉身、變形、換表情的角色
const Mascot = (() => {
  const SIZE = 320; // canvas 的 CSS 尺寸；身體寬約為 0.62 倍
  const cv = document.getElementById('mascot');
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  // 身體之外的造型一件一段：'d(p)' 是形狀（p 是身體的座標，臉在 z 正面，半徑約 0.9），編號決定顏色。只把穿在身上的編進著色器，沒穿的不花效能
  const FS = L => { const w = WEAR(L), E = w.map(q => q.d || '').join('\n'), C = w.map(q => q.c || '').join('\n'), F = w.map(q => q.f || '').join('\n'); return `precision highp float;
uniform float res,t,yaw,pitch,roll,d5,d8,happy,sad,blink; uniform vec2 sq; uniform vec3 shd;
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hs(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}
vec3 loc(vec3 p){p.xy=R(roll)*p.xy;p.xy/=sq;p.yz=R(pitch)*p.yz;p.xz=R(yaw)*p.xz;return p;}
float el(vec3 p,vec3 r){float k=length(p/r);return k<.001?-min(r.x,min(r.y,r.z)):k*(k-1.)/length(p/(r*r));}
float cap(vec3 p,vec3 a,vec3 b,float r,float q){vec3 e=p-a,d=b-a;float h=clamp(dot(e,d)/dot(d,d),0.,1.);return length(e-d*h)-mix(r,q,h);}
float cone(vec3 p,float h,float a,float b,float r){vec2 q=vec2(length(p.xz),p.y);float k=clamp(q.y/h,0.,1.);float e=(q.x-mix(a,b,k))*h/length(vec2(h,a-b));return length(max(vec2(e,abs(q.y-h*.5)-h*.5),0.))+min(max(e,abs(q.y-h*.5)-h*.5),0.)-r;}
float tor(vec3 p,float r,float q){return length(vec2(length(p.xz)-r,p.y))-q;}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
vec2 U(vec2 a,float d,float i){return d<a.x?vec2(d,i):a;}
vec2 f2(vec3 w){vec3 p=loc(w),m=vec3(abs(p.x),p.yz);float r=length(p.xy),a=atan(p.x,p.y);
 float k=smoothstep(.05,.85,r);
 float rr=.9+k*((d5+${(w.find(q => q.d5)?.d5 || 0).toFixed(3)})*cos(5.*a)+d8*cos(8.*a+t*1.6)+.012*sin(3.*a+t*1.3));
 float b=(length(vec3(p.xy/rr,p.z/.68))-1.)*.5;vec2 h=vec2(b,0.);
${E}
 return h;}
float f(vec3 w){return f2(w).x;}
void main(){
 vec2 u=(gl_FragCoord.xy/res*2.-1.)*1.62; float px=3.24/res;
 if(dot(u,u)>2.6){gl_FragColor=vec4(0);return;}
 vec3 p=vec3(u,1.35),best=p;float m_=9.,d;
 for(int i=0;i<${w.length ? 72 : 56};i++){d=f(p);if(d<m_){m_=d;best=p;}if(d<.0012||p.z<-1.35)break;p.z-=d${w.length ? '*.86' : ''};}
 float al=1.-smoothstep(.002,.002+px*.9,m_);
 if(al<=0.){gl_FragColor=vec4(0);return;}
 p=best;vec2 e=vec2(.006,0);
 vec3 n=normalize(vec3(f(p+e.xyy)-f(p-e.xyy),f(p+e.yxy)-f(p-e.yxy),f(p+e.yyx)-f(p-e.yyx)));
 float l=dot(n,normalize(vec3(-.45,.75,.6)));
 vec3 q=loc(p);float w=px*1.3,id=f2(p).y,s=q.x<0.?-1.:1.;vec3 m=vec3(abs(q.x),q.yz);
 vec3 INK=vec3(.2,.251,.42),K=vec3(1.,.988,.972),D=shd;float dk=.8;
${C}
 // 暗面撒細顆粒，白的麻糬顏色跟著天空，有顏色的用自己的深色
 vec3 c=mix(K,D,dk*smoothstep(0.,.8,.36-l+(hs(gl_FragCoord.xy)-.5)*.55));
 if(q.z>0.&&id<.5){
  vec2 ck=(vec2(m.x,q.y)-vec2(.4,-.06))/vec2(.12,.07);c=mix(c,vec3(1.,.56,.54),.45*(1.-smoothstep(.2,1.2,dot(ck,ck))));
  vec2 g=vec2(q.x-s*.2,q.y-.07);
  vec2 ge=g/vec2(.058,.097*max(.12,1.-blink));
  float open=1.-smoothstep(-w*14.,w*14.,length(ge)-1.);
  float lid=.03-g.y-g.x*s*.75;
  open*=mix(1.,smoothstep(-w,w,lid),sad);
  float arc=abs(g.y+9.*g.x*g.x-.035)/sqrt(1.+324.*g.x*g.x);
  float hp=(1.-smoothstep(.013-w,.013+w,arc))*(1.-smoothstep(.078-w,.078+w,abs(g.x)));
  float ey=mix(open,hp,smoothstep(.35,.65,happy));
  c=mix(c,INK,ey);
${F}
 }
 gl_FragColor=vec4(min(c,1.)*al,al);
}`; };
  const NAMES = ['res','t','yaw','pitch','roll','d5','d8','happy','sad','blink','sq','shd'], ext = gl && gl.getExtension('KHR_parallel_shader_compile'), PR = {}, keyOf = L => Object.keys(LOOKS).map(s => LOOKS[s][L?.[s]] && L[s] !== 'plain' ? L[s] : '').join();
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
  sp('d5',.09,110,9); sp('d8',0,110,9); sp('sx',1,170,9); sp('sy',1,170,9); sp('happy',0,200,24); sp('sad',0,200,24);
  const FACE = {
    normal: { d5:.09, d8:0, sx:1, sy:1, happy:0, sad:0 },
    sad:    { d5:.06, d8:0, sx:1.09, sy:.88, happy:0, sad:1 },
    happy:  { d5:.02, d8:.05, sx:1, sy:1, happy:1, sad:0 },
    wow:    { d5:.03, d8:.045, sx:.98, sy:1.04, happy:0, sad:0 },
  };
  let shade = [1, .8, .72], face = 'normal', look = [0, 0], turns = 0, nextBlink = 2, blink = 0, last = 0, T = 0, faceTimer;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function setFace(n, ms) { face = n; for (const k in FACE[n]) S[k].to = FACE[n][k];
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
    for (const k of ['yaw','pitch','d5','d8','happy','sad']) gl.uniform1f(U[k], S[k].v);
    gl.uniform1f(U.roll, S.roll.v + (face === 'happy' ? Math.sin(T * 5) * .07 : Math.sin(T * 1.1) * .025));
    gl.uniform1f(U.blink, blink ? b : 0); gl.uniform2f(U.sq, S.sx.v, S.sy.v); gl.uniform3fv(U.shd, shade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // 拍一張固定姿勢的（tools/looks.html 做縮圖用）
  function shot(L) { wear(L, true); sizePx(); gl.viewport(0, 0, cv.width, cv.height); gl.uniform1f(U.res, cv.width); gl.uniform1f(U.t, .4); for (const [k, v] of Object.entries({ yaw: -.2, pitch: .04, roll: 0, d5: .09, d8: 0, happy: 0, sad: 0, blink: 0 })) gl.uniform1f(U[k], v); gl.uniform2f(U.sq, 1, 1); gl.uniform3fv(U.shd, shade); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  // 照目前的穿著拍一張，複製到別的 canvas（分享圖片用）；畫面上的下一格就會畫回原來的樣子
  function photo(n, f = 'normal') { if (!gl || !now_) return null; const c = document.createElement('canvas'), F = FACE[f]; c.width = c.height = n; cv.width = cv.height = n; gl.viewport(0, 0, n, n); gl.uniform1f(U.res, n); gl.uniform1f(U.t, .4); for (const [k, v] of Object.entries({ yaw: -.12, pitch: .03, roll: 0, d5: .08, d8: F.d8 * .3, happy: F.happy, sad: F.sad, blink: 0 })) gl.uniform1f(U[k], v); gl.uniform2f(U.sq, F.sx, F.sy); gl.uniform3fv(U.shd, shade); gl.drawArrays(gl.TRIANGLES, 0, 3); c.getContext('2d').drawImage(cv, 0, 0); return c; }
  requestAnimationFrame(frame);
  return { photo, shot, SIZE, el: cv, wear, tall: () => !!(LOOKS.hat[wish.hat] || LOOKS.ear[wish.ear]), setFace, place, snap, poke, tint: c => shade = c, look: (x, y) => look = [x, y], pos: () => ({ x: S.x.v, y: S.y.v, s: S.s.v }) };
})();
