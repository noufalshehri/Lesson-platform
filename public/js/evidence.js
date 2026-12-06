'use strict';
/* evidence.js: ملف الشواهد — the teacher pins anything she does on the platform (a presentation, a game, an AI output,
   a class report…) as evidence, with photos and text, filed under the MoE teacher-performance standards. */
const EV_STD=['أداء الواجبات الوظيفية','التفاعل مع المجتمع المهني','التفاعل مع أولياء الأمور','التنويع في استراتيجيات التدريس','تحسين نتائج المتعلمين','إعداد وتنفيذ خطة التعلم','توظيف تقنيات ووسائل التعلم المناسبة','تهيئة البيئة التعليمية','الإدارة الصفية','تحليل نتائج المتعلمين وتشخيص مستوياتهم','تنوع أساليب التقويم'];
const EV={std:-1,dr:null,dlg:null};
const EV_MAX_IMG=4,EV_MAX_BYTES=950000;
const evStd=i=>EV_STD[i]||EV_STD[0];
const evNo=i=>ar((i|0)+1);

/* what is the teacher looking at right now? → a prefilled evidence draft */
function evCtx(){const v=(location.hash||'#home').slice(1).split('-')[0],cls=typeof MOT!=='undefined'&&MOT.cls?MOT.cls():null,day=isoDay();
 const base={title:'',text:'',std:0,src:'',slide:null};
 if(typeof PL!=='undefined'&&PL&&$('#pl')){const n=PL.slides.length;return{...base,title:PL.title||'عرض تفاعلي',src:'عرض تفاعلي',std:6,slide:PL.slides[PL.i]||null,text:`تنفيذ العرض التفاعلي «${PL.title||''}» مع الطلاب (${ar(n)} شريحة)${cls?' في '+cls.name:''}.`}}
 const gr=$('#gr');if(gr){const t=($('.grT b',gr)||{}).textContent||'لعبة تعليمية',k=($('.grT small',gr)||{}).textContent||'';return{...base,title:t,src:'لعبة تعليمية',std:6,text:`تطبيق لعبة تعليمية «${t}»${k?' ('+k+')':''} لتعزيز التعلّم${cls?' مع '+cls.name:''}.`}}
 if(v==='ai'&&typeof AI!=='undefined'&&AI.res){const r=AI.res,M=AIM[r.module]||{n:'المساعد الذكي'},I=r.input||{},t=aiTitle(r),std={presentation:6,lesson:5,quiz:10,game:6,worksheet:10,prep:5}[r.module];
  return{...base,title:t,src:M.n,std:std==null?5:std,slide:(AI._slides&&AI._slides[0])||null,text:`إعداد ${M.n} «${t}»${[I.grade,I.subject].filter(Boolean).length?' — '+[I.grade,I.subject].filter(Boolean).join(' · '):''}.`}}
 if(v==='studio'&&typeof ED!=='undefined'&&ED.L){const L=ED.L;return{...base,title:L.title||'عرض من تصميمي',src:'الاستوديو',std:6,slide:(L.slides||[])[ED.i]||(L.slides||[])[0]||null,text:`تصميم عرض «${L.title||''}» بنفسي في الاستوديو (${ar((L.slides||[]).length)} شريحة).`}}
 if(v==='journey'&&typeof JR!=='undefined'&&JR.src){return{...base,title:JR.src.title||'رحلة الدرس',src:'رحلة الدرس',std:6,text:`تنفيذ الدرس «${JR.src.title||''}» بوضع رحلة الدرس التفاعلية.`}}
 if(v==='class'&&cls){const T={dash:['لوحة الفصل',8],session:['الحصة',8],register:['سجل الحضور',8],students:['الطلاب',8],exams:['الاختبارات',10],impact:['قياس الأثر',4],parents:['التواصل مع أولياء الأمور',2],reports:['التقارير',9],settings:['إعدادات الفصل',0]}[typeof CR!=='undefined'?CR.tab:'dash']||['فصلي',8];
  const att=cls.att&&cls.att[day]||{},pres=Object.values(att).filter(x=>x==='p'||x==='l').length,n=(cls.students||[]).length;
  return{...base,title:`${T[0]} — ${cls.name}`,src:'فصلي · '+T[0],std:T[1],text:`${T[0]} لفصل ${cls.name}: ${ar(n)} طالب${Object.keys(att).length?`، وحضر اليوم ${ar(pres)}`:''}.`}}
 if(v==='motivation'&&cls){const st=(cls.students||[]).reduce((a,s)=>a+(s.st|0),0);return{...base,title:`لوحة التحفيز — ${cls.name}`,src:'التحفيز',std:7,text:`تطبيق نظام التحفيز في ${cls.name}: ${ar(st)} نجمة ممنوحة للطلاب.`}}
 if(v==='qr')return{...base,title:'رمز QR لمصادر التعلّم',src:'صانع QR',std:6,text:'إعداد رمز QR يوصل الطلاب وأولياء الأمور إلى مصدر تعلّم.'};
 const h=$('#app h1');const t=h?h.textContent.trim():'';
 return{...base,title:t&&!/^أهلًا/.test(t)?t:'',src:{lessons:'الدروس الجاهزة',templates:'القوالب',games:'الألعاب',dashboard:'حسابي'}[v]||'',std:{lessons:5,templates:6,games:6}[v]||0}}

