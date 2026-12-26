// Scroll physics, the sketched thread, and every scroll-linked effect.
// The page is complete without this file; under reduced motion only the finished thread is drawn.
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=t=>1-(1-t)**3,smooth=t=>t*t*(3-2*t);
const main=$('main'),flow=self.flow={v:0};
let vh=innerHeight,vw=document.documentElement.clientWidth,docH=1e9;
const topOf=e=>{let y=0;for(;e;e=e.offsetParent)y+=e.offsetTop;return y};   // ignores transforms, so effects never feed back

/* ---------- Smooth scrolling ---------- */
const lenis=!calm&&self.Lenis?new Lenis({lerp:.095,wheelMultiplier:1,smoothWheel:true,autoRaf:false}):null;
if(lenis)document.documentElement.style.scrollBehavior='auto';
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]'),to=a&&$(a.getAttribute('href'));
  if(!to||!lenis||e.metaKey||e.ctrlKey)return;
  e.preventDefault();
  to.tabIndex=-1;to.focus({preventScroll:true});$('#menu').classList.remove('open');
  lenis.start();lenis.scrollTo(to===main?0:Math.min(docH-vh,topOf(to)-47),{duration:1.5,easing:t=>1-(1-t)**4});wake();
});
const box=$('#viewer');
new MutationObserver(()=>box.open?lenis?.stop():lenis?.start()).observe(box,{attributes:true,attributeFilter:['open']});

/* ---------- Headlines rise word by word ---------- */
const split=(el,cls)=>{const go=n=>[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();
    c.data.split(/(\s+)/).forEach(t=>{if(!t.trim())return f.append(t);const s=document.createElement('span');s.className=cls;s.textContent=t;f.append(s)});c.replaceWith(f)}else go(c)});
  go(el);return[...el.querySelectorAll('.'+cls)]};
if(!calm)$$('h1.rise,h2.rise,.head h2').forEach(h=>{split(h,'w').forEach((w,i)=>w.style.setProperty('--i',i));
  h.classList.replace('rise','words')||(h.classList.add('words'),new IntersectionObserver((es,o)=>es.forEach(e=>{if(e.isIntersecting){h.classList.add('in');o.disconnect()}})).observe(h))});

/* ---------- Icons sketch themselves ---------- */
if(!calm)$$('.four svg *').forEach(s=>s.setAttribute('pathLength',1));

/* ---------- Numbers count up ---------- */
if(!calm){const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;io.unobserve(e.target);
  const el=e.target,full=el.textContent,n=+full.replace(/\D/g,''),end=full.match(/\D*$/)[0],t0=performance.now();
  const step=t=>{const k=clamp((t-t0)/1500);el.textContent=k<1?Math.round(n*(1-(1-k)**4)).toLocaleString('en-US')+end:full;if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}),{threshold:.6});
  $$('.stat').forEach(s=>io.observe(s))}

/* ---------- The thread: one line from the first screen to the last ---------- */
const thread=document.createElement('div');thread.id='thread';thread.setAttribute('aria-hidden','true');main.append(thread);
const dot=document.createElement('i');
let segs=[],total=0,s=0,sv=0;
const build=()=>{
  thread.replaceChildren();segs=[];total=0;
  const base=topOf(main),W=main.clientWidth,secs=$$('main>section').map(e=>{const c=getComputedStyle(e);return{t:topOf(e)-base,b:topOf(e)-base+e.offsetHeight,pt:parseFloat(c.paddingTop),pb:parseFloat(c.paddingBottom)}});
  const pad=parseFloat(getComputedStyle($('nav .wrap')).paddingLeft),edge=Math.max(0,(W-1440)/2)+(W<700?7:pad/2),side=[W-edge,edge];
  let x=W/2,y=secs[0].b-secs[0].pb+18;
  secs.slice(1).forEach((c,i)=>{
    const prev=secs[i],last=i===secs.length-2,y0=i?prev.b-prev.pb+8:y,y1=c.t+c.pt-(last?26:8),x1=last?W/2:side[i%2];
    if(i){const v=document.createElement('b');v.style.cssText=`left:${x}px;top:${y}px;height:${y0-y}px`;thread.append(v);segs.push({y0:y+base,y1:y0+base,start:total,len:y0-y,el:v,x});total+=y0-y}
    const H=y1-y0,d=x1>x?1:-1,m=(x+x1)/2,r=Math.min(26,H*.15),k=H/2+r*.9;
    const w=d*r*2.1,up=k-r*2.3,span=Math.abs(x1-x);   // every other crossing carries a pen loop
    const p=i%2===0&&i?`M${x} 0C${x} ${k} ${x+d*span*.12} ${k} ${m-w} ${k}C${m+w*.9} ${k} ${m+w*.95} ${up} ${m} ${up}C${m-w*.95} ${up} ${m-w*.9} ${k} ${m+w} ${k}C${x1-d*span*.12} ${k} ${x1} ${k} ${x1} ${H}`
      :`M${x} 0C${x} ${H*.95} ${x1} ${H*.05} ${x1} ${H}`;
    const g=document.createElementNS('http://www.w3.org/2000/svg','svg');g.setAttribute('width',W);g.setAttribute('height',H);g.style.top=y0+'px';
    const q=document.createElementNS(g.namespaceURI,'path');q.setAttribute('d',p);g.append(q);thread.append(g);
    const len=q.getTotalLength();q.style.strokeDasharray=`${len} ${len+4}`;segs.push({y0:y0+base,y1:y1+base,start:total,len,path:q,top:y0});total+=len;x=x1;y=y1});
  thread.append(dot);segs.forEach(g=>g.k=-1);
  if(calm){s=total;dot.remove()}
  ink()};
