// 번역 버튼 (2026-12-06): <span class="tr"><span class="tr-pop">번역</span></span> (fr_interactive.py tr_btn)
// 마우스: 올리면 뜨고 떠나면 닫힘 · 터치/클릭: 누르면 열고, 다시 누르거나 바깥을 누르면 닫힘 · 키보드: Enter/Space, Esc
export const TRANSLATE_JS = `(function(){
var box=null,cur=null,pin=false,t=null;
function el(){if(!box){box=document.createElement('div');box.className='tr-float';box.setAttribute('role','tooltip');box.addEventListener('mouseenter',function(){clearTimeout(t)});box.addEventListener('mouseleave',function(){if(!pin)later()});document.body.appendChild(box)}return box}
function place(b){var r=b.getBoundingClientRect(),bx=el(),w=bx.offsetWidth,h=bx.offsetHeight,vw=document.documentElement.clientWidth,vh=window.innerHeight;var x=Math.min(Math.max(8,r.left+r.width/2-w/2),vw-w-8);var y=r.bottom+6;if(y+h>vh-8&&r.top-h-6>8)y=r.top-h-6;bx.style.left=x+'px';bx.style.top=y+'px'}
function show(b,p){clearTimeout(t);var pop=b.querySelector('.tr-pop');if(!pop)return;if(cur&&cur!==b)cur.classList.remove('on');cur=b;pin=!!p;var bx=el();bx.innerHTML=pop.innerHTML;bx.style.display='block';b.classList.add('on');b.setAttribute('aria-expanded','true');place(b)}
function hide(){clearTimeout(t);if(box)box.style.display='none';if(cur){cur.classList.remove('on');cur.setAttribute('aria-expanded','false')}cur=null;pin=false}
function later(){clearTimeout(t);t=setTimeout(hide,150)}
function trOf(e){return e.target&&e.target.closest?e.target.closest('.tr'):null}
document.addEventListener('mouseover',function(e){if(pin)return;var b=trOf(e);if(b&&e.target.closest('.tr-float')==null)show(b,false)});
document.addEventListener('mouseout',function(e){if(pin)return;var b=trOf(e);if(b&&!(e.relatedTarget&&b.contains(e.relatedTarget)))later()});
document.addEventListener('click',function(e){var b=trOf(e);if(b){e.preventDefault();if(cur===b&&pin)hide();else show(b,true);return}if(box&&box.contains(e.target))return;if(pin)hide()});
document.addEventListener('keydown',function(e){var b=trOf(e);if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();if(cur===b&&pin)hide();else show(b,true)}else if(e.key==='Escape')hide()});
window.addEventListener('scroll',function(){if(cur)place(cur)},{passive:true});
window.addEventListener('resize',function(){if(cur)place(cur)});
document.addEventListener('nav',hide);
})();`