/* add / edit dialog */
async function evAdd(pre,old){if(!await ensureMe())return;
 const dr=EV.dr=old?clone(old):{title:pre.title||'',text:pre.text||'',std:pre.std|0,src:pre.src||'',d:isoDay(),imgs:[],slide:pre.slide?clone(pre.slide):null};
 const d=openDialog(`<h2 class="dh">${ic('bookmark-plus')}${old?'تعديل الشاهد':'أضيفي إلى ملف الشواهد'}</h2>
  <form class="onf evF" data-evform>
  <div class="evMed" id="evMed"></div>
  <label class="lab">عنوان الشاهد<input class="in" name="title" value="${esc(dr.title)}" maxlength="90" required placeholder="مثال: تطبيق استراتيجية فكّر زاوج شارك"></label>
  <label class="lab">معيار الأداء الوظيفي<select class="in" name="std">${EV_STD.map((s,i)=>`<option value="${i}" ${i===(dr.std|0)?'selected':''}>${evNo(i)}. ${esc(s)}</option>`).join('')}</select></label>
  <label class="lab">التاريخ<input class="in" type="date" name="d" value="${esc(dr.d||isoDay())}"></label>
  <label class="lab">الوصف<textarea class="in" name="text" rows="4" maxlength="1500" placeholder="ماذا نفّذتِ؟ ومع من؟ وما الأثر على الطلاب؟">${esc(dr.text)}</textarea></label>
  ${dr.src?`<p class="note">${ic('link')}المصدر: ${esc(dr.src)}</p>`:''}
  <div class="acts"><button class="btn pri" type="submit">${ic('check')}${old?'احفظي التعديل':'أضيفي الشاهد'}</button><button class="btn sec" type="button" data-close>إلغاء</button></div></form>`,{wide:true,focus:false,onClose:()=>{EV.dlg=null;EV.dr=null}});
 EV.dlg=d;evMed();
 $('[data-evform]',d).addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target);
  Object.assign(dr,{title:String(f.get('title')||'').trim(),std:+f.get('std')||0,d:String(f.get('d')||isoDay()),text:String(f.get('text')||'').trim()});
  if(!dr.title)return toast('اكتبي عنوان الشاهد');
  const id=old?old._id:'E_'+uid(),now=new Date().toISOString(),rec={...dr,created:dr.created||now,updated:now};delete rec._id;
  if(JSON.stringify(rec).length>EV_MAX_BYTES)return toast('الصور كبيرة على الملف، احذفي صورة منها');
  try{await S.set(S.up(id),rec)}catch(x){return toast('تعذّر الحفظ، حاولي مرة أخرى')}
  const R={...rec,_id:id};ME.evid=[R,...(ME.evid||[]).filter(x=>x._id!==id)];closeDialog(d);
  toast(old?'حُفظ الشاهد':'أُضيف إلى ملف الشواهد');if(document.body.dataset.page==='evidence')evPanel()})}
function evMed(){const d=EV.dlg,dr=EV.dr;if(!d||!dr)return;const n=dr.imgs.length+(dr.slide?1:0);
 $('#evMed',d).innerHTML=`<div class="evMg">${dr.slide?`<figure class="evTh"><div class="evSl">${thumb(dr.slide)}</div><button type="button" class="ib" data-evrm="slide" aria-label="إزالة الشريحة">${ic('x')}</button><figcaption>من المنصة</figcaption></figure>`:''}${dr.imgs.map((s,i)=>`<figure class="evTh"><img src="${esc(s)}" alt="صورة الشاهد ${ar(i+1)}"><button type="button" class="ib" data-evrm="${i}" aria-label="إزالة الصورة">${ic('x')}</button></figure>`).join('')}
 ${n<EV_MAX_IMG+1&&dr.imgs.length<EV_MAX_IMG?`<button type="button" class="evAddI" data-evimg>${ic('image-plus')}<span>أضيفي صورة</span><small>صورة من الحصة أو لقطة شاشة</small></button>`:''}</div>`;icons()}
