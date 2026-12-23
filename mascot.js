// 麻糬：單一 WebGL canvas，用 SDF raymarching 畫出會轉身、變形、換表情的角色
const Mascot = (() => {
  const SIZE = 320; // canvas 的 CSS 尺寸；身體寬約為 0.62 倍
  const cv = document.getElementById('mascot');
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  const FS = `precision highp float;
uniform float res,t,yaw,pitch,roll,d5,d8,happy,sad,blink; uniform vec2 sq;
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hs(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
vec3 loc(vec3 p){p.xy=R(roll)*p.xy;p.xy/=sq;p.yz=R(pitch)*p.yz;p.xz=R(yaw)*p.xz;return p;}
float f(vec3 w){vec3 p=loc(w);float r=length(p.xy),a=atan(p.x,p.y);
 float k=smoothstep(.05,.85,r);
 float rr=.9+k*(d5*cos(5.*a)+d8*cos(8.*a+t*1.6)+.012*sin(3.*a+t*1.3));
 return (length(vec3(p.xy/rr,p.z/.68))-1.)*.5;}
void main(){
 // 手繪感：每秒換 5 次「格」，線條跟著微微抖動
 float ft=floor(t*5.);vec2 u=(gl_FragCoord.xy/res*2.-1.)*1.62; float px=3.24/res;
 if(dot(u,u)>2.5){gl_FragColor=vec4(0);return;}
 u+=.016*(vec2(vn(u*3.2+ft*7.3),vn(u*3.2+ft*3.1+40.))-.5);
 float an=atan(u.x,u.y),th=.021+.009*vn(vec2(an*2.6+ft*3.7,ft*5.)); // 墨線粗細不均
 vec3 p=vec3(u,1.35),best=p;float m=9.,d;
 for(int i=0;i<56;i++){d=f(p);if(d<m){m=d;best=p;}if(d<.0012||p.z<-1.35)break;p.z-=d;}
 float al=1.-smoothstep(th,th+px*.7,m);
 if(al<=0.){gl_FragColor=vec4(0);return;}
 float body=1.-smoothstep(.002,.002+px*.9,m);
 p=best;vec2 e=vec2(.006,0);
 vec3 n=normalize(vec3(f(p+e.xyy)-f(p-e.xyy),f(p+e.yxy)-f(p-e.yxy),f(p+e.yyx)-f(p-e.yyx)));
 float l=dot(n,normalize(vec3(-.45,.75,.6)));
 // 斜斜的蠟筆筆觸
 vec2 hz=vec2(u.x*.8+u.y*.6,u.y*.8-u.x*.6);float cr=vn(hz*vec2(5.,34.)+ft*2.)*.65+vn(hz*vec2(16.,80.)+ft)*.35;
 vec3 INK=vec3(.231,.196,.212),c=vec3(1.,.992,.965);
 c=mix(c,vec3(.74,.75,.95),.85*smoothstep(-.08,.1,(.36-l)*.75-cr*.62));
 vec3 q=loc(p);float w=px*1.3;
 if(q.z>0.){
  float s=q.x<0.?-1.:1.;
  vec2 ck=(vec2(abs(q.x),q.y)-vec2(.47,-.1))/vec2(.17,.105);
  c=mix(c,vec3(.98,.53,.62),.85*smoothstep(-.12,.12,1.05-dot(ck,ck)-cr*.95));
  vec2 g=vec2(q.x-s*.235,q.y-.09);
  vec2 ge=g/vec2(.1,.168*max(.07,1.-blink));
  float open=1.-smoothstep(-w*8.,w*8.,length(ge)-1.);
  float lid=.075-g.y-g.x*s*.75;
  open*=mix(1.,smoothstep(-w,w,lid),sad);
  vec2 h=g-vec2(.02,.07);
  float hl=(1.-smoothstep(.034-w,.034+w,length(h*vec2(1.,.8))))*(1.-smoothstep(.3,.6,blink));
  h=g-vec2(.0,mix(.07,.02,sad)); 
  float arc=abs(g.y+6.5*g.x*g.x-.07)/sqrt(1.+169.*g.x*g.x);
  float hp=(1.-smoothstep(.03-w,.03+w,arc))*(1.-smoothstep(.125-w,.125+w,abs(g.x)));
  float ey=mix(open,hp,smoothstep(.35,.65,happy));
  c=mix(c,INK,ey);
  c=mix(c,vec3(1.),hl*open*(1.-smoothstep(.2,.5,happy)));
 }
 c=mix(INK,c,body);
 gl_FragColor=vec4(min(c,1.)*al,al);
}`;
  const U = {};
  if (gl) {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const k of ['res','t','yaw','pitch','roll','d5','d8','happy','sad','blink','sq']) U[k] = gl.getUniformLocation(pr, k);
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
  let face = 'normal', look = [0, 0], turns = 0, nextBlink = 2, blink = 0, last = 0, T = 0, faceTimer;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function setFace(n, ms) { face = n; for (const k in FACE[n]) S[k].to = FACE[n][k];
    clearTimeout(faceTimer); if (ms) faceTimer = setTimeout(() => setFace('normal'), ms); }
  function place(x, y, s, spin = 0) { S.x.to = x; S.y.to = y; S.s.to = s;
    if (spin && !calm) turns += spin; }
  function snap() { for (const k of ['x','y','s']) { S[k].v = S[k].to; S[k].vel = 0; } }
  function poke() { S.sx.vel += 2.2; S.sy.vel -= 2.6; S.roll.vel += (Math.random() - .5) * 3; }
  function sizePx() { const k = Math.min(2, (devicePixelRatio || 1) * (window.PHONE_SCALE || 1)); const n = Math.round(SIZE * k); if (cv.width !== n) cv.width = cv.height = n; }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.034, (now - last) / 1000 || .016); last = now; T += calm ? 0 : dt;
    S.yaw.to = turns * Math.PI * 2 + look[0]; S.pitch.to = look[1];
    for (const k in S) { const p = S[k]; for (let i = 0; i < 2; i++) { p.vel += ((p.to - p.v) * p.stiff - p.vel * p.damp) * dt / 2; p.v += p.vel * dt / 2; } }
    if (T > nextBlink) { blink = T; nextBlink = T + 2.2 + Math.random() * 3; }
    const b = Math.max(0, 1 - Math.abs((T - blink) - .08) / .08);
    const bob = calm ? 0 : Math.sin(T * 1.9) * 5 * S.s.v;
    cv.style.transform = `translate(${S.x.v - SIZE/2}px,${S.y.v - SIZE/2 + bob}px) scale(${Math.max(.01, S.s.v)})`;
    if (!gl) return;
    sizePx(); gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform1f(U.res, cv.width); gl.uniform1f(U.t, T);
    for (const k of ['yaw','pitch','d5','d8','happy','sad']) gl.uniform1f(U[k], S[k].v);
    gl.uniform1f(U.roll, S.roll.v + (face === 'happy' ? Math.sin(T * 5) * .07 : Math.sin(T * 1.1) * .025));
    gl.uniform1f(U.blink, blink ? b : 0); gl.uniform2f(U.sq, S.sx.v, S.sy.v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  requestAnimationFrame(frame);
  return { SIZE, el: cv, setFace, place, snap, poke, look: (x, y) => look = [x, y], pos: () => ({ x: S.x.v, y: S.y.v, s: S.s.v }) };
})();
