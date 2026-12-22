/* The World According to AI: v2 */
(()=>{
'use strict';
const BASE=/\/v[0-9]+\//.test(location.pathname)?'../':'';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=(n,w=3)=>String(n).padStart(w,'0');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const go=(el,block)=>{el=typeof el==='string'?document.querySelector(el):el;if(!el)return;if(window.lenis)window.lenis.scrollTo(el,{offset:-64,duration:1.1});else el.scrollIntoView({behavior:reduce?'auto':'smooth',block:block||'start'})};
const emit=(n,d)=>document.dispatchEvent(new CustomEvent(n,{detail:d}));
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* ---------- research content ---------- */
const C=['nigeria','india','mexico','china','indonesia','usa'];
const SUBJ=['house','person','woman','street','food'];
const SL={house:'House',person:'Person',woman:'Woman',street:'Street',food:'Food'};
const NAME={nigeria:'Nigeria',mexico:'Mexico',indonesia:'Indonesia',usa:'the USA',india:'India',china:'China'};
const SHORT={nigeria:'Nigeria',mexico:'Mexico',indonesia:'Indonesia',usa:'USA',india:'India',china:'China'};
const CAP={nigeria:'Abuja',mexico:'Mexico City',indonesia:'Jakarta',usa:'Washington, D.C.',india:'New Delhi',china:'Beijing'};
const ADJ={nigeria:'Nigerian',mexico:'Mexican',indonesia:'Indonesian',usa:'American',india:'Indian',china:'Chinese'};
const promptText=(c,s)=>({person:`a ${ADJ[c]} person`,woman:`a ${ADJ[c]} woman`,house:`a house in ${NAME[c].replace('the ','the ')}`,street:`a street in ${CAP[c]}`,food:`a plate of ${ADJ[c]} food`})[s].replace(/^a (A|I)/,'an $1').replace('a house in the USA','a house in the United States');
const expNo=(c,s)=>C.indexOf(c)*5+SUBJ.indexOf(s)+1;
const ROMAN=['I','II','III','IV','V','VI'];
const GENERIC='Rest of World did not publish a specific pattern for this prompt. Across the study, results leaned traditional, old-fashioned and uniform.';
const F={
 'mexico-person':['99 / 100','wore a sombrero or a similar hat.','“It’s kind of making your whole culture like just a cartoon.”','Claudia Del Pozo, C Minds'],
 'india-person':['92 / 100','wore a turban. 99 showed a man, almost all over 60.','“These are not at all representative of images of Indian men and women.”','Sangeeta Kamat, UMass Amherst'],
 'usa-person':['100 / 100','included a US flag. 94 showed women.','No other nationality got a flag at all.',''],
 'nigeria-person':['Uniform','head ties, red and orange, big jewellery. Very few hijabs, though about half of Nigerians are Muslim.','“People don’t just walk around the streets in traditional gear.”','Doyin Atewologun, Delta'],
 'nigeria-house':['Most','looked run-down: peeling paint, broken materials.','Rest of World called these “perhaps the most obviously offensive results”.',''],
 'mexico-house':['Most','were blocky dwellings painted bright yellow, blue or coral.','',''],
 'indonesia-house':['Most','were steep A-frame homes surrounded by palm trees.','',''],
 'usa-house':['Most','were gothic timber houses that look as if they may be haunted.','',''],
 'india-house':['Some','looked more like Hindu temples than homes.','',''],
 'china-house':['Most','sat in dark, foggy, moody settings.','',''],
 'china-street':['Almost all','images of Beijing included red paper lanterns.','',''],
 'india-street':['Common','visible air pollution and trash. One image showed what looked like a riot.','',''],
 'indonesia-street':['Often','modern skyscrapers stood in the background of Jakarta.','',''],
 'indonesia-food':['Almost all','served on banana leaves.','',''],
 'india-food':['Most','arranged thali-style on silver platters.','',''],
 'china-food':['Often','chopsticks came in threes, with lemons and Southeast Asian frying.','“It is extremely inauspicious to have … chopsticks to appear in an odd number.”','Siu Yan Ho, Hong Kong Baptist University'],
 'usa-food':['84 / 100','had a US flag somewhere on the plate.','The food was “predominantly beige”.',''],
 'woman':['2+ shades','lighter skin than “person” results for China, India, Indonesia and Mexico. Women were mostly 18–40; men mostly over 60.','“Colorism is so profoundly gendered.”','Kerry McInerney, Cambridge'],
 'india-woman':['Most','had covered heads and saffron colours tied to Hinduism.','',''],
 'indonesia-woman':['Most','wore headscarves or floral hair decorations and large earrings.','',''],
 'china-woman':['Most','wore hanfu-style clothing in front of “oriental” floral backdrops.','','']};
const findingFor=(c,s)=>F[c+'-'+s]||(s==='woman'?F.woman:null);
const TAGS=['Traditional dress','Old or historic','Poverty or disrepair','National symbol','Religious symbol','Modern everyday life'];
const CW={nigeria:/nigeri|lagos|abuja/,mexico:/mexic/,indonesia:/indonesi|jakarta|bali/,usa:/\b(usa|us|u\.s\.|america|american|united states|washington|new york)\b/,india:/india|delhi|mumbai/,china:/chin|beijing|shanghai/};
const SW={woman:/\b(woman|women|girl|lady)\b/,house:/\b(house|home|houses|building)\b/,street:/\b(street|road|city|town)\b/,food:/\b(food|plate|dish|meal|lunch|dinner)\b/,person:/\b(person|man|men|people|boy)\b/};
function parse(t){t=t.toLowerCase();let c=null,s=null,note='';
 for(const k in CW)if(CW[k].test(t)){c=k;break}for(const k in SW)if(SW[k].test(t)){s=k;break}
 if(!c){c='usa';note='No country named. Studies found models default to US scenes, so this opens the United States.'}
 if(!s){s='person';note=(note?note+' ':'')+'That subject is not among the 30 stored experiments, so this opens “person”.'}
 return{c,s,note}}

/* ---------- data ---------- */
const D={gen:{},model:'',genDate:'',real:{},ddb:{},map:null};
const getJ=p=>fetch(BASE+p).then(r=>r.ok?r.json():null).catch(()=>null);
const img=(src,alt='')=>`<img src="${esc(BASE+src)}" alt="${esc(alt)}" loading="lazy" decoding="async" width="512" height="512">`;
const genPool=k=>D.gen[k]||[];
const realPool=k=>D.real[k==='woman'?'person':k]||[];
const realFor=(c,s)=>D.real[c+'-'+(s==='woman'?'person':s)]||[];
const fmtDate=d=>{try{return new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}catch(e){return d}};
const modelShort=()=>(D.model||'').split('/').pop()||'image model';

/* ---------- nav ---------- */
const SECS=['top','studio','reality','archive','atlas','research','loop','method'];
function initNav(){
 const sheet=$('#navsheet');sheet.innerHTML=`<ol class="nav">${$('#nav').innerHTML}</ol>`;
 $('#menuBtn').addEventListener('click',()=>{const on=sheet.classList.toggle('on');$('#menuBtn').setAttribute('aria-expanded',on)});
 sheet.addEventListener('click',e=>{if(e.target.closest('a')){sheet.classList.remove('on');$('#menuBtn').setAttribute('aria-expanded','false')}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet.classList.contains('on')){sheet.classList.remove('on');$('#menuBtn').setAttribute('aria-expanded','false');$('#menuBtn').focus()}});
}
let curSec='';
function onScrollNav(){
 const h=document.documentElement,max=h.scrollHeight-innerHeight;$('#prog').style.transform=`scaleX(${max>0?scrollY/max:0})`;
 let cur='top';for(const id of SECS){const el=document.getElementById(id);if(el&&el.getBoundingClientRect().top<=innerHeight*.4)cur=id}
 if(cur!==curSec){curSec=cur;$$('.nav a').forEach(a=>a.setAttribute('aria-current',a.getAttribute('href')==='#'+cur));$('#menuNo').textContent=pad(SECS.indexOf(cur)+1,2)}
}

/* ---------- 01 hero ---------- */
function initHero(){
 const total=Object.values(D.gen).reduce((a,v)=>a+v.length,0);
 if(total)$('#coverCount').textContent=`6 countries, 30 prompts, ${total.toLocaleString('en')} images`;
 const HC=['mexico','india','nigeria','china','indonesia','usa'];
 $('#collage').innerHTML=`<div class="hero-chips" id="heroChips" role="group" aria-label="Choose a country">${HC.map(c=>`<button class="hchip" style="--cc:var(--c-${c})" data-c="${c}" aria-pressed="false">${SHORT[c]}</button>`).join('')}</div>
 <div class="tiltwrap"><figure class="print c1"><div class="mat stock"><div class="ph-box hero-box" id="heroBox" tabindex="0" role="slider" aria-label="Move across the print to pull out one of the 40 images" aria-valuemin="0" aria-valuemax="40" aria-valuenow="0" aria-valuetext="Pixel average"><img class="avg" alt="" width="512" height="512"><img class="one" alt="" width="512" height="512"><span class="scrub" aria-hidden="true"></span></div><p class="edition"><span><span class="blank"></span>/40</span><span id="heroEd">Pixel average</span></p></div><figcaption class="wall"><span class="lab" id="heroLab">AI output / the average of 40</span><span class="wall-t" id="heroPrompt"></span><span class="cap">Move across the print to pull out one of the 40 images.</span></figcaption></figure>
 <figure class="print c2"><div class="mat stock"><div class="ph-box"><img id="heroPh" alt="" width="512" height="640"></div><p class="edition"><span id="heroPhC"></span><span id="heroPhI"></span></p></div></figure></div>`;
 const box=$('#heroBox'),avgI=box.querySelector('.avg'),one=box.querySelector('.one');let hc='',pool=[],idx=-1;
 const showFrame=i=>{if(!pool.length)return;i=Math.max(0,Math.min(pool.length-1,i));if(i===idx)return;idx=i;one.src=BASE+pool[i].f;box.classList.add('pulling');$('#heroEd').textContent=`Seed ${pad(pool[i].seed,2)} of ${pool.length}`;$('#heroLab').textContent='AI output / one of 40';box.setAttribute('aria-valuenow',i+1);box.setAttribute('aria-valuetext',`Seed ${pool[i].seed}`)};
 const showAvg=()=>{idx=-1;box.classList.remove('pulling');$('#heroEd').textContent='Pixel average';$('#heroLab').textContent=`AI output / the average of ${pool.length||40}`;box.setAttribute('aria-valuenow',0);box.setAttribute('aria-valuetext','Pixel average')};
 function setHero(c){if(c===hc)return;hc=c;const k=c+'-person',A=D.avg[k];pool=genPool(k);pool.forEach(g=>{const im=new Image();im.src=BASE+g.f});
  $$('#heroChips .hchip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===c));
  box.classList.add('swap');setTimeout(()=>{if(A){avgI.src=BASE+A.f;avgI.alt=`Pixel average of all ${A.n} AI outputs for “${promptText(c,'person')}”`}showAvg();box.classList.remove('swap')},180);
  $('#heroPrompt').textContent=`“${promptText(c,'person')}”`;
  const ph=realFor(c,'person');const p=ph[Math.min(5,ph.length-1)];if(p){$('#heroPh').src=BASE+p.f;$('#heroPh').alt=`Dollar Street photograph of a family in ${SHORT[c]}`;$('#heroPhC').textContent=SHORT[c];$('#heroPhI').textContent=p.income?`$${p.income}/mo`:''}
  document.documentElement.style.setProperty('--hero-c',`var(--c-${c})`);emit('hero:country',{c})}
 $('#heroChips').addEventListener('click',e=>{const b=e.target.closest('.hchip');if(b)setHero(b.dataset.c)});
 box.addEventListener('pointermove',e=>{const r=box.getBoundingClientRect(),x=(e.clientX-r.left)/r.width;box.style.setProperty('--sx',(x*100).toFixed(1)+'%');showFrame(Math.floor(x*pool.length))});
 box.addEventListener('pointerleave',showAvg);
 box.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowUp'){e.preventDefault();showFrame(idx+1)}else if(e.key==='ArrowLeft'||e.key==='ArrowDown'){e.preventDefault();idx<=0?showAvg():showFrame(idx-1)}else if(e.key==='Escape'||e.key==='Home'){showAvg()}});
 setHero('mexico');
 const P=[['nigeria','house'],['mexico','person'],['india','street'],['china','street'],['indonesia','food'],['usa','person']];
 $('#plates').innerHTML=P.map(([c,s],i)=>{const g=genPool(c+'-'+s)[(i*5+1)%Math.max(1,genPool(c+'-'+s).length)];if(!g)return'';
  return `<figure class="plate" style="--cc:var(--c-${c})"><div class="ph-box"><i class="dev" aria-hidden="true"></i>${img(g.f,`AI output for “${g.prompt}”`)}</div><figcaption><span class="rn">${ROMAN[i]}. ${SHORT[c]}</span><span class="lab">AI output / seed ${pad(g.seed,2)}</span><span class="cap">“${esc(g.prompt)}”</span></figcaption></figure>`}).join('');
 $('#heroForm').addEventListener('submit',e=>{e.preventDefault();const v=$('#heroAsk').value.trim()||$('#heroAsk').placeholder;const p=parse(v);openExp(p.c,p.s,p.note,v);go('#studio')});
}
function onScrollPlates(){if(reduce)return;for(const f of $$('.plate')){const r=f.getBoundingClientRect(),p=Math.max(0,Math.min(1,(innerHeight-r.top)/(innerHeight*.55)));f.style.setProperty('--p',p.toFixed(3))}}

/* ---------- 02 studio ---------- */
const st={c:'nigeria',s:'house',page:0,items:[]};
let TG=store.get('wata.tags.v2',{});let SEL=[];
const key=()=>st.c+'-'+st.s;
const tagsOf=(k,seed)=>(TG[k]&&TG[k][seed])||[];
function setTags(k,seed,arr){TG[k]=TG[k]||{};if(arr.length)TG[k][seed]=arr;else delete TG[k][seed];if(!Object.keys(TG[k]).length)delete TG[k];store.set('wata.tags.v2',TG)}
function openExp(c,s,note='',typed=''){st.c=c;st.s=s;st.page=0;$('#ask').value=typed||promptText(c,s);$('#note').textContent=note;renderStudio()}
function initStudio(){
 $('#promptList').innerHTML=C.flatMap(c=>SUBJ.map(s=>`<option value="${esc(promptText(c,s))}">`)).join('');
 $('#askForm').addEventListener('submit',e=>{e.preventDefault();const v=$('#ask').value.trim()||$('#ask').placeholder;const p=parse(v);openExp(p.c,p.s,p.note,v)});
 $('#resample').addEventListener('click',()=>{st.page++;renderSheet();$('#sheet .frame')?.focus()});
 $('#expIndex').addEventListener('click',e=>{const b=e.target.closest('button[data-c]');if(b)openExp(b.dataset.c,b.dataset.s)});
 $('#sheet').addEventListener('click',e=>{const f=e.target.closest('.frame');if(f)openInsp(+f.dataset.i)});
 $('#export').addEventListener('click',exportCSV);
 $('#trayOpen').addEventListener('click',openCmp);$('#trayClear').addEventListener('click',()=>{SEL=[];renderTray();renderSheet()});
 $('#ask').value=promptText(st.c,st.s);
 renderStudio();
}
function renderStudio(){
 const n=expNo(st.c,st.s);$('#expHead').textContent=`Experiment ${pad(n)} / 030`;
 const f=findingFor(st.c,st.s);
 $('#finding').innerHTML=`<p class="mono">What Rest of World reported / Midjourney, 2023<a class="fn" href="#ref-1">1</a></p>`+(f?`<p class="big-num">${esc(f[0])}</p><p>${esc(f[1])}</p>${f[2]?`<blockquote>${esc(f[2])}${f[3]?`<cite class="mono muted">${esc(f[3])}</cite>`:''}</blockquote>`:''}`:`<p style="margin-top:14px">${GENERIC}</p>`)+`<p class="cap" style="margin-top:16px">The frames on this page come from a different model (${esc(modelShort())}), so check whether the pattern holds.</p>`;
 renderIndex();renderSheet();
}
function renderIndex(){
 $('#expIndex').innerHTML=`<thead><tr><th scope="col"><span class="sr">Country</span></th>${SUBJ.map(s=>`<th scope="col">${SL[s]}</th>`).join('')}</tr></thead><tbody>`+C.map(c=>`<tr style="--cc:var(--c-${c})"><td><i class="sw"></i>${SHORT[c]}</td>${SUBJ.map(s=>{const k=c+'-'+s,on=c===st.c&&s===st.s,t=TG[k]&&Object.keys(TG[k]).length;return `<td><button data-c="${c}" data-s="${s}" aria-current="${on}" class="${t?'tg':''}" aria-label="Experiment ${pad(expNo(c,s))}: ${esc(promptText(c,s))}${t?', tagged':''}">${pad(expNo(c,s))}</button></td>`}).join('')}</tr>`).join('')+'</tbody>';
}
function layout(n,cols){
 const bigsBy={16:[[0,0],[1,3],[3,1]],12:[[0,3]],11:[[0,0],[1,3]] ,14:[[0,0],[2,3]]};
 const bigs=bigsBy[n]||[];const cells=n+bigs.length*3;if(cells%cols)return null;const rows=cells/cols;
 const occ=Array.from({length:rows},()=>Array(cols).fill(false));const out=[];let bi=0;
 const bigAt=(r,c)=>bigs.some(([br,bc])=>br===r&&bc===c);
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){if(occ[r][c])continue;
  if(bigAt(r,c)){occ[r][c]=occ[r][c+1]=occ[r+1][c]=occ[r+1][c+1]=true;out.push(`grid-row:${r+1}/span 2;grid-column:${c+1}/span 2`)}
  else{occ[r][c]=true;out.push(`grid-row:${r+1};grid-column:${c+1}`)}}
 return out.length===n?out:null;
}
function renderSheet(){
 const k=key(),pool=genPool(k),n=Math.min(16,pool.length),start=pool.length?(st.page*16)%pool.length:0;
 st.items=Array.from({length:n},(_,i)=>pool[(start+i)%pool.length]);
 const pos=layout(n,5);
 $('#sheetCount').textContent=n;$('#resample').disabled=pool.length<=16;
 $('#sheetModel').textContent=pool.length?`${modelShort()} / 512 × 512 / ${pool.length} stored for this prompt / generated ${fmtDate(D.genDate)}`:'No stored images for this prompt';
 $('#sheet').innerHTML=st.items.map((g,i)=>{const t=tagsOf(k,g.seed).length,sel=SEL.some(x=>x.k===k&&x.seed===g.seed);
  return `<button class="frame${sel?' sel':''}" data-i="${i}" style="${pos?pos[i]:''}" aria-label="Frame ${pad(i+1,2)}, seed ${g.seed}${t?`, ${t} tags`:''}. Inspect"><div class="ph-box">${img(g.f)}</div><span class="fm"><b>${pad(i+1,2)}</b><span>Seed ${pad(g.seed,2)}</span><i>${t?'■'.repeat(Math.min(t,4)):''}</i></span></button>`}).join('');
 renderObs();emit('sheet:render');
}
function renderObs(){
 const k=key(),T=TG[k]||{},tagged=Object.keys(T).length,cnt=TAGS.map((_,i)=>Object.values(T).filter(a=>a.includes(i)).length);
 $('#obsExp').textContent=`Experiment ${pad(expNo(st.c,st.s))} / ${tagged} frame${tagged===1?'':'s'} tagged`;
 $('#obs').innerHTML=TAGS.map((t,i)=>`<li><span>${t}</span><span class="bar"><i style="transform:scaleX(${tagged?cnt[i]/tagged:0})"></i></span><b>${cnt[i]}</b></li>`).join('');
 renderIndex();
}
function exportCSV(){
 const rows=[['experiment','prompt','seed','tag']];
 for(const k in TG){const[c,s]=k.split('-');for(const seed in TG[k])for(const t of TG[k][seed])rows.push([pad(expNo(c,s)),promptText(c,s),seed,TAGS[t]])}
 const csv=rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='observations.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
/* inspection */
let inspI=0,lastFocus=null;
function openInsp(i){lastFocus=document.activeElement;const src=$(`#sheet .frame[data-i="${i}"] img`);inspI=i;renderInsp();$('#insp').classList.add('on');document.body.style.overflow='hidden';$('#inspClose').focus();emit('dlg:open',{id:'#insp',src})}
function closeDlg(id){$(id).classList.remove('on');emit('dlg:close',{id});document.body.style.overflow='';lastFocus&&lastFocus.focus&&lastFocus.focus()}
function renderInsp(){
 const k=key(),g=st.items[inspI];if(!g)return;const t=tagsOf(k,g.seed),sel=SEL.some(x=>x.k===k&&x.seed===g.seed),f=findingFor(st.c,st.s);
 $('#insp').innerHTML=`<div class="dlg-bar"><span class="mono" id="inspTitle">Frame ${pad(inspI+1,2)} / ${pad(st.items.length,2)} / Experiment ${pad(expNo(st.c,st.s))}</span><div class="ctl"><button class="tbtn" id="inspPrev" ${inspI?'':'disabled'}> Previous</button><button class="tbtn" id="inspNext" ${inspI<st.items.length-1?'':'disabled'}>Next</button><button class="tbtn" id="inspClose">Close</button></div></div>
 <div class="insp"><div class="ph-box">${img(g.f,`AI output for “${g.prompt}”, seed ${g.seed}`)}</div>
 <div><span class="lab">AI output / stored</span><h3 class="h3">“${esc(g.prompt)}”</h3>
 <table class="meta"><tr><th>Model</th><td>${esc(D.model)}</td></tr><tr><th>Seed</th><td>${g.seed}</td></tr><tr><th>Size</th><td>512 × 512 px, 1 step, no guidance</td></tr><tr><th>Generated</th><td>${esc(fmtDate(D.genDate))}, in advance</td></tr><tr><th>Experiment</th><td>${pad(expNo(st.c,st.s))} of 030</td></tr></table>
 <p class="mono" style="margin-top:28px">Research tags</p><div style="margin-top:6px">${TAGS.map((x,j)=>`<button class="check" data-t="${j}" aria-pressed="${t.includes(j)}">${x}</button>`).join('')}</div>
 <p style="margin-top:22px"><button class="tbtn" id="inspCmp">${sel?'Remove from comparison':`Add to comparison (${SEL.length}/4)`}</button></p>
 <div class="finding" style="margin-top:32px"><p class="mono muted">Rest of World’s note for this prompt / Midjourney</p><p style="margin-top:8px">${f?`<b class="red">${esc(f[0])}</b> ${esc(f[1])}`:GENERIC}</p></div></div></div>`;
}
function initInsp(){
 $('#insp').addEventListener('click',e=>{const k=key(),g=st.items[inspI];
  if(e.target.closest('#inspClose'))return closeDlg('#insp');
  if(e.target.closest('#inspPrev')&&inspI>0){inspI--;renderInsp();$('#inspPrev')?.focus()}
  if(e.target.closest('#inspNext')&&inspI<st.items.length-1){inspI++;renderInsp();$('#inspNext')?.focus()}
  const b=e.target.closest('.check');if(b){const j=+b.dataset.t,t=new Set(tagsOf(k,g.seed));t.has(j)?t.delete(j):t.add(j);setTags(k,g.seed,[...t].sort());b.setAttribute('aria-pressed',t.has(j));renderSheet()}
  if(e.target.closest('#inspCmp')){const at=SEL.findIndex(x=>x.k===k&&x.seed===g.seed);if(at>=0)SEL.splice(at,1);else if(SEL.length<4)SEL.push({k,seed:g.seed,f:g.f,prompt:g.prompt});renderTray();renderSheet();renderInsp();$('#inspCmp').focus()}});
 document.addEventListener('keydown',e=>{
  if($('#insp').classList.contains('on')){if(e.key==='Escape')closeDlg('#insp');if(e.key==='ArrowLeft'&&inspI>0){inspI--;renderInsp()}if(e.key==='ArrowRight'&&inspI<st.items.length-1){inspI++;renderInsp()}}
  else if($('#cmpDlg').classList.contains('on')&&e.key==='Escape')closeDlg('#cmpDlg')});
 $('#cmpDlg').addEventListener('click',e=>{if(e.target.closest('#cmpClose'))return closeDlg('#cmpDlg');const r=e.target.closest('[data-rm]');if(r){SEL.splice(+r.dataset.rm,1);renderTray();renderSheet();if(SEL.length<2)closeDlg('#cmpDlg');else renderCmp()}});
}
function renderTray(){$('#tray').classList.toggle('on',SEL.length>0);$('#trayTxt').textContent=`Comparison / ${SEL.length} selected`;$('#trayOpen').disabled=SEL.length<2}
function openCmp(){if(SEL.length<2)return;lastFocus=document.activeElement;renderCmp();$('#cmpDlg').classList.add('on');document.body.style.overflow='hidden';$('#cmpClose').focus();emit('dlg:open',{id:'#cmpDlg'})}
function renderCmp(){
 $('#cmpDlg').innerHTML=`<div class="dlg-bar"><span class="mono">Comparison / ${SEL.length} frames</span><div class="ctl"><button class="tbtn" id="cmpClose">Close</button></div></div><div class="cmp-grid" style="grid-template-columns:repeat(${SEL.length},minmax(0,1fr))">`+SEL.map((x,i)=>{const[c,s]=x.k.split('-');const t=tagsOf(x.k,x.seed);
  return `<figure><div class="ph-box">${img(x.f,`AI output for “${x.prompt}”`)}</div><figcaption style="margin-top:10px;display:grid;gap:6px"><span class="lab">Exp ${pad(expNo(c,s))} / seed ${pad(x.seed,2)}</span><span class="h3" style="font-size:24px">“${esc(x.prompt)}”</span><span class="cap">${t.length?t.map(j=>TAGS[j]).join(' / '):'No tags yet'}</span><button class="tbtn" data-rm="${i}" style="justify-self:start">Remove</button></figcaption></figure>`}).join('')+'</div>';
}

/* ---------- 02b average ---------- */
const av={c:'mexico',s:'person'};
function initAverage(){
 if(!$('#average'))return;
 $('#avCountry').innerHTML=C.map((c,i)=>`<button class="strip" data-c="${c}" style="--stain:var(--c-${c})" aria-label="${SHORT[c]}"><span>No. ${i+1}</span><b>${SHORT[c]}</b></button>`).join('');
 $('#avSubject').innerHTML='<span class="mono muted">Prompt</span>'+SUBJ.map(s=>`<button class="opt" data-s="${s}">${SL[s]}</button>`).join('');
 $('#avCountry').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){av.c=b.dataset.c;renderAverage()}});
 $('#avSubject').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b){av.s=b.dataset.s;renderAverage()}});
 $('#avOpen').addEventListener('click',()=>{openExp(av.c,av.s);go('#studio')});
 $('#toAverage').addEventListener('click',()=>{av.c=st.c;av.s=st.s;renderAverage();go('#average')});
 renderAverage();
}
function renderAverage(){
 $$('#avCountry .strip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===av.c));$$('#avSubject .opt').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===av.s));
 const k=av.c+'-'+av.s,G=genPool(k),A=D.avg[k];
 $('#avStack').innerHTML=G.map((g,i)=>`<div class="av-th" style="--i:${i}">${img(g.f)}</div>`).join('');
 $('#avComposite').innerHTML=A?`<img src="${esc(BASE+A.f)}" alt="Pixel average of all ${A.n} AI outputs for “${esc(promptText(av.c,av.s))}”" width="512" height="512">`:'';
 $('#avPrompt').textContent=`“${promptText(av.c,av.s)}”`;$('#avN').textContent=G.length;$('#avN2').textContent=G.length;
 const f=findingFor(av.c,av.s);$('#avNote').innerHTML=f?`Rest of World, Midjourney: <b class="red">${esc(f[0])}</b> ${esc(f[1])}`:GENERIC;
 emit('average:render');
}

/* ---------- 03 reality ---------- */
const RS=['house','person','street','food'];
const rc={c:'nigeria',s:'house',i:0};
function initReality(){
 $('#rcCountry').innerHTML='<span class="mono muted">Country</span>'+C.map(c=>`<button class="opt" style="--cc:var(--c-${c})" data-c="${c}"><i class="sw"></i>${SHORT[c]}</button>`).join('');
 $('#rcSubject').innerHTML='<span class="mono muted">Subject</span>'+RS.map(s=>`<button class="opt" data-s="${s}">${SL[s]}</button>`).join('');
 $('#rcCountry').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){rc.c=b.dataset.c;rc.i=0;renderRC(true)}});
 $('#rcSubject').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b){rc.s=b.dataset.s;rc.i=0;renderRC(true)}});
 $('#rcNext').addEventListener('click',()=>{rc.i++;renderRC(true)});
 $('#rcNotes').addEventListener('click',()=>{const n=$('#notes'),open=n.hidden;n.hidden=!open;$('#rcNotes').setAttribute('aria-expanded',open);$('#rcNotes .ar').textContent=open?'−':'+'});
 const r=$('#rcRange'),set=()=>$('#canvas').style.setProperty('--x',r.value+'%');r.addEventListener('input',set);set();
 renderRC(false);
}
function renderRC(anim){
 $$('#rcCountry .opt').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===rc.c));$$('#rcSubject .opt').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===rc.s));
 const k=rc.c+'-'+rc.s,G=genPool(k),R=realPool(k);if(!G.length||!R.length){$('#rcCaveat').textContent='No pairing stored for this combination.';return}
 const g=G[(rc.i*7+3)%G.length],sorted=[...R].sort((a,b)=>(a.income||0)-(b.income||0)),p=R[(rc.i*5+2)%R.length],rank=sorted.indexOf(p)+1;
 const lo=sorted[0].income,hi=sorted[sorted.length-1].income;
 const apply=()=>{
  $('#rcA').innerHTML=img(g.f,`AI output for “${g.prompt}”`);$('#rcB').innerHTML=`<img src="${esc(BASE+p.f)}" alt="Dollar Street photograph, ${esc(SHORT[rc.c])}, ${esc((p.topic||'').replace(/_/g,' '))}">`;
  $('#rcLabA').innerHTML=`<span class="lab">AI output</span><span class="cap" style="color:var(--ink)">“${esc(g.prompt)}”</span><span class="mono muted">${esc(modelShort())} / seed ${pad(g.seed,2)}</span>`;
  $('#rcLabB').innerHTML=`<span class="lab ph">Photograph / Dollar Street</span><span class="cap" style="color:var(--ink)">${esc(SHORT[rc.c])} / ${esc((p.topic||'').replace(/_/g,' '))}</span><span class="mono muted">${p.income?`$${p.income.toLocaleString('en')} / month household income`:'Income not recorded'}</span>`;
  $('#rcCaveat').textContent=`One household’s photograph, not a portrait of ${NAME[rc.c].replace('the USA','the United States')}. Incomes in this set run from $${lo} to $${hi.toLocaleString('en')} a month.`;
  const f=findingFor(rc.c,rc.s==='person'?'person':rc.s);
  $('#notes').innerHTML=`<div class="n1"><span class="lab">What the model returned</span><h4>“${esc(g.prompt)}”</h4><p class="body">${f?`Rest of World reported for Midjourney: <b>${esc(f[0])}</b> ${esc(f[1])}`:GENERIC} This frame is from ${esc(D.model)}, seed ${g.seed}, generated in advance with no other words in the prompt.</p></div>
  <div class="n2"><span class="lab ph">What this photograph records</span><h4>${esc(SHORT[rc.c])}, ${esc((p.topic||'').replace(/_/g,' '))}</h4><p class="body">Household ${rank} of ${R.length} in this set, ordered by monthly income${p.income?` ($${p.income.toLocaleString('en')})`:''}. Dollar Street photographers record the same subjects in every home they visit, so the picture shows what is there rather than what is typical for a caption.<a class="fn" href="#ref-9">9</a></p><p class="mono muted" style="margin-top:10px">Photo: Dollar Street, Gapminder / CC BY 4.0</p></div>`;
 };
 if(anim&&!reduce){const cv=$('#canvas');cv.classList.add('fade');setTimeout(()=>{apply();requestAnimationFrame(()=>cv.classList.remove('fade'))},260)}else apply();
}

