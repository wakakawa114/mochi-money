// 把程式裡還沒包的中文字串包成 $t`…`。用法：node --expose-internals tools/i18n/wrap.js <dry|write> app.js stats.js（資料表的檔案不要用，那裡是 tr(…)）
const acorn=require('internal/deps/acorn/acorn/dist/acorn'),fs=require('fs');const [,,mode,...files]=process.argv;
const CJK=/[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/, HAN=/[\u3400-\u9fff]/, INL=/^\/?(b|a|br)\b/i; const all=new Map();
for(const f of files){const src=fs.readFileSync(f,'utf8');const ast=acorn.parse(src,{ecmaVersion:'latest'});const line=p=>src.slice(0,p).split('\n').length;
 const note=(k,p)=>{if(!all.has(k))all.set(k,[]);all.get(k).push(f.replace('.js','')+':'+line(p))};
 function gen(n){ // 回傳轉換後的原始碼
  if(!n||typeof n.type!=='string')return'';
  if(n.type==='TaggedTemplateExpression'&&n.tag.name==='$t')return src.slice(n.start,n.end);
  if(n.type==='CallExpression'&&['$t','tr'].includes(n.callee.name))return src.slice(n.start,n.end);
  if(n.type==='Literal'&&typeof n.value==='string'&&HAN.test(n.value)){return tpl([n.value],[],n.start,true)}
  if(n.type==='TemplateLiteral'){return tpl(n.quasis.map(q=>q.value.cooked),n.expressions.map(gen),n.start,false,n.quasis.map(q=>q.value.raw))}
  let out='',pos=n.start;const kids=[];for(const k in n){if(k==='type'||k==='start'||k==='end')continue;const v=n[k];if(Array.isArray(v))v.forEach(x=>x&&x.type&&kids.push(x));else if(v&&typeof v.type==='string'&&v.start!=null)kids.push(v)}
  if(n.type==='Property'&&n.shorthand)return n.value.type==='AssignmentPattern'?gen(n.value):src.slice(n.start,n.end);
  kids.sort((a,b)=>a.start-b.start);for(const c of kids){if(c.start<pos)continue;out+=src.slice(pos,c.start)+gen(c);pos=c.end}return out+src.slice(pos,n.end)}
 const eq=s=>s.replace(/\\/g,'\\\\').replace(/`/g,'\\`').replace(/\$\{/g,'\\${').replace(/\n/g,'\\n');
 function tpl(qs,ex,p,lit){let flat=qs[0];const E=[];for(let i=0;i<ex.length;i++){flat+=String.fromCharCode(0xE000+i)+qs[i+1]}
  const isX=c=>c>='\uE000'&&c<='\uF8FF';
  const emit=s=>{let r='';for(const c of s)r+=isX(c)?'${'+ex[c.charCodeAt(0)-0xE000]+'}':eq(c);return r};
  if(!HAN.test(flat)){return lit?JSON.stringify(flat):'`'+emit(flat)+'`'}
  // 切段
  const seg=[];let i=0,buf='';const flush=()=>{if(buf)seg.push([0,buf]);buf=''};
  while(i<flat.length){const c=flat[i];if(c==='<'&&/[a-z\/]/i.test(flat[i+1]||'')){let j=i+1,q='';while(j<flat.length&&(q||flat[j]!=='>')){if(q){if(flat[j]===q)q=''}else if(flat[j]==='"'||flat[j]==="'")q=flat[j];j++}const tag=flat.slice(i,j+1);if(INL.test(tag.slice(1))&&!HAN.test(tag)){buf+=tag}else{flush();seg.push([1,tag])}i=j+1}else{buf+=c;i++}}flush();
  const T=s=>{if(!HAN.test(s))return emit(s);const m=s.match(/^(\s*)([\s\S]*?)(\s*)$/);let body=m[2],a=m[1],z=m[3];let w;while(w=body.match(/^<(a|b)(?: [^>]*)?>([^<]*)<\/\1>$/)){a+=body.slice(0,body.indexOf('>')+1);z='</'+w[1]+'>'+z;body=w[2]}
   let n=0;const key=[...body].map(c=>isX(c)?`{${n++}}`:c).join('');note(key,p);return emit(a)+'${$t`'+emit(body)+'`}'+emit(z)};
  let r=seg.map(([k,s])=>k||/(^|\s)[a-z-]+="/.test(s.replace(/<[^>]*>/g,''))?s.replace(/("|')([^"']*[\u3400-\u9fff][^"']*)\1/g,(_,q,v)=>'\uFFF0'+q+v+q+'\uFFF1').split(/(\uFFF0[^\uFFF1]*\uFFF1)/).map(x=>x[0]==='\uFFF0'?x[1]+T(x.slice(2,-2))+x[1]:emit(x)).join(''):T(s)).join('');
  if(seg.length===1){const m=r.match(/^\$\{(\$t`[\s\S]*`)\}$/);if(m)return m[1]}
  return '`'+r+'`'}
 const out=gen(ast)+(src.slice(ast.end));if(mode==='write')fs.writeFileSync(f,out)}
if(mode==='dry')for(const [k,v] of all)console.log(v.length>1?`×${v.length} `:'',v[0],'|',k.replace(/\n/g,'⏎'));console.error(all.size,'patterns')
