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
// Read a small depth cue from the current frame only while the words
// cross the luminous fog or the dark edge of an island.
const phrases=[...document.querySelectorAll('.in-air')],samples=document.createElement('canvas');
samples.width=128;samples.height=44;
const ctx=samples.getContext('2d',{willReadFrequently:true}),closing=$('.homecoming');
const smooth=x=>{x=Math.max(0,Math.min(x,1));return x*x*(3-2*x)};
let canSample=!!ctx;
function overlap(el,v,strength,cloud){
 if(!canSample||strength<.01||!v||v.readyState<2){el.style.maskImage='none';return}
 const a=sky.getBoundingClientRect(),b=el.getBoundingClientRect();
 const scale=Math.max(a.width/v.videoWidth,a.height/v.videoHeight);
 const x=(b.left-a.left+.6*(v.videoWidth*scale-a.width))/scale,y=(b.top-a.top+.5*(v.videoHeight*scale-a.height))/scale;
 try{
  ctx.drawImage(v,x,y,b.width/scale,b.height/scale,0,0,128,44);
  const pixels=ctx.getImageData(0,0,128,44),d=pixels.data;
  for(let j=0;j<d.length;j+=4){
   const lum=.25*d[j]+.65*d[j+1]+.1*d[j+2];
   d[j+3]=255*(1-strength*(cloud?smooth((lum-118)/78):smooth((145-lum)/66)));
  }
  ctx.putImageData(pixels,0,0);
  el.style.maskImage='url('+samples.toDataURL()+')';
 }catch(e){canSample=false;el.style.maskImage='none'}
}
const spans=[[216,336],[456,552],[552,648]];
function typeFlight(f,v){
 const p=vertical.matches;
 phrases.forEach((box,i)=>{
  const [from,to]=spans[i],t=(f-from)/(to-from);
  if(t<=0||t>=1){box.hidden=true;return}
  box.hidden=false;
  const entry=smooth(t/.30),out=smooth((t-.73)/.27);
  const camera=.88+.095*entry+.052*t+.066*out;
  const y=(p?[59,32,32]:[54,30,31])[i]+(1-entry)*(i===0?9:p?15:20)-3*t-6*out;
  const x=(p?49:[34,36,62][i])+(t-.5)*(p?1.2:i===2?4:-4);
  box.style.top=y+'%';box.style.left=x+'%';
  box.style.transform='translate(-50%,-50%) scale('+camera+')';
  box.style.opacity=smooth(t/.16)*(1-out);
  const s=Math.max(1-entry,out);
  overlap(box.firstElementChild,v,s,i===0);
 });
 const white=smooth((f-674)/40),arrival=smooth((f-692)/27);
 closing.style.opacity=arrival;
 root.style.setProperty('--wash',white);
 root.classList.toggle('ashore',f>=695);
}

function draw(f){
 const i=index(f),v=obtain(i),local=f-cuts[i];
 if(v.error){stop(true);return}
 if(v.readyState>=2&&!v.seeking){
  if(Math.floor(v.currentTime*24)!==local){v.currentTime=(local+.1)/24}
  else{
   if(active!==v){active?.classList.remove('show');active=v;v.classList.add('show')}
   if(shown!==f)typeFlight(f,v);shown=f;
   if(!hold&&!idle&&Math.abs(goal-f)<1&&stops.some(([k])=>Math.abs(k-f)<=2))hold=setTimeout(rest,500);
  }
 }
 if(i<6)obtain(i+1);
 if(i>0&&local<32)obtain(i-1);
 for(const [n,m] of cache)if((n>i+1||n<i-1||n===i-1&&local>=32)&&m!==active){cache.delete(n);dispose(m)}
 $('.rail span').textContent='0'+(i+1);
 root.style.setProperty('--progress',f/719);
 const opacity=1-smooth((f-18)/68);hero.style.opacity=opacity;hero.style.visibility=opacity?'visible':'hidden';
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
 typeFlight(0,null);hero.style.opacity=1;hero.style.visibility='visible';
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
