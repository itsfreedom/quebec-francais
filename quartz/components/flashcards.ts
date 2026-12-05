// 단어 카드 게임 (2026-12-05)
// 페이지에 <div id="fc-app"></div> 가 있으면 시작됨 (3 Vocabulaire/4 Cartes mémoire).
// 단어: media/flashcards.json (scripts/flashcards.py 가 배포 때 만듦)
// 흐름: 이름 고르기(최대 10개) → 10단어 1판 (프랑스어 단어 + 소리 → 뜻 4개 중 고르기)
//       → 판 끝: 계속 / 그만 → 그만이면 총 푼 문제 · 맞힌 개수
// 저장: 이 브라우저(localStorage)에 이름 목록과 이름별 틀린 단어만. 서버 · 계정 없음.

export const FLASHCARDS_CSS = `
#fc-app{max-width:560px;margin:1.5rem auto 2rem;font-size:1rem}
#fc-app .fc-box{border:1px solid var(--lightgray);border-radius:12px;padding:22px 20px;background:#fff}
#fc-app h3{margin:0 0 14px;font-size:1.1rem}
#fc-app button{font:inherit;cursor:pointer;border-radius:8px;border:1px solid var(--lightgray);background:#fff;color:var(--dark);padding:8px 16px;transition:background .15s,border-color .15s}
#fc-app button:hover{border-color:var(--gray)}
#fc-app button.fc-main{background:var(--dark);color:#fff;border-color:var(--dark)}
#fc-app button:disabled{cursor:default}
#fc-app .fc-names{display:flex;flex-direction:column;gap:8px;margin-bottom:14px}
#fc-app .fc-name{display:flex;align-items:center;gap:8px}
#fc-app .fc-name .fc-pick{flex:1;text-align:left;display:flex;justify-content:space-between;align-items:center}
#fc-app .fc-name .fc-pick small{color:var(--gray);font-size:.82rem}
#fc-app .fc-del{padding:8px 11px;color:var(--gray)}
#fc-app .fc-add{display:flex;gap:8px}
#fc-app .fc-add input{flex:1;font:inherit;border:1px solid var(--lightgray);border-radius:8px;padding:8px 10px;outline:none;min-width:0}
#fc-app .fc-add input:focus{border-color:var(--secondary)}
#fc-app .fc-note{color:var(--gray);font-size:.88rem;margin:10px 0 0}
#fc-app details{margin-top:4px;font-size:.88rem;color:var(--darkgray)}
#fc-app details ul{margin:6px 0 4px;padding-left:1.2em;columns:2}
#fc-app .fc-top{display:flex;justify-content:space-between;color:var(--gray);font-size:.88rem;margin-bottom:6px}
#fc-app .fc-bar{height:3px;background:var(--lightgray);border-radius:2px;margin-bottom:22px;overflow:hidden}
#fc-app .fc-bar i{display:block;height:100%;background:var(--dark);transition:width .25s}
#fc-app .fc-word{display:flex;align-items:center;justify-content:center;gap:10px;font-size:2rem;font-weight:600;text-align:center;margin:10px 0 4px;color:var(--dark);line-height:1.25}
#fc-app .fc-say{border:none!important;background:var(--block,#f3f3f3)!important;border-radius:50%!important;width:40px;height:40px;padding:0!important;font-size:1.1rem;flex:none}
#fc-app .fc-pos{text-align:center;color:var(--gray);font-size:.85rem;margin-bottom:20px}
#fc-app .fc-opts{display:grid;gap:8px}
#fc-app .fc-opt{text-align:left;padding:11px 14px}
#fc-app .fc-opt b{color:var(--gray);font-weight:400;margin-right:8px}
#fc-app .fc-opt.ok{border-color:#2A9D8F;background:#e9f6f4}
#fc-app .fc-opt.bad{border-color:#E07A5F;background:#fcefeb}
#fc-app .fc-next{margin-top:16px;display:flex;justify-content:flex-end}
#fc-app .fc-big{font-size:2.4rem;font-weight:600;text-align:center;margin:6px 0 2px}
#fc-app .fc-sub{text-align:center;color:var(--darkgray);margin-bottom:20px}
#fc-app .fc-row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
`