const ink=()=>{let head;for(const g of segs){const k=clamp((s-g.start)/g.len);if(k!==g.k){g.k=k;if(g.el)g.el.style.transform=`scaleY(${k})`;else{g.path.style.strokeDashoffset=g.len*(1-k);g.path.style.visibility=k?'visible':'hidden'}}
    if(k>0&&(k<1||g===segs[segs.length-1]))head=g}
  if(!head){dot.style.opacity=0;return}
  const p=head.path?head.path.getPointAtLength(head.len*head.k):{x:head.x,y:0},yy=head.path?head.top+p.y:parseFloat(head.el.style.top)+head.len*head.k;
  dot.style.opacity=1;dot.style.transform=`translate(${p.x}px,${yy}px)`};
const goal=y=>{if(y>=docH-vh-4)return total;const at=y+vh*.7;let g=0;
  for(const q of segs){if(at>=q.y1)g=q.start+q.len;else{if(at>q.y0){const k=(at-q.y0)/(q.y1-q.y0);g=q.start+q.len*(q.path?smooth(k):k)}break}}return g};

/* ---------- Scroll-linked effects ---------- */
const fx=[],on=(sel,f,opt={})=>$$(sel).forEach((el,i)=>fx.push({el,i,f,...opt}));
const lit=$$('.intro .big').map(p=>calm?[]:split(p,'lit')).flat();
if(!calm){
  // p: 0 when the element's top meets the bottom of the window, 1 when its bottom leaves the top
  on('.hero .copy',(e,p,y)=>{const k=clamp(y/520);e.style.translate=`0 ${y*.16}px`;e.style.opacity=1-k*k});
  on('.lineup .screen',(e,p,y,i)=>{const k=clamp(y/800);e.style.translate=`${(i?1:-1)*k*(vw>700?26:0)}px ${-k*(vw>700?54:0)}px`;e.style.rotate=`${(i?1:-1)*k*(vw>700?1.6:0)}deg`});
  on('.me img',(e,p,y)=>{e.style.scale=1.05;e.style.translate=`0 ${clamp(y/900)*2.2}%`});
  on('.intro .big',(e,p,y,i)=>{if(i)return;const box=e.parentElement,a=topOf(box),k=clamp((y+vh*.86-a)/(vh*.44));lit.forEach((w,j)=>w.style.opacity=.32+.68*clamp(k*(lit.length+7)-j,0,7)/7)});
  on('.card .pic img',(e,p)=>{e.style.scale=1.16;e.style.translate=`0 ${(p-.5)*12}%`});
  on('.wide .shot',(e,p,y,i,t)=>{const k=ease(clamp((y+vh-t)/(vh*.72)));e.style.scale=.86+.14*k;e.firstElementChild.style.scale=1.14-.14*k});
  on('.poster',(e,p,y,i)=>{e.style.translate=vw>700?`0 ${(.5-p)*(i?130:50)}px`:''});
  on('.split .shot',(e,p,y,i,t)=>{const k=ease(clamp((y+vh-t)/(vh*.7)));e.style.rotate=`x ${(1-k)*16}deg`;e.style.scale=.92+.08*k});
  on('#ai',(e,p,y,i,t)=>{const k=ease(clamp((y+vh-t)/(vh*.85)));e.style.clipPath=k<1?`inset(0 ${(1-k)*Math.min(90,vw*.07)}px 0 round ${(1-k)*56}px ${(1-k)*56}px 0 0)`:'none'});
  on('.ai .field',(e,p,y,i,t)=>{e.style.translate=`0 ${clamp((y-t)/vh,0,1.2)*(vw>700?190:40)}px`});
  on('.reel',(e,p,y,i,t)=>{e.style.translate=`${(1-ease(clamp((y+vh-t)/(vh*.6))))*90}px 0`});   // the strip moves, not its items, so snapping stays exact
  on('.said blockquote',(e,p)=>{e.style.translate=`${(.5-p)*-36}px 0`});
}
const measure=()=>{vh=innerHeight;vw=document.documentElement.clientWidth;docH=document.documentElement.scrollHeight;lenis?.resize();fx.forEach(f=>{f.t=topOf(f.el);f.h=f.el.offsetHeight});build();spots.forEach(o=>o.t=topOf(o.el));wake()};