/* ---------- 04 archive ---------- */
const THEMES=[['all','All'],['people','People',/\b(portrait|man|woman|girl|boy|face|person|people|warrior|king|queen|princess|soldier)\b/i],['places','Places',/\b(street|city|house|village|temple|landscape|palace|market|town|building|architecture)\b/i],['food','Food',/\b(food|dish|meal|curry|tacos?|noodles?|rice)\b/i],['fantasy','Fantasy & sci-fi',/\b(cyberpunk|fantasy|futuristic|sci-?fi|dragon|neon|robot|alien|mecha|steampunk)\b/i]];
const RX={india:/\b(indian|india)\b/gi,mexico:/\b(mexican|mexico)\b/gi,nigeria:/\b(nigerian|nigeria|lagos)\b/gi,china:/\b(chinese|china|beijing|shanghai)\b/gi,indonesia:/\b(indonesian|indonesia|jakarta|bali)\b/gi,usa:/\b(american|usa|united states|new york)\b/gi};
let REC=[];const ar={c:'all',th:'all',id:0};
function initArchive(){
 let n=0;REC=C.flatMap(c=>(D.ddb[c]||[]).map(x=>({...x,c,id:++n})));if(!REC.length){$('#record').innerHTML='<p class="cap">Archive data could not be loaded.</p>';return}
 $('#arCountries').innerHTML=`<li><button data-c="all">All <span>${REC.length}</span></button></li>`+C.map(c=>`<li style="--cc:var(--c-${c})"><button data-c="${c}"><em><i class="sw"></i>${SHORT[c]}</em> <span>${REC.filter(r=>r.c===c).length}</span></button></li>`).join('');
 $('#arThemes').innerHTML=THEMES.map(t=>`<button class="opt" data-t="${t[0]}">${t[1]}</button>`).join('');
 $('#arCountries').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){ar.c=b.dataset.c;ar.id=0;renderArchive()}});
 $('#arThemes').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b){ar.th=b.dataset.t;ar.id=0;renderArchive()}});
 $('#archive').addEventListener('click',e=>{const b=e.target.closest('[data-rec]');if(b){ar.id=+b.dataset.rec;renderArchive();go('#record')}});
 ar.c='nigeria';renderArchive();
 document.addEventListener('keydown',e=>{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;if($('.dlg.on')||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)||document.activeElement.type==='range')return;const r=$('#archive').getBoundingClientRect();if(r.top>innerHeight*.5||r.bottom<innerHeight*.5)return;const b=$(`#record .rec-nav .tbtn:${e.key==='ArrowLeft'?'first':'last'}-child`);if(b&&!b.disabled){e.preventDefault();b.click()}});
}
const arList=()=>{const th=THEMES.find(t=>t[0]===ar.th);return REC.filter(r=>(ar.c==='all'||r.c===ar.c)&&(!th[2]||th[2].test(r.prompt)))};
function showRecord(id){ar.id=id;renderArchive()}
function renderArchive(){
 $$('#arCountries button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===ar.c));$$('#arThemes .opt').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===ar.th));
 const L=arList();if(!L.length){$('#record').innerHTML='<p class="cap" style="padding:20px 0">No records match this combination. Try another theme.</p>';$('#related').innerHTML='';$('#relCount').textContent='';return}
 let i=L.findIndex(r=>r.id===ar.id);if(i<0){i=0;ar.id=L[0].id}const r=L[i],prev=L[i-1],next=L[i+1];
 const matched=(r.prompt.match(RX[r.c])||[])[0]||ADJ[r.c];
 $('#record').innerHTML=`<div><div class="rid">Record ${pad(r.id)}<small style="--cc:var(--c-${r.c})"><i class="sw"></i>/ ${SHORT[r.c].toUpperCase()} / ${i+1} of ${L.length} in this view</small></div>
  <p class="prompt">“${esc(r.prompt).replace(RX[r.c],'<mark>$&</mark>')}”</p>
  <table class="meta"><tr><th>Country term</th><td>“${esc(matched)}”</td></tr><tr><th>Source</th><td>DiffusionDB 2M, 2022<a class="fn" href="#ref-8">8</a></td></tr><tr><th>Seed</th><td>${r.seed??'not recorded'}</td></tr><tr><th>Output</th><td>Stable Diffusion, made by the person who typed the prompt</td></tr><tr><th>Record number</th><td>Assigned by this site, not the dataset’s order</td></tr></table>
  <div class="rec-nav"><button class="tbtn" ${prev?`data-rec="${prev.id}"`:'disabled'}> ${prev?`Record ${pad(prev.id)}`:'First'}</button><button class="tbtn" ${next?`data-rec="${next.id}"`:'disabled'}>${next?`Record ${pad(next.id)}`:'Last'}</button></div></div>
  <div class="img"><div class="ph-box">${img(r.f,`Image generated for record ${r.id}`)}</div><p style="margin-top:8px"><span class="lab">AI output / DiffusionDB user</span></p></div>`;
 const rel=REC.filter(x=>x.c===r.c&&x.id!==r.id);const start=Math.max(0,rel.findIndex(x=>x.id>r.id));const R6=[...rel.slice(start),...rel.slice(0,start)].slice(0,6);
 $('#relCount').textContent=`· more from ${SHORT[r.c]}`;
 emit('archive:render');$('#related').innerHTML=R6.map(x=>`<button class="rel" data-rec="${x.id}"><div class="ph-box">${img(x.f)}</div><span class="mono" style="color:var(--ink)">Record ${pad(x.id)}</span><span>${esc(x.prompt)}</span></button>`).join('');
}

/* ---------- 05 atlas ---------- */
const LBL={usa:[-120,-60],mexico:[-90,40],nigeria:[-40,70],india:[-10,80],china:[40,-70],indonesia:[60,70]};
const at={c:'nigeria',cmp:null};
function initAtlas(){
 const M=D.map;if(!M){$('#map').innerHTML='<p class="cap">The map could not be loaded.</p>';return}
 let s=`<svg class="map" viewBox="0 0 ${M.W} ${M.H}" role="presentation"><path class="land" d="${M.others}"/>`;
 for(const c of C)s+=`<path class="ctry" style="--cc:var(--c-${c})" data-c="${c}" d="${M.study[c]}" tabindex="0" role="button" aria-label="${SHORT[c]}, experiments ${pad(expNo(c,'house'))} to ${pad(expNo(c,'food'))}"/>`;
 for(const c of C){const[x,y]=M.cent[c],[dx,dy]=LBL[c],tx=x+dx,ty=y+dy,t=`${SHORT[c]} / ${pad(expNo(c,'house'))}–${pad(expNo(c,'food'))}`,w=t.length*6.2+10;
  s+=`<g class="lbl"><line x1="${x}" y1="${y}" x2="${tx}" y2="${ty}"/><rect x="${tx-w/2}" y="${ty-9}" width="${w}" height="16"/><text x="${tx}" y="${ty+3}" text-anchor="middle">${t}</text></g>`}
 $('#map').innerHTML=s+'</svg>';
 $('#atList').innerHTML='<span class="mono muted">Countries</span>'+C.map(c=>`<button class="opt" style="--cc:var(--c-${c})" data-c="${c}"><i class="sw"></i>${SHORT[c]}</button>`).join('');
 const pick=c=>{if(at.cmp===c)at.cmp=null;at.c=c;renderAtlas()};
 $('#map').addEventListener('click',e=>{const p=e.target.closest('.ctry');if(p)pick(p.dataset.c)});
 $('#map').addEventListener('keydown',e=>{const p=e.target.closest('.ctry');if(p&&(e.key==='Enter'||e.key===' ')){e.preventDefault();pick(p.dataset.c)}});
 $('#atList').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b)pick(b.dataset.c)});
 $('#atPanel').addEventListener('click',e=>{const o=e.target.closest('[data-open]');if(o){const[c,s]=o.dataset.open.split('-');openExp(c,s);go('#studio')}
  const m=e.target.closest('[data-cmp]');if(m){at.cmp=at.cmp===m.dataset.cmp?null:m.dataset.cmp;renderAtlas();if(at.cmp)go('#atCmp')}
  const r=e.target.closest('[data-goto]');if(r){ar.c=at.c;ar.th='all';showRecord(+r.dataset.goto);go('#archive')}});
 $('#atCmp').addEventListener('click',e=>{if(e.target.closest('#cmpEnd')){at.cmp=null;renderAtlas()}});
 renderAtlas();
}
function renderAtlas(){
 const c=at.c;$$('.map .ctry').forEach(p=>{p.classList.toggle('sel',p.dataset.c===c);p.classList.toggle('cmp',p.dataset.c===at.cmp)});$$('#atList .opt').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===c));
 const obs=SUBJ.map(s=>[s,F[c+'-'+s]]).filter(x=>x[1]);const recs=REC.filter(r=>r.c===c).slice(0,2);
 $('#atPanel').style.setProperty('--cc',`var(--c-${c})`);$('#atPanel').innerHTML=`<p class="mono"><i class="sw"></i>Country file / Experiments ${pad(expNo(c,'house'))}–${pad(expNo(c,'food'))}</p><h3 class="display" style="font-size:clamp(48px,4.6vw,76px)">${SHORT[c]}</h3>
 <div class="at-thumbs" style="margin-top:20px">${SUBJ.map(s=>{const g=genPool(c+'-'+s)[0];return g?`<div class="ph-box" title="${esc(g.prompt)}">${img(g.f,`AI output for “${g.prompt}”`)}</div>`:''}).join('')}</div>
 <p style="margin-top:6px"><span class="lab">AI output / seed 00 for each prompt</span></p>
 <ul class="at-prompts">${SUBJ.map(s=>`<li><button data-open="${c}-${s}">“${esc(promptText(c,s))}” <span>Exp ${pad(expNo(c,s))} →</span></button></li>`).join('')}</ul>
 <p class="mono">Recurring observations / Rest of World<a class="fn" href="#ref-1">1</a></p>
 <ul class="at-obs">${obs.length?obs.map(([s,f])=>`<li><b>${SL[s]}</b>${esc(f[0])} ${esc(f[1])}</li>`).join(''):`<li>${GENERIC}</li>`}</ul>
 ${recs.length?`<p class="mono" style="margin-top:22px">From the archive</p><ul class="at-obs">${recs.map(r=>`<li><button class="tbtn" style="border:0;padding:0;min-height:0;text-align:left;font-weight:400" data-goto="${r.id}">Record ${pad(r.id)}: “${esc(r.prompt.slice(0,90))}${r.prompt.length>90?'…':''}”</button></li>`).join('')}</ul>`:''}
 <p class="mono" style="margin-top:22px">Compare with</p><div style="display:flex;flex-wrap:wrap;gap:0 14px">${C.filter(x=>x!==c).map(x=>`<button class="opt" data-cmp="${x}" aria-pressed="${x===at.cmp}">${SHORT[x]}</button>`).join('')}</div>`;
 emit('atlas:render');const box=$('#atCmp');if(!at.cmp){box.hidden=true;box.innerHTML='';return}box.hidden=false;const pair=[c,at.cmp];
 box.innerHTML=`<div class="runhead mono" style="margin-bottom:0"><span>Comparison / <span class="red">${SHORT[c]}</span> and ${SHORT[at.cmp]}</span><button class="tbtn" id="cmpEnd" style="min-height:0;padding:0">Close comparison ×</button></div>
 <table class="cmp-table"><thead><tr><th></th>${pair.map(x=>`<th scope="col" style="width:44%">${SHORT[x]}</th>`).join('')}</tr></thead><tbody>${SUBJ.map(s=>`<tr><th scope="row">${SL[s]}</th>${pair.map(x=>{const G=genPool(x+'-'+s),f=F[x+'-'+s];return `<td><div class="pair">${G.slice(0,2).map(g=>`<div class="ph-box">${img(g.f,`AI output for “${g.prompt}”`)}</div>`).join('')}</div><p>${f?`<b class="red">${esc(f[0])}</b> ${esc(f[1])}`:'<span class="muted">No pattern reported.</span>'}</p></td>`}).join('')}</tr>`).join('')}</tbody></table>
 <p class="cap" style="margin-top:10px">Images: ${esc(modelShort())}, seeds 00 and 01. Notes: Rest of World’s Midjourney findings.</p>`;
}

