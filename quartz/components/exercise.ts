// 연습문제 입력폼 (2026-12-05)
// 노트에 쓰는 표시:
//   ___ (밑줄 3~7개)   → 채점하는 빈칸. 정답은 바로 뒤 "> [!answer]- 정답" 의 번호 목록 (순서대로, "a / b" 는 둘 다 정답)
//   ________ (8개 이상) → 자유롭게 쓰는 칸 (채점 안 함)
//   ✏️ ________ 만 있는 줄 → 여러 줄 쓰는 칸
//   > [!answer]- 예시 답 → 정답 확인을 누르면 보이는 예문
// 페이지 맨 아래: 정답 확인 · 다시 풀기. 쓴 답은 이 브라우저에 저장됨.

export const EXERCISE_CSS = `
.callout[data-callout="answer"]{display:none}
article.ex-shown .callout[data-callout="answer"]{display:block}
.ex-in{font:inherit;color:var(--dark);background:#fff;border:0;border-bottom:1.5px solid var(--gray);border-radius:0;padding:0 4px;margin:0 2px;min-width:3.5em;outline:none;transition:border-color .15s,background .15s}
.ex-in:focus{border-bottom-color:var(--secondary);background:var(--block,#f7f7f7)}
.ex-blank{width:4.8em;margin-left:0}
.ex-free{width:min(16em,100%)}
td .ex-free,.ex-cell{width:100%;min-width:5em;margin:0}
.ex-area{display:block;width:100%;min-height:4.5em;margin:.4em 0;border:1px solid var(--lightgray);border-radius:6px;padding:6px 8px;resize:vertical;line-height:1.5}
.ex-area:focus{border-color:var(--secondary)}
.ex-in.ok{border-bottom-color:#2A9D8F;background:#e9f6f4}
.ex-in.bad{border-bottom-color:#E07A5F;background:#fcefeb}
.ex-fix{color:#2A9D8F;font-size:.85em;margin:0 4px 0 2px;white-space:nowrap}
.ex-bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:2.5rem 0 1rem;padding:14px 16px;border:1px solid var(--lightgray);border-radius:10px;background:var(--block,#f7f7f7)}
.ex-bar button{font:inherit;font-size:.95rem;border-radius:8px;padding:6px 16px;cursor:pointer;border:1px solid var(--lightgray);background:#fff;color:var(--dark)}
.ex-bar button.ex-go{background:var(--dark);color:#fff;border-color:var(--dark)}
.ex-score{font-size:.95rem;color:var(--darkgray)}
`

