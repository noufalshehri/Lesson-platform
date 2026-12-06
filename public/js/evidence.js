'use strict';
/* evidence.js: بطاقة شاهد — the teacher turns anything she does on the platform (a presentation, a game, an AI output,
   a class report…) into a ready evidence card for her own (external) evidence file: performance standard, the evidence,
   an explanation and attached photos. The platform attaches pictures by itself (slides, or a snapshot of the screen). Nothing is stored: the card is downloaded as an image or printed / saved as PDF. */
const EV_STD=['أداء الواجبات الوظيفية','التفاعل مع المجتمع المهني','التفاعل مع أولياء الأمور','التنويع في استراتيجيات التدريس','تحسين نتائج المتعلمين','إعداد وتنفيذ خطة التعلم','توظيف تقنيات ووسائل التعلم المناسبة','تهيئة البيئة التعليمية','الإدارة الصفية','تحليل نتائج المتعلمين وتشخيص مستوياتهم','تنوع أساليب التقويم'];
const EV={dr:null,dlg:null,busy:false};
const EV_MAX_IMG=4;
const evNo=i=>ar((i|0)+1);

/* what is the teacher looking at right now? → a prefilled card */
function evCtx(){const v=(location.hash||'#home').slice(1).split('-')[0],cls=typeof MOT!=='undefined'&&MOT.cls?MOT.cls():null,day=isoDay();
 const base={title:'',text:'',std:0,slides:[],shot:null},pick=(arr,i)=>{const L=arr||[];if(!L.length)return[];const k=Math.max(0,Math.min(i|0,L.length-1));return[...L.slice(k),...L.slice(0,k)].slice(0,3)};
 if(typeof PL!=='undefined'&&PL&&$('#pl')){const n=PL.slides.length;return{...base,title:PL.title||'عرض تفاعلي',std:6,slides:pick(PL.slides,PL.i),text:`تنفيذ العرض التفاعلي «${PL.title||''}» مع الطلاب (${ar(n)} شريحة)${cls?' في '+cls.name:''}.`}}
 const gr=$('#gr');if(gr){const t=($('.grT b',gr)||{}).textContent||'لعبة تعليمية',k=($('.grT small',gr)||{}).textContent||'';return{...base,title:t,std:6,shot:'#gr',text:`تطبيق لعبة تعليمية «${t}»${k?' ('+k+')':''} لتعزيز التعلّم${cls?' مع '+cls.name:''}.`}}
 if(v==='ai'&&typeof AI!=='undefined'&&AI.res){const r=AI.res,M=AIM[r.module]||{n:'المساعد الذكي'},I=r.input||{},t=aiTitle(r),std={presentation:6,lesson:5,quiz:10,game:6,worksheet:10,prep:5}[r.module];
  return{...base,title:t,std:std==null?5:std,slides:pick(AI._slides,AI._slides&&AI._slides.length>2?1:0),shot:AI._slides&&AI._slides.length?null:'#aiRB',text:`إعداد ${M.n} «${t}»${[I.grade,I.subject].filter(Boolean).length?' — '+[I.grade,I.subject].filter(Boolean).join(' · '):''}.`}}
 if(v==='studio'&&typeof ED!=='undefined'&&ED.L){const L=ED.L;return{...base,title:L.title||'عرض من تصميمي',std:6,slides:pick(L.slides,ED.i),text:`تصميم عرض «${L.title||''}» (${ar((L.slides||[]).length)} شريحة) وتوظيفه في الحصة.`}}
 if(v==='journey'&&typeof JR!=='undefined'&&JR.src){return{...base,title:JR.src.title||'رحلة الدرس',std:6,shot:'#app',text:`تنفيذ الدرس «${JR.src.title||''}» بوضع رحلة الدرس التفاعلية.`}}
 if(v==='class'&&cls){const T={dash:['لوحة الفصل',8],session:['إدارة الحصة',8],register:['سجل الحضور',8],students:['ملفات الطلاب',8],exams:['الاختبارات',10],impact:['قياس الأثر',4],parents:['التواصل مع أولياء الأمور',2],reports:['تقارير الفصل',9],settings:['إعدادات الفصل',0]}[typeof CR!=='undefined'?CR.tab:'dash']||['فصلي',8];
  const att=cls.att&&cls.att[day]||{},pres=Object.values(att).filter(x=>x==='p'||x==='l').length,n=(cls.students||[]).length;
  return{...base,title:`${T[0]} — ${cls.name}`,std:T[1],shot:'#crPanel',text:`${T[0]} لفصل ${cls.name}: ${ar(n)} طالب${Object.keys(att).length?`، وحضر اليوم ${ar(pres)}`:''}.`}}
 if(v==='motivation'&&cls){const st=(cls.students||[]).reduce((a,s)=>a+(s.st|0),0);return{...base,title:`نظام التحفيز — ${cls.name}`,std:7,shot:'#motPanel',text:`تطبيق نظام تحفيز في ${cls.name}: ${ar(st)} نجمة ممنوحة للطلاب.`}}
 if(v==='qr')return{...base,title:'رمز QR لمصادر التعلّم',std:6,shot:'.qrW',text:'إعداد رمز QR يوصل الطلاب وأولياء الأمور إلى مصدر تعلّم.'};
 const h=$('#app h1'),t=h?h.textContent.trim():'';
 return{...base,title:t&&!/^أهلًا/.test(t)?t:'',std:{lessons:5,templates:6,games:6}[v]||0,shot:{lessons:'#lpPanel',templates:'#tpPanel',games:'#gpPanel'}[v]||'#app'}}

