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
const lenis=new Lenis({autoRaf:false,lerp:0.085,wheelMultiplier:0.9,anchors:{offset:-80,duration:1.2},stopInertiaOnNavigate:true});
window.lenis=lenis;
lenis.on('scroll',ScrollTrigger.update);
const progEl=document.getElementById('prog');lenis.on('scroll',({progress})=>{if(progEl)progEl.style.transform=`scaleX(${(progress||0).toFixed(4)})`});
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
   const quiet=$$('.part .lead,.finding,.index,.obs-wrap,.laion-total,.lb-block,.recs li,.doc>h3,.doc>p,.doc>.disc,.at-list,.rc-pick,.av-pick,.ar-rail,.stock-chart,.concl .statement');
   gsap.set(quiet,{opacity:0,y:16});
   ScrollTrigger.batch(quiet,{start:'top 90%',once:true,onEnter:b=>gsap.to(b,{opacity:1,y:0,duration:.75,ease:OUT3,stagger:.07,overwrite:true})});
  }

  /* cover collage: staggered clip reveal (non-uniform), then depth on scroll */
  const figs=$$('.collage figure');
  if(!rm){
   gsap.from(figs,{opacity:0,y:24,duration:1.1,ease:OUT,delay:.3,stagger:.22,clearProps:'transform'});
   gsap.fromTo(figs.map(f=>f.querySelector('.ph-box')),{clipPath:'inset(100% 0% 0% 0%)'},{clipPath:'inset(0% 0% 0% 0%)',duration:1.3,ease:OUT,delay:.45,stagger:.22});
  }
  if(desk&&!rm){
   [-4,-16].forEach((v,i)=>figs[i]&&gsap.to(figs[i],{yPercent:v,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}}));
   gsap.to('.mast',{yPercent:-10,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
  }

  /* plates develop like photo paper */
  const plates=$$('.plate');plates.forEach(p=>p.style.setProperty('--p','1'));
  if(!rm&&plates.length){
   const tl=gsap.timeline({scrollTrigger:{trigger:'.plates-sec',start:'top 80%',end:desk?'bottom 55%':'bottom 30%',scrub:.6,
     onUpdate:s=>{const n=Math.min(5,Math.floor(s.progress*6.0001));const el=$('#plateNo');if(el&&el.textContent!==ROMAN[n])el.textContent=ROMAN[n]}}});
   plates.forEach((p,i)=>{const box=p.querySelector('.ph-box'),im=box.querySelector('img');
    tl.fromTo(box,{clipPath:'inset(100% 0% 0% 0%)'},{clipPath:'inset(0% 0% 0% 0%)',ease:'power2.out',duration:.6},i*.42)
      .fromTo(box.querySelector('.dev'),{opacity:1},{opacity:0,ease:'power1.out',duration:1},i*.42).fromTo(im,{scale:1.12},{scale:1,ease:'power1.out',duration:1},i*.42)
      .from(p.querySelector('figcaption'),{opacity:0,y:8,duration:.35},i*.42+.3)});
  }

  /* reality check: the canvas opens from a slit to full width */
  if(desk&&!rm)gsap.fromTo('#canvas',{clipPath:'inset(0% 36% 0% 36%)'},{clipPath:'inset(0% 0% 0% 0%)',ease:'none',scrollTrigger:{trigger:'#canvas',start:'top 92%',end:'top 22%',scrub:true}});

  /* active section in the nav, from cached triggers instead of per-frame reads */
  const SEC=['top','studio','reality','archive','atlas','research','loop','method'];
  SEC.forEach((id,i)=>{const el=document.getElementById(id);if(!el)return;ScrollTrigger.create({trigger:el,start:'top 40%',end:'bottom 40%',onToggle:s=>{if(!s.isActive)return;$$('.nav a').forEach(a=>a.setAttribute('aria-current',a.getAttribute('href')==='#'+id));const n=$('#menuNo');if(n)n.textContent=String(i+1).padStart(2,'0')}})});
  /* the loop: one panel active at a time, the ring fills with the scroll */
  const fp=$('#lpFill');if(fp){const L=fp.getTotalLength();fp.style.strokeDasharray=L;fp.style.strokeDashoffset=rm?0:L;
   if(!rm)gsap.to(fp,{strokeDashoffset:0,ease:'none',scrollTrigger:{trigger:'#lpPin',start:'top 55%',end:'bottom 55%',scrub:true}});
   $$('.stage').forEach((st,i)=>ScrollTrigger.create({trigger:st,start:'top 55%',end:'bottom 55%',onToggle:s=>{if(!s.isActive)return;$$('.stage').forEach((x,j)=>x.classList.toggle('on',j===i));$$('#lpNodes .nd').forEach((n,j)=>n.classList.toggle('on',j===i))}}));
   const first=$('.stage');first&&first.classList.add('on');const n0=$('#lpNodes .nd');n0&&n0.classList.add('on')}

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
 gsap.set(th,{clearProps:'all'});gsap.set([comp,...cap,comp.closest('.mat')||comp],{clearProps:'all'});
 if(!avCond.desk||avCond.rm)return;
 const mat=comp.closest('.mat')||comp,ox=()=>mat===comp?comp.offsetLeft:mat.offsetLeft+comp.offsetLeft,oy=()=>mat===comp?comp.offsetTop:mat.offsetTop+comp.offsetTop;
 const cx=el=>ox()+comp.offsetWidth/2-(el.offsetLeft+el.offsetWidth/2),cy=el=>oy()+comp.offsetHeight/2-(el.offsetTop+el.offsetHeight/2);
 gsap.set(comp,{opacity:0,filter:'blur(14px)'});gsap.set(mat,{opacity:0,y:20});
 avTl=gsap.timeline({scrollTrigger:{trigger:'#avPin',start:'top top',end:'bottom bottom',scrub:.6,invalidateOnRefresh:true}})
  .to(th,{x:(i,el)=>cx(el),y:(i,el)=>cy(el),scale:(i,el)=>comp.offsetWidth/el.offsetWidth,opacity:.16,ease:IO,duration:1,stagger:{each:.012,from:'random'}})
  .to(mat,{opacity:1,y:0,duration:.3,ease:'power2.out'},1.05)
  .to(comp,{opacity:1,filter:'blur(0px)',duration:.45,ease:'power1.out'},'>-0.1')
  .to(th,{opacity:0,duration:.25},'<.15')
  .from(cap,{opacity:0,y:12,duration:.3,stagger:.06},'<')
  .fromTo('.av-say',{opacity:0,y:18},{opacity:1,y:0,duration:.3,ease:'power2.out'},'<.1');
}
document.addEventListener('average:render',()=>{if(!ready)return;buildAverage();ScrollTrigger.refresh()});

