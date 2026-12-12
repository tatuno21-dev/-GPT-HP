(() => {
  const tour=document.querySelector('.tour'), steps=[...document.querySelectorAll('.tour-step')], frames=[...document.querySelectorAll('.frame')], ui=document.querySelector('.tour-ui');
  const toggle=document.querySelector('.motion-toggle'), menu=document.querySelector('.menu-toggle'), mobile=document.querySelector('.mobile-nav');
  const links=[...document.querySelectorAll('.floor-nav a')], progress=document.querySelector('#tour-progress'), name=document.querySelector('#location-name'), counter=document.querySelector('#counter');
  const mq=matchMedia('(prefers-reduced-motion: reduce)');
  let enabled=!mq.matches, raf=0, scene=-1, points=[], topbar=70, viewport=0;
  menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')==='true';menu.setAttribute('aria-expanded',String(!open));mobile.hidden=open;menu.querySelector('span').textContent=open?'＋':'−'});
  mobile.addEventListener('click',e=>{if(e.target.closest('a')){menu.setAttribute('aria-expanded','false');mobile.hidden=true;menu.querySelector('span').textContent='＋'}});
  function measure(){topbar=document.querySelector('.masthead').offsetHeight;viewport=window.innerHeight-topbar;points=steps.map(el=>el.getBoundingClientRect().top+window.scrollY-topbar);schedule()}
  function schedule(){if(!raf)raf=requestAnimationFrame(draw)}
  function smooth(t){return t*t*(3-2*t)}
  function draw(){
    raf=0;if(!enabled||!points.length)return;
    const y=window.scrollY, rect=tour.getBoundingClientRect(), active=rect.bottom>viewport+topbar*.25&&rect.top<topbar+30;
    ui.classList.toggle('visible',active);
    let i=points.findIndex((p,k)=>k<points.length-1&&y>=p&&y<points[k+1]); if(i<0)i=y<points[0]?0:points.length-1;
    let t=i===points.length-1?0:Math.max(0,Math.min(1,(y-points[i])/(points[i+1]-points[i])));
    const next=Math.min(i+1,points.length-1), mix=i===next?0:smooth(Math.max(0,Math.min(1,(t-.68)/.32)));
    const sign=i%2?1:-1;
    frames.forEach((f,k)=>{
      if(k!==i&&k!==next){f.style.opacity='0';f.style.visibility='hidden';return}
      f.style.visibility='visible';
      const incoming=k===next&&next!==i;
      f.style.opacity=incoming?String(mix):String(1-mix);
      // Forward dolly plus gentle lateral camera movement, reversed naturally when scrolling back.
      f.style.transform=incoming?`translate3d(${sign*(1-mix)*4}%,0,0) scale(${1.12+(1-mix)*.13})`:`translate3d(${-sign*t*2}%,0,0) scale(${1.07+t*.21})`;
    });
    const s=mix>.5?next:i;
    if(s!==scene){scene=s;name.textContent=steps[s].dataset.name;counter.textContent=String(s).padStart(2,'0')+' / 08';links.forEach((a,k)=>{a.classList.toggle('current',k===s);if(k===s)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}
    progress.style.width=(Math.min(1,(i+t)/(points.length-1))*100)+'%';
  }
  function setEnabled(value){enabled=value;document.documentElement.classList.toggle('enhanced',value);document.documentElement.classList.toggle('paused',!value);toggle.textContent=value?'演出を停止':'演出を再開';toggle.setAttribute('aria-pressed',String(!value));if(!value){ui.classList.remove('visible');document.querySelector('.masthead').appendChild(toggle);toggle.style.cssText='color:#183347;border-color:#98aab5';}else{ui.appendChild(toggle);toggle.removeAttribute('style');}requestAnimationFrame(measure)}
  toggle.addEventListener('click',()=>{const current=steps[Math.max(0,scene)];setEnabled(!enabled);requestAnimationFrame(()=>current.scrollIntoView({behavior:'instant',block:'start'}))});
  mq.addEventListener?.('change',e=>setEnabled(!e.matches));
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',measure,{passive:true});
  setEnabled(enabled);
})();