/* the card itself (same HTML for the preview, the image and the print) */
function evCardHTML(dr){const P=ME.p||{},shots=[...dr.slides.map(sl=>`<div class="evSlot"><div class="stage evStg">${slideHTML(sl,{mode:'view'})}</div></div>`),...dr.imgs.map(s=>`<div class="evSlot"><img src="${esc(s)}" alt=""></div>`)];
 return `<article class="evCard">${officialHead()}
 <div class="evRow evStd"><span class="evL">المعيار</span><b>${evNo(dr.std)}. ${esc(EV_STD[dr.std|0]||'')}</b></div>
 <div class="evRow"><span class="evL">الشاهد</span><b>${esc(dr.title||'—')}</b></div>
 ${dr.text?`<div class="evRow evTx"><span class="evL">الشرح</span><p>${esc(dr.text)}</p></div>`:''}
 ${shots.length?`<div class="evShots n${Math.min(shots.length,4)}">${shots.join('')}</div>`:''}
 <div class="evFoot"><span>${P.name?(P.tg==='m'?'المعلم: ':'المعلمة: ')+esc(P.name):''}</span><span>${esc(fmtDate(dr.d||isoDay()))}</span></div></article>`}

async function evAdd(pre){if(!await ensureMe())return;
 const dr=EV.dr={title:pre.title||'',text:pre.text||'',std:pre.std|0,d:isoDay(),imgs:[],slides:clone(pre.slides||[]),busyShot:!!pre.shot};
 const d=openDialog(`<h2 class="dh">${ic('bookmark-plus')}بطاقة شاهد</h2><p class="note">جهّزي البطاقة ثم نزّليها صورة أو PDF وأضيفيها لملف شواهدك.</p>
  <div class="evWrap"><form class="onf evF" data-evform>
  <label class="lab">المعيار<select class="in" name="std">${EV_STD.map((s,i)=>`<option value="${i}" ${i===dr.std?'selected':''}>${evNo(i)}. ${esc(s)}</option>`).join('')}</select></label>
  <label class="lab">الشاهد<input class="in" name="title" value="${esc(dr.title)}" maxlength="90" placeholder="مثال: تطبيق استراتيجية فكّر زاوج شارك"></label>
  <label class="lab">الشرح<textarea class="in" name="text" rows="4" maxlength="700" placeholder="ماذا نفّذتِ؟ ومع من؟ وما الأثر على الطلاب؟">${esc(dr.text)}</textarea></label>
  <label class="lab">التاريخ<input class="in" type="date" name="d" value="${esc(dr.d)}"></label>
  <div class="lab">الصور المرفقة<div class="evMed" id="evMed"></div></div>
  </form><div class="evPrevW"><span class="note">معاينة البطاقة</span><div class="evPrev" id="evPrev"></div></div></div>
  <div class="acts"><button class="btn pri" data-evpng>${ic('image-down')}نزّلي البطاقة صورة</button><button class="btn sec" data-evpdf>${ic('printer')}اطبعي / احفظي PDF</button><button class="btn sec" data-close>إغلاق</button></div>`,{wide:true,focus:false,onClose:()=>{EV.dlg=null;EV.dr=null}});
 EV.dlg=d;const f=$('[data-evform]',d);
 const sync=()=>{const F=new FormData(f);Object.assign(dr,{std:+F.get('std')||0,title:String(F.get('title')||'').trim(),text:String(F.get('text')||'').trim(),d:String(F.get('d')||isoDay())});evPrev()};
 d.addEventListener('keydown',e=>{if(e.key==='Escape')closeDialog(d)});f.addEventListener('input',sync);f.addEventListener('change',sync);f.addEventListener('submit',e=>e.preventDefault());evMed();if(pre.shot)evShot(pre.shot,dr)}