/* LAION dot field: 5,850 dots, one per million pairs, coloured with the scroll */
function initDots(rm){
 const cv=$('#dots');if(!cv||cv.dataset.on)return;cv.dataset.on=1;
 const COLS=117,ROWS=50,N=5850,EN=2320,OT=2260,ctx=cv.getContext('2d');
 const css=getComputedStyle(document.documentElement),probe=v=>{const d=document.createElement('i');d.style.color=`var(${v})`;document.body.appendChild(d);const c=getComputedStyle(d).color;d.remove();return c},col={en:probe('--data-en'),ot:probe('--data-ot'),no:probe('--data-no'),off:probe('--color-paper-3')};
 let lit=-1,W=0;
 function size(){const w=cv.parentElement.clientWidth,dpr=Math.min(2,devicePixelRatio||1);W=w;const h=Math.round(w/COLS*ROWS);cv.width=w*dpr;cv.height=h*dpr;cv.style.height=h+'px';ctx.setTransform(dpr,0,0,dpr,0,0);draw(lit<0?0:lit,true)}
 function draw(n,force){if(n===lit&&!force)return;lit=n;const c=W/COLS,d=Math.max(1.5,c*.62),o=(c-d)/2;ctx.clearRect(0,0,W,c*ROWS);
  for(let i=0;i<N;i++){const x=Math.floor(i/ROWS),y=i%ROWS;ctx.fillStyle=i>=n?col.off:i<EN?col.en:i<EN+OT?col.ot:col.no;ctx.fillRect(x*c+o,y*c+o,d,d)}}
 size();addEventListener('resize',()=>{clearTimeout(cv._t);cv._t=setTimeout(size,120)});
 if(rm){draw(N,true);return}
 ScrollTrigger.create({trigger:cv,start:'top 85%',end:'bottom 40%',scrub:true,onUpdate:s=>draw(Math.round(s.progress*N))});
}