/* ---------- A marker glides along the nav ---------- */
const mark=document.createElement('span');mark.id='mark';$('#menu').append(mark);
const links=$$('#menu a'),spots=[['#top'],['#about',0],['#experience',1],['#ai',2],['#work',3],['#specs'],['#contact']].map(([q,i])=>({el:$(q),i}));let now;
const place=y=>{let c;for(const o of spots)if(y+vh*.42>=o.t)c=o.i;if(c===now)return;now=c;links.forEach((a,i)=>i===c?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
  mark.style.opacity=c===undefined?0:1;if(c!==undefined){mark.style.transform=`translateX(${links[c].offsetLeft}px)`;mark.style.width=links[c].offsetWidth+'px'}};

/* ---------- One loop, asleep when nothing moves ---------- */
let id=0,last=0,busy=0,py=scrollY;
const frame=t=>{id=0;const dt=Math.min(.04,(t-last)/1000||.016);last=t;
  lenis?.raf(t);const y=scrollY;
  flow.v+=(clamp(Math.abs(y-py)/dt/3200)-flow.v)*Math.min(1,dt*7);
  if(y!==py){busy=t;py=y}
  for(const f of fx)if(!f.ran||y+vh>f.t-200&&y<f.t+f.h+200){f.ran=1;f.f(f.el,(y+vh-f.t)/(vh+f.h),y,f.i,f.t)}
  if(!calm){const a=goal(y);for(let n=0;n<2;n++){sv+=((a-s)*62-sv*15.5)*dt/2;s+=sv*dt/2}if(Math.abs(a-s)<.3&&Math.abs(sv)<2){s=a;sv=0}else busy=t;s=clamp(s,0,total);ink()}
  place(y);
  if(t-busy<500||lenis?.isScrolling)id=requestAnimationFrame(frame);else flow.v=0};
const wake=()=>{if(id)return;last=busy=performance.now();if(lenis)lenis.time=last;id=requestAnimationFrame(frame)};
['wheel','touchstart','touchmove','scroll','keydown'].forEach(n=>addEventListener(n,wake,{passive:true}));
new ResizeObserver(measure).observe(main);addEventListener('resize',measure);measure();

/* ---------- Drag the gallery with a mouse; it glides and settles ---------- */
const reel=$('#reel');let drag=null,glide=0,moved=false;
reel.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button)return;cancelAnimationFrame(glide);drag={x:e.clientX,l:reel.scrollLeft,v:0,px:e.clientX,t:e.timeStamp};moved=false});
addEventListener('pointermove',e=>{if(!drag)return;const d=e.clientX-drag.x;if(!moved&&Math.abs(d)<6)return;moved=true;reel.classList.add('drag');
  const dt=Math.max(1,e.timeStamp-drag.t);drag.v=.7*drag.v+.3*(drag.px-e.clientX)/dt;drag.px=e.clientX;drag.t=e.timeStamp;reel.scrollLeft=drag.l-d});
const drop=e=>{if(!drag)return;let v=e.timeStamp-drag.t>90?0:drag.v*16;drag=null;if(!moved)return;
  const slide=()=>{v*=calm?0:.95;reel.scrollLeft+=v;if(Math.abs(v)>.6)glide=requestAnimationFrame(slide);else{
    const g=parseFloat(getComputedStyle(reel).paddingLeft),L=reel.scrollLeft,m=reel.scrollWidth-reel.clientWidth;
    const to=Math.min(m,[...reel.children].map(f=>f.offsetLeft-reel.offsetLeft-g).reduce((a,b)=>Math.abs(b-L)<Math.abs(a-L)?b:a));
    reel.scrollTo({left:to,behavior:calm?'auto':'smooth'});setTimeout(()=>reel.classList.remove('drag'),450)}};slide()};
addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
reel.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopPropagation();moved=false}},true);
reel.addEventListener('dragstart',e=>e.preventDefault());
}
