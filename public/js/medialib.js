'use strict';
/* medialib.js: free media from the internet for the studio.
   Photos and illustrations: Pixabay / Pexels through our server (/api/media, keys stay on the server) when the admin
   has set a key, otherwise Openverse (public-domain only: CC0 and Public Domain Mark, so no credit is required).
   Icons and drawings: Iconify (open-licensed icon sets). Results that name people, faces or animals are hidden,
   per the site's rule of no living beings. The chosen item is stored inside the lesson as an image. */
const ML={tab:'photo',q:'',kind:'',iset:'color',icol:'#1f2937',page:1,busy:false,items:[],more:false,err:''};
const ML_BLOCK=new Set(('face faces person people man men woman women boy girl baby child children kid kids family user users human humans teacher student doctor nurse worker police guard ninja cook chef farmer mechanic scientist astronaut pilot artist singer judge prince princess king queen angel santa elf fairy mage genie zombie vampire ghost alien robot skull clown ogre goblin troll mermaid merman merperson superhero supervillain smile smiley smiling grin grinning laugh laughing cry crying kiss kissing wink pouting hug hugging thinking portrait selfie crowd wedding bride groom athlete runner dancer player avatar head character mascot doll puppet teddy statue mask emoticon '+
 'animal animals pet pets paw monkey gorilla orangutan dog puppy cat kitten lion tiger leopard horse pony unicorn zebra deer cow calf ox buffalo pig boar ram ewe sheep lamb goat camel llama giraffe elephant mammoth rhino rhinoceros hippo hippopotamus mouse rat hamster rabbit bunny chipmunk squirrel beaver hedgehog bat bear koala panda sloth otter skunk kangaroo badger fox wolf raccoon turkey chicken hen rooster chick bird birds penguin dove pigeon eagle hawk duck swan owl dodo flamingo peacock parrot frog toad crocodile alligator turtle tortoise lizard snake dragon dinosaur sauropod rex whale dolphin seal fish puffer shark octopus snail butterfly bug insect ant bee honeybee beetle ladybug ladybird cricket cockroach spider scorpion mosquito fly worm caterpillar crab lobster shrimp squid jellyfish starfish coral microbe virus germ').split(' '));
/* never suitable for a school slide, whatever the search was */
'casino slot slots gambling gamble poker roulette jackpot lottery betting beer wine alcohol alcoholic whiskey vodka liquor cocktail pub cigarette cigar smoking tobacco vape gun guns rifle pistol weapon weapons bomb war soldier army military blood bikini swimsuit lingerie nude naked tattoo pork church cathedral chapel christmas crucifix bible jesus buddha buddhist idol halloween elderly senior wheelchair hand hands finger fingers facebook twitter instagram whatsapp youtube tiktok snapchat google apple microsoft android windows linkedin telegram brand logo'.split(' ').forEach(w=>ML_BLOCK.add(w));
function mlBlocked(text){return String(text||'').toLowerCase().split(/[^a-z]+/).some(t=>t&&(ML_BLOCK.has(t)||ML_BLOCK.has(t.replace(/s$/,''))||ML_BLOCK.has(t.replace(/es$/,''))))}
/* Arabic search words -> English (both libraries search in English) */
const ML_AR={'فضاء':'space','كوكب':'planet','كواكب':'planets','نجوم':'stars','قمر':'moon','شمس':'sun','بحر':'sea','شاطئ':'beach','صحراء':'desert','جبل':'mountain','جبال':'mountains','غابة':'forest','نهر':'river','بحيرة':'lake','مطر':'rain','سحاب':'clouds','غيوم':'clouds','ثلج':'snow','طبيعة':'nature','نبات':'plant','نباتات':'plants','زهور':'flowers','زهرة':'flower','ورد':'roses','شجرة':'tree','أشجار':'trees','نخلة':'palm tree','نخيل':'palm trees','تمر':'dates fruit','فاكهة':'fruit','فواكه':'fruits','خضار':'vegetables','خضروات':'vegetables','طعام':'food','أكل':'food','ماء':'water','حليب':'milk','خبز':'bread',
 'مدرسة':'school','فصل':'classroom','صف':'classroom','كتاب':'book','كتب':'books','قلم':'pencil','أقلام':'pencils','ألوان':'colors','رياضيات':'math','أرقام':'numbers','أعداد':'numbers','حروف':'letters','علوم':'science','مختبر':'laboratory','تجربة':'experiment','صحة':'health','نظافة':'hygiene','رياضة':'sport','كرة':'ball','مسجد':'mosque','السعودية':'saudi arabia','الرياض':'riyadh','مكة':'mecca','الكعبة':'kaaba','قرآن':'quran','صلاة':'prayer','رمضان':'ramadan','عيد':'eid','فانوس':'lantern','بيت':'house','منزل':'house','مدينة':'city','سيارة':'car','طائرة':'airplane','قطار':'train','سفينة':'ship','دراجة':'bicycle','حاسوب':'computer','جوال':'phone','ساعة':'clock','وقت':'time','تقويم':'calendar','خريطة':'map','عالم':'world','أرض':'earth','طقس':'weather','فصول':'seasons','صيف':'summer','شتاء':'winter','ربيع':'spring','خريف':'autumn','نار':'fire','كهرباء':'electricity','مغناطيس':'magnet','ضوء':'light','صوت':'sound','أشكال':'shapes','مثلث':'triangle','دائرة':'circle','مربع':'square','قلب':'heart','نجمة':'star','هدية':'gift','احتفال':'celebration','جائزة':'trophy','كأس':'trophy','علم':'flag','لعبة':'toy','ألعاب':'toys','موسيقى':'music','رسم':'drawing','فن':'art'};