/* the air: a slow luminous field behind the cover and the average, paused off screen */
(()=>{
 const cv=$('#air');if(!cv)return;const gl=cv.getContext('webgl',{premultipliedAlpha:false,antialias:false});if(!gl)return;
 const vs='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
 const fs=`precision mediump float;uniform vec2 r;uniform float t;uniform vec2 m;uniform float k;uniform vec3 tc;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.02+vec2(1.7,9.2);a*=.5;}return v;}
 void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=uv*vec2(r.x/r.y,1.)*1.6;p.y-=t*.018;
  vec2 q=vec2(fb(p+t*.01),fb(p+vec2(5.2,1.3)));vec2 w=vec2(fb(p+3.*q+vec2(1.7,9.2)+t*.015),fb(p+3.*q+vec2(8.3,2.8)));float f=fb(p+2.5*w);
  float d=distance(uv,m);f+=k*.18*exp(-d*d*28.);
  vec3 paper=vec3(.945,.925,.895),rose=vec3(.93,.70,.72),teal=vec3(.62,.80,.82),ochre=vec3(.95,.80,.52),violet=vec3(.76,.68,.88),sage=vec3(.70,.84,.66);
  vec3 c=paper;c=mix(c,ochre,smoothstep(.45,.85,f)*.55);c=mix(c,rose,smoothstep(.5,.85,q.x)*.55);c=mix(c,teal,smoothstep(.55,.9,w.y)*.5);c=mix(c,violet,smoothstep(.6,.95,q.y)*.35);c=mix(c,sage,smoothstep(.62,.95,w.x)*.3);
  c=mix(c,tc,smoothstep(.35,.9,fb(p*.7+w))*.55);c=mix(c,paper,smoothstep(.0,.55,1.-uv.x)*.35);
  gl_FragColor=vec4(c,1.);}`;
 const sh=(type,src)=>{const o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);return o};
 const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return;gl.useProgram(pr);
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 const U={r:gl.getUniformLocation(pr,'r'),t:gl.getUniformLocation(pr,'t'),m:gl.getUniformLocation(pr,'m'),k:gl.getUniformLocation(pr,'k'),tc:gl.getUniformLocation(pr,'tc')};
 const tint={r:.95,g:.8,b:.52},toRGB=v=>{const c2=document.createElement('canvas').getContext('2d');c2.fillStyle=getComputedStyle(document.documentElement).getPropertyValue(v).trim()||'#e0c080';c2.fillRect(0,0,1,1);const d=c2.getImageData(0,0,1,1).data;return{r:d[0]/255,g:d[1]/255,b:d[2]/255}};
 document.addEventListener('hero:country',e=>{const t=toRGB('--c-'+e.detail.c),soft={r:t.r*.6+.4,g:t.g*.6+.4,b:t.b*.6+.4};if(RM){Object.assign(tint,soft);frame(0)}else gsap.to(tint,{...soft,duration:1.2,ease:'power2.inOut'})});
 const mouse={x:.5,y:.5,k:0},tgt={x:.5,y:.5,k:0};let t0=performance.now(),on=true;
 function size(){const s=.35;cv.width=Math.max(2,Math.round(innerWidth*s));cv.height=Math.max(2,Math.round(innerHeight*s));gl.viewport(0,0,cv.width,cv.height)}
 function frame(now){const t=RM?40:(now-t0)/1000;mouse.x+=(tgt.x-mouse.x)*.06;mouse.y+=(tgt.y-mouse.y)*.06;mouse.k+=(tgt.k-mouse.k)*.04;tgt.k*=.985;
  gl.uniform2f(U.r,cv.width,cv.height);gl.uniform3f(U.tc,tint.r,tint.g,tint.b);gl.uniform1f(U.t,t);gl.uniform2f(U.m,mouse.x,mouse.y);gl.uniform1f(U.k,mouse.k);gl.drawArrays(gl.TRIANGLES,0,3)}
 size();addEventListener('resize',()=>{size();frame(performance.now())});
 addEventListener('pointermove',e=>{tgt.x=e.clientX/innerWidth;tgt.y=1-e.clientY/innerHeight;tgt.k=1},{passive:true});
 if(RM){frame(0);return}
 const zones=[$('#top'),$('#avPin')].filter(Boolean),vis=new Set();
 const io=new IntersectionObserver(es=>{es.forEach(e=>e.isIntersecting?vis.add(e.target):vis.delete(e.target));on=vis.size>0},{rootMargin:'0px'});zones.forEach(z=>io.observe(z));
 let odd=false;gsap.ticker.add(()=>{odd=!odd;if(odd&&on&&!document.hidden)frame(performance.now())});
 frame(performance.now());
})();

/* hero print leans toward the pointer */
document.addEventListener('site:ready',()=>{
 if(RM||!matchMedia('(hover: hover) and (pointer: fine)').matches)return;const pr=$('.tiltwrap .print.c1');if(!pr)return;
 const rx=gsap.quickTo(pr,'rotationX',{duration:.6,ease:'power3.out'}),ry=gsap.quickTo(pr,'rotationY',{duration:.6,ease:'power3.out'});
 const hero=$('#top');hero.addEventListener('pointermove',e=>{const r=pr.getBoundingClientRect(),dx=(e.clientX-(r.left+r.width/2))/innerWidth,dy=(e.clientY-(r.top+r.height/2))/innerHeight;ry(dx*8);rx(-dy*6)});
 hero.addEventListener('pointerleave',()=>{rx(0);ry(0)});
});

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
