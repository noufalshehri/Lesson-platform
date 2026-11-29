'use strict';
/* gender.js: the interface talks to the teacher in the feminine by default. When the account is set to
   «معلم» (ME.p.tg==='m'), words addressed to the teacher are switched to the masculine as they appear.
   Teacher nouns (المعلمة، معلمتكم…) change everywhere, slides and certificates included. Verbs addressed to
   the teacher change only in the platform's own screens: slides, games, journeys, worksheets and printed
   papers speak to students and keep their own wording. */
const TG_NOUN={'المعلمة':'المعلم','للمعلمة':'للمعلم','بالمعلمة':'بالمعلم','معلمة':'معلم','معلمتكم':'معلمكم','معلمتك':'معلمك','معلمتكِ':'معلمك','معلّمتكم':'معلّمكم','المعلّمة':'المعلّم','للمعلّمة':'للمعلّم','معلّمة':'معلّم'};
const TG_VERB=(()=>{const m={
 'أضيفي':'أضف','أضيفيه':'أضفه','أضيفيها':'أضفها','اكتبي':'اكتب','اختاري':'اختر','اختاريه':'اختره','اختاريها':'اخترها','احذفي':'احذف','احذفيه':'احذفه','احذفيها':'احذفها','ابدئي':'ابدأ','اعرضي':'اعرض','اعرضيه':'اعرضه','أنشئي':'أنشئ','ابحثي':'ابحث','احفظي':'احفظ','احفظيه':'احفظه','احفظيها':'احفظها','افتحي':'افتح','افتحيه':'افتحه',
 'استخدمي':'استخدم','استخدميه':'استخدمه','اطلبي':'اطلب','امسحي':'امسح','أعيدي':'أعد','اسحبي':'اسحب','أديري':'أدر','ارفعي':'ارفع','أدخلي':'أدخل','ادخلي':'ادخل','انشري':'انشر','انتظري':'انتظر','اطبعي':'اطبع','اطبعيه':'اطبعه','اطبعيها':'اطبعها','أنقصي':'أنقص','اقرئي':'اقرأ','أظهري':'أظهر','أرسلي':'أرسل','ابني':'ابنِ','اتركيها':'اتركها','اتركي':'اترك',
 'امنحي':'امنح','استوردي':'استورد','انقلي':'انقل','استعيدي':'استعد','اطرحي':'اطرح','استمعي':'استمع','اربطي':'اربط','اربطيها':'اربطها','اشرحي':'اشرح','اسألي':'اسأل','ارجعي':'ارجع','اسمحي':'اسمح','انقري':'انقر','انسخي':'انسخ','الصقي':'الصق','الصقيه':'الصقه','أوقفي':'أوقف','أخفي':'أخفِ','ألغي':'ألغِ','اكتشفي':'اكتشف','اضغطي':'اضغط','اشتركي':'اشترك',
 'أزيليها':'أزلها','أزيلي':'أزل','اختصريه':'اختصره','أخّري':'أخّر','قدّمي':'قدّم','كرّري':'كرّر','اختبري':'اختبر','جرّبي':'جرّب','ولّدي':'ولّد','تأكدي':'تأكد','تأكّدي':'تأكّد','راجعي':'راجع','راجعيه':'راجعه','وجّهي':'وجّه','حاولي':'حاول','شاهدي':'شاهد','غيّري':'غيّر','تحققي':'تحقق','تحقّقي':'تحقّق','نزّلي':'نزّل',
 'لاحظي':'لاحظ','نفّذي':'نفّذ','تابعي':'تابع','جدّدي':'جدّد','حدّدي':'حدّد','قارني':'قارن','حوّلي':'حوّل','حوّليه':'حوّله','حضّري':'حضّر','سجّلي':'سجّل','علّقي':'علّق','علّقيها':'علّقها','عدّلي':'عدّل','عدّليه':'عدّله','رتّبي':'رتّب','صنّفي':'صنّف','فعّلي':'فعّل','شاركي':'شارك','صمّمي':'صمّم','حمّلي':'حمّل','أكملي':'أكمل','أجيبي':'أجب',
 'تحفظي':'تحفظ','لتحفظي':'لتحفظ','لتفتحي':'لتفتح','لتمنحي':'لتمنح','لتوزّعي':'لتوزّع','لتعودي':'لتعود','تحضّري':'تحضّر','لتوجّهي':'لتوجّه','رقّي':'رقِّ','أعطيه':'أعطه','اعطي':'أعط',
 'تحتاجين':'تحتاج','تريدين':'تريد','تحدّدينه':'تحدّده','تدرّسينها':'تدرّسها','تعرضين':'تعرض','تغيّرين':'تغيّر','تستخدمين':'تستخدم','ترقّين':'ترقّي','تدخلين':'تدخل','تكتبين':'تكتب','تشغّلينه':'تشغّله','تطبعينه':'تطبعه','تراجعين':'تراجع','تحفظينه':'تحفظه','تتابعين':'تتابع','تختارين':'تختار','تستطيعين':'تستطيع','تضيفين':'تضيف','ترين':'ترى','تبدئين':'تبدأ','تنشئين':'تنشئ','تحبين':'تحب','تودين':'تود',
 'وفّري':'وفّر','دعي':'دع','تبدئي':'تبدأ','تصفّحي':'تصفّح','تصفحي':'تصفح','خلي':'خلّ','تكتبي':'تكتب','خصّصي':'خصّص','خصصي':'خصص','تختاري':'تختار','تضيفي':'تضيف','تنسي':'تنس','تفتحي':'تفتح','تعرضي':'تعرض','تطبعي':'تطبع','تستخدمي':'تستخدم','تحتاجي':'تحتاج','تنتظري':'تنتظر','تقلقي':'تقلق','تصنعي':'تصنع','تبحثي':'تبحث','تجرّبي':'تجرّب','تجربي':'تجرب','ترفعي':'ترفع','تنشئي':'تنشئ','تشاركي':'تشارك','تكملي':'تكمل','تعدّلي':'تعدّل','تعدلي':'تعدل','تغيّري':'تغيّر','تحذفي':'تحذف','تحصلي':'تحصل','تتمكني':'تتمكن','تتأكدي':'تتأكد','تديري':'تدير','تحضّري':'تحضّر','تصمّمي':'تصمّم','تولّدي':'تولّد','تطلبي':'تطلب','تحتاجيه':'تحتاجه','أنتِ':'أنت','بكِ':'بك','لكِ':'لك','عليكِ':'عليك','منكِ':'منك','إليكِ':'إليك','يمكنكِ':'يمكنك','عزيزتي':'عزيزي'};
 return m})();