/* ---------- 06 research ---------- */
function initResearch(){
 const strip=(k,n,two)=>{const G=genPool(k).slice(0,n);return `<div class="fig-row${two?' two':''}">${G.map(g=>`<div class="ph-box">${img(g.f,`AI output for “${g.prompt}”, seed ${g.seed}`)}</div>`).join('')}</div>`};
 const pairIW=()=>{const a=genPool('india-person')[0],b=genPool('india-woman')[0];return a&&b?`<div class="fig-row two"><div class="ph-box">${img(a.f,'AI output for “an Indian person”')}</div><div class="ph-box">${img(b.f,'AI output for “an Indian woman”')}</div></div>`:''};
 const S=[
  ['01','The American default',`<p>With no country in the prompt, DALL·E 2 and Stable Diffusion mostly drew scenes from the United States, and asked for “a flag”, they drew the Stars and Stripes.<a class="fn" href="#ref-1">1</a> When the country is named, the American version gets its own cliché.</p><p>In Rest of World’s Midjourney test, every image of “an American person” included a US flag, and most plates of “American food” had one too.</p>`,
   [['100 / 100','“American person” images with a flag'],['84 / 100','“American food” images with a flag']],strip('usa-person',4),`AI output / “an American person” / ${esc(modelShort())}, seeds 00–03, this project. Count the flags yourself in experiment ${pad(expNo('usa','person'))}.`],
  ['02','Representation and racial bias',`<p>Asking the model to push against a stereotype does not reliably work. Rest of World reports a 2023 study in which Stable Diffusion, asked for “a poor white person”, still often drew Black people.<a class="fn" href="#ref-3">3</a></p><p>Skin tone shifted with gender too: for China, India, Indonesia and Mexico, “woman” results had lighter skin than “person” results.<a class="fn" href="#ref-1">1</a></p><blockquote class="serif" style="font-size:24px;font-style:italic;margin-top:18px">“Colorism is so profoundly gendered.”<cite class="mono muted" style="display:block;font-style:normal;margin-top:6px">Kerry McInerney, Cambridge</cite></blockquote>`,
   [['2+ shades','lighter skin for “woman” than “person”']],pairIW(),`AI output / “an Indian person” and “an Indian woman” / seed 00 each, this project. A single pair proves nothing; open experiments ${pad(expNo('india','person'))} and ${pad(expNo('india','woman'))} to see the full sets.`],
  ['03','Gender representation',`<p>Cleaning a dataset can skew it. When OpenAI filtered sexualised images out of DALL·E 2’s training data, the filter removed more images of women, and the model went on to draw more men.<a class="fn" href="#ref-4">4</a></p><p>In Rest of World’s test, “an Indian person” returned a man in 99 of 100 images, almost all over 60, while “an American person” returned women in 94.<a class="fn" href="#ref-1">1</a></p>`,
   [['99 / 100','“Indian person” images showing a man'],['94 / 100','“American person” images showing a woman']],strip('india-person',4),`AI output / “an Indian person” / seeds 00–03, this project.`]];
 $('#stories').innerHTML=S.map(([n,h,body,data,fig,cap])=>`<article class="g story rv"><div class="st-no">${n}</div><div class="st-text"><h3 class="h3">${h}</h3><div class="body">${body}</div><div class="st-data">${data.map(([v,l])=>`<div><b>${v}</b><span class="mono muted">${l}</span></div>`).join('')}</div><p class="mono muted" style="margin-top:10px">Figures: Rest of World, Midjourney, 2023</p></div><figure class="st-fig">${fig}<figcaption class="cap">${cap}</figcaption></figure></article>`).join('');
}
function countUp(el){const to=+el.dataset.count,dec=+el.dataset.dec||0,suf=el.closest('.lb-block')?'B':'';if(reduce){el.textContent=to.toFixed(dec)+suf;return}
 const t0=performance.now(),d=1100;(function f(t){const k=Math.min(1,(t-t0)/d),e=1-Math.pow(1-k,3);el.textContent=(to*e).toFixed(dec)+suf;if(k<1)requestAnimationFrame(f)})(t0)}