function mlQuery(q){q=String(q||'').trim();if(!q)return '';if(!/[؀-ۿ]/.test(q))return q;
 const rev={};Object.entries(typeof PIC_AR!=='undefined'?PIC_AR:{}).forEach(([k,v])=>{rev[v]=k.replace(/_/g,' ')});
 return q.split(/\s+/).map(w=>{const b=w.replace(/^ال(?=..)/,'');return ML_AR[w]||ML_AR[b]||ML_AR['ال'+b]||rev[w]||rev[b]||w}).join(' ')}
const ML_TOPICS=[['طبيعة','nature landscape'],['فضاء','space planets'],['بحر','sea ocean'],['صحراء','desert dunes'],['نباتات','plants flowers'],['فواكه','fruits'],['طعام','food'],['مدرسة','school classroom'],['كتب','books'],['علوم','science laboratory'],['أرقام','numbers'],['مساجد','mosque'],['مدن','city buildings'],['مواصلات','transport vehicles'],['طقس','weather sky']];
const ML_SETS={color:['رسومات ملوّنة','fluent-emoji-flat,noto,twemoji,openmoji'],flat:['أيقونات ملوّنة','flat-color-icons,fluent-color'],line:['أيقونات خطية','tabler,lucide,ph,material-symbols']};
/* Iconify does not index the colour (gradient) Fluent set for search, so we search its flat twin, which uses the same
   names, and draw the colour version: softer and closer to 3D, which suits young children better. */
const mlIconUrl=(p,i)=>`https://api.iconify.design/${p==='fluent-emoji-flat'?'fluent-emoji':p}/${i}.svg`;
/* Iconify mixes the sets in its answer; put them in our order and keep one drawing per thing (the first set that has it) */
const mlOrder=(icons,sets)=>{const ord=sets.split(','),seen=new Set();return (icons||[]).map((n,i)=>({n,i,k:ord.indexOf(n.split(':')[0])})).sort((a,b)=>(a.k<0?99:a.k)-(b.k<0?99:b.k)||a.i-b.i).map(o=>o.n).filter(n=>{const id=n.split(':')[1];if(seen.has(id))return false;seen.add(id);return true})};
const ML_COLS=['#1f2937','#2f8f83','#0284c7','#16a34a','#dc2626','#ea580c','#7c3aed','#db2777'];

/* stock library on our server: null when no key is configured (then Openverse is used) */
const ML_PROV={pixabay:'Pixabay',pexels:'Pexels'};
/* Openverse thumbnails are refused by browsers when embedded on another site, so they come through our server */
const mlVia=u=>'/api/media/img?u='+encodeURIComponent(u);
async function mlStock(q,kind,page){if(ML.noStock)return null;
 const r=await fetch(`/api/media/search?q=${encodeURIComponent(q)}&kind=${kind||''}&page=${page||1}`,{credentials:'same-origin'});
 if(r.status===404||r.status===401){ML.noStock=true;return null}if(r.status===429)throw new Error('busy');if(!r.ok)return null;
 const j=await r.json();ML.prov=j.provider;
 return{more:!!j.more,items:(j.items||[]).filter(x=>!mlBlocked(x.tags)).map(x=>({id:x.id,thumb:x.thumb,src:'/api/media/img?u='+encodeURIComponent(x.full),t:x.t||'',tags:x.tags||'',credit:x.credit||''}))}}
