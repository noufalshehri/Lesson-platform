'use strict';
/* aifree.js: visuals and creative (free) design for AI presentations.
   - themeSVG(th): a full-slide background painted from the deck's own palette and motif (also used for PowerPoint).
   - freeDeck(...): rebuilds cover, concept, hook, visual, review and steps slides with varied layouts
     (split, hero, focus, band) and themes every other slide, so a free deck is not tied to a template.
   - visualSlide(...) / autoPic(...): a big-picture slide type, and a picture for slides the model left without one. */
const FT_SAMPLE={name:'تجربة',bg:['#fff1e6','#e0f2fe'],accent:'#0e7490',accent2:'#f97316',ink:'#1f2937',card:'#ffffff',motif:'blobs'};
const hexOK=v=>/^#[0-9a-f]{6}$/i.test(String(v||''));
function thSafe(t){t=t||{};return{bg:Array.isArray(t.bg)&&t.bg.every(hexOK)?t.bg:FT_SAMPLE.bg,accent:hexOK(t.accent)?t.accent:FT_SAMPLE.accent,accent2:hexOK(t.accent2)?t.accent2:FT_SAMPLE.accent2,ink:hexOK(t.ink)?t.ink:FT_SAMPLE.ink,card:hexOK(t.card)?t.card:FT_SAMPLE.card,motif:String(t.motif||'blobs').replace(/[^a-z]/g,''),v:(t.v|0)%4}}
function themeSVG(t){const th=thSafe(t),A=th.accent,B=th.accent2,v=th.v,fx=v%2?'scale(-1,1) translate(-320,0)':'';let m='';
 const rnd=(i,k)=>((i*9301+k*49297+v*233)%233280)/233280;
 switch(th.motif){
  case 'waves':m=`<path d="M0 150 C60 130 100 170 160 150 S260 130 320 150 V180 H0Z" fill="${A}" opacity=".18"/><path d="M0 162 C70 146 120 180 190 162 S280 150 320 164 V180 H0Z" fill="${B}" opacity=".22"/><path d="M0 0 H320 V18 C250 30 200 8 140 20 S40 26 0 14Z" fill="${A}" opacity=".1"/>`;break;
  case 'dots':for(let i=0;i<8;i++)for(let k=0;k<5;k++){m+=`<circle cx="${8+i*7}" cy="${10+k*7}" r="1.6" fill="${A}" opacity=".28"/><circle cx="${262+i*7}" cy="${140+k*7}" r="1.6" fill="${B}" opacity=".32"/>`}m+=`<circle cx="300" cy="18" r="34" fill="${B}" opacity=".14"/><circle cx="18" cy="168" r="30" fill="${A}" opacity=".12"/>`;break;
  case 'confetti':for(let i=0;i<46;i++){const x=rnd(i,1)*320,y=rnd(i,2)*180;if(x>60&&x<260&&y>30&&y<150)continue;m+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="4" height="1.8" rx=".9" fill="${i%2?A:B}" opacity=".55" transform="rotate(${(rnd(i,3)*180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`}break;
  case 'rays':for(let i=0;i<14;i++){const a=i/14*Math.PI/2;m+=`<path d="M0 0 L${(Math.cos(a)*260).toFixed(1)} ${(Math.sin(a)*260).toFixed(1)} L${(Math.cos(a+.06)*260).toFixed(1)} ${(Math.sin(a+.06)*260).toFixed(1)}Z" fill="${i%2?A:B}" opacity=".08"/>`}m+=`<circle cx="0" cy="0" r="34" fill="${B}" opacity=".3"/>`;break;
  case 'leaves':for(let i=0;i<9;i++){const x=i<5?6+i*9:260+(i-5)*14,y=i<5?150+(i%2)*14:8+(i%2)*12,r=(rnd(i,4)*90-45).toFixed(0);m+=`<path d="M${x} ${y} q10 -14 22 0 q-12 14 -22 0Z" fill="${i%2?A:B}" opacity=".35" transform="rotate(${r} ${x+11} ${y})"/>`}break;
  case 'stars':for(let i=0;i<16;i++){const x=rnd(i,5)*320,y=rnd(i,6)*180;if(x>50&&x<270&&y>25&&y<155)continue;const s=2+rnd(i,7)*3;m+=`<path d="M${x} ${y-s}l${s*.3} ${s*.7} ${s*.7} .1 -${s*.55} ${s*.45} .2 ${s*.75} -${s*.65} -${s*.4} -${s*.65} ${s*.4} .2 -${s*.75} -${s*.55} -${s*.45} ${s*.7} -.1z" fill="${i%2?A:B}" opacity=".5"/>`}break;
  case 'grid':for(let i=0;i<=32;i++)m+=`<line x1="${i*10}" y1="0" x2="${i*10}" y2="180" stroke="${A}" stroke-width=".25" opacity=".18"/>`;for(let k=0;k<=18;k++)m+=`<line x1="0" y1="${k*10}" x2="320" y2="${k*10}" stroke="${A}" stroke-width=".25" opacity=".18"/>`;m+=`<rect x="0" y="0" width="320" height="6" fill="${B}" opacity=".5"/>`;break;
  default:m=`<path d="M-10 120 C20 90 60 110 70 140 S40 200 -10 190Z" fill="${A}" opacity=".16"/><path d="M330 -10 C300 10 250 0 248 34 S300 70 330 60Z" fill="${B}" opacity=".2"/><circle cx="292" cy="150" r="22" fill="${A}" opacity=".1"/><circle cx="34" cy="26" r="12" fill="${B}" opacity=".18"/>`}
 return `<svg class="scene" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="tg${v}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${th.bg[0]}"/><stop offset="1" stop-color="${th.bg[1]}"/></linearGradient></defs><rect width="320" height="180" fill="url(#tg${v})"/><g transform="${fx}">${m}</g></svg>`}

/* words in the slide text that name one of the site's pictures */
function autoPic(text){const t=String(text||'');if(typeof PIC_AR==='undefined'||typeof PIC_KEY==='undefined')return '';
 for(const [f,ar] of Object.entries(PIC_AR)){const a=ar.replace(/^ال/,'');if(a.length>2&&t.includes(a)&&PIC_KEY[f])return PIC_KEY[f]}return ''}

/* big-picture slide (any design) */
function visualSlide(d,s){const p=s.pic||'🔍',ph=isSrc(p);return SL(d,[CARD(),T(s.title||'تأمّلوا الصورة',{s:'title',x:22,y:15,w:71,fs:6.2,al:'center'}),EL('pic',{src:ph?p:undefined,emo:ph?undefined:p,fr:ph?'wide':'spot',x:ph?34:39,y:27,w:ph?47:37,anim:'pop'}),s.caption?T(s.caption,{s:'body',x:24,y:ph?81:76,w:67,fs:4.2,al:'center'}):null].filter(Boolean),'zoom')}

/* ---------- creative layouts ---------- */
const FL_ORDER=['split-right','hero','split-left','band','focus'];
const PICEL=(p,o)=>{p=p||'💡';return EL('pic',{...(isSrc(p)?{src:p}:{emo:p}),...o})};
const lines=a=>(a||[]).map((x,i)=>`${i+1}. ${x}`).join('\n');
function flSlide(d,th,lay,c){const els=[];const A=th.accent,K=th.card,ph=isSrc(c.pic);if(ph&&lay==='focus')lay='hero';
 const tag=c.tag?T(c.tag,{s:'tag',x:4,y:12,w:20,fs:3.2,al:'center',z:3}):null;
 if(lay==='split-right'||lay==='split-left'){const R=lay==='split-right';const tx=R?50:5,px=R?6:57;
  els.push(EL('box',{x:px-2,y:16,w:41,h:70,s:'blob',c:th.accent2}),PICEL(c.pic,ph?{fr:'wide',x:px-1,y:30,w:39,anim:'pop'}:{fr:'none',x:px+2,y:22,w:33,anim:'pop'}),
   EL('box',{x:tx,y:16,w:45,h:70,s:'soft',c:K}),T(c.title,{s:'title',x:tx+3,y:21,w:39,fs:6.4,c:A}),T(c.text,{s:'body',x:tx+3,y:38,w:39,fs:c.text.length>140?3.6:4.2}))}
 else if(lay==='hero'){els.push(...(ph?[EL('box',{x:24,y:4,w:52,h:58,s:'blob',c:th.accent2}),PICEL(c.pic,{fr:'wide',x:28,y:7,w:44,anim:'pop'})]:[EL('box',{x:36,y:10,w:28,h:44,s:'blob',c:th.accent2}),PICEL(c.pic,{fr:'none',x:39.5,y:12,w:21,anim:'pop'})]),
   EL('box',{x:9,y:ph?62:56,w:82,h:ph?30:34,s:'soft',c:K}),T(c.title,{s:'title',x:12,y:ph?64:58,w:76,fs:6,al:'center',c:A}),T(c.text,{s:'body',x:14,y:ph?75:70,w:72,fs:c.text.length>140?3.4:3.9,al:'center'}))}
 else if(lay==='band'){els.push(EL('box',{x:0,y:17,w:100,h:19,s:'band',c:A}),T(c.title,{s:'title',x:8,y:20.5,w:84,fs:6.6,al:'center',c:'#ffffff'}),
   EL('box',{x:8,y:38,w:84,h:50,s:'soft',c:K}),T(c.text,{s:'body',x:34,y:44,w:54,fs:c.text.length>160?3.5:4.1}),PICEL(c.pic,ph?{fr:'wide',x:10,y:48,w:24,anim:'pop'}:{fr:'spot',x:11,y:42,w:20,anim:'pop'}))}
 else{els.push(EL('box',{x:12,y:20,w:76,h:56,s:'soft',c:K}),T(c.title,{s:'title',x:16,y:28,w:68,fs:8.4,al:'center',c:A,anim:'pop'}),T(c.text,{s:'body',x:18,y:50,w:64,fs:c.text.length>140?3.6:4.4,al:'center'}),PICEL(c.pic,{fr:'none',x:79,y:64,w:15,anim:'bounce'}))}
 if(tag)els.push(tag);return SL(d,els,lay==='focus'?'zoom':'fade')}
function flCover(d,th,D){return SL(d,[EL('box',{x:10,y:22,w:80,h:50,s:'blob',c:th.accent2}),EL('box',{x:14,y:26,w:72,h:42,s:'soft',c:th.card}),
 T(D.title||'',{s:'title',x:17,y:33,w:66,fs:9,al:'center',c:th.accent,anim:'pop'}),T(D.subtitle||'',{s:'kick',x:33,y:55,w:34,fs:3.6,al:'center'}),
 EL('stk',{k:'star',x:8,y:12,w:8,r:-14,anim:'pop'}),EL('stk',{k:'star',x:84,y:70,w:7,r:12,anim:'pop'})],'zoom')}
/* out/map from aiDeckSlides; D = r.data; returns new slides */
function freeDeck(out,map,D,th0){const th=thSafe(th0);let li=0;
 return out.map((s,i)=>{const di=map[i],src=di>=0?D.slides[di]:null,thv={...th,v:i%4};let n=s;
  const lay=()=>{const x=src&&src.layout&&FL_ORDER.includes(src.layout)?src.layout:FL_ORDER[li%FL_ORDER.length];li++;return x};
  if(i===0)n=flCover(s.d,thv,D);
  else if(src&&src.type==='concept')n=flSlide(s.d,thv,lay(),{title:src.title,text:src.text,pic:src.pic||autoPic(src.title+' '+src.text)||'💡',tag:'مفهوم'});
  else if(src&&src.type==='visual')n=flSlide(s.d,thv,src.layout||'hero',{title:src.title||'تأمّلوا',text:src.caption||'',pic:src.pic,tag:'تأمّل'});
  else if(src&&src.type==='review')n=flSlide(s.d,thv,lay(),{title:src.title||'تذكّروا',text:lines(src.points),pic:src.pic||autoPic(src.points.join(' '))||'✅',tag:'مراجعة'});
  else if(src&&src.type==='steps')n=flSlide(s.d,thv,lay(),{title:src.title||'الخطوات',text:lines(src.steps),pic:src.pic||autoPic(src.steps.join(' '))||'🪜',tag:'خطوات'});
  else if(src&&src.type==='hook'&&!src.reveal)n=flSlide(s.d,thv,src.layout||'focus',{title:src.question,text:'',pic:src.pic||'💡',tag:'هيا نفكّر'});
  n.th=thv;if(s.n)n.n=s.n;return n})}