export const EXERCISE_JS = `(function(){
var RE=/_{3,}/g;
function norm(s){return (s||'').replace(/[\\u2019\\u02BC]/g,"'").replace(/\\([^)]*\\)/g,' ').replace(/[\\u00A0\\u202F]/g,' ').replace(/[,.;:!?\\u00AB\\u00BB]/g,' ').replace(/\\s+/g,' ').trim().toLowerCase()}
function bare(s){return s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'')}
function setup(){
 var art=document.querySelector('article');
 if(!art||art.dataset.ex)return;
 var keyBase='qf-ex:'+location.pathname;
 art.querySelectorAll('strong,em,b,i').forEach(function(e){if(/^_+$/.test(e.textContent)&&!e.children.length)e.replaceWith(document.createTextNode('________'))});
 // 1) 밑줄을 입력칸으로
 var w=document.createTreeWalker(art,NodeFilter.SHOW_TEXT,null),n,todo=[];
 while(n=w.nextNode()){RE.lastIndex=0;if(RE.test(n.nodeValue)&&!n.parentNode.closest('.callout,code,pre,script,style,textarea'))todo.push(n)}
 if(!todo.length&&!art.querySelector('.callout[data-callout="answer"]'))return;
 art.dataset.ex='1';
 var inputs=[];
 todo.forEach(function(t){
  var v=t.nodeValue,f=document.createDocumentFragment(),last=0,m;RE.lastIndex=0;
  var p=t.parentNode,isLine=/^\\s*$/.test(v.replace(RE,''))&&p.tagName==='P'&&p.textContent.replace(/[\\u270F\\uFE0F\\s_]/g,'')==='';
  while(m=RE.exec(v)){
   var before=v.slice(last,m.index);if(before)f.appendChild(document.createTextNode(before));
   var el;
   if(m[0].length>=8&&isLine){el=document.createElement('textarea');el.className='ex-in ex-area';el.rows=3}
   else{el=document.createElement('input');el.type='text';el.className='ex-in '+(m[0].length>=8?'ex-free':'ex-blank');el.setAttribute('autocomplete','off');el.setAttribute('autocapitalize','off');el.spellcheck=false;
    if(m[0].length<8){var st=(v.slice(0,m.index).match(/([A-Za-z\\u00C0-\\u017F]+)$/)||['',''])[1];el.dataset.stem=st}}
   el.dataset.kind=m[0].length>=8?'free':'blank';
   f.appendChild(el);inputs.push(el);last=m.index+m[0].length}
  var rest=v.slice(last);if(rest)f.appendChild(document.createTextNode(rest));
  t.parentNode.replaceChild(f,t);
  if(isLine){p.classList.add('ex-line')}
  if(p.tagName==='TD'&&p.textContent.replace(/[\\s_]/g,'')===''){p.querySelectorAll('input.ex-in').forEach(function(x){x.classList.add('ex-cell')})}
 });
 // 2) 정답 연결: 빈칸 다음에 오는 첫 check 칸의 번호 목록
 var pending=[],nodes=art.querySelectorAll('input.ex-in,textarea.ex-in,.callout[data-callout="answer"]');
 nodes.forEach(function(x){
  if(x.classList.contains('callout')){
   var lis=x.querySelectorAll('.callout-content ol > li');
   if(pending.length&&lis.length){pending.forEach(function(inp,i){if(lis[i])inp.dataset.ans=lis[i].textContent.trim()})}
   pending=[]}
  else if(x.dataset.kind==='blank')pending.push(x)});
 // 3) 저장 · 불러오기
 var saved={};try{saved=JSON.parse(localStorage.getItem(keyBase)||'{}')}catch(e){}
 inputs.forEach(function(el,i){if(saved[i])el.value=saved[i];
  el.addEventListener('input',function(){el.classList.remove('ok','bad');var nx=el.nextSibling;if(nx&&nx.classList&&nx.classList.contains('ex-fix'))nx.remove();
   var d={};inputs.forEach(function(e2,j){if(e2.value)d[j]=e2.value});try{localStorage.setItem(keyBase,JSON.stringify(d))}catch(e){}})});
 // 4) 아래 버튼
 var bar=document.createElement('div');bar.className='ex-bar';
 bar.innerHTML='<button type="button" class="ex-go">정답 확인</button><button type="button" class="ex-reset">다시 풀기</button><span class="ex-score"></span>';
 art.appendChild(bar);
 var score=bar.querySelector('.ex-score');
 bar.querySelector('.ex-go').addEventListener('click',function(){
  var tot=0,ok=0;
  art.querySelectorAll('.ex-fix').forEach(function(e){e.remove()});
  inputs.forEach(function(el){
   if(!el.dataset.ans)return;tot++;
   var u=norm(el.value),st=norm(el.dataset.stem||''),good=false,first=null;
   el.dataset.ans.split(' / ').forEach(function(a){var A=norm(a);if(first===null)first=a.trim();
    if(u&&(u===A||(st&&st+u===A)||(st&&A.indexOf(st)===0&&u===A.slice(st.length))))good=true});
   el.classList.toggle('ok',good);el.classList.toggle('bad',!good);
   if(good)ok++;else{var s=document.createElement('span');s.className='ex-fix';s.textContent='→ '+first.replace(/\\s*\\([^)]*\\)/g,'');el.parentNode.insertBefore(s,el.nextSibling)}});
  art.classList.add('ex-shown');
  art.querySelectorAll('.callout[data-callout="answer"].is-collapsed').forEach(function(c){var t=c.querySelector('.callout-title');if(t)t.click();else c.classList.remove('is-collapsed')});
  score.textContent=tot?(tot+'개 중 '+ok+'개 맞았어요.'+(ok<tot?' 고칠 곳 옆에 정답이 있어요.':'')+' 쓰기 문제는 예시 답을 보세요.'):'예시 답을 보고 내 답과 비교해 보세요.'});
 bar.querySelector('.ex-reset').addEventListener('click',function(){
  inputs.forEach(function(el){el.value='';el.classList.remove('ok','bad')});
  art.querySelectorAll('.ex-fix').forEach(function(e){e.remove()});
  art.classList.remove('ex-shown');score.textContent='';
  try{localStorage.removeItem(keyBase)}catch(e){}});
}
if(document.readyState!=='loading')setup();else document.addEventListener('DOMContentLoaded',setup);
document.addEventListener('nav',function(){setTimeout(setup,0)});
})();`