async function evImg(){const dr=EV.dr;if(!dr||dr.imgs.length>=EV_MAX_IMG)return;const s=await pickImage(1100);if(!s||!EV.dr)return;dr.imgs.push(s);if(JSON.stringify(dr).length>EV_MAX_BYTES){dr.imgs.pop();toast('الصورة كبيرة على الملف')}evMed()}

/* the page */
function vEvidence(){const n=(ME.evid||[]).length;return `<section class="band"><div class="wrap">
 <div class="evHd"><div><span class="kick2">الأداء الوظيفي</span><h1 class="h1s">ملف الشواهد</h1><p class="lead">كل ما تنجزينه في المنصة يصير شاهدًا بضغطة: زر ${ic('bookmark-plus')} أعلى الصفحة، أو داخل العرض واللعبة. أرفقي صورًا ووصفًا، ويُصنَّف الشاهد حسب معايير الأداء الوظيفي.</p></div>
 <div class="acts"><button class="btn pri" data-evnew>${ic('plus')}شاهد جديد</button><button class="btn sec" data-evprint ${n?'':'disabled'}>${ic('printer')}اطبعي الملف</button></div></div>
 <div id="evPanel"></div></div></section>`}
function evPanel(){const p=$('#evPanel');if(!p)return;const all=(ME.evid||[]).slice().sort((a,b)=>String(b.d||'').localeCompare(String(a.d||''))||String(b.updated||'').localeCompare(String(a.updated||'')));
 const cnt=EV_STD.map((_,i)=>all.filter(x=>(x.std|0)===i).length),list=EV.std<0?all:all.filter(x=>(x.std|0)===EV.std),done=cnt.filter(Boolean).length;
 p.innerHTML=`<div class="evSum"><div class="stat"><b>${ar(all.length)}</b><span>شاهد</span></div><div class="stat"><b>${ar(done)} / ${ar(EV_STD.length)}</b><span>معيار مغطّى</span></div></div>
 <div class="evChips" role="group" aria-label="تصفية حسب المعيار"><button class="wp ${EV.std<0?'on':''}" data-evstd="-1" aria-pressed="${EV.std<0}">الكل <b>${ar(all.length)}</b></button>${EV_STD.map((s,i)=>`<button class="wp ${EV.std===i?'on':''} ${cnt[i]?'':'z'}" data-evstd="${i}" aria-pressed="${EV.std===i}">${evNo(i)}. ${esc(s)} <b>${ar(cnt[i])}</b></button>`).join('')}</div>
 ${list.length?`<div class="evG">${list.map(evCard).join('')}</div>`:`<div class="empty sm">${ic('folder-open')}<h3>${all.length?'لا شواهد لهذا المعيار بعد':'ملف الشواهد فارغ'}</h3><p class="note">افتحي أي عرض أو لعبة أو تقرير في المنصة واضغطي ${ic('bookmark-plus')} لإضافته، أو أضيفي شاهدًا بصورك الآن.</p><button class="btn pri" data-evnew>${ic('plus')}شاهد جديد</button></div>`}`;icons()}
function evMedia(x){return x.imgs&&x.imgs[0]?`<img src="${esc(x.imgs[0])}" alt="">`:x.slide?`<div class="evSl">${thumb(x.slide)}</div>`:`<span class="evIc">${ic('file-badge')}</span>`}
function evCard(x){const k=(x.imgs||[]).length+(x.slide?1:0);return `<article class="evc"><button class="evM" data-evview="${esc(x._id)}" aria-label="اعرضي الشاهد ${esc(x.title)}">${evMedia(x)}${k>1?`<span class="evK">${ic('images')}${ar(k)}</span>`:''}</button>
 <div class="evB"><span class="bd">${evNo(x.std)}. ${esc(evStd(x.std))}</span><h3>${esc(x.title)}</h3><p class="note">${esc(fmtDate(x.d||x.created))}${x.src?' · '+esc(x.src):''}</p>${x.text?`<p class="evT">${esc(x.text)}</p>`:''}</div>
 <div class="acts"><button class="btn sec sm" data-evedit="${esc(x._id)}">${ic('pencil')}عدّلي</button><button class="ib" data-evprt="${esc(x._id)}" aria-label="اطبعي الشاهد">${ic('printer')}</button><button class="ib" data-evdel="${esc(x._id)}" aria-label="احذفي الشاهد">${ic('trash-2')}</button></div></article>`}