const TG_SKIP='.sl,#gr,#jr,#prt,.wsP,.cert,.jcert,.stage,[contenteditable],script,style';
const tgRe=map=>new RegExp('(^|[^\\u0600-\\u06FF\\u064B-\\u0652])([وفل]?)('+Object.keys(map).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\u0600-\\u06FF\\u064B-\\u0652])','g');
const TG_RN=tgRe(TG_NOUN),TG_RV=tgRe(TG_VERB);
const tgOn=()=>!!(typeof ME!=='undefined'&&ME.p&&ME.p.tg==='m');
function tgText(t,verbs){if(!t||!/[؀-ۿ]/.test(t))return t;let o=t.replace(TG_RN,(m,a,p,w)=>a+p+TG_NOUN[w]);if(verbs)o=o.replace(TG_RV,(m,a,p,w)=>a+p+TG_VERB[w]);return o}
function tgNode(root){if(!tgOn()||!root)return;
 const doEl=el=>{const verbs=!el.closest(TG_SKIP);['placeholder','aria-label','title'].forEach(a=>{const v=el.getAttribute&&el.getAttribute(a);if(v){const n=tgText(v,verbs);if(n!==v)el.setAttribute(a,n)}})};
 if(root.nodeType===3){const p=root.parentElement;if(!p||p.closest('script,style,textarea'))return;const n=tgText(root.nodeValue,!p.closest(TG_SKIP));if(n!==root.nodeValue)root.nodeValue=n;return}
 if(root.nodeType!==1)return;if(root.closest('script,style,textarea'))return;doEl(root);root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(doEl);
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let x;while((x=w.nextNode())){const p=x.parentElement;if(!p||p.closest('script,style,textarea'))continue;const n=tgText(x.nodeValue,!p.closest(TG_SKIP));if(n!==x.nodeValue)x.nodeValue=n}}
let _tgObs=null;
function tgStart(){if(_tgObs){_tgObs.disconnect();_tgObs=null}if(!tgOn())return;tgNode(document.body);document.title=tgText(document.title,true);
 _tgObs=new MutationObserver(recs=>{const seen=new Set();for(const r of recs){if(r.type==='characterData')seen.add(r.target);else if(r.type==='attributes')seen.add(r.target);else r.addedNodes.forEach(n=>seen.add(n))}seen.forEach(n=>{if(n.isConnected)tgNode(n)});_tgObs.takeRecords()});
 _tgObs.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title']})}