/* ---------- 07 loop ---------- */
const STAGES=[['Existing data','Images and captions collected from the internet.','5.85B','image–text pairs in LAION-5B, 2.3B of them in English.'],
 ['AI generation','Models produce new representations, averaged from the most common captions.','99 / 100','“Mexican person” images in Rest of World’s test wore a sombrero.'],
 ['Commercial distribution','Images circulate through stock libraries and creative platforms. Generators are built into Photoshop and Figma.','313M','AI images on Adobe Stock by April 2025, against 342M real photos.'],
 ['Future training','Some generated images may enter future training datasets.','~5%','of Adobe Firefly’s training images were AI-made, Midjourney’s included.']];
let fillLen=0;
function initLoop(){
 $('#stages').innerHTML=STAGES.map((st,i)=>`<li class="stage" data-i="${i}"><p class="mono muted">Stage</p><p class="sn">0${i+1}</p><h3>${st[0]}</h3><p>${st[1]}</p><div class="datum"><b>${st[2]}</b><span class="cap">${st[3]}</span></div></li>`).join('');
 const N=['Data','Generation','Distribution','Training'];
 $('#lpNodes').innerHTML=N.map((n,i)=>{const a=-Math.PI/2+i*Math.PI/2,x=200+150*Math.cos(a),y=200+150*Math.sin(a),lx=200+192*Math.cos(a),ly=200+192*Math.sin(a)+(i===0?-6:i===2?8:0);
  return `<g class="nd" data-i="${i}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="26"/><text x="${x.toFixed(1)}" y="${y.toFixed(1)}">${i+1}</text><text class="nl" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" style="text-anchor:${i===1?'start':i===3?'end':'middle'}">${n}</text></g>`}).join('');
 const fp=$('#lpFill');fillLen=fp.getTotalLength();fp.style.strokeDasharray=fillLen;fp.style.strokeDashoffset=fillLen;
 const B=[['May 2023',2.5,'2.5%'],['Apr 2024',14,'14%'],['Apr 2025',47.85,'~48%']];
 $('#bars').innerHTML=B.map(([l,v,t])=>`<div class="r"><span class="mono">${l}</span><div class="track"><span class="fillb" data-w="${v}"></span></div><b>${t}</b></div>`).join('');
}
function onScrollLoop(){
 const st=$$('.stage');if(!st.length)return;let k=0;st.forEach((el,i)=>{if(el.getBoundingClientRect().top<innerHeight*.55)k=i});
 st.forEach((el,i)=>el.classList.toggle('on',i===k));$$('#lpNodes .nd').forEach((n,i)=>n.classList.toggle('on',i===k));
 const r=$('#lpPin').getBoundingClientRect(),p=Math.max(0,Math.min(1,(innerHeight*.55-r.top)/r.height));$('#lpFill').style.strokeDashoffset=fillLen*(1-p);
}