async function mlSearch(reset){if(ML.busy)return;const q=mlQuery(ML.q);if(reset){ML.page=1;ML.items=[];ML.more=false}ML.err='';
 if(!q){mlPaint();return}ML.busy=true;mlPaint();
 try{if(ML.tab==='photo'){const st=await mlStock(q,ML.kind,ML.page);
   if(st){ML.items=ML.items.concat(st.items);ML.more=st.more}else{ML.prov='';const u=`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&license=cc0,pdm&page_size=20&page=${ML.page}&mature=false${ML.kind?'&category='+ML.kind:''}`;
   const r=await fetch(u);if(r.status===429)throw new Error('busy');if(!r.ok)throw new Error('http');const j=await r.json();
   const got=(j.results||[]).filter(x=>x.thumbnail&&!mlBlocked([x.title,...(x.tags||[]).map(t=>t&&t.name)].join(' '))).map(x=>({id:x.id,thumb:mlVia(x.thumbnail),full:x.url,t:x.title||''}));
   ML.items=ML.items.concat(got);ML.more=ML.page<Math.min(j.page_count||1,12)}}
  else{const r=await fetch(`https://api.iconify.design/search?query=${encodeURIComponent(q)}&limit=96&prefixes=${ML_SETS[ML.iset][1]}`);if(!r.ok)throw new Error('http');const j=await r.json();
   ML.items=mlOrder(j.icons,ML_SETS[ML.iset][1]).filter(n=>!mlBlocked(n.split(':')[1])).map(n=>{const[p,i]=n.split(':');return{id:n,thumb:`${mlIconUrl(p,i)}${ML.iset==='line'?'?color='+encodeURIComponent(ML.icol):''}`,t:i.replace(/-/g,' ')}});ML.more=false}}
 catch(e){ML.err=e.message==='busy'?'المكتبة مشغولة الآن، جرّبي بعد دقيقة.':'تعذّر الاتصال بالمكتبة. تأكدي من الإنترنت وجرّبي مرة أخرى.'}
 ML.busy=false;mlPaint()}
function mlPaint(){const g=$('#mlGrid');if(!g)return;
 g.innerHTML=ML.err?`<p class="note bad">${esc(ML.err)}</p>`:!ML.q.trim()?`<p class="note">اكتبي كلمة أو اختاري موضوعًا. البحث بالعربي أو الإنجليزي.</p>`:
  (ML.items.length?ML.items.map((x,i)=>`<button type="button" class="mlI ${ML.tab}" data-mli="${i}" title="${esc(x.t)}"><img src="${esc(x.thumb)}" alt="${esc(x.t)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('button').remove()"></button>`).join(''):ML.busy?'':`<p class="note">لا توجد نتائج. جرّبي كلمة أخرى أو بالإنجليزية.</p>`)+
  (ML.busy?`<p class="note mlWait"><span class="aiSpin"></span>جارٍ البحث…</p>`:'')+(ML.more&&!ML.busy?`<button type="button" class="btn sec mlMore" data-mlmore>عرض المزيد</button>`:'')}
function mlBody(){const T=ML.tab==='photo';
 return `<div class="mlTabs">${[['photo','صور مجانية','image'],['icon','أيقونات ورسومات','shapes']].map(([k,l,i])=>`<button type="button" class="chip" data-mlt="${k}" aria-pressed="${ML.tab===k}">${ic(i)}${l}</button>`).join('')}</div>
 <form class="mlF" id="mlF"><input class="in" type="search" id="mlQ" value="${esc(ML.q)}" placeholder="${T?'ابحثي: نخلة، بحر، مختبر…':'ابحثي: كتاب، قلم، شمس…'}" aria-label="بحث"><button class="btn pri">${ic('search')}ابحثي</button></form>
 <div class="mlOpts">${T?[['','الكل'],['photograph','صور فوتوغرافية'],['illustration','رسوم توضيحية']].map(([k,l])=>`<button type="button" class="chip sm" data-mlk="${k}" aria-pressed="${ML.kind===k}">${l}</button>`).join(''):
  Object.entries(ML_SETS).map(([k,[l]])=>`<button type="button" class="chip sm" data-mls="${k}" aria-pressed="${ML.iset===k}">${l}</button>`).join('')+(ML.iset==='line'?`<span class="mlCols">${ML_COLS.map(c=>`<button type="button" class="mlCol" data-mlc="${c}" style="background:${c}" aria-label="لون" aria-pressed="${ML.icol===c}"></button>`).join('')}</span>`:'')}</div>
 <div class="pkTabs">${ML_TOPICS.map(([a,e])=>`<button type="button" class="chip" data-mlq="${esc(a)}">${a}</button>`).join('')}</div>
 <div class="mlGrid" id="mlGrid"></div>
 <p class="mlNote">${ic('shield-check')}${T?(ML.prov?`صور ورسوم من <b>${ML_PROV[ML.prov]||ML.prov}</b> مجانية للاستخدام بدون ذكر المصدر${ML.prov==='pixabay'?'، مع فلتر المحتوى الآمن':''}.`:'صور من <b>Openverse</b> في الملكية العامة فقط، فلا تحتاج ذكر المصدر.'):'أيقونات ورسومات من <b>Iconify</b> بتراخيص مفتوحة.'} تُخفى النتائج التي فيها أشخاص أو حيوانات؛ راجعي الصورة قبل استخدامها.</p>`}
