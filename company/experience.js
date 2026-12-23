(()=>{
'use strict';
const $=s=>document.querySelector(s),root=document.documentElement,stage=$('#entrance'),sky=$('#sky'),btn=$('#motion'),hero=$('.hero-text'),menu=$('#menu');
const vertical=matchMedia('(orientation:portrait)'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const cuts=[0,96,216,336,448,536,624,720],stops=[[215,'S4'],[298,'S5'],[493,'S0']];
const cache=new Map();
let enabled=false,saved=0,pos=0,goal=0,active=null,idle=null,hold=0,raf=0,last=0,limit=1,shown=-1,waiting=false;
const file=k=>'flight/'+(vertical.matches?'P':'W')+k+'.mp4';
const topY=()=>Math.max(0,window.scrollY);
function dispose(v){v.onloadeddata=v.onseeked=v.onerror=null;v.pause();v.removeAttribute('src');v.load();v.remove()}
function unloop(){clearTimeout(hold);hold=0;if(idle){dispose(idle);idle=null}}
function clear(){cancelAnimationFrame(raf);raf=0;last=0;unloop();for(const v of cache.values())dispose(v);cache.clear();active=null;shown=-1}
function load(k,loop=false){
 const v=document.createElement('video');v.muted=true;v.playsInline=true;v.loop=loop;v.preload='auto';v.setAttribute('muted','');
 v.src=file(k);sky.append(v);return v;
}
function obtain(i){
 if(!cache.has(i)){
  const v=load(i);cache.set(i,v);
  v.onloadeddata=v.onseeked=queue;
  v.onerror=()=>{if(cache.get(i)===v&&index(Math.round(pos))===i)stop(true)};
 }
 return cache.get(i)
}
function rest(){
 hold=0;if(idle||!enabled||document.hidden||Math.abs(shown-goal)>1)return;
 const stopAt=stops.find(([f])=>Math.abs(shown-f)<=2);if(!stopAt)return;
 const v=idle=load('-'+stopAt[1],true);
 v.style.transition='opacity .25s';
 v.onplaying=()=>{if(idle===v)v.classList.add('show')};
 v.play().catch(()=>{if(idle===v)unloop()});
}
function index(f){return cuts.findIndex(c=>c>f)-1}
function draw(f){
 const i=index(f),v=obtain(i),local=f-cuts[i];
 if(v.error){stop(true);return}
 if(v.readyState>=2&&!v.seeking){
  if(Math.floor(v.currentTime*24)!==local){v.currentTime=(local+.1)/24}
  else{
   if(active!==v){active?.classList.remove('show');active=v;v.classList.add('show')}
   shown=f;
   if(!hold&&!idle&&Math.abs(goal-f)<1&&stops.some(([k])=>Math.abs(k-f)<=2))hold=setTimeout(rest,500);
  }
 }
 if(i<6)obtain(i+1);
 if(i>0&&local<32)obtain(i-1);
 for(const [n,m] of cache)if((n>i+1||n<i-1||n===i-1&&local>=32)&&m!==active){cache.delete(n);dispose(m)}
 $('.rail span').textContent='0'+(i+1);
 root.style.setProperty('--progress',f/719);
 const opacity=Math.max(0,1-f/32);hero.style.opacity=opacity;hero.style.visibility=opacity?'visible':'hidden';
}
function tick(now){
 raf=0;if(!enabled||waiting||document.hidden)return;
 const dt=last?Math.min(65,now-last):16;last=now;
 pos+=(goal-pos)*(1-Math.exp(-dt/38));if(Math.abs(goal-pos)<.25)pos=goal;
 draw(Math.round(pos));
 if(pos!==goal)queue();else last=0;
}
function queue(){if(!raf&&enabled)raf=requestAnimationFrame(tick)}
function scroll(){
 if(enabled&&Math.abs(stage.offsetHeight-$('.screen').offsetHeight-limit)>1){size();return}
 const y=topY(),onSky=y<limit+innerHeight-85;
 root.classList.toggle('on-sky',onSky);
 if(!enabled)return;
 if(y>limit+innerHeight*1.5){if(cache.size)clear();waiting=true;return}
 const g=Math.min(719,719*y/limit);
 if(g!==goal)unloop();
 goal=g;if(waiting){pos=goal;waiting=false}queue()
}
function size(){
 const next=Math.max(1,stage.offsetHeight-$('.screen').offsetHeight);
 if(enabled&&limit>1&&Math.abs(next-limit)>1){
  // Preserve flight progress when svh changes, including device rotation.
  const target=goal/719;
  const flying=!waiting&&goal<719;
  limit=next;
  if(flying){scrollTo(0,Math.round(limit*target));pos=goal}
 }else limit=next;
 scroll()
}
function state(){
 root.classList.toggle('flying',enabled);
 btn.textContent=enabled?'演出を停止':'演出を再開';
 btn.setAttribute('aria-pressed',String(!enabled));
}
function stop(broken=false){
 const y=topY(),after=y>limit,old=limit;
 saved=Math.min(y/limit,1);enabled=false;state();clear();
 hero.style.opacity=1;hero.style.visibility='visible';
 scrollTo(0,after?y-old:0);size();
 if(broken)btn.textContent='再読み込み';
}
function start(initial=false){
 const y=topY(),inStory=y<stage.offsetHeight;
 enabled=true;waiting=false;state();limit=stage.offsetHeight-$('.screen').offsetHeight;
 if(!initial)scrollTo(0,inStory?saved*limit:y+limit);
 pos=goal=Math.min(719,719*topY()/limit);scroll()
}
document.addEventListener('click',e=>{if(!e.target.closest('summary'))menu.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}});
btn.hidden=false;btn.onclick=()=>enabled?stop():start();
addEventListener('scroll',scroll,{passive:true});addEventListener('resize',size);
vertical.onchange=()=>{clear();size()};
reduce.onchange=()=>{if(reduce.matches&&enabled)stop()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)unloop();else scroll()});
if(!reduce.matches&&!navigator.connection?.saveData)start(true);else{state();size()}
})();
