'use strict';
/* app.js: routing, header, boot */
const ROUTES={home:[vHome,null,0],templates:[vTemplates,()=>tpPanel(),0],lessons:[vLessons,()=>lpPanel(),0],games:[vGames,()=>gpPanel(),0],studio:[vStudio,()=>{bindStudio();stRender()},0,'studio'],
 class:[vClassroom,()=>{bindClassroom();crBar();crPanel()},1,'cr'],motivation:[vMotivation,()=>{bindMotivation();clsBar();motPanel()},1,'mot'],pricing:[vPricing,null,0],journey:[vJourney,()=>jMount(),0],dashboard:[vDashboard,()=>dbPanel(),1],qr:[vQR,()=>qrMount(),0],evidence:[vEvidence,()=>evPanel(),1],ai:[vAI,()=>aiMount(),1],admin:[vAdmin,()=>{bindAdmin();adPanel()},0,'admin']};
const NAV=[['home','الرئيسية'],['ai','المساعد الذكي'],['templates','القوالب'],['lessons','الدروس'],['games','الألعاب'],['studio','الاستوديو'],['class','فصلي'],['motivation','التحفيز'],['evidence','ملف الشواهد'],['qr','صانع QR'],['pricing','الباقات']];
const TABS=[['home','الرئيسية','house'],['lessons','الدروس','book-open-check'],['ai','المساعد','sparkles'],['studio','الاستوديو','palette'],['class','فصلي','users-round']];
const NAVI={home:'house',ai:'sparkles',templates:'layout-template',lessons:'book-open-check',games:'gamepad-2',studio:'palette',class:'users-round',motivation:'trophy',pricing:'badge-check',qr:'qr-code',evidence:'folder-open',admin:'shield',dashboard:'circle-user-round'};
function hdr(){const v=(location.hash||'#home').slice(1).split('-')[0],all=[...NAV,...(S.admin?[['admin','الإدارة']]:[])];
 const PRIM=['home','ai','lessons','templates','games','studio','class'],more=all.filter(([k])=>!PRIM.includes(k)),lnk=([k,l])=>`<a href="#${k}" ${k===v?'aria-current="page" class="on"':''}>${l}</a>`;
 $('#nav').innerHTML=all.filter(([k])=>PRIM.includes(k)).map(lnk).join('')+(more.length?`<details class="nmore"><summary class="${more.some(([k])=>k===v)?'on':''}">المزيد${ic('chevron-down')}</summary><div class="nmenu">${more.map(([k,l])=>`<a href="#${k}" ${k===v?'class="on"':''}>${ic(NAVI[k]||'circle')}${l}</a>`).join('')}</div></details>`:'');
 $('#acct').innerHTML=ME.p?`<button class="btn sec evPinH" data-evadd aria-label="أضيفي هذه الصفحة إلى ملف الشواهد" title="أضيفي إلى ملف الشواهد">${ic('bookmark-plus')}<span>شاهد</span></button><a class="btn sec acc" href="#dashboard" aria-label="حسابي">${ic('circle-user-round')}<span>${esc(ME.p.name)}</span><em class="bd y">${esc(curPlan().name)}</em></a>`:`<a class="btn pri" href="#dashboard">${ic('log-in')}<span>ابدئي مجانًا</span></a>`;
 $('#tabbar').innerHTML=TABS.map(([k,l,i])=>`<a href="#${k}" ${k===v?'class="on" aria-current="page"':''}>${ic(i)}<span>${l}</span></a>`).join('');
 $('#sheetPanel').innerHTML=`<div class="sh-h"><img src="img/logo.svg" alt="مضبوط"><button class="ib" data-shclose aria-label="إغلاق القائمة">${ic('x')}</button></div>${all.map(([k,l])=>`<a href="#${k}" ${k===v?'class="on"':''}>${ic(NAVI[k]||'circle')}${l}</a>`).join('')}<div class="sep"></div><a href="#dashboard">${ic('circle-user-round')}${ME.p?'حسابي':'تسجيل الدخول'}</a><a href="#faq">${ic('circle-help')}الأسئلة الشائعة</a>`;icons()}
function sheet(open){const s=$('#sheet');s.classList.toggle('open',open);$('#menuBtn').setAttribute('aria-expanded',open);document.body.style.overflow=open?'hidden':'';if(open)setTimeout(()=>$('#sheetPanel a')?.focus(),50);else $('#menuBtn').focus()}
document.addEventListener('click',e=>{if(e.target.closest('#menuBtn'))return sheet(true);if(e.target.closest('[data-shclose]')||e.target.closest('#sheetPanel a'))sheet(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('#sheet').classList.contains('open'))sheet(false);$$('.nmore[open]').forEach(d=>d.open=false)}});
document.addEventListener('click',e=>{$$('.nmore[open]').forEach(d=>{if(!d.contains(e.target)||e.target.closest('.nmenu a'))d.open=false})});
const SKEL=`<div class="skel" aria-busy="true" aria-label="جارٍ التحميل"><div class="sk t"></div><div class="sk l"></div><div class="sk b"></div><div class="skg"><div class="sk"></div><div class="sk"></div><div class="sk"></div></div></div>`;
let routing=0;
async function route(){const my=++routing;let v=(location.hash||'#home').slice(1);if(v.startsWith('journey-')){JR.pending=v.slice(8);v='journey'}if(v.startsWith('ai-')&&typeof AIM!=='undefined'&&AIM[v.slice(3)]){AI.pendingMod=v.slice(3);v='ai'}if(!ROUTES[v])v='home';const R=ROUTES[v];
 if(!ME.ready){$('#app').innerHTML=SKEL;await loadMe();tgStart();if(my!==routing)return}
 if(R[2]&&!ME.p){const ok=await ensureMe();if(my!==routing)return;if(!ok){location.hash='home';return}}
 if(v!=='studio')MOT.flush();
 const app=$('#app');app.onclick=pageClick;app.onchange=pageChange;app.oninput=pageInput;app.onsubmit=pageSubmit;
 app.innerHTML=R[0]();document.body.dataset.page=v;hdr();icons();
 if(v==='home'){paintHero();hmPanel()}if(R[1])R[1]();{const id=location.hash.slice(1),f=id&&!ROUTES[id]&&document.getElementById(id);if(f){f.scrollIntoView({behavior:'smooth'});return}}window.scrollTo(0,0)}
addEventListener('hashchange',route);
/* remember what was presented */
{const _op=openPlayer;openPlayer=function(sl,title,o){_op(sl,title,o);if(PL)logPlay(title)}}
addEventListener('beforeunload',()=>{MOT.flush()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)MOT.flush()});
hdr();route();S.ready.then(()=>{hdr()});