/* turns the chosen item into an image stored with the lesson */
function mlToData(x,kind,size,qual){kind=kind||(ML.tab==='photo'?'photo':'icon');return new Promise(async res=>{const max=size||(kind==='photo'?800:512);
 try{let src=x.src||x.thumb,blobUrl=null;if(kind==='icon'){const r=await fetch(x.thumb);const t=await r.text();blobUrl=URL.createObjectURL(new Blob([t],{type:'image/svg+xml'}));src=blobUrl}
  const im=new Image();im.crossOrigin='anonymous';im.referrerPolicy='no-referrer';
  im.onload=()=>{try{const w0=im.naturalWidth||max,h0=im.naturalHeight||max,s=kind==='icon'?max/Math.max(w0,h0):Math.min(1,max/Math.max(w0,h0)),c=document.createElement('canvas');c.width=Math.round(w0*s);c.height=Math.round(h0*s);const g=c.getContext('2d');
    if(kind==='photo'){g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height)}g.drawImage(im,0,0,c.width,c.height);res(c.toDataURL(kind==='photo'?'image/jpeg':'image/png',qual||.85))}catch(e){res(kind==='photo'?x.thumb:null)}finally{if(blobUrl)URL.revokeObjectURL(blobUrl)}};
  im.onerror=()=>{if(blobUrl)URL.revokeObjectURL(blobUrl);res(null)};im.src=src}catch(e){res(null)}})}
/* dialog: resolves to an image (data URL) or null */
function openMediaLib(tab){if(tab)ML.tab=tab;if(ML.tab!==ML._last){ML.items=[];ML._last=ML.tab}
 return new Promise(res=>{let done=false;
  const d=openDialog(`<h2 class="dh">${ic('library')}مكتبة الوسائط المجانية</h2><div id="mlB">${mlBody()}</div>`,{wide:1,focus:false,onClose:()=>{if(!done)res(null)}});
  const re=()=>{$('#mlB',d).innerHTML=mlBody();icons();mlPaint();bindF()};
  const bindF=()=>{$('#mlF',d).onsubmit=e=>{e.preventDefault();ML.q=$('#mlQ',d).value;mlSearch(true)}};bindF();mlPaint();if(ML.q&&!ML.items.length)mlSearch(true);
  d.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.closest('#mlF')&&!b.dataset.mlt)return;const k=b.dataset;
   if(k.mlt){ML.tab=k.mlt;ML.items=[];ML._last=ML.tab;re();if(ML.q)mlSearch(true);return}
   if(k.mlk!=null){ML.kind=k.mlk;re();if(ML.q)mlSearch(true);return}
   if(k.mls){ML.iset=k.mls;re();if(ML.q)mlSearch(true);return}
   if(k.mlc){ML.icol=k.mlc;re();if(ML.q)mlSearch(true);return}
   if(k.mlq){ML.q=k.mlq;$('#mlQ',d).value=k.mlq;return mlSearch(true)}
   if(b.hasAttribute('data-mlmore')){ML.page++;return mlSearch(false)}
   if(k.mli!=null){const x=ML.items[+k.mli];if(!x)return;b.classList.add('busy');const v=await mlToData(x);b.classList.remove('busy');if(!v)return toast('تعذّر تحميل هذه الصورة، اختاري غيرها');done=true;res(v);closeDialog(d)}})})}

/* ---------- used by the AI assistant: turn "photo:palm tree" / "icon:book" into stored images ---------- */
const ML_REQ=/^(photo|icon):([a-z][a-z -]{1,38})$/;
/* Openverse matches loosely (a slot machine came back for "dice"), so the AI's picture is chosen by relevance, not taken
   first: every word asked for must appear in the photo's title or tags, the last word (the object itself) counts most,
   and a title match beats a tag match. With no photo that clearly fits, an icon of the same thing is used, else none. */
