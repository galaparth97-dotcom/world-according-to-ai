/* The World According to AI: motion layer
   Lenis smooth scroll on GSAP's ticker, ScrollTrigger for scroll-linked motion.
   One frame driver: gsap.ticker -> lenis.raf. Easing: strong ease-out for entrances,
   in-out for on-screen movement, linear only for scrubbed progress. */
(()=>{
'use strict';
if(!window.gsap||!window.ScrollTrigger||!window.Lenis)return; // site.js keeps its own fallbacks
window.MOTION=true;
gsap.registerPlugin(ScrollTrigger);if(window.SplitText)gsap.registerPlugin(SplitText);
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ROMAN=['I','II','III','IV','V','VI'];
const OUT='expo.out',OUT3='power3.out',IO='power3.inOut';

/* ---------- smooth scroll ---------- */
document.documentElement.style.scrollBehavior='auto';
const lenis=new Lenis({autoRaf:false,anchors:{offset:-64,duration:1.1},stopInertiaOnNavigate:true});
window.lenis=lenis;
lenis.on('scroll',ScrollTrigger.update);
gsap.ticker.add(t=>lenis.raf(t*1000));
gsap.ticker.lagSmoothing(0);
document.addEventListener('dlg:open',e=>{lenis.stop();flipIn(e.detail)});
document.addEventListener('dlg:close',()=>lenis.start());
// the mobile index sheet closes on link click; Lenis handles the jump itself

/* ---------- cover: one entrance, before data arrives ---------- */
if(!RM){
 gsap.timeline({defaults:{ease:'power4.out'}})
  .from('.mast .l>span',{yPercent:108,duration:1.05,stagger:{each:.09}})
  .from('.cover-meta',{opacity:0,y:6,duration:.6},.1)
  .from('.hero-text,.invite',{opacity:0,y:14,duration:.8,stagger:.12},.5);
}

/* ---------- dialog: grow the inspected frame from its thumbnail ---------- */
function flipIn(d){
 if(!d||d.id!=='#insp'||RM)return;
 const box=$('#insp .insp .ph-box'),side=$('#insp .insp>div:last-child');
 if(d.src&&box){const a=d.src.getBoundingClientRect(),b=box.getBoundingClientRect();
  if(a.width&&b.width)gsap.fromTo(box,{x:a.left-b.left,y:a.top-b.top,scaleX:a.width/b.width,scaleY:a.height/b.height,transformOrigin:'0 0'},{x:0,y:0,scaleX:1,scaleY:1,duration:.55,ease:OUT,clearProps:'transform'})}
 if(side)gsap.from(side,{opacity:0,x:18,duration:.45,delay:.1,ease:OUT3,clearProps:'all'});
}

/* ---------- everything that needs data ---------- */
let ready=false;
document.addEventListener('site:ready',async()=>{
 ready=true;
 try{await document.fonts.ready}catch(e){}
 const mm=gsap.matchMedia();
 mm.add({desk:'(min-width: 901px)',mob:'(max-width: 900px)',rm:'(prefers-reduced-motion: reduce)'},ctx=>{
  const {desk,rm}=ctx.conditions;
  const splits=[];

  /* running heads draw their rule; headings rise line by line */
  if(!rm){
   $$('.runhead').forEach(r=>{r.classList.add('pre');ScrollTrigger.create({trigger:r,start:'top 90%',once:true,onEnter:()=>r.classList.remove('pre')})});
   if(window.SplitText)$$('.part .display').forEach(h=>{const sp=SplitText.create(h,{type:'lines',mask:'lines',linesClass:'ln'});splits.push(sp);
    gsap.from(sp.lines,{yPercent:105,duration:1,ease:'power4.out',stagger:.08,scrollTrigger:{trigger:h,start:'top 86%',once:true}})});
   const quiet=$$('.part .runhead+.g .body,.part .lede,.finding,.index,.obs,.laion-total,.lb-block,.recs li,.doc>h3,.doc>p,.doc>.disc,.st-data,.at-list,.rc-pick,.av-pick,.ar-rail');
   gsap.set(quiet,{opacity:0,y:16});
   ScrollTrigger.batch(quiet,{start:'top 90%',once:true,onEnter:b=>gsap.to(b,{opacity:1,y:0,duration:.75,ease:OUT3,stagger:.07,overwrite:true})});
  }

  /* cover collage: staggered clip reveal (non-uniform), then depth on scroll */
  const figs=$$('.collage figure');
  if(!rm){
   gsap.fromTo(figs.map(f=>f.querySelector('.ph-box')),{clipPath:'inset(100% 0% 0% 0%)'},{clipPath:'inset(0% 0% 0% 0%)',duration:1.2,ease:OUT,delay:.25,stagger:i=>[0,.14,.23,.37][i]||0});
   gsap.from(figs.map(f=>f.querySelector('figcaption')),{opacity:0,y:8,duration:.6,ease:OUT3,delay:.85,stagger:.08});
  }
  if(desk&&!rm){
   [-6,-20,-12,-28].forEach((v,i)=>figs[i]&&gsap.to(figs[i],{yPercent:v,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}}));
   gsap.to('.mast',{yPercent:-10,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
  }

  /* plates develop like photo paper */
  const plates=$$('.plate');plates.forEach(p=>p.style.setProperty('--p','1'));
  if(!rm&&plates.length){
   const tl=gsap.timeline({scrollTrigger:{trigger:'.plates',start:'top 80%',end:desk?'bottom 55%':'bottom 30%',scrub:.6,
     onUpdate:s=>{const n=Math.min(5,Math.floor(s.progress*6.0001));const el=$('#plateNo');if(el&&el.textContent!==ROMAN[n])el.textContent=ROMAN[n]}}});
   plates.forEach((p,i)=>{const box=p.querySelector('.ph-box'),im=box.querySelector('img');
    tl.fromTo(box,{clipPath:'inset(100% 0% 0% 0%)'},{clipPath:'inset(0% 0% 0% 0%)',ease:'power2.out',duration:.6},i*.42)
      .fromTo(im,{filter:'grayscale(1) contrast(.8) brightness(1.3)',scale:1.14},{filter:'grayscale(0) contrast(1) brightness(1)',scale:1,ease:'power1.out',duration:1},i*.42)
      .from(p.querySelector('figcaption'),{opacity:0,y:8,duration:.35},i*.42+.3)});
  }

  /* reality check: the canvas opens from a slit to full width */
  if(desk&&!rm)gsap.fromTo('#canvas',{clipPath:'inset(0% 36% 0% 36%)'},{clipPath:'inset(0% 0% 0% 0%)',ease:'none',scrollTrigger:{trigger:'#canvas',start:'top 92%',end:'top 22%',scrub:true}});

  /* the loop: stages follow the scroll, the red path draws itself */
  const fp=$('#lpFill');
  if(fp){const len=fp.getTotalLength();fp.style.strokeDasharray=len;
   if(desk&&!rm){let k=-1;
    ScrollTrigger.create({trigger:'#lpPin',start:'top top',end:'bottom bottom',scrub:true,onUpdate:s=>{
     const p=s.progress,q=Math.min(1,p/.75),top=(54+900)/len,f=p<.75?q*top:top+(p-.75)/.25*(1-top);
     fp.style.strokeDashoffset=len*(1-f);const n=Math.min(3,Math.floor(q*4.0001));
     if(n!==k){k=n;$$('.stage').forEach((st,i)=>{st.classList.toggle('on',i===n);st.classList.toggle('done',i<n)});
      const sn=$$('.stage .sn')[n];if(sn)gsap.fromTo(sn,{yPercent:24,opacity:.5},{yPercent:0,opacity:1,duration:.45,ease:OUT3,overwrite:true})}}});
   }else{fp.style.strokeDashoffset=0;$$('.stage').forEach(s=>s.classList.add('on'))}}

  /* dot field */
  initDots(rm);

  /* atlas: leader lines draw in */
  const lines=$$('.map .lbl line');
  lines.forEach(l=>{const L=Math.hypot(l.x2.baseVal.value-l.x1.baseVal.value,l.y2.baseVal.value-l.y1.baseVal.value);l.style.setProperty('--len',L)});
  if(!rm&&lines.length){gsap.fromTo(lines,{strokeDashoffset:(i,l)=>+l.style.getPropertyValue('--len')},{strokeDashoffset:0,duration:.9,ease:IO,stagger:.08,scrollTrigger:{trigger:'#map',start:'top 75%',once:true}});
   gsap.from('.map .lbl rect,.map .lbl text',{opacity:0,duration:.4,stagger:.04,delay:.5,scrollTrigger:{trigger:'#map',start:'top 75%',once:true}})}

  buildAverage(ctx.conditions);
  return()=>{splits.forEach(s=>s.revert());$$('.runhead').forEach(r=>r.classList.remove('pre'));if(avTl){avTl.scrollTrigger&&avTl.scrollTrigger.kill();avTl.kill();avTl=null}};
 });

 /* entrances for content that re-renders after a click */
 seen('#sheet',()=>sheetIn(true));
 seen('#record',()=>archiveIn());
 ScrollTrigger.refresh();
});

/* run fn the first time el is on screen; later calls go straight through */
const seenSet=new Set();
function seen(sel,fn){ScrollTrigger.create({trigger:sel,start:'top 85%',once:true,onEnter:()=>{seenSet.add(sel);fn()}})}

/* studio contact sheet */
function sheetIn(first){
 if(RM)return;const fr=$$('#sheet .frame');
 gsap.fromTo(fr,{opacity:0,y:first?14:6,filter:'blur(4px)'},{opacity:1,y:0,filter:'blur(0px)',duration:first?.6:.4,ease:OUT3,stagger:{each:first?.035:.018},clearProps:'filter,transform',overwrite:true});
}
document.addEventListener('sheet:render',()=>{if(ready&&seenSet.has('#sheet'))sheetIn(false)});

/* archive record: words settle in, the country word is underlined */
let recSplit=null;
function archiveIn(){
 const p=$('#record .prompt');if(!p)return;
 if(RM||!window.SplitText){p.classList.add('lit');return}
 recSplit&&recSplit.revert();recSplit=SplitText.create(p,{type:'words'});
 gsap.from(recSplit.words,{opacity:0,y:8,duration:.45,ease:OUT3,stagger:.018});
 gsap.fromTo('#record .img .ph-box',{clipPath:'inset(0% 0% 100% 0%)'},{clipPath:'inset(0% 0% 0% 0%)',duration:.8,ease:OUT});
 gsap.from('#record .rid',{opacity:0,y:10,duration:.5,ease:OUT3});
 requestAnimationFrame(()=>requestAnimationFrame(()=>p.classList.add('lit')));
}
document.addEventListener('archive:render',()=>{if(ready&&seenSet.has('#record'))archiveIn();else{const p=$('#record .prompt');p&&p.classList.add('lit')}});

/* atlas panel */
document.addEventListener('atlas:render',()=>{if(!ready||RM)return;gsap.from('#atPanel>*',{opacity:0,y:10,duration:.4,ease:OUT3,stagger:.035,overwrite:true,clearProps:'all'});
 const t=$('#atCmp:not([hidden]) .cmp-table');t&&gsap.from('#atCmp tbody tr',{opacity:0,y:12,duration:.45,ease:OUT3,stagger:.06,clearProps:'all'})});

/* the average: forty frames fly into one */
let avTl=null,avCond=null;
function buildAverage(cond){
 avCond=cond||avCond;if(!avCond)return;
 if(avTl){avTl.scrollTrigger&&avTl.scrollTrigger.kill();avTl.kill();avTl=null}
 const th=$$('.av-th'),comp=$('#avComposite'),cap=$$('.av-comp figcaption>*');
 if(!th.length||!comp)return;
 gsap.set(th,{clearProps:'all'});gsap.set([comp,...cap],{clearProps:'all'});
 if(!avCond.desk||avCond.rm)return;
 const cx=el=>comp.offsetLeft+comp.offsetWidth/2-(el.offsetLeft+el.offsetWidth/2),cy=el=>comp.offsetTop+comp.offsetHeight/2-(el.offsetTop+el.offsetHeight/2);
 gsap.set(comp,{opacity:0,filter:'blur(14px)'});
 avTl=gsap.timeline({scrollTrigger:{trigger:'#avPin',start:'top top',end:'bottom bottom',scrub:.6,invalidateOnRefresh:true}})
  .to(th,{x:(i,el)=>cx(el),y:(i,el)=>cy(el),scale:(i,el)=>comp.offsetWidth/el.offsetWidth,opacity:.16,ease:IO,duration:1,stagger:{each:.012,from:'random'}})
  .to(comp,{opacity:1,filter:'blur(0px)',duration:.45,ease:'power1.out'},'>-0.15')
  .to(th,{opacity:0,duration:.25},'<.15')
  .from(cap,{opacity:0,y:12,duration:.3,stagger:.06},'<')
  .fromTo('.av-say',{opacity:0,y:18},{opacity:1,y:0,duration:.3,ease:'power2.out'},'<.1');
}
document.addEventListener('average:render',()=>{if(!ready)return;buildAverage();ScrollTrigger.refresh()});

/* LAION dot field: 5,850 dots, one per million pairs, coloured with the scroll */
function initDots(rm){
 const cv=$('#dots');if(!cv||cv.dataset.on)return;cv.dataset.on=1;
 const COLS=117,ROWS=50,N=5850,EN=2320,OT=2260,ctx=cv.getContext('2d');
 const css=getComputedStyle(document.documentElement),col={en:css.getPropertyValue('--red').trim(),ot:css.getPropertyValue('--ink').trim(),no:css.getPropertyValue('--stone').trim(),off:css.getPropertyValue('--paper-2').trim()};
 let lit=-1,W=0;
 function size(){const w=cv.parentElement.clientWidth,dpr=Math.min(2,devicePixelRatio||1);W=w;const h=Math.round(w/COLS*ROWS);cv.width=w*dpr;cv.height=h*dpr;cv.style.height=h+'px';ctx.setTransform(dpr,0,0,dpr,0,0);draw(lit<0?0:lit,true)}
 function draw(n,force){if(n===lit&&!force)return;lit=n;const c=W/COLS,d=Math.max(1.5,c*.62),o=(c-d)/2;ctx.clearRect(0,0,W,c*ROWS);
  for(let i=0;i<N;i++){const x=Math.floor(i/ROWS),y=i%ROWS;ctx.fillStyle=i>=n?col.off:i<EN?col.en:i<EN+OT?col.ot:col.no;ctx.fillRect(x*c+o,y*c+o,d,d)}}
 size();addEventListener('resize',()=>{clearTimeout(cv._t);cv._t=setTimeout(size,120)});
 if(rm){draw(N,true);return}
 ScrollTrigger.create({trigger:cv,start:'top 85%',end:'bottom 40%',scrub:true,onUpdate:s=>draw(Math.round(s.progress*N))});
}

/* reality slider: the handle eases after the pointer, and nudges once to show it moves */
(()=>{
 const cv=$('#canvas'),r=$('#rcRange');if(!cv||!r)return;
 const px={x:+r.value||50},set=()=>cv.style.setProperty('--x',px.x.toFixed(2)+'%');
 const qx=gsap.quickTo(px,'x',{duration:RM?0:.32,ease:OUT3,onUpdate:set});
 let nudge=null,touched=false;
 cv.addEventListener('input',e=>{if(e.target!==r)return;e.stopImmediatePropagation();touched=true;nudge&&nudge.kill();qx(+r.value)},true);
 if(RM)return;
 ScrollTrigger.create({trigger:cv,start:'top 55%',once:true,onEnter:()=>{if(touched)return;
  nudge=gsap.timeline({onComplete:()=>{r.value=50}}).to(px,{x:38,duration:.7,ease:IO,onUpdate:set}).to(px,{x:61,duration:.8,ease:IO,onUpdate:set}).to(px,{x:50,duration:.55,ease:OUT3,onUpdate:set})}});
})();

/* footnote pop-ups: the reference appears where you are reading */
(()=>{
 const pop=$('#pop');if(!pop)return;let cur=null,hideT=0,showT=0,lastClose=0;
 const fine=matchMedia('(hover: hover) and (pointer: fine)').matches;
 function show(a){clearTimeout(hideT);const ref=document.querySelector(a.getAttribute('href'));if(!ref)return;
  const instant=Date.now()-lastClose<400||cur;cur=a;
  pop.innerHTML=ref.innerHTML+`<a class="go" href="${a.getAttribute('href')}">Go to reference ↓</a>`;pop.hidden=false;
  const b=a.getBoundingClientRect(),w=Math.min(340,innerWidth-24),left=Math.min(b.left+scrollX,scrollX+innerWidth-w-12),flip=b.left>innerWidth-w-12;
  pop.style.width=w+'px';pop.style.left=Math.max(12,left)+'px';pop.style.top=(b.bottom+scrollY+8)+'px';pop.style.setProperty('--to',flip?'100% 0':'0 0');
  pop.classList.toggle('instant',!!instant);requestAnimationFrame(()=>pop.classList.add('on'));a.setAttribute('aria-describedby','pop')}
 function hide(){if(!cur)return;cur.removeAttribute('aria-describedby');cur=null;lastClose=Date.now();pop.classList.remove('on','instant');setTimeout(()=>{if(!cur)pop.hidden=true},160)}
 document.addEventListener('pointerover',e=>{if(!fine)return;const a=e.target.closest('.fn');if(a){clearTimeout(hideT);clearTimeout(showT);showT=setTimeout(()=>show(a),cur||Date.now()-lastClose<400?0:220)}else if(e.target.closest('#pop'))clearTimeout(hideT)});
 document.addEventListener('pointerout',e=>{if(!fine)return;if(e.target.closest('.fn')||e.target.closest('#pop')){clearTimeout(showT);hideT=setTimeout(hide,180)}});
 document.addEventListener('click',e=>{const a=e.target.closest('.fn');if(a){e.preventDefault();e.stopPropagation();cur===a?hide():show(a);return}
  const g=e.target.closest('#pop .go');if(g){e.preventDefault();e.stopPropagation();const t=g.getAttribute('href');hide();lenis.scrollTo(t,{offset:-80,duration:1.2});return}
  if(cur&&!e.target.closest('#pop'))hide()},true);
 document.addEventListener('focusin',e=>{const a=e.target.closest&&e.target.closest('.fn');if(a)show(a)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cur){const a=cur;hide();a.focus()}});
})();

/* atlas: a small label follows the pointer over study countries */
(()=>{
 const tip=$('#tip');if(!tip||!matchMedia('(hover: hover) and (pointer: fine)').matches)return;
 const NAMES={nigeria:'Nigeria',india:'India',mexico:'Mexico',china:'China',indonesia:'Indonesia',usa:'USA'},ORD=['nigeria','india','mexico','china','indonesia','usa'];
 const qx=gsap.quickTo(tip,'left',{duration:.18,ease:OUT3}),qy=gsap.quickTo(tip,'top',{duration:.18,ease:OUT3});
 document.addEventListener('pointermove',e=>{const p=e.target.closest&&e.target.closest('.map .ctry');
  if(!p){if(!tip.hidden)tip.hidden=true;return}
  const c=p.dataset.c,n=ORD.indexOf(c)*5+1;if(tip.hidden){tip.hidden=false;gsap.set(tip,{left:e.clientX,top:e.clientY})}
  tip.textContent=`${NAMES[c]} · Exp ${String(n).padStart(3,'0')}–${String(n+4).padStart(3,'0')} · select`;qx(e.clientX);qy(e.clientY)});
})();
})();