/* a picture of what she is looking at (the game, the class report, the motivation board…), taken for her */
async function evShot(sel,dr){let url=null;
 try{await new Promise(r=>setTimeout(r,350));const el=$(sel);if(el&&EV.dr===dr&&await evLib()){
  const r=el.getBoundingClientRect(),w=Math.round(Math.min(Math.max(r.width,320),1400)),h=Math.round(Math.min(Math.max(el.scrollHeight,r.height,200),w*1.1)),top=r.top,bot=r.top+h;
  /* only what lands inside the picture is copied: big pages stay light and the page keeps responding */
  const keep=n=>{if(!(n instanceof Element))return true;if(n.classList.contains('dlg')||n.id==='toast'||/^(VIDEO|IFRAME|AUDIO|SCRIPT)$/.test(n.tagName))return false;const b=n.getBoundingClientRect();return!(b.width||b.height)||(b.bottom>=top-2&&b.top<=bot+2)};
  if([...el.querySelectorAll('*')].filter(keep).length<=2500)
   url=await evTimeout(htmlToImage.toJpeg(el,{quality:.85,pixelRatio:Math.min(1.5,1400/w),width:w,height:h,canvasWidth:w,canvasHeight:h,backgroundColor:'#ffffff',skipFonts:true,imagePlaceholder:'data:image/gif;base64,R0lGODlhAQABAAAAACw=',filter:keep}),9000);
  if(url&&url.length<3000)url=null}}catch(e){console.warn('evidence screenshot failed',e)}
 if(EV.dr!==dr)return;dr.busyShot=false;if(url&&dr.imgs.length+dr.slides.length<EV_MAX_IMG)dr.imgs.unshift(url);else if(!url)dr.shotFail=true;evMed()}
const evTimeout=(p,ms)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),ms))]);
function evMed(){const d=EV.dlg,dr=EV.dr;if(!d||!dr)return;
 $('#evMed',d).innerHTML=`<div class="evMg">${dr.slides.map((sl,i)=>`<figure class="evTh"><div class="stage evStg">${slideHTML(sl,{mode:'view'})}</div><button type="button" class="ib" data-evrm="s${i}" aria-label="إزالة الشريحة">${ic('x')}</button><figcaption>من العرض</figcaption></figure>`).join('')}${dr.busyShot?`<figure class="evTh evBusy"><span>جارٍ التقاط صورة…</span></figure>`:''}${dr.shotFail&&!dr.imgs.length?`<p class="note evFail">تعذّر التقاط صورة تلقائية لهذه الصفحة، أضيفي لقطة شاشة من جهازك.</p>`:''}${dr.imgs.map((s,i)=>`<figure class="evTh"><img src="${esc(s)}" alt="صورة ${ar(i+1)}"><button type="button" class="ib" data-evrm="${i}" aria-label="إزالة الصورة">${ic('x')}</button></figure>`).join('')}
 ${dr.imgs.length+dr.slides.length<EV_MAX_IMG?`<button type="button" class="evAddI" data-evimg>${ic('image-plus')}<span>أضيفي صورة</span><small>من الحصة أو لقطة شاشة</small></button>`:''}</div>`;icons();evFit(d);evPrev()}