const mlWords=t=>new Set(String(t||'').toLowerCase().split(/[^a-z]+/).filter(Boolean).flatMap(w=>[w,w.replace(/ies$/,'y'),w.replace(/es$/,''),w.replace(/s$/,'')]));
const ML_STOP=new Set(['a','an','the','of','and','in','on','with','for','to']);
function mlScore(q,title,tags){const ws=q.toLowerCase().split(/\s+/).filter(w=>w&&!ML_STOP.has(w)),T=mlWords(title),G=mlWords(tags);if(!ws.length)return 0;
 const has=(S,w)=>S.has(w)||S.has(w.replace(/s$/,''))||S.has(w.replace(/es$/,''))||S.has(w.replace(/ies$/,'y'));let sc=0;
 for(const w of ws){const t=has(T,w),g=has(G,w);if(!t&&!g)return 0;sc+=t?2:1}const head=ws[ws.length-1],len=String(title||'').split(/\s+/).filter(Boolean).length;return Math.max(1,(has(T,head)?sc+2:sc)-Math.min(3,Math.floor(len/7)))}
async function mlIcon(q){const head=q.split(/\s+/).pop();
 for(const set of [ML_SETS.color[1],ML_SETS.flat[1]]){const r=await fetch(`https://api.iconify.design/search?query=${encodeURIComponent(q)}&limit=24&prefixes=${set}`);if(!r.ok)continue;const j=await r.json();
  for(const n of mlOrder(j.icons,set).filter(n=>!mlBlocked(n.split(':')[1])&&mlScore(head,n.split(':')[1].replace(/-/g,' '),'')).slice(0,3)){const[p,i]=n.split(':');const v=await mlToData({thumb:mlIconUrl(p,i)},'icon',320)||await mlToData({thumb:`https://api.iconify.design/${p}/${i}.svg`},'icon',320);if(v)return v}}
 return null}
async function mlFirst(kind,q){
 try{if(kind==='photo'){const st=await mlStock(q,'',1).catch(()=>null);
   if(st){const ok=st.items.map((x,i)=>({x,i,s:mlScore(q,x.tags,x.tags)})).filter(o=>o.s>0).sort((a,b)=>b.s-a.s||a.i-b.i);
    for(const {x} of ok.slice(0,4)){const v=await mlToData(x,'photo',440,.72);if(v&&v.startsWith('data:'))return v}}const r=await fetch(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&license=cc0,pdm&page_size=20&mature=false`);if(!r.ok)return mlIcon(q);const j=await r.json();
   const ok=(j.results||[]).filter(x=>x.thumbnail&&!mlBlocked([x.title,...(x.tags||[]).map(t=>t&&t.name)].join(' ')))
    .map((x,i)=>({x,i,s:mlScore(q,x.title,(x.tags||[]).map(t=>t&&t.name).join(' '))})).filter(o=>o.s>0).sort((a,b)=>b.s-a.s||a.i-b.i);
   for(const {x} of ok.slice(0,4)){const v=await mlToData({thumb:mlVia(x.thumbnail)},'photo',440,.72);if(v&&v.startsWith('data:'))return v}
   return mlIcon(q)}
  return mlIcon(q)}catch(e){return null}}
/* walks any AI result and replaces library requests in place; returns how many were found and filled */
async function mlResolve(obj,onStep){const reqs=new Map();
 const walk=(o,fn)=>{if(Array.isArray(o))o.forEach((v,i)=>typeof v==='string'?fn(o,i,v):walk(v,fn));else if(o&&typeof o==='object')Object.keys(o).forEach(k=>typeof o[k]==='string'?fn(o,k,o[k]):walk(o[k],fn))};
 walk(obj,(o,k,v)=>{const m=v.match(ML_REQ);if(m)reqs.set(v,null)});
 if(!reqs.size)return{found:0,filled:0};let i=0,filled=0;
 /* four at a time: each picture can take a few seconds (Openverse is slow), one by one a deck waited half a minute */
 const keys=[...reqs.keys()];let next=0;const worker=async()=>{while(next<keys.length){const key=keys[next++];const[,kind,q]=key.match(ML_REQ);const v=await mlFirst(kind,q.trim()).catch(()=>null);if(v){reqs.set(key,v);filled++}if(onStep)onStep(++i,reqs.size,q)}};
 await Promise.all(Array.from({length:Math.min(4,keys.length)},worker));
 walk(obj,(o,k,v)=>{if(reqs.has(v))o[k]=reqs.get(v)||''});return{found:reqs.size,filled}}