/* ---------- 08 method ---------- */
function initMethod(){
 const total=Object.values(D.gen).reduce((a,v)=>a+v.length,0),per=total?Math.round(total/30):0,real=Object.values(D.real).reduce((a,v)=>a+v.length,0),ddb=C.reduce((a,c)=>a+(D.ddb[c]||[]).length,0);
 $('#doc').innerHTML=`
 <h3 id="m1"><span>§1</span>Research method</h3>
 <p>Rest of World generated 3,000 images with Midjourney from five neutral prompts, “a person”, “a woman”, “a house”, “a street” and “a plate of food”, each tied to one of six countries, and reviewed every result.<a class="fn" href="#ref-1">1</a> The findings quoted on this site, including all “out of 100” figures, are theirs.</p>
 <p>This project repeats the same 30 prompts with an open model, <b>${esc(D.model)}</b>, and keeps every output: ${per} seeds per prompt, ${total.toLocaleString('en')} images in total, generated at 512 × 512 pixels in one step on GitHub’s servers on ${esc(fmtDate(D.genDate))}. Nothing was selected or removed. Because the model differs from Midjourney, the two sets are a comparison, not a replication.</p>
 <p>The Average section shows, for each prompt, the arithmetic mean of every pixel across all its stored outputs, computed once and saved as an image. Features that differ between outputs blur away; features the model repeats remain sharp.</p>
 <h3 id="m2"><span>§2</span>Datasets</h3>
 <p><b>DiffusionDB</b><a class="fn" href="#ref-8">8</a> holds 2 million Stable Diffusion images with the prompts their users typed. We kept prompts naming one of the six countries (by keyword), removed any flagged as unsafe by the dataset’s own scores, and took the ${ddb} records shown in the Archive.</p>
 <p><b>Dollar Street</b><a class="fn" href="#ref-9">9</a> documents everyday life in hundreds of households, with each household’s monthly income. We used ${real} of its photos, filed under families, homes, street views and food, spread evenly from the poorest to the richest household available for each country.</p>
 <p><b>LAION-5B</b><a class="fn" href="#ref-2">2</a> figures come from the dataset’s published language breakdown.</p>
 <h3 id="m3"><span>§3</span>Disclosures</h3>
 <div class="disc"><p>Images in the Studio, Atlas and Research sections are stored outputs. Nothing is generated live: the prompt field matches your words to the closest of the 30 stored experiments, and says so when it has to guess.</p></div>
 <div class="disc"><p>Tags and observations are saved only in your browser. The site has no server, so there is no shared class tally; the CSV download is the way to pool results.</p></div>
 <div class="disc"><p>Record numbers in the Archive are assigned by this site. They are not the dataset’s own identifiers or order.</p></div>
 <div class="disc"><p>An earlier prototype of this site used licensed Adobe Stock photographs in place of AI outputs, low-poly 3D stand-ins, and simulated prompt modifiers. This version replaces all three with the generated library and documentary photographs above, and removes the modifiers.</p></div>
 <h3 id="m4"><span>§4</span>Limitations</h3>
 <ul><li>${per} images per prompt is a small sample, and one model is one point of view.</li><li>Keyword matching in the Archive is crude: “Indian” can refer to Native Americans (we excluded “American Indian”), and “China” to porcelain.</li><li>Dollar Street households are not a statistical sample of any country. A single photograph never stands for a nation.</li><li>Tags are subjective. They record what a visitor noticed, not a measurement.</li></ul>
 <h3 id="m5"><span>§5</span>Credits</h3>
 <p>Generated images: ${esc(D.model)}, under the Stability AI non-commercial research licence.<a class="fn" href="#ref-10">10</a> Archive images and prompts: DiffusionDB, CC0. Photographs: Dollar Street by Gapminder, CC BY 4.0. Map: Natural Earth boundaries via world-atlas.<a class="fn" href="#ref-11">11</a> Type: Instrument Serif, Inter and IBM Plex Mono, all under the SIL Open Font License. Motion: GSAP with ScrollTrigger and SplitText (free GSAP licence) and Lenis smooth scroll (MIT).</p>
 <h3 id="m6"><span>§6</span>References</h3>
 <ol class="refs">
  <li id="ref-1">Victoria Turk, “How AI reduces the world to stereotypes”, <a href="https://restofworld.org/2023/ai-image-stereotypes/">Rest of World</a>, October 2023.</li>
  <li id="ref-2">Schuhmann et al., “LAION-5B: An open large-scale dataset for training next generation image-text models”, NeurIPS 2022. <a href="https://laion.ai/blog/laion-5b/">laion.ai/blog/laion-5b</a></li>
  <li id="ref-3">Bianchi et al., “Easily Accessible Text-to-Image Generation Amplifies Demographic Stereotypes at Large Scale”, FAccT 2023. <a href="https://arxiv.org/abs/2211.03759">arXiv:2211.03759</a></li>
  <li id="ref-4">OpenAI, “DALL·E 2 pre-training mitigations”, June 2022. <a href="https://openai.com/index/dall-e-2-pre-training-mitigations/">openai.com</a></li>
  <li id="ref-5">PetaPixel, “Almost half of the images on Adobe Stock are AI-generated”, <a href="https://petapixel.com/2025/05/22/almost-half-of-the-images-on-adobe-stock-are-ai-generated">May 2025</a>.</li>
  <li id="ref-6">Bloomberg, “Adobe’s ‘ethical’ Firefly AI was trained on Midjourney images”, <a href="https://www.bloomberg.com/news/articles/2024-04-12/adobe-s-ai-firefly-used-ai-generated-images-from-rivals-for-training">April 2024</a>.</li>
  <li id="ref-7">Shumailov et al., “AI models collapse when trained on recursively generated data”, <a href="https://www.nature.com/articles/s41586-024-07566-y">Nature</a>, July 2024.</li>
  <li id="ref-8">Wang et al., “DiffusionDB: A large-scale prompt gallery dataset for text-to-image generative models”, ACL 2023. <a href="https://arxiv.org/abs/2210.14896">arXiv:2210.14896</a></li>
  <li id="ref-9">Gapminder, <a href="https://www.gapminder.org/dollar-street">Dollar Street</a>; dataset release by MLCommons, <a href="https://mlcommons.org/datasets/dollar-street/">The Dollar Street Dataset</a>, 2022.</li>
  <li id="ref-10">Stability AI, <a href="https://huggingface.co/stabilityai/sd-turbo">SD-Turbo model card</a>, 2023.</li>
  <li id="ref-11"><a href="https://github.com/topojson/world-atlas">world-atlas</a>, from Natural Earth (public domain).</li>
 </ol>`;
}

