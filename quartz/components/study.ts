// 공부 3단계 상자 (2026-12-18): 받아쓰기 → 쉐도잉 → 내 문장
// Cours 페이지(Thèmes · Documents)의 ## 마다, 그 칸에 문장 소리(🔊, 낱말 2개 이상)가 있으면
// 칸 끝에 접힌 상자 하나를 붙여요. 노트는 안 바꾸고 화면에서만 만들어요 (Head.tsx 에서 불러요).
//   1 받아쓰기: 소리만 듣고 쓰기 → 원문과 글자 단위로 비교, 틀린 곳만 색 (빨강 = 틀리거나 남는 글자, 초록 밑줄 = 빠진 글자)
//   2 쉐도잉: 문장 보며 듣고 바로 따라 말하기. 반복, 느리게, 전체 이어 듣기(문장마다 따라 말할 틈), 녹음해서 내 목소리와 비교 (녹음은 저장 안 함)
//   3 내 문장: 그 칸 표현으로 내 이야기 1~2문장 → 맥 볼트에 저장 (study_server.py, /qf-api/).
//      "채점해줘" 하면 맥에서 고친 문장 + 설명을 같은 파일에 써 넣고, 이 상자가 읽어서 보여 줘요.
//      서버에 못 닿으면 이 브라우저에 모아 두었다가 다음에 다시 보내요.

export const STUDY_CSS = `
details.s3{margin:1.2rem 0 1.8rem;border:1px solid var(--lightgray);border-radius:10px;background:#fff}
details.s3>summary{list-style:none;cursor:pointer;padding:10px 14px;font-size:.92rem;color:var(--darkgray);display:flex;align-items:center;gap:8px}
details.s3>summary::-webkit-details-marker{display:none}
details.s3>summary::before{content:'';width:7px;height:7px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(-45deg);transition:transform .15s;margin-right:2px}
details.s3[open]>summary::before{transform:rotate(45deg)}
details.s3>summary b{font-weight:600;color:var(--dark)}
.s3-body{padding:0 14px 14px}
.s3-tabs{display:flex;gap:4px;border-bottom:1px solid var(--lightgray);margin-bottom:12px}
.s3-tabs button{font:inherit;font-size:.9rem;background:none;border:0;border-bottom:2px solid transparent;margin-bottom:-1px;padding:6px 10px;cursor:pointer;color:var(--gray)}
.s3-tabs button.on{color:var(--dark);border-bottom-color:var(--dark)}
.s3-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0}
.s3 button.s3-b{font:inherit;font-size:.88rem;border-radius:8px;padding:5px 12px;cursor:pointer;border:1px solid var(--lightgray);background:#fff;color:var(--dark)}
.s3 button.s3-b:hover{background:var(--block,#f7f7f7)}
.s3 button.s3-go,.s3 button.s3-go:hover{background:var(--dark);color:#fff;border-color:var(--dark)}
.s3 button.s3-b.on{background:var(--block,#f0f0f0);border-color:var(--gray)}
.s3 button.s3-rec.on{background:#E07A5F;border-color:#E07A5F;color:#fff}
.s3-n{font-size:.85rem;color:var(--gray);min-width:3.5em}
.s3-in{display:block;width:100%;box-sizing:border-box;font:inherit;color:var(--dark);border:1px solid var(--lightgray);border-radius:8px;padding:8px 10px;outline:none;background:#fff}
.s3-in:focus{border-color:var(--secondary)}
textarea.s3-in{min-height:4.5em;resize:vertical;line-height:1.5}
.s3-res{margin:10px 0 0;padding:10px 12px;border-radius:8px;background:var(--block,#f7f7f7);line-height:1.7}
.s3-res .ok{color:#2A9D8F;font-weight:600}
.s3-res .bad{color:#c0392b;background:#fcefeb;border-radius:2px}
.s3-res .x{color:#c0392b;text-decoration:line-through;background:#fcefeb}
.s3-res .miss{color:#2A9D8F;text-decoration:underline;text-underline-offset:3px}
.s3-res .ans{color:var(--darkgray);font-size:.92rem;margin-top:4px}
.s3-say{font-size:1.05rem;margin:6px 0 2px;line-height:1.5}
.s3-say.cur{color:var(--dark)}
.s3-hint{font-size:.85rem;color:var(--gray);margin:4px 0 8px}
.s3-list{list-style:none;padding:0;margin:12px 0 0}
.s3-list li{padding:8px 0;border-top:1px solid #f2f2f2;margin:0}
.s3-list li::marker{content:''}
.s3-list .mine{color:var(--dark)}
.s3-list .st{font-size:.78rem;color:var(--gray);margin-left:6px}
.s3-list .fix{color:#2A9D8F;margin-top:3px}
.s3-list .why{color:var(--darkgray);font-size:.88rem;margin-top:2px}
.s3-list .del{font-size:.78rem;color:var(--gray);background:none;border:0;cursor:pointer;text-decoration:underline;margin-left:6px;padding:0}
.s3-blur{filter:blur(5px);transition:filter .15s}
`