function evView(x){openDialog(`<span class="bd">${evNo(x.std)}. ${esc(evStd(x.std))}</span><h2 class="dh">${esc(x.title)}</h2><p class="note">${esc(fmtDate(x.d||x.created))}${x.src?' · '+esc(x.src):''}</p>${evShots(x)}${x.text?`<p class="evT full">${esc(x.text)}</p>`:''}<div class="acts"><button class="btn sec" data-close data-evedit="${esc(x._id)}">${ic('pencil')}عدّلي</button><button class="btn sec" data-evprt="${esc(x._id)}">${ic('printer')}اطبعي</button></div>`,{wide:true,focus:false})}
const evShots=x=>`<div class="evShots">${x.slide?`<div class="evSl">${thumb(x.slide)}</div>`:''}${(x.imgs||[]).map(s=>`<img src="${esc(s)}" alt="">`).join('')}</div>`;
const evBlock=x=>`<div class="evP"><h3>${esc(x.title)}</h3><p class="evPm">${esc(fmtDate(x.d||x.created))}${x.src?' · '+esc(x.src):''}</p>${evShots(x)}${x.text?`<p>${esc(x.text)}</p>`:''}</div>`;
function evPrint(one){const all=(ME.evid||[]).slice().sort((a,b)=>String(a.d||'').localeCompare(String(b.d||'')));if(!all.length)return toast('لا توجد شواهد للطباعة');const P=ME.p||{};
 if(one)return printHTML(one.title,`<p class="evPm">المعيار: ${evNo(one.std)}. ${esc(evStd(one.std))}</p>${evBlock(one)}`,{noTitle:true});
 const secs=EV_STD.map((s,i)=>({s,i,l:all.filter(x=>(x.std|0)===i)})).filter(g=>g.l.length);
 printHTML('ملف الشواهد',`<div class="evCov"><h1>ملف الشواهد</h1><p>${esc(P.name||'')}</p>${P.school?`<p>${esc(P.school)}</p>`:''}<p>${esc(fmtDate(new Date().toISOString()))}</p></div>
  <table class="crTbl"><thead><tr><th>م</th><th>معيار الأداء الوظيفي</th><th>عدد الشواهد</th></tr></thead><tbody>${EV_STD.map((s,i)=>`<tr><td>${evNo(i)}</td><td>${esc(s)}</td><td>${ar(all.filter(x=>(x.std|0)===i).length)}</td></tr>`).join('')}</tbody></table>
  ${secs.map(g=>`<section class="evS pgb"><h2>${evNo(g.i)}. ${esc(g.s)}</h2>${g.l.map(evBlock).join('')}</section>`).join('')}`,{noTitle:true})}

/* clicks: anywhere (header pin, player, game) and on the page itself */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-evadd],[data-evnew],[data-evprint],[data-evstd],[data-evedit],[data-evdel],[data-evprt],[data-evview],[data-evimg],[data-evrm]');if(!b)return;const d=b.dataset,find=id=>(ME.evid||[]).find(x=>x._id===id);
 if(d.evadd!==undefined){e.preventDefault();return evAdd(evCtx())}
 if(d.evnew!==undefined)return evAdd({title:'',std:EV.std<0?0:EV.std});
 if(d.evprint!==undefined)return evPrint();
 if(d.evstd!==undefined){EV.std=+d.evstd;return evPanel()}
 if(d.evedit){const x=find(d.evedit);if(x)evAdd({},x);return}
 if(d.evprt){const x=find(d.evprt);if(x)evPrint(x);return}
 if(d.evview){const x=find(d.evview);if(x)evView(x);return}
 if(d.evimg!==undefined)return evImg();
 if(d.evrm!==undefined){if(!EV.dr)return;if(d.evrm==='slide')EV.dr.slide=null;else EV.dr.imgs.splice(+d.evrm,1);return evMed()}
 if(d.evdel){const x=find(d.evdel);if(!x||!await confirmBox(`حذف الشاهد «${x.title}» من الملف؟`,'احذفي'))return;await S.del(S.up(x._id));ME.evid=ME.evid.filter(y=>y._id!==x._id);toast('حُذف الشاهد');evPanel()}});

/* a pin button inside the full-screen presentation and game */
const evPin=cls=>`<button class="ib ${cls||''}" data-evadd aria-label="أضيفي إلى ملف الشواهد" title="أضيفي إلى ملف الشواهد">${ic('bookmark-plus')}</button>`;
{const _op=openPlayer;openPlayer=function(){const r=_op.apply(this,arguments);const n=$('#pl .plTop [data-a="notes"]');if(n&&S.signedIn){n.insertAdjacentHTML('beforebegin',evPin());icons()}return r}}
{const _rg=runGame;runGame=function(){const r=_rg.apply(this,arguments);const m=$('#gr .grTop [data-gm]');if(m&&S.signedIn&&!$('#gr [data-evadd]')){m.insertAdjacentHTML('beforebegin',evPin());icons()}return r}}