export const FLASHCARDS_JS = `(function(){
var KEY='qf-cards',MAX=10,ROUND=10,WORDS=null,keyPick=null;
document.addEventListener('keydown',function(e){if(!document.getElementById('fc-app')||!keyPick||e.target.tagName==='INPUT')return;var k=parseInt(e.key,10);if(k>=1&&k<=4)keyPick(k-1)});
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{names:[],wrong:{}}}catch(e){return {names:[],wrong:{}}}}
function save(d){try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function root(){var l=document.querySelector('link[rel="icon"]');var h=l?l.href:location.href;var i=h.indexOf('/static/');return i>=0?h.slice(0,i+1):location.origin+'/'}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
var POS={noun:'명사',verb:'동사',adjective:'형용사',adverb:'부사',preposition:'전치사',pronoun:'대명사',conjunction:'접속사',determiner:'한정사',interjection:'감탄사',number:'숫자',article:'관사'};
function start(){
 var app=document.getElementById('fc-app');
 if(!app||app.dataset.on)return;app.dataset.on='1';
 var R=root(),au=null,st=null;
 function play(f){if(!f)return;try{if(au)au.pause();au=new Audio(R+'media/'+f);au.play().catch(function(){})}catch(e){}}
 function names(){keyPick=null;
  var d=load();
  var h='<div class="fc-box"><h3>누가 할까요?</h3><div class="fc-names">';
  d.names.forEach(function(n,i){var w=d.wrong[n]||[];
   h+='<div class="fc-name"><button class="fc-pick" data-i="'+i+'"><span>'+esc(n)+'</span><small>틀린 단어 '+w.length+'개</small></button><button class="fc-del" data-i="'+i+'" title="이름 지우기">✕</button></div>';
   if(w.length)h+='<details><summary>'+esc(n)+' 틀린 단어 보기</summary><ul>'+w.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></details>'});
  h+='</div>';
  if(d.names.length<MAX)h+='<div class="fc-add"><input maxlength="20" placeholder="새 이름"><button class="fc-main fc-addb">추가</button></div>';
  else h+='<p class="fc-note">이름은 '+MAX+'개까지예요. 하나를 지우면 새로 넣을 수 있어요.</p>';
  h+='<p class="fc-note">이름과 틀린 단어는 이 기기 브라우저에만 저장돼요.</p></div>';
  app.innerHTML=h;
  var inp=app.querySelector('.fc-add input');
  function add(){var v=(inp.value||'').trim();if(!v)return;var d=load();if(d.names.indexOf(v)<0&&d.names.length<MAX){d.names.push(v);save(d)}begin(v)}
  if(inp){app.querySelector('.fc-addb').onclick=add;inp.onkeydown=function(e){if(e.key==='Enter')add()}}
  app.querySelectorAll('.fc-pick').forEach(function(b){b.onclick=function(){begin(load().names[+b.dataset.i])}});
  app.querySelectorAll('.fc-del').forEach(function(b){b.onclick=function(){var d=load(),n=d.names[+b.dataset.i];if(!confirm(n+' 이름과 틀린 단어 기록을 지울까요?'))return;d.names.splice(+b.dataset.i,1);delete d.wrong[n];save(d);names()}});
 }
 function begin(n){st={name:n,deck:shuffle(WORDS.map(function(_,i){return i})),pos:0,total:0,right:0,r:0,rr:0};card()}
 function opts(w){
  var same=[],other=[],seen={};seen[w.m]=1;
  shuffle(WORDS.slice()).some(function(x){if(seen[x.m])return false;seen[x.m]=1;(x.p===w.p?same:other).push(x.m);return same.length>=3});
  return shuffle([w.m].concat(same.concat(other).slice(0,3)))}
 function card(){
  if(st.pos>=st.deck.length)shuffle(st.deck),st.pos=0;
  var w=WORDS[st.deck[st.pos++]],o=opts(w),done=false;
  var h='<div class="fc-box"><div class="fc-top"><span>'+esc(st.name)+'</span><span>'+(st.r+1)+' / '+ROUND+'</span></div><div class="fc-bar"><i style="width:'+(st.r/ROUND*100)+'%"></i></div>';
  h+='<div class="fc-word"><span>'+esc(w.w)+'</span>'+(w.a?'<button class="fc-say" title="다시 듣기">🔊</button>':'')+'</div><div class="fc-pos">'+(POS[w.p]||'')+'</div><div class="fc-opts">';
  o.forEach(function(m,i){h+='<button class="fc-opt" data-m="'+esc(m)+'"><b>'+(i+1)+'</b>'+esc(m)+'</button>'});
  h+='</div><div class="fc-next"></div></div>';
  app.innerHTML=h;play(w.a);
  var say=app.querySelector('.fc-say');if(say)say.onclick=function(){play(w.a)};
  var btns=app.querySelectorAll('.fc-opt');
  function pick(b){if(done)return;done=true;var good=b.dataset.m===w.m;
   btns.forEach(function(x){x.disabled=true;if(x.dataset.m===w.m)x.classList.add('ok')});
   if(!good){b.classList.add('bad');var d=load(),L=d.wrong[st.name]||(d.wrong[st.name]=[]);if(L.indexOf(w.w)<0)L.push(w.w);save(d)}
   st.total++;st.r++;if(good){st.right++;st.rr++}
   var nx=app.querySelector('.fc-next');nx.innerHTML='<button class="fc-main">'+(st.r>=ROUND?'결과 보기':'다음')+'</button>';
   var nb=nx.firstChild;nb.onclick=function(){st.r>=ROUND?roundEnd():card()};nb.focus()}
  btns.forEach(function(b){b.onclick=function(){pick(b)}});
  keyPick=function(k){if(!done&&btns[k])pick(btns[k])};
 }
 function roundEnd(){keyPick=null;
  app.innerHTML='<div class="fc-box"><div class="fc-top"><span>'+esc(st.name)+'</span><span>판 끝</span></div><div class="fc-big">'+st.rr+' / '+ROUND+'</div><div class="fc-sub">이번 판에서 맞힌 단어</div><div class="fc-row"><button class="fc-main fc-c">계속하기</button><button class="fc-q">그만하기</button></div></div>';
  app.querySelector('.fc-c').onclick=function(){st.r=0;st.rr=0;card()};
  app.querySelector('.fc-q').onclick=quit;app.querySelector('.fc-c').focus()}
 function quit(){
  app.innerHTML='<div class="fc-box"><div class="fc-top"><span>'+esc(st.name)+'</span><span>끝</span></div><div class="fc-big">'+st.right+' / '+st.total+'</div><div class="fc-sub">모두 '+st.total+'문제를 풀고 '+st.right+'개 맞혔어요.</div><div class="fc-row"><button class="fc-main fc-again">처음으로</button></div></div>';
  app.querySelector('.fc-again').onclick=names}
 app.innerHTML='<div class="fc-box"><p class="fc-note">단어를 불러오는 중…</p></div>';
 if(WORDS)names();else fetch(R+'media/flashcards.json').then(function(r){return r.json()}).then(function(d){WORDS=d;names()}).catch(function(){app.innerHTML='<div class="fc-box"><p class="fc-note">단어를 불러오지 못했어요. 새로고침해 보세요.</p></div>'});
}
if(document.readyState!=='loading')start();else document.addEventListener('DOMContentLoaded',start);
document.addEventListener('nav',function(){setTimeout(start,0)});
})();`