export const STUDY_JS = `(function(){
var API=(window.QF_API||'/qf-api');
var player=null,rate=1,loop=false,chain=null;
function stopAll(){chain=null;if(player){player.onended=null;player.pause();player=null}}
function srcOf(a){return a.href}
function play(url,done){stopAll();var au=new Audio(url);au.playbackRate=rate;try{au.preservesPitch=true}catch(e){}player=au;au.onended=function(){if(loop&&!chain){au.currentTime=0;au.play();return}player=null;done&&done(au.duration||1)};au.play().catch(function(){player=null})}
function hasKo(s){return /[\\u3131-\\uD79D]/.test(s)}
function clean(t){
 t=t.replace(/[\\u00A0\\u202F]/g,' ').replace(/\\([^)]*\\)/g,' ').replace(/\\[[^\\]]*\\]/g,' ');
 if(hasKo(t)){var ps=t.split(/[=→:·|]|[\\u3131-\\uD79D][^A-Za-zÀ-ÿ]*/);t='';for(var i=ps.length-1;i>=0;i--){if(/[A-Za-zÀ-ÿ]{2}/.test(ps[i])&&!hasKo(ps[i])){t=ps[i];break}}}
 t=t.replace(/^\\s*(\\d{1,2}[.)]|[a-h]\\)|[\\u2460-\\u2473])\\s*/,'');
 var sp=t.match(/^\\s*([A-ZÀ-Ý][^:.!?]{0,28}?)\\s:\\s(.*)$/);if(sp&&words(sp[1])<=3)t=sp[2];
 t=t.replace(/^[\\s→=:\\-–—•·,]+/,'').replace(/[\\s→=:\\-–—•·]+$/,'').replace(/[«»]/g,'').replace(/\\s+/g,' ').trim();
 return t}
function ok(t){return words(t)>=2&&!/[\\u2423\\/+_=×]|\\s,\\s*,|^[a-zà-ÿ]/.test(t)&&!/^(un|une|le|la|les|l'|l’|des|du)\\s\\S+$/i.test(t)}
function words(t){return (t.match(/[A-Za-zÀ-ÿ'’]+/g)||[]).length}
// 소리 링크 앞의 글: 같은 덩어리(li·p·td) 안에서, 앞 소리 링크 뒤부터 이 링크 앞까지 (안쪽 목록·번역 단추는 빼고)
function textBefore(a){
 var blk=a.closest('li,p,td,th');if(!blk)return '';
 var buf='',hit=false;
 function walk(n){for(var c=n.firstChild;c&&!hit;c=c.nextSibling){
  if(c.nodeType===3){buf+=c.nodeValue;continue}
  if(c.nodeType!==1)continue;
  var t=c.tagName;
  if(t==='UL'||t==='OL'||c.classList.contains('tr')||c.classList.contains('dl-who')||c.classList.contains('snd'))continue;
  if(t==='A'&&/\\.(m4a|mp3)(\\?|#|$)/i.test(c.getAttribute('href')||'')){if(c===a){hit=true;return}buf='';continue}
  if(t==='BR'){buf='';continue}
  if(t==='INPUT'||t==='TEXTAREA'){buf+=' \\u2423 ';continue}
  walk(c)}}
 walk(blk);return hit?buf:''}
// ── 글자 비교: 대소문자·문장부호·띄어쓰기 차이는 봐 주고, 악센트는 따짐
function fold(c){return c.toLowerCase()}
function prep(s){return s.replace(/[\\u2019\\u02BC\\u2018]/g,"'").replace(/[.,;:!?«»"“”…\\-–—]/g,' ').replace(/\\s+/g,' ').trim()}
function diff(user,ans){
 var u=prep(user),r=prep(ans),n=u.length,m=r.length,D=[],i,j;
 for(i=0;i<=n;i++){D[i]=[i];}for(j=1;j<=m;j++)D[0][j]=j;
 for(i=1;i<=n;i++)for(j=1;j<=m;j++){var c=fold(u[i-1])===fold(r[j-1])?0:1;D[i][j]=Math.min(D[i-1][j-1]+c,D[i-1][j]+1,D[i][j-1]+1)}
 var ops=[];i=n;j=m;
 while(i>0||j>0){
  if(i>0&&j>0&&D[i][j]===D[i-1][j-1]+(fold(u[i-1])===fold(r[j-1])?0:1)){ops.push(fold(u[i-1])===fold(r[j-1])?['=',u[i-1]]:['~',u[i-1],r[j-1]]);i--;j--}
  else if(i>0&&D[i][j]===D[i-1][j]+1){ops.push(['+',u[i-1]]);i--}
  else{ops.push(['-',r[j-1]]);j--}}
 ops.reverse();return {ops:ops,errs:D[n][m]}}
function esc(s){return s.replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function showDiff(d){
 var h='',k;for(k=0;k<d.ops.length;k++){var o=d.ops[k];
  if(o[0]==='=')h+=esc(o[1]);
  else if(o[0]==='~')h+='<span class="bad" title="'+esc(o[2])+'">'+esc(o[1]===' '?'·':o[1])+'</span>';
  else if(o[0]==='+')h+='<span class="x">'+esc(o[1]===' '?'·':o[1])+'</span>';
  else h+='<span class="miss">'+esc(o[1]===' '?'␣':o[1])+'</span>'}
 return h}
// ── 저장 (맥 볼트) + 못 보낸 것 모아 두기
function pageKey(){return decodeURIComponent(location.pathname).replace(/^\\/+|\\/+$/g,'').replace(/^quebec-francais\\//,'').replace(/\\.html$/,'')}
var QK='qf-s3-queue';
function queue(){try{return JSON.parse(localStorage.getItem(QK)||'[]')}catch(e){return []}}
function setQueue(q){localStorage.setItem(QK,JSON.stringify(q))}
function post(path,body){return fetch(API+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){if(!r.ok)throw r;return r.json()})}
function flush(){var q=queue();if(!q.length)return Promise.resolve();var rest=[];return q.reduce(function(p,b){return p.then(function(){return post('/phrases',b).catch(function(){rest.push(b)})})},Promise.resolve()).then(function(){setQueue(rest)})}
var cache={};
function load(){var k=pageKey();if(cache[k])return cache[k];cache[k]=fetch(API+'/phrases?page='+encodeURIComponent(k)).then(function(r){if(!r.ok)throw r;return r.json()}).catch(function(){cache[k]=null;return null});return cache[k]}
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
function btn(t,c,f){var b=el('button','s3-b'+(c?' '+c:''),t);b.type='button';b.addEventListener('click',f);return b}
function build(sec,items,secEls){
 var d=el('details','s3'),sum=el('summary','','<b>공부 3단계</b> 받아쓰기 · 쉐도잉 · 내 문장 <span class="s3-n">문장 '+items.length+'개</span>');
 d.appendChild(sum);var body=el('div','s3-body');d.appendChild(body);
 var tabs=el('div','s3-tabs'),panes=[],cur=0,tab=0;
 ['1 받아쓰기','2 쉐도잉','3 내 문장'].forEach(function(t,i){var b=btn(t,'',function(){setTab(i)});b.className='';tabs.appendChild(b)});
 body.appendChild(tabs);
 function blur(on){secEls.forEach(function(x){x.classList.toggle('s3-blur',on)})}
 var hide=true;
 function setTab(i){tab=i;[].forEach.call(tabs.children,function(b,k){b.classList.toggle('on',k===i)});panes.forEach(function(p,k){p.style.display=k===i?'':'none'});blur(d.open&&i===0&&hide);stopAll();if(i===0)dict.show();if(i===1)shad.show()}
 d.addEventListener('toggle',function(){blur(d.open&&tab===0&&hide);if(!d.open)stopAll()});
 // 1 받아쓰기
 var p1=el('div');panes.push(p1);body.appendChild(p1);
 p1.appendChild(el('div','s3-hint','소리만 듣고 들리는 대로 쓰세요. Enter = 확인, 한 번 더 Enter = 다음 문장.'));
 var r1=el('div','s3-row'),n1=el('span','s3-n');
 var rateB;
 r1.appendChild(btn('듣기','s3-go',function(){play(items[cur].url)}));
 rateB=btn('느리게','',function(){rate=rate===1?0.75:1;rateB.classList.toggle('on',rate!==1)});r1.appendChild(rateB);
 var hideB=btn('위 글 보기','',function(){hide=!hide;hideB.textContent=hide?'위 글 보기':'위 글 가리기';blur(hide)});r1.appendChild(hideB);
 r1.appendChild(n1);p1.appendChild(r1);
 var inp=el('input','s3-in');inp.type='text';inp.setAttribute('autocomplete','off');inp.setAttribute('autocapitalize','off');inp.setAttribute('spellcheck','false');inp.placeholder='여기에 쓰기';p1.appendChild(inp);
 var r1b=el('div','s3-row');p1.appendChild(r1b);
 r1b.appendChild(btn('확인','s3-go',check));
 r1b.appendChild(btn('이전','',function(){go(-1)}));r1b.appendChild(btn('다음','',function(){go(1)}));
 var res=el('div','s3-res');res.style.display='none';p1.appendChild(res);
 var done=false;
 function check(){var a=items[cur].text,u=inp.value.trim();if(!u){inp.focus();return}var df=diff(u,a);
  res.innerHTML=(df.errs===0?'<span class="ok">맞았어요!</span> ':'<span>'+showDiff(df)+'</span>')+'<div class="ans">'+esc(a)+'</div>';res.style.display='';done=true}
 function go(k){cur=(cur+k+items.length)%items.length;dict.show();if(tab===1)shad.show()}
 inp.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.isComposing){e.preventDefault();if(done)go(1);else check()}});
 var dict={show:function(){n1.textContent=(cur+1)+' / '+items.length;inp.value='';res.style.display='none';done=false}};
 // 2 쉐도잉
 var p2=el('div');panes.push(p2);body.appendChild(p2);
 p2.appendChild(el('div','s3-hint','문장을 보며 듣고, 바로 겹쳐서 따라 말하세요. 녹음은 이 화면에서만 듣고 저장되지 않아요.'));
 var say=el('div','s3-say cur');p2.appendChild(say);
 var r2=el('div','s3-row'),n2=el('span','s3-n');p2.appendChild(r2);
 r2.appendChild(btn('듣기','s3-go',function(){play(items[cur].url)}));
 var loopB=btn('반복','',function(){loop=!loop;loopB.classList.toggle('on',loop)});r2.appendChild(loopB);
 var rateB2=btn('느리게','',function(){rate=rate===1?0.75:1;rateB2.classList.toggle('on',rate!==1);rateB.classList.toggle('on',rate!==1)});r2.appendChild(rateB2);
 r2.appendChild(btn('이전','',function(){go(-1)}));r2.appendChild(btn('다음','',function(){go(1)}));r2.appendChild(n2);
 var r2b=el('div','s3-row');p2.appendChild(r2b);
 r2b.appendChild(btn('전체 이어 듣기','',function(){var k=cur;var tok={};function step(){if(chain!==tok)return;shad.show();play(items[k].url,function(dur){chain=tok;setTimeout(function(){if(chain!==tok)return;k++;if(k>=items.length){chain=null;return}cur=k;step()},Math.min(8000,dur*1000*1.1/rate+600))});chain=tok}stopAll();chain=tok;step()}));
 r2b.appendChild(btn('멈춤','',stopAll));
 var rec=null,chunks=[],myUrl=null,recB,myB;
 recB=btn('녹음','s3-rec',function(){
  if(rec){rec.stop();return}
  if(!navigator.mediaDevices||!window.MediaRecorder){recB.textContent='이 브라우저는 녹음이 안 돼요';return}
  navigator.mediaDevices.getUserMedia({audio:true}).then(function(st){chunks=[];rec=new MediaRecorder(st);rec.ondataavailable=function(e){chunks.push(e.data)};rec.onstop=function(){st.getTracks().forEach(function(t){t.stop()});if(myUrl)URL.revokeObjectURL(myUrl);myUrl=URL.createObjectURL(new Blob(chunks,{type:rec.mimeType}));rec=null;recB.classList.remove('on');recB.textContent='다시 녹음';myB.style.display=''};rec.start();recB.classList.add('on');recB.textContent='녹음 멈추기';play(items[cur].url)}).catch(function(){recB.textContent='마이크 허용이 필요해요'})});
 r2b.appendChild(recB);
 myB=btn('내 목소리','',function(){if(myUrl)play(myUrl)});myB.style.display='none';r2b.appendChild(myB);
 var shad={show:function(){say.textContent=items[cur].text;n2.textContent=(cur+1)+' / '+items.length}};
 // 3 내 문장
 var p3=el('div');panes.push(p3);body.appendChild(p3);
 p3.appendChild(el('div','s3-hint','이 칸의 표현을 써서 내 이야기를 한두 문장 쓰고, 소리 내어 말해 보세요. 저장하면 맥에 모이고, "채점해줘" 하면 고친 문장과 설명이 여기 붙어요.'));
 var ta=el('textarea','s3-in');ta.placeholder='Je m\\'appelle ...';var DK='qf-s3-draft:'+pageKey()+'#'+sec.id;ta.value=localStorage.getItem(DK)||'';ta.addEventListener('input',function(){localStorage.setItem(DK,ta.value)});p3.appendChild(ta);
 var r3=el('div','s3-row'),msg=el('span','s3-n');p3.appendChild(r3);
 r3.appendChild(btn('저장','s3-go',function(){var t=ta.value.trim();if(!t)return;var b={page:pageKey(),title:document.title,section:sec.id,sectionTitle:sec.title,text:t};
  post('/phrases',b).then(function(){msg.textContent='맥에 저장했어요';ta.value='';localStorage.removeItem(DK);cache[pageKey()]=null;list()}).catch(function(){var q=queue();q.push(b);setQueue(q);msg.textContent='맥 서버에 못 닿아서 이 브라우저에 모아 뒀어요 (다음에 다시 보내요)';ta.value='';localStorage.removeItem(DK);list()})}));
 r3.appendChild(msg);
 var ul=el('ul','s3-list');p3.appendChild(ul);
 function list(){load().then(function(data){ul.innerHTML='';var its=((data&&data.items)||[]).filter(function(x){return x.section===sec.id});
  queue().forEach(function(b){if(b.page===pageKey()&&b.section===sec.id)its.push({text:b.text,status:'local'})});
  its.forEach(function(x){var li=el('li','','<div class="mine">'+esc(x.text)+'<span class="st">'+(x.status==='done'?'채점됨':x.status==='local'?'아직 이 브라우저에만':'채점 전')+'</span></div>');
   if(x.status==='done'){if(x.fixed)li.appendChild(el('div','fix',esc(x.fixed)));if(x.why)li.appendChild(el('div','why',esc(x.why)))}
   if(x.status==='new'&&x.id){var del=el('button','del','지우기');del.type='button';del.addEventListener('click',function(){post('/phrases/delete',{page:pageKey(),id:x.id}).then(function(){cache[pageKey()]=null;list()})});li.firstChild.appendChild(del)}
   ul.appendChild(li)})})}
 list();
 setTab(0);
 return d}
function setup(){
 var art=document.querySelector('article');if(!art||art.dataset.s3)return;
 var k=pageKey();if(!/(^|\\/)cours\\/(th[eè]mes|documents)\\//i.test(k))return;
 art.dataset.s3='1';
 // ## 칸 나누기
 var root=art.querySelector(':scope > .markdown-preview-view')||art,kids=[].slice.call(root.children),secs=[],s={id:'top',title:'',els:[]};
 kids.forEach(function(x){if(x.tagName==='H2'){secs.push(s);s={id:x.id||('s'+secs.length),title:x.textContent.trim(),els:[x],head:x}}else s.els.push(x)});secs.push(s);
 flush().then(function(){cache[k]=null;
 // 문장이 적은 칸은 다음 칸과 묶어서 상자 하나로 (8문장 이상 모이면 그 칸 끝에 상자)
 var acc=null;
 function flushBox(){if(!acc||!acc.items.length){acc=null;return}
  var box=build({id:acc.sec.id,title:acc.titles.filter(Boolean).join(' · ')},acc.items,acc.els);box._items=acc.items;
  acc.last.parentNode.insertBefore(box,acc.last.nextSibling);acc=null}
 secs.forEach(function(sec){
  if(/단어|어휘|낱말|vocabulaire|mots/i.test(sec.title)){flushBox();return}
  if(!acc)acc={sec:sec,items:[],els:[],seen:{},titles:[]};acc.titles.push(sec.title);
  sec.els.forEach(function(x){if(x!==sec.head)acc.els.push(x);x.querySelectorAll('a[href$=".m4a"],a[href$=".mp3"]').forEach(function(a){
   if(a.closest('.s3,.callout[data-callout="answer"],nav,.popover'))return;
   var t=clean(textBefore(a));if(!ok(t)||acc.seen[t])return;acc.seen[t]=1;acc.items.push({text:t,url:srcOf(a)})})});
  acc.last=sec.els[sec.els.length-1];
  if(acc.items.length>=8)flushBox()});
 flushBox()})}
if(document.readyState!=='loading')setup();else document.addEventListener('DOMContentLoaded',setup);
document.addEventListener('nav',function(){stopAll();setup()});
})();`