function evPrev(){const d=EV.dlg,dr=EV.dr;if(!d||!dr)return;const p=$('#evPrev',d);p.innerHTML=evCardHTML(dr);evFit(p)}
function evFit(root){$$('.evStg',root).forEach(s=>{try{fitSlides(s)}catch(e){}})}
async function evImg(){const dr=EV.dr;if(!dr||dr.imgs.length+dr.slides.length>=EV_MAX_IMG)return;const s=await pickImage(1400);if(!s||!EV.dr)return;dr.imgs.push(s);evMed()}
const evName=()=>safeName('شاهد - '+((EV.dr&&EV.dr.title)||'بطاقة')).slice(0,80);
async function evLib(){if(window.htmlToImage)return true;for(const u of['https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.min.js','https://unpkg.com/html-to-image@1.11.11/dist/html-to-image.js']){try{await loadScript(u);if(window.htmlToImage)return true}catch(e){}}return false}
async function evPng(){const dr=EV.dr;if(!dr||EV.busy)return;if(!dr.title)return toast('اكتبي الشاهد أولًا');EV.busy=true;toast('جارٍ تجهيز البطاقة…');
 const host=document.createElement('div');host.setAttribute('aria-hidden','true');Object.assign(host.style,{position:'fixed',left:'-4000px',top:'0',width:'1240px',pointerEvents:'none',zIndex:'-1'});host.className='evOut';
 try{if(!await evLib())return toast('تعذّر تحميل أداة الحفظ، تأكدي من الاتصال وحاولي مرة أخرى');
  host.innerHTML=evCardHTML(dr);document.body.appendChild(host);await document.fonts.ready;
  await Promise.all([...host.querySelectorAll('img')].map(im=>im.decode?im.decode().catch(()=>{}):0));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));evFit(host);
  const blob=await evTimeout(htmlToImage.toBlob(host.firstElementChild,{pixelRatio:1.5,backgroundColor:'#ffffff',imagePlaceholder:'data:image/gif;base64,R0lGODlhAQABAAAAACw='}),25000),fn=evName()+'.png';
  if(S.dl){try{await S.dl.save({filename:fn,data:blob});toast('حُفظت بطاقة الشاهد')}catch(e){if(e&&e.code!=='declined')toast('تعذّر حفظ الملف هنا')}}
  else{const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=fn;a.rel='noopener';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},4000);toast('نُزّلت بطاقة الشاهد')}
 }catch(e){console.error('evidence card export failed',e);toast('تعذّر حفظ البطاقة صورة، جرّبي الطباعة / PDF')}finally{host.remove();EV.busy=false}}
function evPdf(){const dr=EV.dr;if(!dr)return;if(!dr.title)return toast('اكتبي الشاهد أولًا');const html=evCardHTML(dr),name=evName();closeDialog(EV.dlg);
 printHTML(name,`<div class="evPrt">${html}</div>`,{head:' ',noTitle:true});setTimeout(()=>{const p=$('#prt');if(p)evFit(p)},20)}

document.addEventListener('click',e=>{const b=e.target.closest('[data-evadd],[data-evimg],[data-evrm],[data-evpng],[data-evpdf]');if(!b)return;const d=b.dataset;
 if(d.evadd!==undefined){e.preventDefault();return evAdd(evCtx())}
 if(d.evimg!==undefined)return evImg();
 if(d.evrm!==undefined){if(!EV.dr)return;if(d.evrm[0]==='s')EV.dr.slides.splice(+d.evrm.slice(1),1);else EV.dr.imgs.splice(+d.evrm,1);return evMed()}
 if(d.evpng!==undefined)return evPng();
 if(d.evpdf!==undefined)return evPdf()});

/* a card button inside the full-screen presentation and game */
const evPin=()=>`<button class="ib" data-evadd aria-label="بطاقة شاهد" title="بطاقة شاهد لملف الشواهد">${ic('bookmark-plus')}</button>`;
{const _op=openPlayer;openPlayer=function(){const r=_op.apply(this,arguments);const n=$('#pl .plTop [data-a="notes"]');if(n&&S.signedIn){n.insertAdjacentHTML('beforebegin',evPin());icons()}return r}}
{const _rg=runGame;runGame=function(){const r=_rg.apply(this,arguments);const m=$('#gr .grTop [data-gm]');if(m&&S.signedIn&&!$('#gr [data-evadd]')){m.insertAdjacentHTML('beforebegin',evPin());icons()}return r}}