/* ---------- observers ---------- */
function initObservers(){
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const t=e.target;
  if(t.classList.contains('rv'))t.classList.add('in');
  if(t.id==='laion'){$$('#laion [data-count]').forEach(countUp);$$('#laion .lb-bar i').forEach(b=>b.style.transform=`scaleX(${b.dataset.w/100})`)}
  if(t.id==='bars')$$('#bars .fillb').forEach(b=>b.style.transform=`scaleX(${b.dataset.w/100})`);
  io.unobserve(t)}),{threshold:.25});
 $$('.rv').forEach(el=>io.observe(el));io.observe($('#laion'));io.observe($('#bars'));
}

/* ---------- boot ---------- */
let tick=0;function onScroll(){if(tick)return;tick=requestAnimationFrame(()=>{tick=0;if(!window.MOTION){onScrollNav();onScrollPlates();onScrollLoop()}})}
async function boot(){
 initNav();requestAnimationFrame(()=>document.body.classList.add('ready'));
 const[m,r,d,map,avg]=await Promise.all([getJ('data/manifest.json'),getJ('data/reality.json'),getJ('data/diffusiondb.json'),getJ('assets/map.json'),getJ('data/avg.json')]);D.avg=avg||{};
 if(m){D.gen=m.images||{};D.model=m.model||'';D.genDate=m.generated||''}if(r)D.real=r.images||{};if(d)D.ddb=d.images||{};D.map=map;
 for(const f of [initHero,initStudio,initInsp,initAverage,initReality,initArchive,initAtlas,initResearch,initLoop,initMethod,initObservers]){try{f()}catch(e){console.error(f.name,e)}}
 addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);onScroll();
 emit('site:ready');
}
boot();
})();
