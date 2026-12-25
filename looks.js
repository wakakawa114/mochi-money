// 麻糬的造型目錄：口味 fla、耳朵 ear、頭上 hat、臉上 fac、身上 bod，一格只穿一件。
// n 名字、p 價格（小太陽，0 是一開始就有）、day 要連續打卡幾天才會拿到（不能用換的）。
// 畫法是給 mascot.js 的著色器用的：d 形狀、c 顏色（K 亮面、D 暗面、dk 暗面濃度）、f 畫在臉上。p 是身體的座標：x 右、y 上、z 朝前，身體半徑約 0.9、厚 0.68；m 是左右對稱的 p。
// 形狀的編號：耳朵 1–2、頭上 3–6、臉上 7–8、身上 9–12，沒編號（0）的是身體。改完用 tools/build.sh 重做縮圖 looks.webp。
const LOOKS = (() => {
  const col = (i, k, d, x = '') => `if(abs(id-${i}.)<.1){K=vec3(${k});D=vec3(${d});${x}}`, skin = (k, d, x = '') => `if(id<.5){K=vec3(${k});D=vec3(${d});dk=.75;${x}}`;
  const RED = ['1.,.5,.42', '.78,.25,.27'], GOLD = ['1.,.84,.36', '.94,.56,.2'], TEAL = ['.36,.78,.71', '.13,.52,.5'], LEAF = ['.52,.8,.5', '.24,.55,.38'], WHITE = ['1.,.99,.97', '.82,.8,.88'], NAVY = ['.36,.43,.66', '.2,.25,.42'], BROWN = ['.75,.52,.38', '.5,.31,.26'], PINK = ['1.,.68,.76', '.88,.4,.55'], BLUE = ['.45,.7,.96', '.22,.44,.78'];
  const inner = s => `if(id<.5&&q.z>-.05){float i=${s};K=mix(K,vec3(1.,.7,.72),1.-smoothstep(-.02,.02,i));}`;
  const hat = (y, a, d) => `{vec3 o=p-vec3(0.,${y},0.);o.xy=R(${a})*o.xy;${d}}`;
  // 頭上、身上的花紋要用跟形狀一樣的座標
  const hc = (y, a, d) => `{vec3 o=q-vec3(0.,${y},0.);o.xy=R(${a})*o.xy;${d}}`;
  return {
    fla: {
      plain: { n: '原味', p: 0 },
      berry: { n: '草莓', p: 0, c: skin('1.,.83,.85', '.94,.52,.6') },
      matcha: { n: '抹茶', p: 0, c: skin('.86,.94,.75', '.52,.72,.44') },
      mango: { n: '芒果', p: 40, c: skin('1.,.91,.62', '.96,.66,.28') },
      soda: { n: '蘇打', p: 40, c: skin('.8,.93,1.', '.44,.7,.92') },
      taro: { n: '芋頭', p: 40, c: skin('.89,.85,.99', '.62,.54,.85') },
      sesame: { n: '芝麻', p: 80, c: skin('.95,.94,.94', '.68,.68,.77', 'vec2 g=q.xy*5.4+3.3,i=floor(g);vec2 z=R(hs(i+5.)*3.)*(fract(g)-.5-vec2(hs(i)-.5,hs(i+7.)-.5)*.5);float y=length((q.xy-vec2(0.,.05))/vec2(.5,.2));if(hs(i+3.)>.3&&y>1.)K=mix(K,vec3(.4,.41,.53),1.-smoothstep(.09,.13,length(z*vec2(1.,.55))));') },
      dango: { n: '三色糰子', p: 120, c: skin('1.,.99,.96', '.84,.78,.86', 'float a=smoothstep(.3-w,.3+w,q.y),b=smoothstep(-.3+w,-.3-w,q.y);K=mix(mix(K,vec3(1.,.78,.82),a),vec3(.78,.9,.64),b);D=mix(mix(D,vec3(.93,.5,.6),a),vec3(.47,.68,.4),b);') },
      pudding: { n: '焦糖布丁', p: 120, c: skin('1.,.93,.68', '.95,.7,.36', 'float a=smoothstep(-w,w,q.y-.4-.07*sin(q.x*11.+1.)-.03*sin(q.x*23.));K=mix(K,vec3(.83,.52,.27),a);D=mix(D,vec3(.56,.29,.16),a);') },
      sunset: { n: '夕陽', p: 160, c: skin('1.,.8,.7', '.93,.45,.45', 'float a=smoothstep(-.8,.8,q.y);K=mix(vec3(1.,.64,.62),vec3(1.,.92,.6),a);D=mix(vec3(.72,.38,.66),vec3(.98,.6,.3),a);') },
      rainbow: { n: '彩虹', day: 60, c: skin('1.,.8,.8', '.8,.5,.7', 'float a=q.y*.55+.5;K=.86+.16*cos(6.2832*(a*.82+vec3(.02,.36,.68)));D=K*vec3(.82,.72,.86);') },
      stars: { n: '星空', day: 100, c: skin('.7,.72,.98', '.45,.42,.82', 'float a=smoothstep(-.7,.9,q.y);K=mix(vec3(.93,.72,.92),K,a);vec2 g=q.xy*6.,i=floor(g);vec2 z=abs(fract(g)-.5-vec2(hs(i)-.5,hs(i+7.)-.5)*.5);if(hs(i+3.)>.4)K=mix(K,vec3(1.,.97,.72),1.-smoothstep(.02,.05,z.x*z.y*9.+max(z.x,z.y)*.24-.02));') },
    },
    ear: {
      cat: { n: '貓咪', p: 0, d: 'h.x=sm(h.x,cap(m*vec3(1.,1.,1.5),vec3(.44,.6,0.),vec3(.62,1.06,0.),.23,.035)*.75,.1);', c: inner('cap(vec3(m.xy,0.),vec3(.49,.74,0.),vec3(.6,.99,0.),.1,.015)') },
      bear: { n: '小熊', p: 60, d: 'h.x=sm(h.x,el(m-vec3(.62,.76,0.),vec3(.25,.25,.15)),.06);', c: inner('length(m.xy-vec2(.65,.8))-.13') },
      bunny: { n: '兔兔', p: 80, d: 'h.x=sm(h.x,cap(m*vec3(1.,1.,1.6),vec3(.3,.72,0.),vec3(.42,1.36,0.),.13,.145)*.7,.1);', c: inner('cap(vec3(m.xy,0.),vec3(.34,.92,0.),vec3(.415,1.33,0.),.055,.075)') },
      chick: { n: '小雞', p: 80, d: 'h=U(h,min(cap(p,vec3(0.,.9,0.),vec3(0.,1.24,0.),.07,.035),cap(m,vec3(.05,.9,0.),vec3(.2,1.13,0.),.06,.03)),1.);h=U(h,el(p-vec3(0.,-.045,.68),vec3(.085,.055,.13)),2.);', c: col(1, ...GOLD) + col(2, '1.,.66,.3', '.88,.4,.2') },
      sheep: { n: '綿羊', p: 100, d: 'float A=.5,a2=mod(a+A*.5,A)-A*.5;vec3 z=vec3(sin(a2)*r,cos(a2)*r-.86,p.z);if(p.y>.24)h=U(h,length(z)-.235,1.);h=U(h,el(vec3(R(.5)*(m.xy-vec2(1.,.12)),p.z),vec3(.2,.1,.09)),2.);', c: col(1, ...WHITE) + col(2, '1.,.8,.76', '.85,.55,.56') },
      dino: { n: '恐龍', p: 120, d: 'float A=.5,a2=mod(a+A*.5,A)-A*.5;if(abs(a)<1.26)h=U(h,cap(vec3(sin(a2)*r,cos(a2)*r,p.z*1.3),vec3(0.,.86,0.),vec3(0.,1.2,0.),.15,.02)*.8,1.);', c: col(1, ...TEAL) },
      uni: { n: '獨角獸', p: 160, d: 'h.x=sm(h.x,cap(m*vec3(1.,1.,1.5),vec3(.5,.62,0.),vec3(.66,.98,0.),.16,.04)*.75,.08);h=U(h,cap(p,vec3(0.,.84,.2),vec3(0.,1.42,.3),.12,.015),1.);', c: inner('cap(vec3(m.xy,0.),vec3(.55,.74,0.),vec3(.64,.92,0.),.07,.015)') + col(1, ...GOLD, 'K=mix(K,vec3(1.,.95,.72),smoothstep(.2,.5,sin((q.y+q.x*.5)*44.)));') },
      star: { n: '星星', p: 160, d5: .11 },
      sunny: { n: '向日葵', p: 200, d: 'float A=.5236,a2=mod(a+A*.5,A)-A*.5;h=U(h,el(vec3(sin(a2)*r,cos(a2)*r-1.06,p.z+.1),vec3(.22,.36,.1)),1.);', c: col(1, ...GOLD) },
    },
    hat: {
      sprout: { n: '嫩芽', p: 0, d: 'h=U(h,cap(p,vec3(0.,.86,0.),vec3(.02,1.13,0.),.034,.028),3.);h=U(h,min(el(vec3(R(-.5)*(p.xy-vec2(.2,1.2)),p.z),vec3(.2,.085,.05)),el(vec3(R(.6)*(p.xy-vec2(-.14,1.18)),p.z),vec3(.16,.075,.05))),3.);', c: col(3, ...LEAF) },
      bow: { n: '蝴蝶結', p: 40, d: '{vec3 o=p-vec3(.4,.78,.36);o.xy=R(.5)*o.xy;vec3 v=vec3(abs(o.x),o.yz);h=U(h,max(el(v-vec3(.2,0.,0.),vec3(.24,.21,.1)),abs(v.y)-.04-v.x*.6),3.);h=U(h,length(o)-.09,4.);}', c: col(3, ...PINK) + col(4, '.96,.5,.62', '.78,.3,.46') },
      flower: { n: '小花', p: 40, d: '{vec3 o=(p-vec3(-.44,.7,.36))*.8;float A=1.2566,z=atan(o.x,o.y),y=mod(z+A*.5,A)-A*.5,l=length(o.xy);h=U(h,el(vec3(sin(y)*l,cos(y)*l-.13,o.z),vec3(.095,.12,.05))*1.2,3.);h=U(h,el(o-vec3(0.,0.,.03),vec3(.075,.075,.06))*1.2,4.);}', c: col(3, ...WHITE) + col(4, ...GOLD) },
      mikan: { n: '橘子', p: 60, d: 'h=U(h,el(p-vec3(0.,1.08,0.),vec3(.38,.29,.38)),3.);h=U(h,min(cap(p,vec3(0.,1.34,0.),vec3(.01,1.41,0.),.03,.025),el(vec3(R(-.35)*(p.xy-vec2(.16,1.4)),p.z),vec3(.15,.06,.05))),4.);', c: col(3, '1.,.7,.3', '.92,.42,.16') + col(4, ...LEAF) },
      beret: { n: '貝雷帽', p: 80, d: hat('.8', '.2', 'h=U(h,min(el(o-vec3(.05,.08,0.),vec3(.62,.22,.5)),cap(o,vec3(.05,.27,0.),vec3(.07,.38,0.),.035,.03)),3.);'), c: col(3, ...RED) },
      cap: { n: '棒球帽', p: 80, d: '{vec3 o=p-vec3(0.,.5,-.02);h=U(h,max(el(o,vec3(.76,.6,.66)),-o.y),3.);h=U(h,el(vec3(o.x,R(.3)*(o.yz-vec2(-.02,.7))),vec3(.44,.05,.36)),4.);h=U(h,length(o-vec3(0.,.6,0.))-.055,4.);}', c: col(3, ...BLUE) + col(4, '.3,.54,.88', '.14,.32,.64') },
      straw: { n: '草帽', p: 100, d: hat('.7', '.1', 'h=U(h,el(o,vec3(1.02,.06,.84))*.8,3.);h=U(h,el(o-vec3(0.,.02,0.),vec3(.58,.5,.54)),3.);'), c: col(3, '1.,.88,.58', '.9,.64,.32') + hc('.7', '.1', 'if(abs(id-3.)<.1&&o.y>.05&&o.y<.19){K=vec3(1.,.5,.42);D=vec3(.78,.25,.27);}') },
      beanie: { n: '毛帽', p: 100, d: '{vec3 o=p-vec3(0.,.46,0.);h=U(h,max(el(o,vec3(.84,.74,.72)),.02-o.y),3.);vec2 z=vec2((length(o.xz/vec2(.82,.68))-1.)*.68,o.y-.05-.12*o.x*o.x);h=U(h,length(max(abs(z)-vec2(.03,.06),0.))-.05,4.);h=U(h,length(o-vec3(0.,.84,0.))-.17,5.);}', c: col(3, ...TEAL, 'float g=smoothstep(-w,w,abs(q.y-.84)-.05);K=mix(vec3(1.,.96,.88),K,g);D=mix(vec3(.72,.8,.8),D,g);') + col(4, '1.,.96,.88', '.8,.76,.78', 'K-=.05*step(0.,sin(atan(q.x,q.z)*34.));') + col(5, ...WHITE) },
      party: { n: '派對帽', p: 100, d: hat('.76', '.14', 'h=U(h,cone(o,.64,.38,.02,.015)*.9,3.);h=U(h,length(o-vec3(0.,.68,0.))-.09,4.);'), c: col(3, ...PINK) + hc('.76', '.14', 'if(abs(id-3.)<.1){float g=smoothstep(-.1,.1,sin((o.y+atan(o.x,o.z)*.07)*34.));K=mix(K,vec3(1.,.95,.7),g);D=mix(D,vec3(.95,.68,.4),g);}') + col(4, ...GOLD) },
      santa: { n: '聖誕帽', p: 120, d: '{vec3 o=p-vec3(0.,.54,0.);float y=max(o.y,0.);vec3 v=o;v.x-=y*y*.62;h=U(h,cone(v,.8,.68,.05,.02)*.7,3.);h=U(h,length(vec2((length(o.xz/vec2(.76,.62))-1.)*.62,o.y-.03-.1*o.x*o.x))-.115,4.);h=U(h,length(o-vec3(.46,.78,0.))-.14,4.);}', c: col(3, ...RED) + col(4, ...WHITE) },
      chef: { n: '廚師帽', p: 120, d: '{vec3 o=p-vec3(0.,.74,0.);h=U(h,cone(o,.34,.42,.42,.03),3.);vec3 v=vec3(abs(o.x),o.yz);h=U(h,sm(sm(length(v-vec3(.32,.46,.06))-.23,length(o-vec3(0.,.54,.1))-.24,.05),length(o-vec3(0.,.46,-.15))-.26,.05),3.);}', c: col(3, ...WHITE, 'if(q.y<1.05)K-=.05*step(.4,sin(atan(q.x,q.z)*16.));') },
      phones: { n: '耳機', p: 160, d: 'h=U(h,length(vec2(length(p.xy-vec2(0.,.1))-1.02,p.z)*vec2(1.,.8))-.055+.3*step(p.y,.1),3.);h=U(h,el(m-vec3(.98,.08,0.),vec3(.15,.27,.25)),4.);', c: col(3, ...NAVY) + col(4, ...RED) },
      halo: { n: '光環', p: 200, d: '{vec3 o=p-vec3(0.,1.2,0.);o.yz=R(.3)*o.yz;h=U(h,tor(o,.36,.052),3.);}', c: col(3, '1.,.93,.58', '1.,.72,.3') },
      crown: { n: '皇冠', day: 30, d: '{vec3 o=p-vec3(0.,.76,0.);float A=1.0472,z=atan(o.x,o.z),l=length(o.xz),g=mod(z+A*.5,A)-A*.5,y=.38-.36*abs(g);h=U(h,max(max(abs(l-.44-o.y*.14)-.04,o.y-y)*.72,-o.y-.06),3.);h=U(h,length(vec3(sin(g)*l,o.y-.42,cos(g)*l-.5))-.062,4.);h=U(h,length(vec3(sin(g)*l,o.y-.1,cos(g)*l-.475))-.06,5.);}', c: col(3, ...GOLD) + col(4, '1.,.93,.62', '.96,.66,.28') + col(5, ...RED) },
    },
    fac: {
      blush: { n: '愛心腮紅', p: 0, f: '{vec2 o=(m.xy-vec2(.4,-.07))/.1;o.y=o.y*1.1-.75*sqrt(abs(o.x)+.02)+.35;c=mix(c,vec3(1.,.47,.5),.85*(1.-smoothstep(1.-w*9.,1.+w*9.,length(o))));}' },
      freckle: { n: '雀斑', p: 40, f: '{vec2 o=m.xy-vec2(.36,-.05);float i=min(length(o),min(length(o-vec2(.085,.035)),length(o-vec2(.07,-.055))))-.02;c=mix(c,vec3(.85,.48,.4),.9*(1.-smoothstep(-w,w,i)));}' },
      whisker: { n: '貓鬍鬚', p: 40, f: '{vec2 o=m.xy-vec2(.47,-.05);float i=1.;for(int j=-1;j<2;j++){float k=float(j);vec2 z=o-vec2(0.,k*.075);z=R(-k*.2)*z;i=min(i,length(vec2(max(abs(z.x-.1)-.11,0.),z.y))-.012);}c=mix(c,INK,.85*(1.-smoothstep(-w,w,i)));vec2 g=(q.xy-vec2(0.,-.03))/vec2(.045,.032);c=mix(c,vec3(.95,.5,.5),1.-smoothstep(.8,1.2,length(g)));}' },
      band: { n: 'OK 繃', p: 40, f: '{vec2 o=R(.5)*(q.xy-vec2(.42,.33));float i=length(max(abs(o)-vec2(.12,.025),0.))-.042;c=mix(c,vec3(1.,.76,.52),1.-smoothstep(-w,w,i));i=max(abs(o.x)-.05,abs(o.y)-.067);c=mix(c,vec3(1.,.9,.74),1.-smoothstep(-w,w,i));}' },
      nose: { n: '紅鼻子', p: 60, d: 'h=U(h,length(p-vec3(0.,-.03,.7))-.08,7.);', c: col(7, '1.,.42,.36', '.78,.18,.24') },
      glasses: { n: '圓眼鏡', p: 80, d: 'h=U(h,min(length(vec2(length(m.xy-vec2(.215,.07))-.165,p.z-.71))-.022,min(cap(m,vec3(0.,.1,.73),vec3(.06,.1,.72),.018,.018),cap(m,vec3(.38,.1,.7),vec3(.82,.16,.2),.02,.02))),7.);', c: col(7, ...NAVY) },
      stache: { n: '大鬍子', p: 80, d: '{vec2 o=R(-.42)*(m.xy-vec2(.095,-.095));h=U(h,el(vec3(o,p.z-.67),vec3(.145,.07,.06)),7.);}', c: col(7, ...BROWN) },
      shades: { n: '墨鏡', p: 120, d: 'h=U(h,min(el(m-vec3(.225,.06,.69),vec3(.185,.145,.06)),min(cap(m,vec3(0.,.12,.73),vec3(.1,.12,.72),.025,.025),cap(m,vec3(.36,.12,.68),vec3(.82,.18,.2),.024,.024))),7.);', c: col(7, '.3,.35,.55', '.16,.2,.36', 'K=mix(K,vec3(.75,.85,1.),1.-smoothstep(.02,.03+w,abs(q.x-s*.22+q.y*.5-.09)));') },
    },
    bod: {
      bowtie: { n: '領結', p: 40, d: '{vec3 v=m-vec3(0.,-.36,.64);h=U(h,max(el(v-vec3(.17,0.,0.),vec3(.2,.17,.08)),abs(v.y)-.04-v.x*.5),9.);h=U(h,length(v)-.075,10.);}', c: col(9, ...BLUE) + col(10, '.32,.56,.88', '.16,.34,.66') },
      bell: { n: '鈴鐺', p: 60, d: 'h=U(h,length(vec2((length(p.xz/vec2(.81,.6))-1.)*.6,p.y+.47+.09*p.z-.26*p.x*p.x))-.05,9.);h=U(h,length(p-vec3(0.,-.62,.6))-.125,10.);', c: col(9, ...RED) + col(10, ...GOLD, 'if(q.z>.5&&(abs(q.y+.62)<.013||length(vec2(q.x,q.y+.665))<.024||(abs(q.x)<.011&&q.y<-.665))){K=vec3(.55,.32,.2);D=K;}') },
      scarf: { n: '圍巾', p: 80, d: 'h=U(h,length(vec2((length(p.xz/vec2(.76,.58))-1.)*.58,(p.y+.47+.1*p.z-.3*p.x*p.x)*.72))-.12,9.);h=U(h,el(vec3(R(-.2)*(p.xy-vec2(.36,-.74)),p.z-.56),vec3(.13,.27,.07)),10.);', c: col(9, ...RED, 'float g=smoothstep(.1,.3,sin(atan(q.x,q.z)*13.));K=mix(K,vec3(1.,.93,.8),g);D=mix(D,vec3(.85,.66,.6),g);') + col(10, ...RED, 'float g=smoothstep(.1,.3,sin((q.y-q.x*.2)*30.));K=mix(K,vec3(1.,.93,.8),g);D=mix(D,vec3(.85,.66,.6),g);') },
      tie: { n: '領帶', p: 80, d: '{vec3 v=p-vec3(0.,-.32,.64);h=U(h,el(v,vec3(.095,.065,.06)),10.);float y=clamp(-v.y/.42,0.,1.);v.z+=y*y*.16;h=U(h,max(max(abs(v.x)-.055-.08*y,abs(v.z)-.04),max(v.y+.03,-v.y-.44+abs(v.x)*1.1))*.75,9.);}', c: col(9, ...TEAL, 'float g=smoothstep(.2,.5,sin((q.y+q.x*.8)*46.));K=mix(K,vec3(1.,.95,.75),g);') + col(10, '.25,.66,.61', '.1,.42,.42') },
      bib: { n: '吊帶褲', p: 120, c: 'if(id<.5){float a=q.y+.42,g=min(a,q.z>0.?max(abs(q.x)-.34,q.y+.24):1.);g=min(g,max(max(abs(m.x-.3-1.05*(q.y+.26))-.065,-.3-q.y),q.y-.6));float y=(1.-smoothstep(-w,w,g));if(y>.5){K=vec3(.5,.7,.95);D=vec3(.26,.42,.74);dk=.8;if(q.z>0.){if(length(m.xy-vec2(.27,-.31))<.042){K=vec3(1.,.88,.5);D=K*.9;}vec2 o=abs(q.xy-vec2(0.,-.47))-vec2(.13,.09);float z=max(o.x,o.y);if(abs(z)<.01)K=vec3(.85,.93,1.);}}}' },
      cape: { n: '披風', p: 160, d: '{vec3 o=p-vec3(0.,-.16,-.42);float z=.7+.42*smoothstep(.5,-.8,o.y);h=U(h,max(max((length(vec2(o.x/z,o.z/.5))-1.)*.34,abs(o.y+.12)-.66+.12*o.x*o.x+.03*cos(o.x*9.)),p.z+.12)*.7,9.);h=U(h,length(vec2((length(p.xz/vec2(.81,.6))-1.)*.6,p.y+.44+.09*p.z-.26*p.x*p.x))-.045,9.);h=U(h,el(p-vec3(0.,-.5,.62),vec3(.1,.1,.05)),10.);}', c: col(9, ...RED, 'K-=.06*step(.3,sin(q.x*16.));') + col(10, ...GOLD) },
      ring: { n: '游泳圈', p: 160, d: 'h=U(h,length(vec2((length(p.xz/vec2(.93,.74))-1.)*.74,p.y+.5+.16*p.z-.2*p.x*p.x))-.2,9.);', c: col(9, ...WHITE, 'float g=smoothstep(-.06,.06,sin(atan(q.x,q.z)*4.+.8));K=mix(K,vec3(1.,.56,.48),g);D=mix(D,vec3(.8,.3,.3),g);') },
    },
  };
})();
const WEAR = L => Object.keys(LOOKS).map(s => LOOKS[s][L?.[s]]).filter(Boolean).filter(q => q.d || q.c || q.f || q.d5);
