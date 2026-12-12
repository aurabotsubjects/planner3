'use strict';
/* My Teacher Planner 3 — term planner for Room 14.
   Data files in /data are loaded first (lesson plans, memory verses, weekly wonders). */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='teacher-planner-v3',OLDKEY='teacher-planner-v1';
const WD=['Monday','Tuesday','Wednesday','Thursday','Friday'],WDS=['Mon','Tue','Wed','Thu','Fri'];
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const P=s=>new Date(s+'T00:00:00');
const addDays=(s,n)=>{const d=P(s);d.setDate(d.getDate()+n);return iso(d)};
const mondayOf=s=>{const d=P(s),k=(d.getDay()+6)%7;d.setDate(d.getDate()-k);return iso(d)};
const dow=s=>(P(s).getDay()+6)%7; // Mon=0
const isWeekend=s=>dow(s)>4;
const nextSchoolDay=s=>{let d=s;while(isWeekend(d))d=addDays(d,1);return d};
const fmtLong=s=>P(s).toLocaleDateString('en-NZ',{weekday:'long',day:'numeric',month:'long'});
const fmtShort=s=>P(s).toLocaleDateString('en-NZ',{day:'numeric',month:'short'});
const uid=()=>Math.random().toString(36).slice(2,10);
const tm=t=>{if(!t)return 0;const[h,m]=t.split(':');return+h*60+ +m};
const t12=t=>{const m=tm(t),h=Math.floor(m/60),mm=m%60;return(h%12||12)+(mm?':'+pad(mm):'')+(h>=12?' PM':' AM')};
const t12f=t=>{const m=tm(t),h=Math.floor(m/60),mm=m%60;return(h%12||12)+':'+pad(mm)+' '+(h>=12?'PM':'AM')};
const todayIso=iso(new Date());

/* ---------- subjects ---------- */
const TOPICS=['Roll & Devotion','Math','Homework','Spelling','Testing','Writing','Reading','Silent Reading','Topic 1','Topic 2','Topic','Assembly','Morning Tea','Lunch','Pack Up','Home','Other'];
const keyOf=t=>{const l=(t||'').toLowerCase();
 if(l.includes('devotion'))return'devotion';if(l==='math'||l.includes('math'))return'math';if(l.includes('homework'))return'homework';
 if(l.includes('spelling')||l.includes('testing'))return'spelling';if(l.includes('silent'))return'silent';if(l.includes('writing'))return'writing';
 if(l.includes('reading'))return'reading';if(l.includes('topic'))return'topic';if(l.includes('assembly'))return'assembly';
 if(l.includes('tea')||l.includes('lunch'))return'break';if(l.includes('pack')||l==='home')return'pack';return'other'};
const col=t=>`var(--c-${keyOf(t)})`;
const BREAKS=['Morning Tea','Lunch','Pack Up','Home'];
const NOBODY=BREAKS;
const SUBJECTS=[['math','Maths'],['reading','Reading'],['writing','Writing'],['spelling','Spelling'],['devotion','Devotion'],['topic','Topic'],['homework','Homework']];
const SKEY={'Roll & Devotion':'devotion','Math':'math','Reading':'reading','Writing':'writing','Spelling':'spelling','Testing':'spelling','Topic':'topic','Topic 1':'topic','Topic 2':'topic'};
const D=(n,fb)=>()=>{try{return n()||fb}catch(e){return fb}};
const nm=o=>o.name,dayTxt=o=>`${o.day}: ${o.title}`,dayVal=o=>o.day;
const SRC={
 math:{data:D(()=>MATH_LESSON_DATA,{}),lv:[{k:'topics',val:nm,txt:nm},{k:'chapters',val:o=>o.id,txt:o=>o.label}],lbl:o=>o.label,names:['Maths topic','Chapter']},
 writing:{data:D(()=>WRITING_LESSON_DATA,{}),lv:[{k:'terms',val:nm,txt:nm},{k:'weeks',val:nm,txt:nm},{k:'days',val:dayVal,txt:dayTxt}],lbl:dayTxt,names:['Term / unit','Week','Day']},
 reading:{data:D(()=>READING_LESSON_DATA,{}),lv:[{k:'topics',val:nm,txt:nm},{k:'weeks',val:nm,txt:nm},{k:'days',val:dayVal,txt:dayTxt}],lbl:dayTxt,names:['Topic','Week','Day']},
 spelling:{data:D(()=>SPELLING_LESSON_DATA,{}),lv:[{k:'terms',val:nm,txt:nm},{k:'weeks',val:nm,txt:nm},{k:'days',val:dayVal,txt:dayTxt}],lbl:dayTxt,names:['Term','Week','Day']},
 devotion:{data:D(()=>DEVOTIONS_LESSON_DATA,{}),lv:[{k:'terms',val:nm,txt:nm},{k:'weeks',val:nm,txt:nm},{k:'days',val:dayVal,txt:dayTxt}],lbl:dayTxt,names:['Term','Week','Day']},
 topic:{data:D(()=>TOPIC_LESSON_DATA,{}),lv:[{k:'areas',val:nm,txt:nm},{k:'units',val:nm,txt:nm},{k:'weeks',val:nm,txt:nm},{k:'days',val:dayVal,txt:dayTxt}],lbl:dayTxt,names:['Area','Unit','Week','Day']}
};
const wsub=re=>()=>{try{return{terms:WRITING_LESSON_DATA.terms.filter(u=>re.test(u.name))}}catch(e){return{terms:[]}}};
SRC.writing.data=wsub(/Writing Process|Writing Keys/);
SRC.vocab={...SRC.writing,data:wsub(/Vocabulary Focus/),names:['Term / unit','Week','Day']};
SRC.warmup={...SRC.writing,data:wsub(/^Term \d$/),names:['Term','Week','Day']};
const WSK={vocab:'writing',warmup:'writing'},baseSk=sk=>WSK[sk]||sk;
const WPARTS=[['vocab','Vocab','vocab'],['warmup','Warm-up','warmup'],['focus','Focus','writing']];
function partsOf(b){if(!b)return[];if(b.t!=='Writing')return b.plan?[{k:'plan',l:'',p:b.plan}]:[];const o=[],pr=b.parts||{};
 if(pr.vocab)o.push({k:'vocab',l:'Vocab',p:pr.vocab});if(pr.warmup)o.push({k:'warmup',l:'Warm-up',p:pr.warmup});if(b.plan)o.push({k:'focus',l:'Focus',p:b.plan});return o}
const partTxt=(x,max)=>x.k==='warmup'?String(x.p.label||'').replace(/^\w+day: /,''):shortSum(x.p.summary,max);
const PRE={math:1,writing:1,vocab:1,warmup:1,reading:1,spelling:1,devotion:1,topic:2}; // levels chosen before "week"
const verses=()=>{try{return MEMORY_VERSE_DATA.verses||[]}catch(e){return[]}};
const wonders=()=>{try{return WEEKLY_WONDER_DATA.wonders||[]}catch(e){return[]}};
function resolve(s,sel){const lists=[],items=[];let list=s.data()[s.lv[0].k]||[];
 for(let i=0;i<s.lv.length;i++){const lv=s.lv[i];lists.push(list);const it=list.find(x=>String(lv.val(x))===String((sel||[])[i]))||list[0]||null;items.push(it);list=it&&s.lv[i+1]?(it[s.lv[i+1].k]||[]):[]}
 return{lists,items,entry:items[items.length-1]}}
const optsHTML=(s,i,list,chosen)=>list.length?list.map(x=>`<option value="${esc(s.lv[i].val(x))}"${x===chosen?' selected':''}>${esc(s.lv[i].txt(x))}</option>`).join(''):'<option value="">No lesson data</option>';
function selectsHTML(px,sk,sel,upto){const s=SRC[sk],r=resolve(s,sel),n=upto||s.lv.length;
 let h='';for(let i=0;i<n;i++)h+=`<label class="fl" for="${px}-${i}">${s.names[i]}</label><select id="${px}-${i}" data-ch="pick" data-px="${px}" data-sk="${sk}" data-i="${i}" data-upto="${n}" style="width:100%">${optsHTML(s,i,r.lists[i]||[],r.items[i])}</select>`;return h}
function pickChange(el){const{px,sk,i,upto}=el.dataset,s=SRC[sk],n=+upto,vals=[];
 for(let j=0;j<=+i;j++)vals.push($('#'+px+'-'+j).value);
 const r=resolve(s,vals);for(let j=+i+1;j<n;j++){const e=$('#'+px+'-'+j);if(e)e.innerHTML=optsHTML(s,j,r.lists[j]||[],r.items[j])}
 const pv=$('#'+px+'-prev');if(pv)pv.textContent=r.entry&&r.entry.summary?r.entry.summary:''}
function readPick(px,sk,n){const s=SRC[sk],vals=[];for(let i=0;i<(n||s.lv.length);i++){const e=$('#'+px+'-'+i);vals.push(e?e.value:'')}
 const r=resolve(s,vals);return r.entry?{sel:r.items.map((it,i)=>String(s.lv[i].val(it))),entry:r.entry}:null}
const planFrom=(sk,p)=>({sk,sel:p.sel,label:SRC[sk].lbl(p.entry),summary:p.entry.summary||''});
const verseObj=v=>v?{number:v.number,reference:v.reference,text:v.text,theme:v.theme}:null;
const wonderObj=w=>w?{number:w.number,answer:w.answer,question:w.question,facts:w.facts}:null;

/* ---------- state ---------- */
const mkBlock=(day,i,s,e,t)=>({id:`t-${day}-${i}`,s,e,t,plan:null,verse:null,wonder:null,note:'',links:[]});
function defaultTemplate(){
 const T={};
 WD.forEach(d=>{const L=[];let i=0;const a=(s,e,t)=>L.push(mkBlock(d,i++,s,e,t));
  if(d==='Friday'){a('08:50','09:20','Assembly');a('09:20','10:20','Math');a('10:20','10:50','Testing')}
  else{a('08:50','09:20','Roll & Devotion');a('09:20','10:20','Math');a('10:20','10:50',d==='Monday'?'Homework':'Spelling')}
  a('10:50','11:15','Morning Tea');a('11:15','12:00','Writing');a('12:00','12:45','Reading');a('12:45','13:30','Lunch');a('13:30','13:50','Silent Reading');
  a('13:50','14:20','Topic 1');a('14:20','14:50','Topic 2');a('14:50','15:00','Pack Up');a('15:00','15:05','Home');T[d]=L});
 return T}
const defaultTerms=()=>[
 {id:'t1-2027',name:'Term 1 2027',start:'2027-02-01',weeks:10,src:null}];
const VALUES=['Aroha — Love: God, others, self, world','Mōhio — Know: God, His story and our place in it','Manaaki — Serve faithfully with our gifts and talents','Pānga — Impact: bringing God’s Kingdom to earth','Soli Deo Gloria'];
let S=load();
function blankState(){return{v:3,name:'Mr Clark',theme:'pastel',template:defaultTemplate(),terms:defaultTerms(),termId:null,days:{},off:{},events:{},cal:[],weekNotes:{},dayNotes:{},relief:{},
 todos:[{id:uid(),t:'Welcome! Add your first to-do here',tag:'Admin',due:'',done:false}],noteList:[],rep:{d:0,n:25},view:'today',sel:null}}
function friAssembly(s){if(s.friAsm)return;s.friAsm=1;const L=s.template.Friday||[];if(!L.some(b=>b.t==='Assembly'||b.t==='Roll & Devotion')){const dv=(s.template.Monday||[]).find(b=>b.t==='Roll & Devotion');L.push({...mkBlock('Friday',L.length,dv?dv.s:'08:50',dv?dv.e:'09:20','Assembly')});s.template.Friday=L.sort((x,y)=>tm(x.s)-tm(y.s))}
 const fa=(s.template.Friday||[]).find(b=>b.t==='Assembly');
 if(fa)Object.keys(s.days).forEach(d=>{if(dow(d)!==4||d<='2027-01-29')return;const bl=s.days[d].blocks;if(!bl.some(b=>b.t==='Assembly'||b.t==='Roll & Devotion')){bl.push({...fa,id:'t-Friday-asm',plan:null,verse:null,wonder:null,links:[],note:''});bl.sort((p,q)=>tm(p.s)-tm(q.s))}})}
function orient2(s){if(s.orient2)return;s.orient2=1;const B=(i,st,e,t,n)=>({...mkBlock('Orient',i,st,e,t),note:n||''});
 ['2027-01-28','2027-01-29'].forEach(d=>{s.events[d]=(s.events[d]||[]).filter(e=>e.t!=='Welcome and orientation').concat([{id:'orient-'+d,t:'Welcome and orientation',time:''}]);s.days[d]={blocks:[B(0,'08:50','10:50','Orientation','Welcome, meet the class, routines and set-up'),B(1,'10:50','11:15','Morning Tea'),B(2,'11:15','12:45','Orientation','Routines and class set-up'),B(3,'12:45','13:30','Lunch'),B(4,'13:30','14:50','Orientation','Routines and class set-up'),B(5,'14:50','15:00','Pack Up'),B(6,'15:00','15:05','Home')]}})}
function orient27(s){friAssembly(s);if(!s.noT4){s.noT4=1;s.terms=s.terms.filter(t=>t.id!=='t4-2026');if(s.termId==='t4-2026')s.termId=null}
 if(s.orient27)return;s.orient27=1;
 if(!s.terms.some(t=>t.id==='orient-2027'))s.terms.push({id:'orient-2027',name:'Orientation 2027',start:'2027-01-25',weeks:1,src:null});
 ['2027-01-25','2027-01-26','2027-01-27'].forEach(d=>{if(!s.off[d])s.off[d]='Before the school year starts'});
 s.weekNotes['2027-01-25']=s.weekNotes['2027-01-25']||'Year starts Thu 28 Jan. Thu and Fri are orientation, welcome and routines only (no formal planning). Term 1 teaching starts Mon 1 Feb.';
 ['2027-01-28','2027-01-29'].forEach(d=>{if(s.days[d])return;const keep=['Break','Morning Tea','Lunch','Pack Up','Home','Assembly'];s.days[d]={blocks:(s.template[WD[dow(d)]]||[]).map(b=>({...b,plan:null,verse:null,wonder:null,links:[],note:keep.includes(b.t)?'':(b.t==='Roll & Devotion'?'Welcome, meet the class, devotion':'Orientation: routines and class set-up')}))};if(!s.dayNotes[d])s.dayNotes[d]='Orientation and welcome: setting up the class and teaching routines. No formal lesson planning.'})}
function load(){let s=null;try{s=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
 if(!s){s=blankState();try{migrateV1(s)}catch(e){console.warn('migrate',e)}}
 const b=blankState();Object.keys(b).forEach(k=>{if(s[k]===undefined)s[k]=b[k]});try{orient27(s);orient2(s)}catch(e){console.warn('orient',e)}try{cal27(s)}catch(e){console.warn('cal27',e)}return s}
let saveT=null;
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));const e=$('#saved');if(e)e.textContent='Saved on this device '+new Date().toLocaleTimeString('en-NZ',{hour:'numeric',minute:'2-digit'})}catch(e){}}
const saveSoon=()=>{clearTimeout(saveT);saveT=setTimeout(save,300)};

/* planner2 migration: same site origin on GitHub Pages, so the old localStorage is readable */
const LABELF=['mathChapterLabel','writingLessonLabel','readingLessonLabel','spellingLessonLabel','topicLessonLabel','devotionLessonLabel'];
const SUMF=['mathSummary','writingSummary','readingSummary','spellingSummary','topicSummary','devotionSummary'];
function convOld(l,dayName){const b=mkBlock(dayName,0,l.startTime,l.endTime,l.topic);b.id=uid();
 const lab=LABELF.map(f=>l[f]).find(Boolean),sum=SUMF.map(f=>l[f]).find(Boolean);
 if(lab||sum)b.plan={sk:SKEY[l.topic]||null,sel:[],label:lab||'',summary:sum||''};
 if(l.memoryVerseText)b.verse={number:l.memoryVerseNumber,reference:l.memoryVerseReference,text:l.memoryVerseText};
 if(l.weeklyWonderQuestion)b.wonder={number:l.weeklyWonderNumber,answer:l.weeklyWonderAnswer,question:l.weeklyWonderQuestion,facts:l.weeklyWonderFacts||[]};
 b.note=l.details||'';b.links=Array.isArray(l.links)?l.links.slice():[];return b}
function migrateV1(s,raw){
 const o=JSON.parse(raw||localStorage.getItem(OLDKEY)||'null');if(!o)return false;
 if(Array.isArray(o.week)&&o.week.length){
  const T={};WD.forEach(d=>{T[d]=o.week.filter(l=>l.day===d).sort((a,b)=>tm(a.startTime)-tm(b.startTime)).map((l,i)=>{const b=mkBlock(d,i,l.startTime,l.endTime,l.topic);return b})});
  if(WD.every(d=>T[d].length))s.template=T;
  const mon=mondayOf(nextSchoolDay(todayIso));
  if(mon>='2027-01-25')WD.forEach((d,i)=>{const dl=o.week.filter(l=>l.day===d).sort((a,b)=>tm(a.startTime)-tm(b.startTime));
   if(dl.some(l=>LABELF.some(f=>l[f])||l.memoryVerseText||l.weeklyWonderQuestion||l.details))s.days[addDays(mon,i)]={blocks:dl.map(l=>convOld(l,d))}})}
 if(o.ev)Object.keys(o.ev).forEach(k=>s.events[k]=(o.ev[k]||[]).map(t=>({id:uid(),t,time:''})));
 if(Array.isArray(o.tasks))s.todos=o.tasks.map(t=>({id:uid(),t:t.t,tag:t.tag||'Admin',due:'',done:t.c==2}));
 if(Array.isArray(o.noteList))s.noteList=o.noteList;
 if(o.rep)s.rep=o.rep;
 return true}

/* ---------- terms + days ---------- */
const terms=()=>S.terms.slice().sort((a,b)=>a.start<b.start?-1:1);
const termEnd=t=>t.end||addDays(t.start,7*t.weeks-3);
function curTerm(){let t=S.terms.find(x=>x.id===S.termId);if(t)return t;
 const L=terms();return L.find(x=>todayIso<=termEnd(x))||L[L.length-1]}
const termOf=d=>terms().find(t=>d>=t.start&&d<=addDays(t.start,7*t.weeks-1));
const weekNo=(t,d)=>Math.floor((P(mondayOf(d))-P(t.start))/6048e5)+1;
function cloneTemplate(d){return(S.template[WD[dow(d)]]||[]).map(b=>({...b,plan:null,verse:null,wonder:null,links:[],note:''}))}
const blocksFor=d=>S.days[d]?S.days[d].blocks:(isWeekend(d)||d<'2027-01-28'?[]:cloneTemplate(d));
function ensureDay(d){if(!S.days[d])S.days[d]={blocks:cloneTemplate(d)};return S.days[d]}
const sortBlocks=a=>a.sort((x,y)=>tm(x.s)-tm(y.s));
const schoolDaysBetween=(a,b)=>{let n=0;for(let d=a;d<=b;d=addDays(d,1))if(!isWeekend(d)&&!S.off[d])n++;return n};

/* ---------- ui state ---------- */
let V={view:S.view||'today',date:null,wk:null,month:null,subj:'math',open:null,curNote:null,modal:null,openPlan:false};
function setView(v,extra){Object.assign(V,extra||{},{view:v});S.view=v;S.sel=V.date;save();render();scrollTo(0,0)}
const homeIso=todayIso<'2027-01-28'?'2027-01-28':todayIso;
const selDate=()=>V.date||(V.date=nextSchoolDay(homeIso));
const selWeek=()=>V.wk||(V.wk=mondayOf(nextSchoolDay(todayIso)));
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,3000)}

/* ---------- sidebar ---------- */
function sideHTML(){const nav=(v,ic,l,x)=>`<button class="nav${V.view===v&&!x?' on':''}" data-a="go" data-v="${v}"><span class="ic">${ic}</span>${l}</button>`;
 const t=curTerm();
 return`<div class="brand">My Teacher<br>Planner</div><div class="brand-sub">Room 14 · ${P(t.start).getFullYear()} school year</div>
 <div class="sec-t">Plan</div>
 ${nav('today','☀','Today')}${`<button class="nav${V.view==='tomorrow'?' on':''}" data-a="go" data-v="tomorrow"><span class="ic">➜</span>Tomorrow</button>`}
 ${nav('week','▦','This Week')}${nav('month','▤','Month View')}${nav('term','◫','Term Plan')}
 ${nav('lessons','▢','Lesson Plans')}${nav('events','◈','Event Calendar')}${nav('map','◧','Study Map')}
 <div class="sec-t">Subjects</div>
 ${SUBJECTS.map(([k,l])=>`<button class="subj${V.view==='subject'&&V.subj===k?' on':''}" data-a="subj" data-v="${k}" style="--h:var(--hl-${k})"><span>${l}</span></button>`).join('')}
 <div class="sec-t">Notes and to-dos</div>
 ${nav('todos','☑','To-Dos')}${nav('notes','✎','Notes')}${nav('settings','⚙','Timetable & Settings')}
 <button class="outbtn" data-a="relief">I’m out today</button>
 <div class="sec-t">Planner style</div>
 <div class="chips">${[['pastel','Pastel'],['bw','Black and White'],['colour','Colourful'],['boho','Boho Neutral']].map(([k,l])=>`<button class="chip${S.theme===k?' on':''}" data-a="theme" data-v="${k}">${l}</button>`).join('')}</div>
 <div class="grow"></div><div class="saved" id="saved">Saved on this device</div>`}

/* ---------- shared bits ---------- */
function summaryHTML(b){const p=[];
 partsOf(b).forEach(x=>{if(x.p&&(x.p.summary||x.p.label)){const ml=medLines(x.p);p.push(`<div class="pl-short">${x.l?`<span class="pl-part">${x.l}</span> `:''}${ml?ml.map(esc).join('<br>'):esc(partTxt(x,170))}</div>`)}});
 if(b.verse)p.push(`<span class="lt">Memory verse:</span> ${esc(b.verse.reference)} — ${esc(b.verse.text)}`);
 if(b.wonder)p.push(`<span class="lt">Weekly Wonder:</span> ${esc(b.wonder.question)}<br><span class="lt">Answer:</span> ${esc(b.wonder.answer)}<br>${(b.wonder.facts||[]).map((f,i)=>`${i+1}. ${esc(f)}`).join('<br>')}`);
 if(b.note&&b.note.trim())p.push(`<span class="lt">Notes:</span> ${esc(b.note)}`);
 if(b.links&&b.links.length)p.push(`<span class="lt">Links:</span> `+b.links.map(x=>{const q=parseLink(x);return`<a href="${esc(q.href)}" target="_blank" rel="noopener">${esc(q.label)}</a>`}).join(' · '));
 return p.length?p.join('<br><br>'):null}



/* a little more detail for Maths and Devotion (Today, relief plan and OneNote paste) */
function medLines(p){if(!p||!p.summary||(p.sk!=='math'&&p.sk!=='devotion'))return null;
 const L=String(p.summary).split('\n').map(x=>x.trim()).filter(Boolean),get=re=>{const l=L.find(x=>re.test(x));return l?l.replace(/^[^:]+:\s*/,'').replace(/\s+/g,' ').trim():''};
 const cut=(s,n)=>s.length>n?s.slice(0,n).replace(/\s+\S*$/,'')+'…':s,first=s=>((s.match(/^.+?[.?!](?=\s|$)/)||[s])[0]).trim(),cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
 const out=[];
 if(p.sk==='math'){const obj=get(/^Objective:/),ap=get(/^Approach:/).replace(/^(To begin this lesson|To start this lesson|To begin|To start|Begin this lesson)[, ]*(by )?/i,''),lang=get(/^Language:/);
  if(obj)out.push(obj);if(ap)out.push('Start: '+cut(cap(first(ap)),170));if(lang)out.push('Key words: '+cut(lang,80));}
 else{const li=get(/^Learning intentions?:/),big=get(/^Big idea:/),pas=get(/^Passage:/).split(' · ')[0];
  if(li)out.push(cut(li,230));if(big)out.push('Big idea: '+cut(big,150));if(pas)out.push('Passage: '+pas);}
 return out.length?out:null}

/* short one-line summary for the weekly planner (full plans live on the Lesson Plans page) */
function shortSum(txt,max){max=max||170;const L=String(txt||'').split('\n').map(x=>x.trim()).filter(Boolean);
 const pick=re=>L.find(l=>re.test(l));let s=pick(/^(Learning intentions?|Objective|WALT):/i)||pick(/^Focus:/i)||pick(/^Big idea:/i)||L[0]||'';
 s=s.replace(/^(Learning intentions?|Objective|WALT|Focus|Big idea):\s*/i,'').split(/\.\s+(?=We are learning|I can )/)[0].replace(/\s+/g,' ').trim();
 if(s.length>max)s=s.slice(0,max).replace(/\s+\S*$/,'')+'…';return s}

/* lesson-plan text -> tidy, styled sections (labels, chips, lists) */
function fmtPlan(txt){const L=String(txt).split('\n');let out='',first=true,sub=0;
 const close=()=>{if(sub){out+='</div>';sub=0}};
 const chips=s=>s.split(/,\s+|;\s+/).filter(Boolean).map(w=>`<span class="pl-chip">${esc(w.trim())}</span>`).join('');
 const items=s=>`<ul class="pl-ul">`+s.split(/\s+·\s+|;\s+(?=I )/).map(x=>`<li>${esc(x.trim())}</li>`).join('')+`</ul>`;
 L.forEach(raw=>{if(!raw.trim()){close();return}
  const ind=/^\s{1,}\S/.test(raw),ln=raw.trim();
  if(first){first=false;if(!/^(Learning intention|Objective|WALT)/i.test(ln)){close();out+=`<div class="pl-lead">${esc(ln)}</div>`;return}}
  if(ind){if(!sub){out+='<div class="pl-sub">';sub=1}if(/^1 [A-Z]/.test(ln)&&/\s2 [A-Z]/.test(ln)){out+=ln.split(/\s(?=\d{1,2} [A-Z])/).map(x=>{const q=x.match(/^(\d{1,2}) (.*)$/);return`<div class="pl-it pl-st"><b>${q[1]}</b><span>${esc(q[2])}</span></div>`}).join('');return}
   out+=`<div class="pl-it">${esc(ln)}</div>`;return}
  close();
  let m=/:$/.test(ln)?null:ln.match(/^([A-Z][^:.]{1,44}):\s+(.+)$/);
  if(m){const lab=m[1],val=m[2];
   if(/words|vocab/i.test(lab)&&val.split(/,\s+/).length>2&&val.length<220)out+=`<div class="pl-sec"><span class="pl-lab">${esc(lab)}</span><div class="pl-chips">${chips(val)}</div></div>`;
   else if(/criteria/i.test(lab)&&/\s·\s|;\s+I /.test(val))out+=`<div class="pl-sec"><span class="pl-lab">${esc(lab)}</span>${items(val)}</div>`;
   else out+=`<div class="pl-sec"><span class="pl-lab">${esc(lab)}</span> ${esc(val)}</div>`;return}
  if(/:$/.test(ln)&&ln.length<95){out+=`<div class="pl-head">${esc(ln.replace(/:$/,''))}</div>`;return}
  out+=`<div class="pl-sec">${esc(ln)}</div>`});
 close();return`<div class="pl">${out}</div>`}
function parseLink(raw){let label=raw,url=raw;if(raw.includes('::')){const p=raw.split('::');label=p[0].trim();url=p.slice(1).join('::').trim()}
 return{label,href:/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(url)?url:'https://'+url}}
const labelOf=b=>b.plan&&b.plan.label?b.plan.label:(b.t==='Writing'&&b.parts&&(b.parts.vocab||b.parts.warmup)?(b.parts.vocab||b.parts.warmup).label.replace(/^\w+day: /,''):b.verse?`Verse ${b.verse.number}: ${b.verse.reference}`:b.wonder?`Wonder ${b.wonder.number}: ${b.wonder.answer}`:'');
function eventsOn(d){return(S.events[d]||[]).concat(calAll().filter(e=>e.from===d).map(e=>({id:e.id,cal:1,time:e.time,t:e.t+(e.to&&e.to>e.from?' (until '+fmtShort(e.to)+')':'')})))}
function countdown(){
 const L=terms();let t=L.find(x=>todayIso>=x.start&&todayIso<=termEnd(x));
 if(t){const n=schoolDaysBetween(todayIso,termEnd(t));return{l:`${t.name} ends`,n,u:'school days',sub:`${Math.max(0,Math.round((P(termEnd(t))-P(todayIso))/864e5))} days to go`}}
 const nx=L.find(x=>x.start>todayIso);if(nx){const n=Math.round((P(nx.start)-P(todayIso))/864e5);return{l:`${nx.name} starts in`,n,u:'days',sub:'Holidays!'}}
 return{l:'No term set',n:'–',u:'',sub:''}}
const greet=()=>{const h=new Date().getHours();return h<12?'Good morning':h<17?'Good afternoon':'Good evening'};

/* ---------- clock ---------- */
const CK={mode:'clock',cd:{min:5,left:300000,run:false,end:0,done:false},sw:{ms:0,run:false,start:0}};
const fmtMs=(ms,tenths)=>{const t=Math.max(0,ms),h=Math.floor(t/36e5),m=Math.floor(t/6e4)%60,s=Math.floor(t/1e3)%60;return(h?h+':':'')+pad(m)+':'+pad(s)+(tenths?'.'+Math.floor(t%1000/100):'')};
function beep(){try{const C=window.AudioContext||window.webkitAudioContext,c=new C();[0,.3,.6].forEach(d=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g);g.connect(c.destination);o.start(c.currentTime+d);o.stop(c.currentTime+d+.18)})}catch(e){}}
function clockHTML(){return`<div class="clock noprint"><div class="t" id="ckT"></div><div class="row">${[['clock','Clock'],['cd','Countdown'],['sw','Stopwatch']].map(([k,l])=>`<button class="btn sm${CK.mode===k?' on':''}" data-a="ckm" data-v="${k}">${l}</button>`).join('')}
 ${CK.mode==='cd'?`<input type="number" id="cdMin" min="1" max="600" value="${CK.cd.min}" style="width:62px" ${CK.cd.run?'disabled':''}> min`:''}
 ${CK.mode!=='clock'?`<button class="btn sm pri" data-a="ckgo" id="ckGo"></button><button class="btn sm" data-a="ckreset">Reset</button>`:''}</div></div>`}
function ckTick(){const el=$('#ckT');if(!el)return;const n=new Date(),go=$('#ckGo');let txt;
 if(CK.mode==='clock'){let h=n.getHours();txt=(h%12||12)+':'+pad(n.getMinutes())+':'+pad(n.getSeconds())+(h>=12?' PM':' AM')}
 else if(CK.mode==='cd'){const c=CK.cd;if(c.run){c.left=c.end-Date.now();if(c.left<=0){c.left=0;c.run=false;c.done=true;beep();toast('Countdown finished!');render();return}}
  txt=fmtMs(Math.ceil(c.left/1000)*1000);if(go)go.textContent=c.run?'Pause':(c.left<c.min*60000&&c.left>0?'Resume':'Start')}
 else{const w=CK.sw,ms=w.run?w.ms+(Date.now()-w.start):w.ms;txt=fmtMs(ms,true);if(go)go.textContent=w.run?'Pause':(w.ms>0?'Resume':'Start')}
 el.textContent=txt;el.classList.toggle('done',CK.cd.done&&CK.mode==='cd')}
setInterval(ckTick,200);
function ckGo(){if(CK.mode==='cd'){const c=CK.cd;if(c.run){c.left=c.end-Date.now();c.run=false}else{if(c.done||c.left<=0){c.done=false;c.left=c.min*60000}
  const v=Math.max(1,Math.min(600,+($('#cdMin')?.value)||c.min));if(c.left===c.min*60000||!c.left){c.min=v;c.left=v*60000}c.done=false;c.end=Date.now()+c.left;c.run=true}}
 else{const w=CK.sw;if(w.run){w.ms+=Date.now()-w.start;w.run=false}else{w.start=Date.now();w.run=true}}render()}

/* ---------- TODAY ---------- */
function lessonRow(d,b,i){const brk=NOBODY.includes(b.t),sm=summaryHTML(b),lab=labelOf(b),open=V.open===d+'|'+b.id;
 const nowMin=new Date().getHours()*60+new Date().getMinutes(),isNow=d===todayIso&&nowMin>=tm(b.s)&&nowMin<tm(b.e);
 return`<div class="slot"><div class="tm">${t12(b.s)}</div><div class="les${brk?' brk':''}${isNow?' now':''}" style="--c:${col(b.t)}" ${brk?'':`data-a="open" data-d="${d}" data-id="${b.id}"`}>
 <div class="h"><b>${esc(b.t)}</b><span class="lab">${esc(lab)}</span>${brk?'':`<span class="arr">${open?'▲':'▼'}</span>`}</div>
 ${open?`<div class="sum">${sm||'<span class="muted">No lesson plan added yet.</span>'}</div><div class="acts noprint">${partsOf(b).filter(x=>x.p&&x.p.sk).map(x=>`<button class="btn sm pri" data-a="fullplan" data-d="${d}" data-id="${b.id}" data-part="${x.k}">Full ${x.l?x.l.toLowerCase()+' ':''}lesson plan ›</button>`).join('')}<button class="btn sm" data-a="edit" data-d="${d}" data-id="${b.id}">✎ Edit / add plan</button></div>`:''}</div></div>`}
function todayView(d){
 const off=S.off[d],bl=sortBlocks(blocksFor(d).slice()),t=termOf(d),isT=d===todayIso,cd=countdown();
 const evs=eventsOn(d),late=S.todos.filter(x=>!x.done&&x.due&&x.due<=d),
  focus=bl.filter(b=>!NOBODY.includes(b.t)&&labelOf(b));
 const dayNav=`<div class="row noprint"><button class="btn sm" data-a="dshift" data-v="-1">‹ Prev day</button><button class="btn sm" data-a="dtoday">Today</button><button class="btn sm" data-a="dshift" data-v="1">Next day ›</button><input type="date" value="${d}" data-ch="datepick"></div>`;
 return`<div class="hero"><div><div class="dt">${isT?'':'Viewing · '}${fmtLong(d)}${off?` · <b>${esc(off)}</b>`:''}</div>
  <h1>${isT?greet():'Plan for'}, <span class="nm">${esc(S.name)}</span></h1>
  <div class="q">“${VALUES[Math.floor(P(d)/864e5)%VALUES.length]}”</div>
  <div class="wk">${t?`${esc(t.name)} · Week ${weekNo(t,d)} of ${t.weeks}`:'Outside term dates'}</div>${clockHTML()}</div>
  <div class="cd"><div class="l">${esc(cd.l)}</div><div class="n">${cd.n}</div><div class="u">${cd.u}</div><div class="l">${esc(cd.sub)}</div></div></div>
 ${dayNav}<div style="height:12px"></div>
 <div class="cols"><div class="stack">
  <section class="card"><div class="row sp"><h2>Today’s schedule<span class="sm">${WDS[dow(d)]||''}</span></h2><span class="row noprint"><button class="btn sm" data-a="add" data-d="${d}">＋ Add lesson</button><button class="btn sm" data-a="goweek" data-d="${d}">Open week</button></span></div>
   ${off?`<p class="empty">No school: ${esc(off)}.</p>`:bl.length?bl.map((b,i)=>lessonRow(d,b,i)).join(''):'<p class="empty">Nothing planned (weekend).</p>'}
   <div class="row noprint" style="margin-top:6px"><button class="btn sm ghost" data-a="${off?'unoff':'markoff'}" data-d="${d}">${off?'Remove “no school” mark':'Mark as no-school day'}</button></div></section>
  <section class="card"><h2>Day notes</h2><textarea data-bind="daynote" data-d="${d}" placeholder="Notes for this day…">${esc(S.dayNotes[d]||'')}</textarea></section></div>
 <div class="stack">
  <section class="card"><h2>On the calendar</h2>${evs.length?evs.map(e=>`<div class="ev"><span class="tmx">${e.time?t12f(e.time):'All day'}</span><span>${esc(e.t)}</span>${e.cal?`<button class="ibtn x noprint" data-a="cedit" data-id="${e.id}">✎</button>`:`<button class="ibtn x noprint" data-a="evdel" data-d="${d}" data-id="${e.id}">✕</button>`}</div>`).join(''):'<div class="empty">Nothing on the calendar.</div>'}
   <div class="row noprint" style="margin-top:8px"><input type="time" id="evT" style="width:105px"><input type="text" id="evN" placeholder="Add event…" style="flex:1;min-width:120px" data-enter="evadd" data-d="${d}"><button class="btn sm" data-a="evadd" data-d="${d}">Add</button></div></section>
  ${late.length?`<section class="card"><h2>Don’t forget</h2>${late.map(x=>`<div class="todo"><input type="checkbox" data-a="tdone" data-id="${x.id}"><span class="tt">${esc(x.t)}${x.due<d?`<span class="tg late">due ${fmtShort(x.due)}</span>`:`<span class="tg">today</span>`}</span></div>`).join('')}</section>`:''}
  <section class="card"><h2>Today’s focus</h2>${focus.length?focus.map(b=>`<div class="focus" style="--c:${col(b.t)}"><b>${esc(b.t.replace('Roll & ',''))}</b><span>${esc(labelOf(b))}</span></div>`).join(''):'<div class="empty">Add lesson plans to see your focus for the day.</div>'}</section>
  <section class="card"><h2>To-do list<span class="sm">${S.todos.filter(x=>x.done).length} of ${S.todos.length} done</span></h2>${todoList(S.todos.filter(x=>!x.done).slice(0,8).concat(S.todos.filter(x=>x.done).slice(-2)),d)}${todoAdd()}</section>
 </div></div>`}
const TAGS=['Marking','Planning','Reports','Parents','Admin','Prep','Copies'];
function todoList(L,d){return L.length?L.map(x=>`<div class="todo${x.done?' done':''}"><input type="checkbox" data-a="tdone" data-id="${x.id}"${x.done?' checked':''}><span class="tt">${esc(x.t)}${x.tag?`<span class="tg">${esc(x.tag)}</span>`:''}${x.due?`<span class="tg${x.due<(d||todayIso)&&!x.done?' late':''}">${fmtShort(x.due)}</span>`:''}</span><button class="ibtn noprint" data-a="tdel" data-id="${x.id}">✕</button></div>`).join(''):'<div class="empty">All clear 🎉</div>'}
const todoAdd=()=>`<div class="row noprint" style="margin-top:8px"><input type="text" id="tdN" placeholder="Add a to-do…" style="flex:1;min-width:130px" data-enter="tdadd"><select id="tdG">${TAGS.map(t=>`<option>${t}</option>`).join('')}</select><input type="date" id="tdD" title="Due date"><button class="btn sm pri" data-a="tdadd">Add</button></div>`;

/* ---------- WEEK ---------- */
function weekView(m){
 const t=termOf(m),days=WD.map((_,i)=>addDays(m,i));
 const wn=S.weekNotes[m]||'';
 return`<div class="bar"><h2>${t?`Week ${weekNo(t,m)}`:'Week'} · ${fmtShort(m)} – ${fmtShort(days[4])}</h2><button class="btn sm" data-a="wshift" data-v="-1">‹ Prev</button><button class="btn sm" data-a="wthis">This week</button><button class="btn sm" data-a="wshift" data-v="1">Next ›</button>
  <span class="grow"></span><span class="row noprint"><button class="btn sm" data-a="wcopyprev">Copy last week’s plan here</button><button class="btn sm" data-a="copyt">Copy to OneNote</button><button class="btn sm" data-a="wimg">Image</button><button class="btn sm pri" data-a="print">Print</button></span></div>
 <div class="card" style="margin-bottom:12px;padding:10px 14px"><div class="row"><b style="font-size:13px">Week focus</b><input type="text" style="flex:1;min-width:200px" data-bind="weeknote" data-d="${m}" value="${esc(wn)}" placeholder="e.g. Sports day Friday · EOTC letter due"></div></div>
 <div class="wgrid" id="weekBoard">${days.map((d,i)=>{const off=S.off[d],bl=sortBlocks(blocksFor(d).slice()),ev=eventsOn(d);
  return`<div class="wcol${d===todayIso?' today':''}${off?' off':''}"><div class="dh" data-a="goday" data-d="${d}"><b>${WD[i]}</b><span>${fmtShort(d)}</span></div>
  ${off?`<div class="evtag">${esc(off)}</div>`:''}${ev.map(e=>`<div class="evtag">${e.time?t12(e.time)+' ':''}${esc(e.t)}</div>`).join('')}
  ${off?'':bl.filter(b=>!['Pack Up','Home'].includes(b.t)).map(b=>{const brk=NOBODY.includes(b.t),lab=labelOf(b);
   return`<div class="wb${brk?' brk':''}" style="--c:${col(b.t)}" ${brk?'':`data-a="edit" data-d="${d}" data-id="${b.id}"`}><div class="t">${esc(b.t)}<span>${t12(b.s)}</span></div>${lab?`<div class="l">${esc(lab)}</div>`:''}${brk?'':partsOf(b).map(x=>x.p&&x.p.summary?`<div class="s">${x.l?`<b>${x.l}:</b> `:''}${esc(partTxt(x,x.l?85:120))}</div>`:'').join('')}${b.note?`<div class="nt">${esc(b.note)}</div>`:''}</div>`}).join('')}
  <button class="btn sm ghost noprint" data-a="add" data-d="${d}">＋ lesson</button></div>`}).join('')}</div>`}

/* ---------- MONTH ---------- */
function monthView(y,m){
 const first=new Date(y,m,1),start=mondayOf(iso(first)),n=Math.ceil(((dow(iso(first)))+new Date(y,m+1,0).getDate())/7)*7;
 const main=['devotion','math','spelling','writing','reading','topic','homework'];
 let cells='';for(let i=0;i<n;i++){const d=addDays(start,i),inM=P(d).getMonth()===m,we=isWeekend(d),off=S.off[d];
  const bl=we?[]:sortBlocks(blocksFor(d).slice()).filter(b=>main.includes(keyOf(b.t))&&!b.t.includes('Silent')),ev=eventsOn(d);
  cells+=`<div class="mc${inM?'':' out'}${we?' we':''}${off?' off':''}${d===todayIso?' today':''}" ${we?'':`data-a="goday" data-d="${d}"`}><div class="d"><b>${P(d).getDate()}</b></div>
  ${off?`<div class="mev">${esc(off)}</div>`:''}${ev.slice(0,2).map(e=>`<div class="mev">${esc(e.t)}</div>`).join('')}
  ${off||we?'':bl.map(b=>`<div class="ml" style="--c:${col(b.t)}" title="${esc(b.t+': '+labelOf(b))}"><b>${esc(b.t.replace('Roll & ','').replace('Topic 1','Topic').replace('Topic 2','Topic 2').replace('Math','Maths'))}</b> ${esc(shortLab(b))}</div>`).join('')}</div>`}
 return`<div class="bar"><h2>${MONTHS[m]} ${y}</h2><button class="btn sm" data-a="mshift" data-v="-1">‹</button><button class="btn sm" data-a="mnow">Today</button><button class="btn sm" data-a="mshift" data-v="1">›</button><span class="grow"></span><button class="btn sm pri noprint" data-a="print">Print</button></div>
 <div class="mgrid">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>`<div class="mh">${x}</div>`).join('')}${cells}</div>
 <div class="tabs-r noprint">${MONTHS.map((x,i)=>`<button class="${i===m?'on':''}" data-a="mjump" data-v="${i}" style="--c:hsl(${i*30},70%,88%)">${x.slice(0,3)}</button>`).join('')}</div>`}
const shortLab=b=>{const l=labelOf(b).replace(/^(Week \d+|Day \d+)[:\s—-]*/i,'');return l.replace(/^[A-Za-z]+day:\s*/,'').slice(0,38)};

/* ---------- TERM PLAN ---------- */
function termView(){
 const t=curTerm(),end=termEnd(t),opts=terms().map(x=>`<option value="${x.id}"${x.id===t.id?' selected':''}>${esc(x.name)}</option>`).join('');
 let planned=0,total=0;
 let rows='';for(let w=0;w<t.weeks;w++){const m=addDays(t.start,7*w),curWk=mondayOf(todayIso)===m;
  rows+=`<tr><td class="wh"><b>Week ${w+1}</b><span class="small">${fmtShort(m)}</span><textarea data-bind="weeknote" data-d="${m}" placeholder="Focus…">${esc(S.weekNotes[m]||'')}</textarea></td>`+
  WD.map((_,i)=>{const d=addDays(m,i),off=S.off[d],bl=sortBlocks(blocksFor(d).slice()).filter(b=>!NOBODY.includes(b.t)&&!b.t.includes('Silent'));
   bl.forEach(b=>{total++;if(labelOf(b))planned++});
   return`<td class="${off?'off':''}${d===todayIso?' cur':''}" data-a="goday" data-d="${d}"><div class="small"><b>${P(d).getDate()}</b> ${off?esc(off):''}</div>${off?'':bl.map(b=>`<div class="tl" style="--c:${col(b.t)}" title="${esc(b.t+': '+labelOf(b))}"><b>${esc(b.t.replace('Roll & ','').replace('Topic 1','T1').replace('Topic 2','T2').replace('Math','Maths'))}</b> ${esc(shortLab(b))}</td>`.replace('</td>','</div>')).join('')}${eventsOn(d).map(e=>`<div class="mev">${esc(e.t)}</div>`).join('')}</td>`}).join('')+'</tr>'}
 const pct=total?Math.round(planned/total*100):0;
 return`<div class="bar"><h2>Term Plan</h2><select data-ch="termsel">${opts}</select><span class="grow"></span><span class="row noprint"><button class="btn sm" data-a="termset">Term dates</button><button class="btn sm pri" data-a="build">⚙ Build this term from my lesson data</button><button class="btn sm" data-a="print">Print</button></span></div>
 <div class="card" style="margin-bottom:12px;padding:12px 16px"><div class="row sp"><span><b>${esc(t.name)}</b> · ${fmtShort(t.start)} – ${fmtShort(end)} · ${t.weeks} weeks</span><span class="small">${planned} of ${total} lessons have a plan (${pct}%)</span></div><div class="progress"><i style="width:${pct}%"></i></div></div>
 <table class="tt"><thead><tr><th style="width:118px"></th>${WD.map(d=>`<th>${d}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`}

/* ---------- SUBJECT ---------- */
function subjectView(k){
 const t=curTerm(),L=[];
 for(let w=0;w<t.weeks;w++)for(let i=0;i<5;i++){const d=addDays(t.start,7*w+i);if(S.off[d])continue;
  sortBlocks(blocksFor(d).slice()).forEach(b=>{if(keyOf(b.t)!==k&&!(k==='spelling'&&keyOf(b.t)==='spelling'))return;if(!labelOf(b)&&!b.note&&!b.verse&&!b.wonder)return;L.push({d,b})})}
 const name=(SUBJECTS.find(s=>s[0]===k)||[])[1];
 return`<div class="bar"><h2><span style="background:var(--hl-${k});padding:0 6px;border-radius:6px">${name}</span></h2><select data-ch="termsel">${terms().map(x=>`<option value="${x.id}"${x.id===t.id?' selected':''}>${esc(x.name)}</option>`).join('')}</select><span class="small">${L.length} planned lessons in ${esc(t.name)}</span></div>
 <div class="card">${L.length?L.map(({d,b})=>`<div class="srow"><div class="dd">${WDS[dow(d)]} ${fmtShort(d)}<small>Week ${weekNo(t,d)}</small></div><div class="tx"><b>${esc(labelOf(b)||b.t)}</b>${partsOf(b).map(x=>`<div>${x.l?`<span class="pl-part">${x.l}</span> `:''}${esc(partTxt(x,170))}</div>`).join('')}${b.note?`<div><i>${esc(b.note)}</i></div>`:''}<button class="btn sm ghost noprint" data-a="edit" data-d="${d}" data-id="${b.id}">✎ Edit</button></div></div>`).join(''):`<p class="empty">No ${name} lessons planned in this term yet. Use <b>Term Plan → Build this term</b> to fill them in.</p>`}</div>`}



const FULLFILES={math:'math',writing:'writing',reading:'reading',devotion:'devotion',spelling:'spelling'};
const fullFile=(sk,sel)=>sk==='topic'?({'2027 Topics':'topics2027','Te Reo Māori':'tereo','PE':'pe'}[sel&&sel[0]]||null):FULLFILES[sk];
const LPTABS=()=>{const L=SUBJECTS.slice(),h=L.pop();L.push(['reo','Te reo Māori'],['pe','PE'],h);return L};
const lpKey=(sk,sel)=>{if(sk==='topic'){const a=(sel||[])[0]||'';return a==='PE'?'pe':/Reo/.test(a)?'reo':'topic'}return baseSk(sk)};
const _fullLoaded={};
function loadFull(name,cb){if(!name||(window.FULL&&_fullLoaded[name]===2)){cb&&cb();return}
 if(_fullLoaded[name]===1){const t=setInterval(()=>{if(_fullLoaded[name]===2){clearInterval(t);cb&&cb()}},120);return}
 _fullLoaded[name]=1;const s=document.createElement('script');s.src='data/full/full-'+name+'.js';s.onload=()=>{_fullLoaded[name]=2;cb&&cb()};s.onerror=()=>{_fullLoaded[name]=2;cb&&cb()};document.head.appendChild(s)}
function openFull(b,part){const p=part==='vocab'||part==='warmup'?(b.parts||{})[part]:b.plan;if(!p)return;const sk=p.sk,s=SRC[sk];if(!s)return;const sel=p.sel||[];const days=resolve(s,sel.slice(0,-1)).lists;
 const L=(resolve(s,sel).lists[s.lv.length-1])||[];const di=Math.max(0,L.findIndex(o=>String(s.lv[s.lv.length-1].val(o))===String(sel[sel.length-1])));
 V.lp={sk,sel:sel.slice(0,-1),day:di};setView('lessons')}
function fullHTML(key){let h=(window.FULL||{})[key];if(h&&h[0]==='=')h=window.FULL[h.slice(1)];if(!h)return null;return h[0]==='<'?h:mdHTML(h)}
function mdHTML(src){const inl=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*(?!\s)([^*]+?)\*/g,'$1<i>$2</i>').replace(/`([^`]+)`/g,'<code>$1</code>');
 const L=String(src).split('\n');let o='',i=0;
 while(i<L.length){let l=L[i];
  if(/^\s*\|/.test(l)){const T=[];while(i<L.length&&/^\s*\|/.test(L[i])){T.push(L[i]);i++}const rows=T.filter(r=>!/^\s*\|[\s:|-]+\|?\s*$/.test(r)).map(r=>r.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim()));
   const head=T.length>1&&/^\s*\|[\s:|-]+\|?\s*$/.test(T[1]);const isKV=rows.length&&rows[0].length===2&&!rows[0][0]&&!rows[0][1]||(rows[0]&&rows[0].length===2&&head&&!rows[0][1]);
   if(isKV||rows.every(r=>r.length===2)){o+='<table class="lt-tbl"><tbody>'+rows.filter(r=>r[0]||r[1]).map(r=>`<tr class="lt-row"><th class="lt-th">${inl(r[0])}</th><td class="lt-td">${inl(r[1])}</td></tr>`).join('')+'</tbody></table>'}
   else o+='<table class="lt-tbl lt-seq"><thead><tr>'+rows[0].map(c=>`<th>${inl(c)}</th>`).join('')+'</tr></thead><tbody>'+rows.slice(1).map(r=>'<tr>'+r.map(c=>`<td>${inl(c)}</td>`).join('')+'</tr>').join('')+'</tbody></table>';continue}
  let m=l.match(/^(#{1,6})\s+(.*)$/);if(m){o+=m[1].length<=3?`<div class="lt-md-h1">${inl(m[2])}</div>`:`<div class="lt-section-head lt-bg-navy">${inl(m[2])}</div>`;i++;continue}
  if(/^>\s?/.test(l)){const Q=[];while(i<L.length&&/^>\s?/.test(L[i])){Q.push(L[i].replace(/^>\s?/,''));i++}o+=`<div class="lt-quote">${Q.map(inl).join('<br>')}</div>`;continue}
  if(/^\s*[-*]\s+/.test(l)){const U=[];while(i<L.length&&/^\s*[-*]\s+/.test(L[i])){U.push(L[i].replace(/^\s*[-*]\s+/,''));i++}o+='<ul class="lt-list">'+U.map(x=>`<li>${inl(x)}</li>`).join('')+'</ul>';continue}
  if(/^\s*\d+[.)]\s+/.test(l)){const U=[];while(i<L.length&&/^\s*\d+[.)]\s+/.test(L[i])){U.push(L[i].replace(/^\s*\d+[.)]\s+/,''));i++}o+='<ol class="lt-list">'+U.map(x=>`<li>${inl(x)}</li>`).join('')+'</ol>';continue}
  if(/^---+$/.test(l.trim())){o+='<hr>';i++;continue}
  if(l.trim()){o+=`<p>${inl(l)}</p>`}i++}
 return o}

/* ---------- LESSON PLANS (in-app browser, same look as the planner) ---------- */
function lpStep(d){if(V.lp.sk==='homework'){const n=(V.lp.hw==='wonder'?wonders():verses()).length;V.lp.day=Math.max(0,Math.min(n-1,(V.lp.day||0)+d));render();return}const s=SRC[V.lp.sk],r=resolve(s,V.lp.sel),L=r.lists[s.lv.length-1]||[];V.lp.day=Math.max(0,Math.min(L.length-1,(V.lp.day||0)+d));render()}


function wonderDoc(w,total){const g=(l,v)=>`<tr class="lt-row"><th class="lt-th">${l}</th><td class="lt-td">${v}</td></tr>`,sec=(h,b)=>`<div class="lt-group"><div class="lt-section-head">${h}</div>${b}</div>`,ul=L=>`<ul class="lt-list">${L.map(x=>`<li>${x}</li>`).join('')}</ul>`;
 const facts=(w.facts||[]).map(f=>esc(f));
 return`<div class="lt-doc"><div class="lp-brief"><span class="pl-lab">Weekly planner summary</span> We are learning to use a clue to make a prediction, find out more, then check it against facts. Clue: ${esc(w.question)}</div>
 ${sec('Overview',`<table class="lt-tbl"><tbody>${g('Subject','Homework — Weekly Wonder')}${g('Wonder',`${w.number} of ${total}`)}${g('Format','The clue goes home first (no answer). The answer and facts are revealed in class.')}${g('Time','About 10 minutes at home · 5–10 minutes in class for the reveal')}${g('NZC link','Science — Investigating in science (asking questions, gathering and checking information) · English — Listening, reading and speaking: finding and sharing information')}${g('Key competencies','Thinking · Using language, symbols and texts · Relating to others')}</tbody></table>`)}
 ${sec('Learning intention &amp; success criteria',`<table class="lt-tbl"><tbody>${g('Learning intention','We are learning to use a clue to make a prediction, find out more, and check our thinking against facts.')}${g('Success criteria',ul(['I can read the clue and make a prediction.','I can find out one thing about my prediction (at home, from a book or from a person).','I can listen to the facts and say which one surprised me and why.']))}</tbody></table>`)}
 ${sec('The wonder',`<table class="lt-tbl"><tbody>${g('Clue (give to students)',esc(w.question))}${g('Answer (teacher — reveal in class)','<b>'+esc(w.answer)+'</b>')}</tbody></table><div class="lt-para"><p><b>Three facts to share after the reveal</b></p></div>${ul(facts)}`)}
 ${sec('Lesson sequence',`<table class="lt-tbl lt-seq"><thead><tr><th>When</th><th>Phase</th><th>What happens</th></tr></thead><tbody>
 <tr><td class="lt-t">Set</td><td>Clue goes home</td><td>${ul(['Read the clue aloud. Do not show or say the answer.','Children copy the clue into their homework book and write a prediction: <i>I think it is… because…</i>','Send the clue home as homework.'])}</td></tr>
 <tr><td class="lt-t">At home · 10 min</td><td>Investigate</td><td>${ul(['Talk to a family member, use a book or search safely with an adult.','Write down one thing they found out, even if it is not the answer.'])}</td></tr>
 <tr><td class="lt-t">In class · 5–10 min</td><td>Reveal and share</td><td>${ul(['Take a few predictions and reasons first (hands up for each answer, no right or wrong yet).','Reveal the answer on the Weekly Wonder app.','Read the three facts together. Partner talk: <i>Which fact surprised you most, and why?</i>','Two or three children share. Add any good questions to the class wonder wall.'])}</td></tr></tbody></table>`)}
 ${sec('Questions to ask',ul(['What made you choose that prediction?','Which words in the clue helped you most?','What would you still like to find out?','Where could we check that this fact is true?']))}
 ${sec('Differentiation',`<table class="lt-tbl"><tbody>${g('Support','Read the clue with a partner or an adult, and give a sentence starter for the prediction. Accept a drawing or a word as a first prediction.')}${g('Extension','Find a fourth fact from a trusted source and say where it came from, or write two clue sentences for a new wonder.')}${g('ESOL / learning support','Discuss the clue at home in the home language first, then say the prediction in English. Use pictures with the answer and facts.')}</tbody></table>`)}
 ${sec('Assessment for learning',`<table class="lt-tbl"><tbody>${g('Look and listen for','Predictions that use the clue, reasons that are given, and children linking a fact back to their prediction.')}${g('Evidence','Homework book (prediction and finding), class discussion')}${g('Next steps','Children who only guess are shown how to underline key words in the clue before predicting next week.')}</tbody></table>`)}
 ${sec('Reflection &amp; next steps',`<table class="lt-tbl"><tbody>${g('Student reflection','What was the best thing I found out this week?')}${g('Teacher reflection','<div class="lt-blank"></div>')}</tbody></table>`)}</div>`}
function homeworkLessons(){const vs=verses().map(v=>verseObj(v)),ws=wonders().map(w=>wonderObj(w)),all=[...(V.lp.hw==='wonder'?ws.map(w=>({t:'Weekly Wonder',l:`Wonder ${w.number}: ${w.answer}`,w})):vs.map(v=>({t:'Memory verse',l:`Verse ${v.number}: ${v.reference}`,v})))];
 const di=Math.min(V.lp.day||0,Math.max(0,all.length-1)),cur=all[di],hl='var(--c-homework)';
 const body=cur?`<div class="lp-card" style="background:${hl}"><div class="lp-top"><span class="lp-tag">Homework</span><span class="lp-path">${cur.t}</span></div><h2 class="lp-h">${esc(cur.l)}</h2>${cur.v?`<div class="pl"><div class="pl-sec"><span class="pl-lab">Reference</span> ${esc(cur.v.reference)}</div><div class="pl-sec"><span class="pl-lab">Verse</span> ${esc(cur.v.text)}</div></div>`:wonderDoc(cur.w,ws.length)}<div class="row noprint" style="margin-top:12px"><button class="btn sm" data-a="lpprev">‹ Previous</button><button class="btn sm" data-a="lpnext">Next ›</button><button class="btn sm" onclick="window.print()">Print</button></div></div>`:'<p class="empty">No homework items.</p>';
 return`<div class="bar"><h2>Lesson Plans</h2><span class="small">Browse every lesson plan, formatted like your planner</span></div><div class="lp-tabs">${LPTABS().map(([k,l])=>`<button class="chip${k==='homework'?' on':''}" data-a="lpsk" data-v="${k}">${l}</button>`).join('')}</div>
 <div class="lp-grid"><section class="card lp-side"><label class="fl">Homework type</label><select data-ch="hwtype" style="width:100%"><option value="verse"${V.lp.hw!=='wonder'?' selected':''}>Memory verses</option><option value="wonder"${V.lp.hw==='wonder'?' selected':''}>Weekly Wonder</option></select><div class="lp-list">${all.map((o,i)=>`<button class="lp-row${i===di?' on':''}" data-a="lpday" data-v="${i}" style="--c:${hl}">${esc(o.l)}</button>`).join('')}</div></section><section>${body}</section></div>`}

function planBody(sk,r,n,cur,s){const kv=[...r.items.slice(0,n-1).map((o,i)=>s.lv[i].val(o)),s.lv[n-1].val(cur)],key=baseSk(sk)+'|'+kv.join('|'),ff=fullFile(baseSk(sk),kv);
 if(ff&&!(window.FULL&&_fullLoaded[ff]===2)){loadFull(ff,()=>{if(V.view==='lessons')render()});return'<div class="lt-doc"><p class="empty">Loading the full lesson plan…</p></div>'}
 const h=fullHTML(key);if(h)return`<div class="lt-doc">${h}</div>`;
 return`<div class="lt-doc">${fmtPlan(cur.summary||'')}<p class="lt-small" style="margin-top:10px">This lesson has a summary only — add detail with Edit on the day.</p></div>`}
function lessonsView(){
 if(!V.lp)V.lp={sk:'spelling',sel:[],day:0};if(V.lp.sk==='homework')return homeworkLessons();const sk=V.lp.sk,s=SRC[sk],r=resolve(s,V.lp.sel),n=s.lv.length;
 const subs=SUBJECTS;
 const AK=lpKey(sk,r.items.map(o=>o&&o.name));const pick=r.lists.slice(0,n-1).map((L,i)=>sk==='topic'&&i===0&&AK!=='topic'?'':(sk==='topic'&&i===0?(L=L.filter(o=>o.name!=='PE'&&!/Reo/.test(o.name))):0,`<label class="fl">${esc(s.names[i])}</label><select data-ch="lpsel" data-l="${i}" style="width:100%">${L.map(o=>`<option value="${esc(s.lv[i].val(o))}"${o===r.items[i]?' selected':''}>${esc(s.lv[i].txt(o))}</option>`).join('')}</select>`)).join('');
 const days=r.lists[n-1]||[],di=Math.min(V.lp.day||0,Math.max(0,days.length-1)),cur=days[di];
 const lab=o=>s.lbl(o),hl=`var(--c-${baseSk(sk)})`;
 const list=days.map((o,i)=>`<button class="lp-row${i===di?' on':''}" data-a="lpday" data-v="${i}" style="--c:${hl}"><b>${esc(sk==='math'||sk==='topic'&&false?'':'')}</b>${esc(lab(o))}</button>`).join('');
 const body=cur?`<div class="lp-card" style="background:${hl}"><div class="lp-top"><span class="lp-tag">${esc((LPTABS().find(x=>x[0]===AK)||[])[1])}</span><span class="lp-path">${r.items.slice(0,n-1).map(o=>esc(o&&(o.name||o.label)||'')).join(' › ')}</span></div><h2 class="lp-h">${esc(lab(cur))}</h2><div class="lp-brief"><span class="pl-lab">Weekly planner summary</span> ${esc(shortSum(cur.summary||''))}</div>${planBody(sk,r,n,cur,s)}<div class="row noprint" style="margin-top:12px"><button class="btn sm" data-a="lpprev">‹ Previous</button><button class="btn sm" data-a="lpnext">Next ›</button><button class="btn sm" onclick="window.print()">Print</button></div></div>`:'<p class="empty">No lessons here yet.</p>';
 return`<div class="bar"><h2>Lesson Plans</h2><span class="small">Browse every lesson plan, formatted like your planner</span></div>
 <div class="lp-tabs">${LPTABS().map(([k,l])=>`<button class="chip${k===lpKey(sk,V.lp.sel)?' on':''}" data-a="lpsk" data-v="${k}">${l}</button>`).join('')}</div>
 <div class="lp-grid"><section class="card lp-side">${baseSk(sk)==='writing'?`<label class="fl">Writing part</label><select data-ch="wpart" style="width:100%">${[['vocab','Vocabulary'],['warmup','Warm-up'],['writing','Focus (writing process)']].map(([v,l])=>`<option value="${v}"${v===sk?' selected':''}>${l}</option>`).join('')}</select>`:''}${pick}<div class="lp-list">${list}</div></section><section>${body}</section></div>`}

/* ---------- TODOS / NOTES ---------- */
function todosView(){const open=S.todos.filter(x=>!x.done),done=S.todos.filter(x=>x.done);
 const grp=(l,f)=>{const L=open.filter(f);return L.length?`<h2 style="margin-top:12px">${l}</h2>${todoList(L)}`:''};
 const wkEnd=addDays(mondayOf(todayIso),6);
 return`<div class="bar"><h2>To-Dos</h2></div><div class="cols"><div class="stack"><section class="card"><h2>Add</h2>${todoAdd()}
 ${grp('Overdue',x=>x.due&&x.due<todayIso)}${grp('Due today',x=>x.due===todayIso)}${grp('This week',x=>x.due>todayIso&&x.due<=wkEnd)}${grp('Later',x=>x.due>wkEnd)}${grp('No date',x=>!x.due)}
 ${done.length?`<h2 style="margin-top:14px">Done <button class="btn sm ghost" data-a="tclear">Clear done</button></h2>${todoList(done)}`:''}</section></div>
 <div class="stack"><section class="card"><h2>Report comments</h2><div class="row"><button class="btn" data-a="rep" data-v="-1">−</button><span style="font-size:24px;font-weight:700">${S.rep.d} / ${S.rep.n} written</span><button class="btn" data-a="rep" data-v="1">+</button></div>
 <div class="row small" style="margin-top:8px">Class size <input type="number" min="1" max="40" value="${S.rep.n}" data-bind="repn" style="width:64px"></div></section>
 <section class="card"><h2>Coming up</h2>${upcoming()}</section></div></div>`}
function upcoming(){const L=[];for(let i=0;i<30;i++){const d=addDays(todayIso,i);eventsOn(d).forEach(e=>L.push(`<div class="ev"><span class="tmx">${fmtShort(d)}</span><span>${esc(e.t)}</span></div>`));if(S.off[d])L.push(`<div class="ev"><span class="tmx">${fmtShort(d)}</span><span>${esc(S.off[d])}</span></div>`)}
 return L.length?L.join(''):'<div class="empty">Nothing in the next 30 days.</div>'}
function notesView(){const L=S.noteList.slice().sort((a,b)=>b.ts-a.ts),cur=S.noteList.find(n=>n.id===V.curNote);
 return`<div class="bar"><h2>Notes</h2></div><div class="cols"><section class="card"><textarea id="noteTx" style="min-height:300px" placeholder="Meeting notes, reminders, ideas…">${esc(cur?cur.text:'')}</textarea>
 <div class="row" style="margin-top:8px"><button class="btn pri" data-a="nsave">${cur?'Update note':'Save note'}</button><button class="btn" data-a="nnew">New note</button></div></section>
 <section class="card"><h2>Saved notes (${L.length})</h2><div class="notes-l">${L.map(n=>`<div class="nitem${n.id===V.curNote?' cur':''}" data-a="nopen" data-id="${n.id}"><div><b>${esc((n.text.trim().split('\n')[0]||'(empty)').slice(0,60))}</b><small>${new Date(n.ts).toLocaleString('en-NZ',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}</small></div><button class="ibtn" data-a="ndel" data-id="${n.id}">✕</button></div>`).join('')||'<div class="empty">No saved notes yet.</div>'}</div></section></div>`}

/* ---------- SETTINGS (typical day) ---------- */
let TDAY='Monday';
function settingsView(){const L=S.template[TDAY]||[];
 return`<div class="bar"><h2>Timetable & Settings</h2></div><div class="cols"><div class="stack"><section class="card"><h2>My typical day <span class="sm">used as the base for every new day</span></h2>
 <div class="row" style="margin-bottom:10px">${WD.map(d=>`<button class="btn sm${d===TDAY?' on':''}" data-a="tday" data-v="${d}">${d}</button>`).join('')}</div>
 ${L.map((b,i)=>`<div class="tbrow"><input type="time" value="${b.s}" data-bind="tt" data-f="s" data-i="${i}"><input type="time" value="${b.e}" data-bind="tt" data-f="e" data-i="${i}"><select data-bind="tt" data-f="t" data-i="${i}">${TOPICS.map(t=>`<option${t===b.t?' selected':''}>${t}</option>`).join('')}</select><button class="ibtn" data-a="ttdel" data-i="${i}">✕</button></div>`).join('')}
 <div class="row" style="margin-top:8px"><button class="btn sm" data-a="ttadd">＋ Add block</button><button class="btn sm" data-a="ttcopy">Copy ${TDAY} to the other days</button><button class="btn sm ghost" data-a="ttreset">Reset to my usual day</button></div>
 <p class="small">Changes apply to days you haven’t planned yet. To refresh a term you’ve already built, use <b>Term Plan → Build this term</b>.</p></section></div>
 <div class="stack"><section class="card"><h2>About you</h2><label class="fl">Name shown in the greeting</label><input type="text" value="${esc(S.name)}" data-bind="name"></section>
 <section class="card"><h2>Terms</h2>${terms().map(t=>`<div class="ev"><span>${esc(t.name)}</span><span class="small">${fmtShort(t.start)} · ${t.weeks} wks</span><button class="btn sm x" data-a="termset" data-id="${t.id}">Edit</button></div>`).join('')}<button class="btn sm" data-a="termnew" style="margin-top:8px">＋ New term</button></section>
 <section class="card"><h2>Backup</h2><div class="row"><button class="btn sm" data-a="exp">Save backup</button><button class="btn sm" data-a="imp">Load backup</button><button class="btn sm" data-a="imp2">Import from planner2</button></div>
 <p class="small">Everything is saved in this browser only, so save a backup now and then.</p></section></div></div>`}

/* ---------- EVENT CALENDAR (school events, not lessons) ---------- */
const CATS=[['school','School event','#ffe7a8'],['library','Library','#c9f0d3'],['meeting','Meeting','#d8d2fb'],['tod','Teacher only / PLD','#ffd0e6'],['assess','Assessment / exams','#ffdcbd'],['term','Term dates','#c9e3ff'],['personal','Personal / other','#e8e8ee']];
const catOf=k=>CATS.find(c=>c[0]===k)||CATS[6];
const calAll=()=>S.cal||(S.cal=[]);
const calOn=d=>calAll().filter(e=>e.from<=d&&(e.to||e.from)>=d).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
const realTerms=()=>terms().filter(t=>t.id!=='orient-2027');
const termNm=t=>t.name.replace(/\s*\d{4}\s*$/,'');
function termChips(d){const o=[];realTerms().forEach(t=>{if(t.start===d)o.push({id:t.id,t:termNm(t)+' starts'});if(termEnd(t)===d)o.push({id:t.id,t:termNm(t)+' ends'})});return o}
const inHols=d=>{const L=realTerms();for(let i=0;i<L.length-1;i++)if(d>termEnd(L[i])&&d<L[i+1].start)return true;return false};
const EV=()=>V.ev||(V.ev={tab:'month',y:P(homeIso).getFullYear(),m:P(homeIso).getMonth(),f:[]});
const prevWd=d=>dow(d)===0?addDays(d,-3):addDays(d,-1);
const lDate=d=>P(d).toLocaleDateString('en-NZ',{weekday:'short',day:'numeric',month:'short'});
function dayItems(d){const o=[];if(S.off[d])o.push({k:'off',t:S.off[d],d});termChips(d).forEach(c=>o.push({k:'term',t:c.t,id:c.id}));calOn(d).forEach(e=>o.push({k:'cal',e}));return o}
function itemHTML(it){
 if(it.k==='off')return`<div class="cev off" data-a="coff" data-d="${it.d}" title="Day off. Click to edit.">${esc(it.t)}</div>`;
 if(it.k==='term')return`<div class="cev auto" data-a="termset" data-id="${it.id}" title="Set in Timetable & Settings, Terms">${esc(it.t)}</div>`;
 const e=it.e,c=catOf(e.cat);return`<div class="cev" style="background:${c[2]}" data-a="cedit" data-id="${e.id}" title="${esc(c[1]+(e.note?': '+e.note:''))}">${e.time?t12(e.time)+' ':''}${esc(e.t)}</div>`}
function evBar(title){const E=EV(),first=iso(new Date(E.y,E.m,1));
 return`<div class="bar"><h2>${title}</h2>${E.tab==='month'?`<button class="btn sm" data-a="cshift" data-v="-1">‹</button><button class="btn sm" data-a="cnow">Today</button><button class="btn sm" data-a="cshift" data-v="1">›</button>`:''}
 <span class="grow"></span><span class="row noprint">${[['month','Month'],['year','Year at a glance'],['list','List']].map(([k,l])=>`<button class="btn sm${E.tab===k?' on':''}" data-a="cview" data-v="${k}">${l}</button>`).join('')}<button class="btn sm pri" data-a="cnew" data-d="${E.tab==='month'?first:homeIso}">＋ Add event</button><button class="btn sm" data-a="print">Print</button></span></div>`}
const legend=()=>`<div class="legend">${CATS.map(c=>`<span style="background:${c[2]}">${c[1]}</span>`).join('')}<span class="lg-off">No school</span><span class="lg-auto">Term start / end</span><span class="lg-hol">School holidays</span></div>`;
function eventsView(){const E=EV();
 return evBar(E.tab==='month'?`${MONTHS[E.m]} ${E.y}`:E.tab==='year'?'Year at a glance':'All events')+(E.tab==='month'?evMonth(E.y,E.m):E.tab==='year'?evYear():evList())}
function evMonth(y,m){const first=iso(new Date(y,m,1)),start=mondayOf(first),n=Math.ceil((dow(first)+new Date(y,m+1,0).getDate())/7)*7;let cells='';
 for(let i=0;i<n;i++){const d=addDays(start,i),inM=P(d).getMonth()===m,we=isWeekend(d);
  cells+=`<div class="cc${inM?'':' out'}${we?' we':''}${S.off[d]?' off':''}${inHols(d)?' hol':''}${d===todayIso?' today':''}" data-a="cnew" data-d="${d}"><div class="d"><b>${P(d).getDate()}</b></div>${dayItems(d).map(itemHTML).join('')}</div>`}
 return`${legend()}<div class="mgrid">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>`<div class="mh">${x}</div>`).join('')}${cells}</div>
 <p class="small noprint" style="margin-top:8px">Click a day to add an event, or click an event to change it. Blue boxes come from your term dates in Timetable &amp; Settings.</p>
 <div class="tabs-r noprint">${MONTHS.map((x,i)=>`<button class="${i===m?'on':''}" data-a="cmonth" data-m="${i}" style="--c:hsl(${i*30},70%,88%)">${x.slice(0,3)}</button>`).join('')}</div>`}
const rangeTxt=(a,b)=>{const A1=P(a),B1=P(b),mo=x=>MONTHS[x.getMonth()].slice(0,3);return A1.getMonth()===B1.getMonth()?`${A1.getDate()}-${B1.getDate()} ${mo(A1)}`:`${A1.getDate()} ${mo(A1)}-${B1.getDate()} ${mo(B1)}`};
function evYear(){const L=realTerms(),orient=terms().find(t=>t.id==='orient-2027');let out='',yO=0;
 L.forEach((t,ti)=>{const mons=[],pre=ti===0&&orient&&addDays(orient.start,7*orient.weeks)===t.start?orient.weeks:0;
  for(let w=0;w<pre;w++)mons.push(addDays(orient.start,7*w));for(let w=0;w<t.weeks;w++)mons.push(addDays(t.start,7*w));
  let tot=0;const cols=mons.map((m,i)=>{const days=[0,1,2,3,4].map(k=>addDays(m,k)),open=days.filter(d=>!S.off[d]);
   const half=calAll().filter(e=>e.half&&days.includes(e.from)&&!S.off[e.from]).length,n=open.length-half*.5;tot+=n;
   const a=i<pre?(open[0]||days[0]):days[0],b=i<pre?(open[open.length-1]||days[4]):days[4];
   const hol=[...new Set(days.filter(d=>S.off[d]).map(d=>S.off[d]))],ev=calAll().filter(e=>e.from<=days[4]&&(e.to||e.from)>=m);
   return{m,lab:rangeTxt(a,b),hol,mt:ev.filter(e=>e.cat==='meeting'||e.cat==='tod'),ev:ev.filter(e=>e.cat!=='meeting'&&e.cat!=='tod'),n,wk:i+1}});
  yO+=tot;
  const row=(lab,f)=>`<tr><th>${lab}</th>${cols.map(c=>`<td data-a="cmonth" data-d="${c.m}">${f(c)}</td>`).join('')}</tr>`;
  const evs=l=>l.map(e=>`<div class="yev" style="background:${catOf(e.cat)[2]}">${esc(e.t)}</div>`).join('');
  out+=`<section class="card"><h2>${esc(t.name)} <span class="sm">${tot} days open · ${tot*2} half days</span></h2><div class="yscroll"><table class="ytab"><tr><th></th>${cols.map(c=>`<th class="yh">Week ${c.wk}</th>`).join('')}</tr>
  ${row('Date',c=>c.lab)}${row('Holidays',c=>c.hol.map(h=>`<div class="yev yoff">${esc(h)}</div>`).join(''))}${row('Meetings',c=>evs(c.mt))}${row('Events',c=>evs(c.ev))}${row('Days open',c=>`<b>${c.n}</b>`)}${row('Half days',c=>`<b>${c.n*2}</b>`)}</table></div></section>`});
 return`<p class="small">Layout follows your year sheet (Term 1 Week 1 is the 28–29 Jan start). Click any week to jump to that month.</p>${out}
 <section class="card"><h2>Year total <span class="sm">${yO} days open · ${yO*2} half days</span></h2><p class="small">Your sheet says the year needs 376 half days (380 including the 4 half days of teacher only time from the Ministry).</p></section>`}
function evList(){const E=EV(),hide=new Set(E.f),yr=P(realTerms()[0]?realTerms()[0].start:homeIso).getFullYear(),y0=yr+'-01-01',y1=yr+'-12-31',R=[];
 for(let d=y0;d<=y1;d=addDays(d,1)){
  if(S.off[d]&&!isWeekend(d)){const l=R[R.length-1];if(l&&l.k==='off'&&l.t===S.off[d]&&l.to===prevWd(d))l.to=d;else R.push({k:'off',cat:'off',t:S.off[d],from:d,to:d})}
  termChips(d).forEach(c=>R.push({k:'term',cat:'auto',t:c.t,from:d,to:d,id:c.id}))}
 calAll().forEach(e=>R.push({k:'cal',cat:e.cat,t:e.t,from:e.from,to:e.to||e.from,time:e.time,note:e.note,id:e.id,half:e.half}));
 R.sort((a,b)=>a.from<b.from?-1:a.from>b.from?1:(a.time||'').localeCompare(b.time||''));
 let h='',mo=-1;const flt=[...CATS.map(c=>[c[0],c[1],c[2]]),['off','No school','#e9e2ef'],['auto','Term start / end','#d9ecff']];
 R.filter(r=>!hide.has(r.cat)).forEach(r=>{const m=P(r.from).getMonth();if(m!==mo){mo=m;h+=`<div class="lmh">${MONTHS[m]}</div>`}
  const col=r.cat==='off'?'#e9e2ef':r.cat==='auto'?'#d9ecff':catOf(r.cat)[2],dt=r.to!==r.from?lDate(r.from)+' – '+lDate(r.to):lDate(r.from);
  const act=r.k==='off'?`data-a="coff" data-d="${r.from}" data-to="${r.to}"`:r.k==='term'?`data-a="termset" data-id="${r.id}"`:`data-a="cedit" data-id="${r.id}"`;
  h+=`<div class="lrow" ${act}><span class="ldate">${dt}</span><span class="ldot" style="background:${col}"></span><span class="ltxt"><b>${r.time?t12(r.time)+' · ':''}${esc(r.t)}${r.half?' (half day)':''}</b>${r.note?`<small>${esc(r.note)}</small>`:''}</span></div>`});
 return`<div class="legend noprint">${flt.map(([k,l,c])=>`<button class="lgb${hide.has(k)?' offf':''}" style="background:${c}" data-a="cfilt" data-v="${k}">${hide.has(k)?'✕ ':'✓ '}${l}</button>`).join('')}</div><section class="card">${h||'<div class="empty">Nothing to show.</div>'}</section>`}
function calModal(id,d){const e=id?calAll().find(x=>x.id===id):null;M={cal:e?e.id:null};
 modal(`<h3>${e?'Edit event':'Add event'}</h3><label class="fl">What’s happening?</label><input type="text" id="cT" value="${esc(e?e.t:'')}" style="width:100%" placeholder="e.g. Athletics day, Library visit, Staff meeting">
 <div class="grid2"><div><label class="fl">Type</label><select id="cC" style="width:100%">${CATS.map(c=>`<option value="${c[0]}"${e&&e.cat===c[0]?' selected':''}>${c[1]}</option>`).join('')}<option value="off">No school (day off)</option></select></div><div><label class="fl">Time (optional)</label><input type="time" id="cTm" value="${e&&e.time||''}" style="width:100%"></div></div>
 <div class="grid2"><div><label class="fl">Date</label><input type="date" id="cF" value="${e?e.from:d}" style="width:100%"></div><div><label class="fl">Last day (only if it runs over several days)</label><input type="date" id="cE" value="${e&&e.to&&e.to!==e.from?e.to:''}" style="width:100%"></div></div>
 <label class="fl">Notes</label><textarea id="cN" rows="3" style="width:100%">${esc(e&&e.note||'')}</textarea>
 <label class="row small" style="margin-top:8px;gap:6px"><input type="checkbox" id="cH"${e&&e.half?' checked':''}> Counts as a half day (takes ½ off the days open)</label>
 <div class="row sp" style="margin-top:12px"><span>${e?`<button class="btn" data-a="cdel">Delete</button>`:''}</span><span class="row"><button class="btn" data-a="mclose">Cancel</button><button class="btn pri" data-a="csave">Save</button></span></div>`);setTimeout(()=>{const x=$('#cT');if(x)x.focus()},30)}
function offModal(d,to){to=to||d;M={off:d,to};
 modal(`<h3>Day off: ${d===to?lDate(d):lDate(d)+' – '+lDate(to)}</h3><label class="fl">Why is there no school?</label><input type="text" id="oT" value="${esc(S.off[d]||'')}" style="width:100%">
 <p class="small">Lessons are skipped on these days when you build a term, and they don’t count as days open.</p>
 <div class="row sp" style="margin-top:12px"><span><button class="btn" data-a="odel">Make it a school day</button></span><span class="row"><button class="btn" data-a="mclose">Cancel</button><button class="btn pri" data-a="osave">Save</button></span></div>`)}
const offDays=(a,b)=>{const o=[];for(let d=a;d<=b;d=addDays(d,1))if(!isWeekend(d)&&S.off[d])o.push(d);return o};

/* the 2027 year sheet: terms, days off and events (added once, then yours to change) */
function cal27(s){if(s.cal27)return;s.cal27=1;s.cal=s.cal||[];
 const T=[['t2-2027','Term 2 2027','2027-04-26',''],['t3-2027','Term 3 2027','2027-07-19',''],['t4-2027','Term 4 2027','2027-10-11','2027-12-15']];
 T.forEach(([id,name,start,end])=>{if(!s.terms.some(t=>t.start===start||t.id===id)){const t={id,name,start,weeks:10,src:null};if(end)t.end=end;s.terms.push(t)}});
 const O={'2027-01-25':'PLD, teacher only day','2027-01-26':'PLD, teacher only day','2027-02-08':'Waitangi Day (observed)','2027-03-26':'Good Friday','2027-03-29':'Easter Monday','2027-03-30':'Easter Tuesday','2027-04-26':'ANZAC Day (observed)','2027-06-07':'King’s Birthday','2027-06-25':'Matariki','2027-08-27':'Teacher only day (day to confirm)','2027-10-25':'Labour Day','2027-11-11':'Teacher only day (day to confirm)','2027-11-12':'Canterbury Show Day','2027-12-16':'School year finished','2027-12-17':'School year finished'};
 Object.keys(O).forEach(d=>{if(!s.off[d]||s.off[d]==='Before the school year starts')s.off[d]=O[d]});
 const C=(t,from,to,time,cat,note,half)=>s.cal.push({id:'c27-'+s.cal.length,t,from,to:to||'',time:time||'',cat,note:note||'',half:!!half});
 C('Jolene meets with head students and new council','2027-01-27','','','meeting','Could be organised at the end of 2026.');
 C('School starts: Mihi Whakatau and Family Picnic','2027-01-28','','','school','Years 11–13 begin as well. Periods 1, 2 and 3 in homeroom, 12:45pm mihi whakatau, 1:15pm lunch, games etc. in the afternoon. Family Picnic activities: Jolene with Student Council and Head Students.');
 C('Normal timetables begin','2027-01-29','','','school');
 ['2027-02-08','2027-03-01','2027-03-22','2027-05-03','2027-05-24','2027-06-14','2027-07-26','2027-08-16','2027-09-06'].forEach(m=>C('Library visit (day to confirm)',m,addDays(m,4),'','library','Library week from your year sheet. Change to the actual day.'));
 C('Half teacher only day (day and time to confirm)','2027-06-18','','','tod','Shown as ½ TOD on your sheet. Placed on the Friday for now.',true);
 C('NCEA exams (Years 11–13)','2027-11-09','2027-12-03','','assess','9 Nov to 3 Dec.');
 C('Graduation Dinner (date to confirm)','2027-12-03','','','school','Years 12–13, incorporating awards, leavers etc.');
 C('Primary Prize Giving','2027-12-14','','13:30','school','1:30 to 2:30pm.');
 C('Secondary Prize Giving (Years 7–11)','2027-12-14','','19:00','school','7pm.');
 C('Last day of the year: school finishes at 12pm','2027-12-15','','12:00','term','',true)}

/* ---------- STUDY MAP (what is taught in each term) ---------- */
const MAPS=[['math','Maths','#d8d2fb'],['reading','Reading','#ffd0d0'],['writing','Writing','#c9f0d3'],['spelling','Spelling','#ffd0e6'],['devotion','Devotion','#fff0a8'],['topic','Topic','#e0d3ff'],['reo','Te reo Māori','#cdeedd'],['pe','PE','#d7ecff'],['hw','Homework','#ffdcbd']];
const mclean=s=>String(s||'').replace(/^(Week|Story)\s*\d+\s*:\s*/i,'').replace(/^\w+day:\s*/,'').replace(/\s+/g,' ').trim();
function srcOf(t){const d=defaultSrc(t);return t.src&&srcValid(t.src)?{...d,...t.src}:d}
function wkName(sk,sel,start,w){const s=SRC[sk];try{let list=s.data()[s.lv[0].k]||[],it=null;for(let i=0;i<sel.length;i++){it=list.find(x=>String(s.lv[i].val(x))===String(sel[i]));if(!it)return'';list=s.lv[i+1]?(it[s.lv[i+1].k]||[]):[]}const wk=list[start-1+w];return wk?String(wk.name||''):''}catch(e){return''}}
function wkObj(sk,sel,start,w){const s=SRC[sk];try{let list=s.data()[s.lv[0].k]||[],it=null;for(let i=0;i<sel.length;i++){it=list.find(x=>String(s.lv[i].val(x))===String(sel[i]));if(!it)return null;list=s.lv[i+1]?(it[s.lv[i+1].k]||[]):[]}return list[start-1+w]||null}catch(e){return null}}
const spellTheme=wk=>wk?(wk.days||[]).slice(0,3).map(d=>String(d.title||'').replace(/\s*(spelling pattern )?chart \+ Our Words$/i,'').trim()).filter(Boolean).join(' · '):'';
function mathSeq(c){const T=MATH_LESSON_DATA.topics,ti=Math.max(0,T.findIndex(x=>x.name===c.math.sel[0])),ci=c.math.start-1,o=[];for(let a=ti;a<T.length;a++)for(let b=(a===ti?ci:0);b<T[a].chapters.length;b++)if(!T[a].chapters[b].optional)o.push([T[a].name,T[a].chapters[b]]);return o}
function seqFlat(areaName,unitName){const A=TOPIC_LESSON_DATA.areas.find(x=>x.name===areaName);if(!A)return[];const u0=Math.max(0,A.units.findIndex(x=>x.name===unitName)),o=[];for(let a=u0;a<A.units.length;a++)A.units[a].weeks.forEach(wk=>(wk.days||[]).forEach(dy=>o.push([A.units[a],wk,dy])));return o}
function sess(p){let math=0,reo=0,pe=0;for(let w=0;w<p.weeks;w++)for(let i=0;i<5;i++){const d=addDays(p.start,7*w+i);if(S.off[d])continue;math++;if(i===0||i===2)reo++;if(i===1||i===4)pe++}return{math,reo,pe}}
const mathFlat=()=>{const o=[];MATH_LESSON_DATA.topics.forEach((t,a)=>t.chapters.forEach((ch,b)=>{if(!ch.optional)o.push([a,b])}));return o};
function mathPos(c){const T=MATH_LESSON_DATA.topics,ti=Math.max(0,T.findIndex(x=>x.name===c.math.sel[0])),ci=c.math.start-1,k=mathFlat().findIndex(([a,b])=>a===ti&&b>=ci);return k<0?mathFlat().length:k}
function mathAt(pos){const F=mathFlat(),e=F[Math.min(pos,F.length-1)];return{sel:[MATH_LESSON_DATA.topics[e[0]].name,''],start:e[1]+1}}
function projectTerm(t){const c=srcOf(t),seq=mathSeq(c),vs=verses(),ws=wonders(),W=[];let mi=0,ri=0,pi=0;
 const reoF=seqFlat(c.topic2.sel[0],c.topic2.sel[1]),peF=seqFlat('PE',c.pe.sel[0]);
 for(let w=0;w<t.weeks;w++){const mon=addDays(t.start,7*w),days=[0,1,2,3,4].map(i=>addDays(mon,i)),row={mon,off:[...new Set(days.filter(d=>S.off[d]).map(d=>S.off[d]))],ev:calAll().filter(e=>e.from<=days[4]&&(e.to||e.from)>=mon),math:[],reo:[],pe:[]};
  days.forEach((d,i)=>{if(S.off[d])return;const m=seq[mi++];if(m)row.math.push(m);if(i===0||i===2){const r=reoF[c.topic2.start-1+ri++];if(r)row.reo.push(r)}if(i===1||i===4){const p=peF[c.pe.start-1+pi++];if(p)row.pe.push(p)}});
  row.reading=mclean(wkName('reading',c.reading.sel,c.reading.start,w));row.focus=mclean(wkName('writing',c.writing.sel,c.writing.start,w));row.vocab=mclean(wkName('vocab',c.vocab.sel,c.vocab.start,w));
  row.spelling=spellTheme(wkObj('spelling',c.spelling.sel,c.spelling.start,w));row.devotion=mclean(wkName('devotion',c.devotion.sel,c.devotion.start,w));row.topic=mclean(wkName('topic',c.topic1.sel,c.topic1.start,w));
  const v=vs.length?vs[(c.verse.start-1+w)%vs.length]:null,wd=ws.length?ws[(c.wonder.start-1+w)%ws.length]:null;row.verse=v?v.reference:'';row.wonder=wd?wd.answer:'';W.push(row)}
 return{c,W}}
const uniq=a=>[...new Set(a.filter(Boolean))];
const unitShort=s=>mclean(s).replace(/^Te Reo Māori 2027 — /,'').replace(/^Term \d:\s*/,'').replace(/^Term \d — (Morninglight 2027: )?/,'').replace(/^Term \d — (Writing Process: |Writing Keys|Vocabulary Focus: )/,'$1');
function mapView(){const M2=V.map||(V.map={tab:'year'}),L=realTerms(),tab=M2.tab;
 const bar=`<div class="bar"><h2>Study Map</h2><span class="grow"></span><span class="row noprint"><button class="btn sm${tab==='year'?' on':''}" data-a="mapv" data-v="year">Whole year</button>${L.map(t=>`<button class="btn sm${tab===t.id?' on':''}" data-a="mapv" data-v="${t.id}">${esc(termNm(t))}</button>`).join('')}<button class="btn sm" data-a="print">Print</button></span></div>`;
 if(tab!=='year'){const t=L.find(x=>x.id===tab);if(t)return bar+mapTerm(t)}
 const P2=L.map(t=>({t,p:projectTerm(t)}));
 const cell=(k,{t,p})=>{const c=p.c,W=p.W;let h='';
  if(k==='math'){const m={};W.forEach(r=>r.math.forEach(x=>m[x[0]]=(m[x[0]]||0)+1));h=Object.keys(m).map(n=>`<div class="mi"><b>${esc(mclean(n))}</b> <span>${m[n]} ${m[n]===1?'lesson':'lessons'}</span></div>`).join('')}
  else if(k==='reading')h=`<div class="mi"><b>${esc(mclean(c.reading.sel[0]).replace(/ — Book Study.*|\s*\(Roald Dahl\)/,''))}</b></div>`;
  else if(k==='writing')h=`<div class="mi"><b>Focus:</b> ${esc(unitShort(c.writing.sel[0]))}</div><div class="mi"><b>Vocab:</b> ${esc(unitShort(c.vocab.sel[0]))}</div>`;
  else if(k==='spelling')h=`<div class="mi"><b>${esc(mclean(c.spelling.sel[0]))}</b></div><div class="mi"><span>${esc(W.map(r=>r.spelling).filter(Boolean).slice(0,2).join(' · '))}…</span></div>`;
  else if(k==='devotion')h=`<div class="mi"><b>${esc(unitShort(c.devotion.sel[0]))}</b></div>`;
  else if(k==='topic')h=`<div class="mi"><b>${esc(mclean(c.topic1.sel[1]))}</b></div>`;
  else if(k==='reo')h=uniq(W.flatMap(r=>r.reo.map(x=>unitShort(x[0].name)))).map(n=>`<div class="mi"><b>${esc(n)}</b></div>`).join('');
  else if(k==='pe')h=uniq(W.flatMap(r=>r.pe.map(x=>x[0].name))).map(n=>`<div class="mi"><b>${esc(n)}</b></div>`).join('');
  else if(k==='hw')h='<div class="mi"><b>Memory Verse</b></div><div class="mi"><b>Weekly Wonder</b></div><div class="mi"><b>Spelling</b></div><div class="mi"><b>Mad Math Minute or Basic Facts</b></div>';
  return h||'<span class="muted">Not planned yet</span>'};
 const evCell=({t})=>{const L2=[];calAll().filter(e=>e.from>=t.start&&e.from<=termEnd(t)&&e.cat!=='library').forEach(e=>L2.push(`${fmtShort(e.from)}: ${e.t}`));
  const off=[];for(let d=t.start;d<=termEnd(t);d=addDays(d,1))if(S.off[d]&&!isWeekend(d))off.push(`${fmtShort(d)}: ${S.off[d]}`);
  return(off.length?`<div class="mi"><b>No school</b> ${off.map(esc).join(' · ')}</div>`:'')+(L2.length?`<div class="mi"><b>Events</b> ${L2.map(esc).join(' · ')}</div>`:'')};
 return bar+`<p class="small noprint">Everything taught in each term, taken from each term’s Build settings (Term Plan → Build this term). Click a term name for the week-by-week map.</p>
 <div class="yscroll"><table class="mtab"><tr><th></th>${P2.map(({t})=>`<th class="mth" data-a="mapv" data-v="${t.id}"><b>${esc(termNm(t))}</b><span>${fmtShort(t.start)} to ${fmtShort(termEnd(t))} · ${schoolDaysBetween(t.start,termEnd(t))} school days</span></th>`).join('')}</tr>
 ${MAPS.map(([k,l,c])=>`<tr><th style="background:${c}">${l}</th>${P2.map(x=>`<td>${cell(k,x)}</td>`).join('')}</tr>`).join('')}
 <tr><th>Days off and events</th>${P2.map(x=>`<td class="small">${evCell(x)}</td>`).join('')}</tr></table></div>`}
function mapTerm(t){const {c,W}=projectTerm(t),span=r=>r.length?r.join('<br>'):'<span class="muted">·</span>';
 const mathC=r=>{if(!r.math.length)return'<span class="muted">·</span>';const a=r.math[0],b=r.math[r.math.length-1];return`<div class="mi"><span>${esc(mclean(a[0]))}</span></div>${esc(a[1].label)}${r.math.length>1?` <span class="muted">to</span> ${esc(b[1].label)}`:''}`};
 const rows=W.map((r,i)=>`<tr><th><b>Week ${i+1}</b><span>${rangeTxt(r.mon,addDays(r.mon,4))}</span>${r.off.map(o=>`<em>${esc(o)}</em>`).join('')}${r.ev.map(e=>`<em class="ev2">${esc(e.t)}</em>`).join('')}</th>
  <td>${mathC(r)}</td><td>${esc(r.reading)||'·'}</td><td><b>Focus</b> ${esc(r.focus)||'·'}<br><b>Vocab</b> ${esc(r.vocab)||'·'}</td><td>${esc(r.spelling)||'·'}</td><td>${esc(r.devotion)||'·'}</td><td>${esc(r.topic)||'·'}</td>
  <td>${span(uniq(r.reo.map(x=>mclean(x[1].name))).map(esc))}</td><td>${span(uniq(r.pe.map(x=>x[0].name+': '+mclean(x[1].name))).map(esc))}</td><td>${r.verse?`<b>Verse</b> ${esc(r.verse)}<br>`:''}${r.wonder?`<b>Wonder</b> ${esc(r.wonder)}`:''}</td></tr>`).join('');
 return`<h3 style="margin:4px 0 10px">${esc(t.name)} <span class="small">${fmtShort(t.start)} to ${fmtShort(termEnd(t))} · ${schoolDaysBetween(t.start,termEnd(t))} school days</span></h3>
 <div class="yscroll"><table class="mtab mwk"><tr><th>Week</th>${MAPS.filter(m=>m[0]!=='writing'||1).map(([k,l,col])=>`<th style="background:${col}">${l}</th>`).join('')}</tr>${rows}</table></div>`}

/* ---------- render ---------- */
function render(){
 document.documentElement.dataset.theme=S.theme==='pastel'?'':S.theme;
 $('#side').innerHTML=sideHTML();
 let h='';const v=V.view;
 if(v==='today')h=todayView(selDate());
 else if(v==='tomorrow'){V.date=nextSchoolDay(addDays(homeIso,1));h=todayView(V.date)}
 else if(v==='week')h=weekView(selWeek());
 else if(v==='month'){if(!V.month){const d=P(selDate());V.month={y:d.getFullYear(),m:d.getMonth()}}h=monthView(V.month.y,V.month.m)}
 else if(v==='term')h=termView();
 else if(v==='subject')h=subjectView(V.subj);
 else if(v==='lessons')h=lessonsView();
 else if(v==='todos')h=todosView();
 else if(v==='notes')h=notesView();
 else if(v==='events')h=eventsView();
 else if(v==='map')h=mapView();
 else h=settingsView();
 $('#main').innerHTML=h;ckTick();
 document.title='Teacher planner';}

/* ---------- lesson editor ---------- */
let M=null;
function editorOpen(d,id){const day=ensureDay(d),b=id?day.blocks.find(x=>x.id===id):null;M={d,id:id||null};
 const topic=b?b.t:'Math',s=b?b.s:(day.blocks.length?sortBlocks(day.blocks.slice()).slice(-1)[0].e:'08:50');
 const e=b?b.e:(tm(s)+30<=15*60+5?pad(Math.floor((tm(s)+30)/60))+':'+pad((tm(s)+30)%60):'15:05');
 modal(`<h3>${b?'Edit lesson':'Add lesson'} · ${fmtLong(d)}</h3>
 <div class="grid2"><div><label class="fl">Start</label><input type="time" id="mS" value="${s}" style="width:100%"></div><div><label class="fl">End</label><input type="time" id="mE" value="${e}" style="width:100%"></div></div>
 <label class="fl">Subject</label><select id="mT" data-ch="mtopic" style="width:100%">${TOPICS.map(t=>`<option${t===topic?' selected':''}>${t}</option>`).join('')}</select>
 <div id="mPlan"></div>
 <label class="fl">Notes for this lesson</label><textarea id="mNote" placeholder="Your own notes, resources, reminders…">${esc(b?b.note:'')}</textarea>
 <label class="fl">Links <span style="text-transform:none;font-weight:500">(one per line — “Name :: address”)</span></label><textarea id="mLinks" style="min-height:48px">${esc(b?(b.links||[]).join('\n'):'')}</textarea>
 <div class="row sp" style="margin-top:14px"><span>${b?`<button class="btn" data-a="mdel">Delete lesson</button>`:''}${b&&b.t!=='Homework'?'':''}</span><span class="row"><button class="btn" data-a="mclose">Cancel</button><button class="btn pri" data-a="msave">Save lesson</button></span></div>`);
 planPane(topic,b)}
function planPane(topic,b){const sk=SKEY[topic],same=b&&b.t===topic;let h='';
 if(topic==='Writing'){h=WPARTS.map(([k,l,psk])=>{const cp=same&&b?(k==='focus'?b.plan:(b.parts||{})[k]):null,hasP=cp&&cp.sk===psk&&cp.sel&&cp.sel.length,sel=hasP?cp.sel:[],r=resolve(SRC[psk],sel),px='mp-'+k;
   const cur=cp?`<div class="prev" style="margin-bottom:8px"><b>Current:</b> ${esc(cp.label)}</div><label style="font-size:13px"><input type="checkbox" id="mKeep-${k}" checked> Keep current (untick to choose a different one)</label>`:`<label style="font-size:13px"><input type="checkbox" id="mUse-${k}"> Add a ${l.toLowerCase()} lesson</label>`;
   return`<div class="src" style="display:block"><b>${l}</b>${cur}<div id="mPick-${k}" ${cur&&cp?'hidden':'hidden'}>${selectsHTML(px,psk,sel)}<label class="fl">Preview</label><div class="prev" id="${px}-prev">${esc(r.entry?r.entry.summary:'')}</div></div></div>`}).join('')}
 else if(sk){const hasPlan=same&&b.plan&&b.plan.sk===sk&&b.plan.sel&&b.plan.sel.length,sel=hasPlan?b.plan.sel:[],r=resolve(SRC[sk],sel);
  const cur=same&&b.plan?`<div class="prev" style="margin-bottom:8px"><b>Current plan:</b> ${esc(b.plan.label)}</div><label style="font-size:13px"><input type="checkbox" id="mKeep" checked> Keep current lesson plan (untick to choose a different one)</label>`:'';
  h=`<label class="fl">Lesson plan</label>${cur}<div id="mPick" ${cur?'hidden':''}>${selectsHTML('mp',sk,sel)}<label class="fl">Preview</label><div class="prev" id="mp-prev">${esc(r.entry?r.entry.summary:'')}</div></div>`}
 else if(topic==='Homework'){const v=verses().find(x=>x.number===(same&&b.verse?b.verse.number:0))||verses()[0],w=wonders().find(x=>x.number===(same&&b.wonder?b.wonder.number:0))||wonders()[0];
  h=`<label class="fl">Memory verse</label><select id="mV" data-ch="mhw" style="width:100%"><option value="">— none —</option>${verses().map(x=>`<option value="${x.number}"${(same&&b.verse?b.verse.number===x.number:x===v)?' selected':''}>${x.number}. ${esc(x.reference)}</option>`).join('')}</select><div class="prev" id="mV-p"></div>
  <label class="fl">Weekly wonder</label><select id="mW" data-ch="mhw" style="width:100%"><option value="">— none —</option>${wonders().map(x=>`<option value="${x.number}"${(same&&b.wonder?b.wonder.number===x.number:x===w)?' selected':''}>${x.number}. ${esc(x.answer)}</option>`).join('')}</select><div class="prev" id="mW-p"></div>`}
 $('#mPlan').innerHTML=h;if(topic==='Homework')hwPrev()}
function hwPrev(){const v=verses().find(x=>x.number===+$('#mV').value),w=wonders().find(x=>x.number===+$('#mW').value);
 $('#mV-p').textContent=v?v.reference+' — '+v.text:'';$('#mW-p').textContent=w?`Clue: ${w.question}\nAnswer: ${w.answer}\n`+w.facts.map((f,i)=>`${i+1}. ${f}`).join('\n'):''}
function editorSave(){const s=$('#mS').value,e=$('#mE').value,topic=$('#mT').value;
 if(tm(e)<=tm(s))return toast('End time must be after the start time.');
 const day=ensureDay(M.d);let b=M.id?day.blocks.find(x=>x.id===M.id):null;const sameTopic=b&&b.t===topic;
 if(!b){b={id:uid(),s,e,t:topic,plan:null,verse:null,wonder:null,note:'',links:[]};day.blocks.push(b)}
 b.s=s;b.e=e;if(!sameTopic){b.plan=null;b.parts=null;b.verse=null;b.wonder=null}b.t=topic;
 const sk=SKEY[topic];
 if(topic==='Writing'){b.parts=b.parts||{};WPARTS.forEach(([k,l,psk])=>{const cur=k==='focus'?b.plan:b.parts[k],keep=$('#mKeep-'+k),use=$('#mUse-'+k);const want=cur?!(keep&&keep.checked):!!(use&&use.checked);if(!want)return;const p=readPick('mp-'+k,psk);if(p){const pl=planFrom(psk,p);if(k==='focus')b.plan=pl;else b.parts[k]=pl}})}
 else if(sk){const keep=$('#mKeep');if(!(keep&&keep.checked&&b.plan)){const p=readPick('mp',sk);if(p)b.plan=planFrom(sk,p)}}
 if(topic==='Homework'){b.verse=verseObj(verses().find(x=>x.number===+$('#mV').value));b.wonder=wonderObj(wonders().find(x=>x.number===+$('#mW').value))}
 b.note=$('#mNote').value;b.links=$('#mLinks').value.split('\n').map(x=>x.trim()).filter(Boolean);
 sortBlocks(day.blocks);closeModal();save();render()}
function modal(html,wide){let o=$('#modal');o.innerHTML=`<div class="dlg${wide?' wide':''}" role="dialog" aria-modal="true">${html}</div>`;o.hidden=false}
const closeModal=()=>{$('#modal').hidden=true;$('#modal').innerHTML='';M=null};

/* ---------- term builder ---------- */
function defaultSrc(t){const n=+((t.name.match(/Term\s*(\d)/i)||[])[1]||1),yr=P(t.start).getFullYear(),y27=yr>=2027;
 const find=(arr,fn)=>(arr||[]).find(fn)||(arr||[])[0];
 const W=find(WRITING_LESSON_DATA.terms,x=>x.name.startsWith('Term '+n)&&x.name.includes(y27&&n===2?'Writing Keys':'Writing Process')),
  VC=find(WRITING_LESSON_DATA.terms,x=>x.name.startsWith('Term '+n+' — Vocabulary Focus')),WU=WRITING_LESSON_DATA.terms.find(x=>x.name==='Term '+n)||WRITING_LESSON_DATA.terms[0],
  SP=find(SPELLING_LESSON_DATA.terms,x=>x.name.startsWith((y27&&n>=3?'Year 6':'Year 5')+' charts — Term '+n)),
  DV=find(DEVOTIONS_LESSON_DATA.terms,x=>x.name.startsWith('Term '+n)&&x.name.includes('2027')),
  RD=(y27&&READING_LESSON_DATA.topics.find(x=>({1:/^Boy/,2:/Bible Stories/,3:/BFG/,4:/Japanese Legends/})[n]&&({1:/^Boy/,2:/Bible Stories/,3:/BFG/,4:/Japanese Legends/})[n].test(x.name)))||READING_LESSON_DATA.topics[0],
  areas=TOPIC_LESSON_DATA.areas,A27=areas.find(a=>a.name==='2027 Topics'),AA=areas.find(a=>a.name==='All'),REO=areas.find(a=>/Reo/.test(a.name)),PEA=areas.find(a=>a.name==='PE');
 const T1=A27?{a:A27,u:A27.units[Math.min(n-1,A27.units.length-1)]}:{a:areas[0],u:areas[0].units[0]};
 const T2u=REO&&(REO.units.find(u=>y27?u.name.includes('2027 — Term '+n):u.name.includes('Term '+n))||REO.units[0]);
 const r={math:{sel:[MATH_LESSON_DATA.topics[0].name],start:1},writing:{sel:[W&&W.name],start:1},vocab:{sel:[VC&&VC.name],start:1},warmup:{sel:[WU&&WU.name],start:1},reading:{sel:[RD&&RD.name],start:1},spelling:{sel:[SP&&SP.name],start:1},devotion:{sel:[DV&&DV.name],start:1},
  topic1:{sel:[T1.a&&T1.a.name,T1.u&&T1.u.name],start:1},topic2:{sel:[REO&&REO.name,T2u&&T2u.name],start:1},pe:{sel:[PEA&&PEA.units.length?((y27&&PEA.units.find(u=>u.name===({1:'Netball',2:'Soccer',3:'Athletics',4:'Teeball'})[n]))||PEA.units[(n-1)%PEA.units.length]).name:''],start:1},verse:{start:1},wonder:{start:1}};
 /* later terms carry on from where the term before stopped (maths chapters, te reo, PE, verses, wonders) */
 try{const prev=realTerms().filter(x=>x.start<t.start).pop();if(prev){const pc=srcOf(prev),q=sess(prev);r.math=mathAt(mathPos(pc)+q.math);r.verse={start:(pc.verse.start||1)+prev.weeks};r.wonder={start:(pc.wonder.start||1)+prev.weeks};r.topic2={sel:pc.topic2.sel.slice(),start:pc.topic2.start+q.reo};if(!y27||r.pe.sel[0]===pc.pe.sel[0])r.pe={sel:pc.pe.sel.slice(),start:pc.pe.start+q.pe}}}catch(e){console.warn('carry',e)}
 return r}
function srcValid(c){try{return c.devotion.sel[0]&&SRC.devotion.data().terms.some(x=>x.name===c.devotion.sel[0])&&MATH_LESSON_DATA.topics.some(x=>x.name===c.math.sel[0])&&c.spelling&&SPELLING_LESSON_DATA.terms.some(x=>x.name===c.spelling.sel[0])}catch(e){return false}}
function builderOpen(){const t=curTerm();if(!t.src||!srcValid(t.src))t.src=defaultSrc(t);const c=t.src;if(!c.pe)c.pe=defaultSrc(t).pe;if(!c.vocab||!c.warmup){const dd=defaultSrc(t);c.vocab=dd.vocab;c.warmup=dd.warmup}
 const peUnits=((TOPIC_LESSON_DATA.areas.find(a=>a.name==='PE')||{}).units||[]).map(u=>u.name);
 const row=(label,sk,key,pre)=>`<div class="src"><b>${label}</b><div>${selectsHTML('b-'+key,sk,c[key].sel,pre)}<div class="row small" style="margin-top:4px">Start at week <input type="number" min="1" max="60" value="${c[key].start}" id="b-${key}-w" style="width:62px"> of the lesson data</div></div></div>`;
 modal(`<h3>Build ${esc(t.name)}</h3><p class="small">Pick which lesson plans feed each subject. Week 1 of the term takes the lesson data’s starting week, week 2 takes the next, and so on, matched to the right weekday. Your own notes, links, and lesson times are kept.</p>
 ${row('Devotion<br><span class="small">Roll & Devotion</span>','devotion','devotion',1)}
 <div class="src"><b>Maths</b><div>${selectsHTML('b-math','math',[c.math.sel[0],''],1)}<div class="row small" style="margin-top:4px">Start at chapter <input type="number" min="1" max="30" value="${c.math.start}" id="b-math-w" style="width:62px"> of that topic. Each Maths lesson moves on one chapter, continuing into the next topic.</div></div></div>
 ${row('Writing — Vocab<br><span class="small">5 min daily</span>','vocab','vocab',1)}${row('Writing — Warm-up','warmup','warmup',1)}${row('Writing — Focus<br><span class="small">writing process</span>','writing','writing',1)}${row('Reading','reading','reading',1)}${row('Spelling<br><span class="small">+ Friday testing</span>','spelling','spelling',1)}
 ${row('Topic 1','topic','topic1',2)}<div class="src"><b>Topic 2<br><span class="small">Te reo · Mon & Wed</span></b><div>${selectsHTML('b-topic2','topic',c.topic2.sel,2)}<div class="row small" style="margin-top:4px">Start at te reo lesson <input type="number" min="1" max="400" value="${c.topic2.start}" id="b-topic2-w" style="width:62px"> (one lesson per session, in order, carrying on into the next unit. Keep the number from where the last term finished.)</div></div></div>
 <div class="src"><b>PE<br><span class="small">Topic 2 · Tue & Fri</span></b><div><select id="b-pe-0">${peUnits.map(n=>'<option'+(n===c.pe.sel[0]?' selected':'')+'>'+esc(n)+'</option>').join('')}</select><div class="row small" style="margin-top:4px">Start at PE lesson <input type="number" min="1" max="240" value="${c.pe.start}" id="b-pe-w" style="width:62px"> (two a week, Tue then Fri; carries on into the next sport)</div></div></div>
 <div class="src"><b>Homework</b><div class="row small">Memory verse starts at # <input type="number" min="1" max="100" value="${c.verse.start}" id="b-verse-w" style="width:62px"> Weekly wonder starts at # <input type="number" min="1" max="100" value="${c.wonder.start}" id="b-wonder-w" style="width:62px"> (advances each week)</div></div>
 <div class="src"><b>Existing plans</b><div><label><input type="radio" name="bmode" value="empty" checked> Only fill lessons that have no plan yet</label><br><label><input type="radio" name="bmode" value="all"> Replace every lesson plan in this term</label></div></div>
 <div class="row sp" style="margin-top:14px"><span class="small">Mark holidays / no-school days first (Today → “Mark as no-school day”) so they’re skipped.</span><span class="row"><button class="btn" data-a="mclose">Cancel</button><button class="btn pri" data-a="dobuild">Build term</button></span></div>`,true)}
function readSrc(key,sk,pre){const s=SRC[sk],vals=[];for(let i=0;i<pre;i++){const e=$('#b-'+key+'-'+i);vals.push(e?e.value:'')}return vals}
function doBuild(){const t=curTerm(),c=t.src,mode=document.querySelector('input[name=bmode]:checked').value;
 const W=k=>Math.max(1,+$('#b-'+k+'-w').value||1);
 c.devotion={sel:readSrc('devotion','devotion',1),start:W('devotion')};c.writing={sel:readSrc('writing','writing',1),start:W('writing')};c.vocab={sel:readSrc('vocab','vocab',1),start:W('vocab')};c.warmup={sel:readSrc('warmup','warmup',1),start:W('warmup')};c.reading={sel:readSrc('reading','reading',1),start:W('reading')};c.spelling={sel:readSrc('spelling','spelling',1),start:W('spelling')};
 c.topic1={sel:readSrc('topic1','topic',2),start:W('topic1')};c.topic2={sel:readSrc('topic2','topic',2),start:W('topic2')};c.pe={sel:readSrc('pe','topic',1),start:W('pe')};
 c.math={sel:readSrc('math','math',1),start:W('math')};c.verse={start:W('verse')};c.wonder={start:W('wonder')};
 // maths sequence
 const topics=MATH_LESSON_DATA.topics;let ti=Math.max(0,topics.findIndex(x=>x.name===c.math.sel[0])),ci=c.math.start-1;const seq=[];
 for(let a=ti;a<topics.length;a++)for(let b=(a===ti?ci:0);b<topics[a].chapters.length;b++)if(!topics[a].chapters[b].optional)seq.push([topics[a].name,topics[a].chapters[b]]);
 let mi=0,filled=0;
 const fromWeek=(sk,sel,w,start,dayName)=>{const s=SRC[sk],data=s.data();let list=data[s.lv[0].k]||[];let it=null;
  for(let i=0;i<sel.length;i++){it=list.find(x=>String(s.lv[i].val(x))===String(sel[i]));if(!it)return null;list=s.lv[i+1]?(it[s.lv[i+1].k]||[]):[]}
  const wk=list[start-1+w];if(!wk)return null;const dy=(wk.days||[]).find(x=>x.day===dayName);if(!dy)return null;
  return{sk,sel:[...sel,wk.name,dy.day],label:s.lbl(dy),summary:dy.summary||''}};
 const seqLesson=(areaName,unitName,startL,idx)=>{const pc={sel:[unitName],start:startL};const A=TOPIC_LESSON_DATA.areas.find(x=>x.name===areaName);if(!A)return null;let u0=Math.max(0,A.units.findIndex(x=>x.name===pc.sel[0]));const flat=[];for(let a2=u0;a2<A.units.length;a2++)A.units[a2].weeks.forEach(wk=>(wk.days||[]).forEach(dy=>flat.push([A.units[a2],wk,dy])));const e=flat[pc.start-1+idx];return e?{sk:'topic',sel:[areaName,e[0].name,e[1].name,e[2].day],label:SRC.topic.lbl(e[2]).replace(/^\w+day: /,''),summary:e[2].summary||''}:null};
 const peLesson=(pc,idx)=>seqLesson('PE',pc.sel[0],pc.start,idx);
 const reoLesson=(pc,idx)=>seqLesson(pc.sel[0],pc.sel[1],pc.start,idx);
 const reoIx={},peIx={};{let r=0,p=0;for(let w=0;w<t.weeks;w++)for(let i=0;i<5;i++){const d=addDays(t.start,7*w+i);if(S.off[d])continue;if(i===0||i===2)reoIx[d]=r++;if(i===1||i===4)peIx[d]=p++}}
 for(let w=0;w<t.weeks;w++)for(let i=0;i<5;i++){const d=addDays(t.start,7*w+i);if(S.off[d])continue;
  const day=ensureDay(d);
  sortBlocks(day.blocks).forEach(b=>{const k=b.t;if(k==='Writing'&&(mode==='all'||!(b.parts&&(b.parts.vocab||b.parts.warmup)))){const pv=fromWeek('vocab',c.vocab.sel,w,c.vocab.start,WD[i]),pw=fromWeek('warmup',c.warmup.sel,w,c.warmup.start,WD[i]);b.parts={vocab:pv||null,warmup:pw||null};if(pv||pw)filled++}
  const has=!!(b.plan||b.verse||b.wonder);if(mode==='empty'&&has)return;let p=null;
   if(k==='Math'){const e=seq[mi++];if(e)p={sk:'math',sel:[e[0],e[1].id],label:e[1].label,summary:e[1].summary||''}}
   else if(k==='Roll & Devotion')p=fromWeek('devotion',c.devotion.sel,w,c.devotion.start,WD[i]);
   else if(k==='Writing')p=fromWeek('writing',c.writing.sel,w,c.writing.start,WD[i]);
   else if(k==='Reading')p=fromWeek('reading',c.reading.sel,w,c.reading.start,WD[i]);
   else if(k==='Testing')p=fromWeek('spelling',c.spelling.sel,w,c.spelling.start,WD[i]);
   else if(k==='Spelling'){/* spelling runs Tue-Thu here, so the three chart lessons (data Mon-Wed) land on Tue-Thu; the data's Thursday review is added to Thursday */
    const dm={Tuesday:'Monday',Wednesday:'Tuesday',Thursday:'Wednesday'}[WD[i]];p=fromWeek('spelling',c.spelling.sel,w,c.spelling.start,dm||WD[i]);
    if(p&&dm){p.label=p.label.replace(/^\w+day: /,WD[i]+': ');if(WD[i]==='Thursday'){const rv=fromWeek('spelling',c.spelling.sel,w,c.spelling.start,'Thursday');if(rv)p.summary+='\n\nREVIEW (if time, or use on Friday before the test) — '+rv.label.replace(/^\w+day: /,'')+'\n'+rv.summary}}}
   else if(k==='Topic 1'||k==='Topic')p=fromWeek('topic',c.topic1.sel,w,c.topic1.start,WD[i]);
   else if(k==='Topic 2'){if(WD[i]==='Tuesday'||WD[i]==='Friday')p=peLesson(c.pe,peIx[d]);else if(WD[i]==='Thursday')p=null;else p=reoLesson(c.topic2,reoIx[d])}
   else if(k==='Homework'){const vs=verses(),ws=wonders();if(vs.length)b.verse=verseObj(vs[(c.verse.start-1+w)%vs.length]);if(ws.length)b.wonder=wonderObj(ws[(c.wonder.start-1+w)%ws.length]);filled++}
   if(p){b.plan=p;filled++}})}
 closeModal();save();render();toast(`Built ${t.name}: ${filled} lessons filled.`)}

/* ---------- term settings ---------- */
function termSettings(id){const t=id?S.terms.find(x=>x.id===id):curTerm();M={tid:t.id};
 modal(`<h3>Term dates</h3><label class="fl">Name</label><input type="text" id="tN" value="${esc(t.name)}" style="width:100%"><div class="grid2"><div><label class="fl">First Monday</label><input type="date" id="tS" value="${t.start}" style="width:100%"></div><div><label class="fl">Weeks</label><input type="number" id="tW" min="1" max="14" value="${t.weeks}" style="width:100%"></div></div>
 <label class="fl">Last day of term (leave blank for the Friday of the last week)</label><input type="date" id="tE" value="${t.end||''}" style="width:100%">
 <p class="small">Start on a Monday. If your term starts mid-week (e.g. Waitangi Day), pick that week’s Monday and mark the missing days as no-school.</p>
 <div class="row sp" style="margin-top:12px"><span>${S.terms.length>1?`<button class="btn" data-a="termdel">Delete term</button>`:''}</span><span class="row"><button class="btn" data-a="mclose">Cancel</button><button class="btn pri" data-a="termsave">Save</button></span></div>`)}
function termNew(){const L=terms(),last=L[L.length-1],start=mondayOf(addDays(termEnd(last),63)),t={id:uid(),name:'New term',start,weeks:10,src:null};S.terms.push(t);S.termId=t.id;save();termSettings(t.id)}

/* ---------- relief plan ---------- */
function reliefOpen(){const d=nextSchoolDay(todayIso);M={d};
 modal(`<h3>Relief / sub plan</h3><p class="small">A printable plan for ${fmtLong(d)} with your schedule, lesson summaries and class notes.</p>
 <div class="row"><input type="date" id="rD" value="${d}" data-ch="reliefdate"></div>
 <label class="fl">Notes for the relief teacher (behaviour, helpers, fire drill, who needs support…)</label><textarea id="rN" style="min-height:130px">${esc(S.relief[d]||'')}</textarea>
 <div class="row sp" style="margin-top:12px"><span class="small">Tip: mark yourself away on the calendar so you remember to leave the plan.</span><span class="row"><button class="btn" data-a="mclose">Close</button><button class="btn pri" data-a="reliefprint">Print plan</button></span></div>`)}
function reliefPrint(){const d=$('#rD').value;S.relief[d]=$('#rN').value;save();const bl=sortBlocks(blocksFor(d).slice());
 $('#printArea').innerHTML=`<div style="font-family:var(--font);padding:20px"><h1 style="margin:0">Relief plan · ${esc(fmtLong(d))}</h1><p>Class: Room 14 · Teacher: ${esc(S.name)}</p>${S.relief[d]?`<h3>Notes</h3><p style="white-space:pre-wrap">${esc(S.relief[d])}</p>`:''}
 <table style="border-collapse:collapse;width:100%">${bl.map(b=>{const sm=summaryHTML(b);return`<tr style="background:${col(b.t).replace(/var\(--c-(\w+)\)/,(m,k)=>({devotion:'#fff0a8',math:'#d8d2fb',homework:'#ffdcbd',spelling:'#ffd0e6',reading:'#ffd0d0',silent:'#ffe3e3',writing:'#c9f0d3',topic:'#e0d3ff',break:'#e6f1f3',assembly:'#ffe7a8',pack:'#e1e5f5',other:'#cdf3ea'}[k]))}"><td style="border:1px solid #bbb;padding:6px;width:110px;vertical-align:top">${t12f(b.s)}–${t12f(b.e)}</td><td style="border:1px solid #bbb;padding:6px"><b>${esc(b.t)}</b> ${esc(labelOf(b))}${sm&&!NOBODY.includes(b.t)?`<div style="font-size:12px;margin-top:4px">${sm}</div>`:''}</td></tr>`}).join('')}</table></div>`;
 document.body.classList.add('printing-relief');window.print();setTimeout(()=>document.body.classList.remove('printing-relief'),500)}

/* ---------- copy / image ---------- */

/* full 'Lesson Summary' paragraphs for the OneNote paste */
/* compact Spelling paragraph: pattern, intention, a few words, what happens, practice activity */
function spellCompact(p){const L=String(p.summary||'').split('\n').map(x=>x.trim()).filter(Boolean),get=re=>{const l=L.find(x=>re.test(x));return l?l.replace(/^[^:]+:\s*/,''):''};
 const o=[],head=(L[0]||'').replace(/\s*\(formative[^)]*\)/i,'').replace(/\.$/,'');o.push(head+'.');
 const li=get(/^Learning intention:/);if(li)o.push('LI: '+li.replace(/^We are learning to /i,'To ').replace(/\s*\(meaning:[\s\S]*$/,'').replace(/\.$/,'')+'.');
 const cw=get(/^Chart words:/);if(cw){const w=cw.split(/,\s*/);o.push('Words: '+w.slice(0,4).join(', ')+(w.length>4?'…':'')+'.')}
 if(L.some(x=>/^Chart lesson/.test(x)))o.push('Chart lesson (25 min) + Our Words (15 min).');
 else if(L.some(x=>/^Review lesson/.test(x)))o.push('Review lesson (25 min) + Our Words review (10 min).');
 if(L.some(x=>/^Friday assessment/.test(x)))o.push('Friday assessment: closed and open sort.');
 const pr=get(/^Practice activity:/);if(pr)o.push('Practice: '+((pr.match(/^[^(]*(\([^)]*\))?/)||[pr])[0]).trim()+'.');
 return o.join(' ')}
function oneNoteBody(b){const flat=p=>p.sk==='spelling'?spellCompact(p):String(p.summary||'').split('\n').map(x=>x.trim()).filter(Boolean).join(' ').replace(/\s+/g,' ');
 const D=t=>`<div style="font-size:11px;margin-top:4px">${t}</div>`,o=[];
 partsOf(b).forEach(x=>{if(!x.p)return;const lab=String(x.p.label||'').replace(/^\w+day: /,''),txt=x.k==='warmup'?(String(x.p.summary||'').split('\n').find(l=>/^Focus:/.test(l))||'').replace(/^Focus:\s*/,'').replace(/;\s*$/,'')+' (I Do, We Do, You Do)':flat(x.p);
  o.push(D(`<b>${x.l?esc(x.l)+' — ':''}Lesson Summary:</b> ${esc(lab)}${lab&&txt?'. ':''}${esc(txt)}`))});
 if(b.verse)o.push(D(`<b>Memory Verse (${esc(b.verse.reference)}):</b> ${esc(b.verse.text)}`));
 if(b.wonder)o.push(D(`<b>Weekly Wonder:</b><br>Clue: ${esc(b.wonder.question)}<br>Answer: ${esc(b.wonder.answer)}<br>Facts: ${(b.wonder.facts||[]).map((f,i)=>`${i+1}. ${esc(f)}`).join(' | ')}`));
 if(b.note&&b.note.trim())o.push(D(`<b>Notes:</b> ${esc(b.note)}`));
 if(b.links&&b.links.length)o.push(D(`<b>Links:</b> `+b.links.map(x=>{const q=parseLink(x);return`<a href="${esc(q.href)}">${esc(q.label)}</a>`}).join(' · ')));
 return o.join('')}
function copyTable(){const m=selWeek(),days=WD.map((_,i)=>addDays(m,i));
 let h=`<table style="border-collapse:collapse;width:100%;font-family:Calibri,sans-serif;font-size:13px" border="1" cellpadding="5"><thead><tr style="background:#f3f4f6"><th>Time</th>${days.map((d,i)=>`<th style="text-align:left">${WD[i]} ${fmtShort(d)}</th>`).join('')}</tr></thead><tbody>`;
 const bs=new Set();days.forEach(d=>blocksFor(d).forEach(b=>{bs.add(tm(b.s))}));const rows=[...bs].sort((a,b)=>a-b);
 const hex={devotion:'#fff0a8',math:'#d8d2fb',homework:'#ffdcbd',spelling:'#ffd0e6',reading:'#ffd0d0',silent:'#ffe3e3',writing:'#c9f0d3',topic:'#e0d3ff',break:'#e6f1f3',assembly:'#ffe7a8',pack:'#e1e5f5',other:'#cdf3ea'};
 rows.forEach(r=>{h+=`<tr><td style="color:#777;font-size:11px;vertical-align:top">${t12f(pad(Math.floor(r/60))+':'+pad(r%60))}</td>`+days.map(d=>{const b=blocksFor(d).find(x=>tm(x.s)===r);if(!b)return'<td></td>';
  return`<td style="background:${hex[keyOf(b.t)]};vertical-align:top"><b>${esc(b.t)}</b><br><span style="font-size:10px">${t12f(b.s)} - ${t12f(b.e)}</span>${NOBODY.includes(b.t)?'':oneNoteBody(b)}</td>`}).join('')+'</tr>'});
 h+='</tbody></table>';const t=document.createElement('div');t.innerHTML=h;t.style.cssText='position:absolute;left:-9999px';document.body.appendChild(t);
 const r=document.createRange();r.selectNodeContents(t);const sl=getSelection();sl.removeAllRanges();sl.addRange(r);
 try{document.execCommand('copy');toast('Copied. Paste it straight into OneNote.')}catch(e){toast('Could not copy.')}finally{sl.removeAllRanges();t.remove()}}
async function weekImage(){if(!window.html2canvas)return toast('Image tool not loaded (needs internet).');toast('Making image…');
 try{const c=await html2canvas($('#weekBoard'),{scale:2,backgroundColor:'#fbf7f2'});const a=document.createElement('a');a.download='Week_'+selWeek()+'.png';a.href=c.toDataURL('image/png');a.click()}catch(e){toast('Could not make the image.')}}
function download(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}

/* ---------- actions ---------- */
const A={
 go:e=>setView(e.dataset.v),fullplan:e=>{const b=blocksFor(e.dataset.d).find(x=>x.id===e.dataset.id);if(b)openFull(b,e.dataset.part)},lpsk:e=>{const v=e.dataset.v;V.lp=v==='pe'?{sk:'topic',sel:['PE'],day:0}:v==='reo'?{sk:'topic',sel:['Te Reo Māori'],day:0}:{sk:v,sel:[],day:0};render()},lpprev:()=>{lpStep(-1)},lpnext:()=>{lpStep(1)},lpday:e=>{V.lp.day=+e.dataset.v;render()},subj:e=>setView('subject',{subj:e.dataset.v}),theme:e=>{S.theme=e.dataset.v;save();render()},
 open:e=>{const k=e.dataset.d+'|'+e.dataset.id;V.open=V.open===k?null:k;render()},
 edit:e=>{ev&&ev.stopPropagation;editorOpen(e.dataset.d,e.dataset.id)},add:e=>editorOpen(e.dataset.d),
 goday:e=>{V.date=e.dataset.d;setView('today')},goweek:e=>{V.wk=mondayOf(e.dataset.d);setView('week')},
 dshift:e=>{let d=selDate();d=addDays(d,+e.dataset.v);if(isWeekend(d))d=addDays(d,+e.dataset.v>0?2:-2);V.date=d;V.view='today';render()},
 dtoday:()=>{V.date=nextSchoolDay(homeIso);V.view='today';render()},
 wshift:e=>{V.wk=addDays(selWeek(),7*+e.dataset.v);render()},wthis:()=>{V.wk=mondayOf(nextSchoolDay(todayIso));render()},
 wcopyprev:()=>{const m=selWeek(),prev=addDays(m,-7);if(!confirm('Copy last week’s lessons (plans, notes, links) onto this week, replacing what is here?'))return;
  WD.forEach((_,i)=>{const sd=addDays(prev,i),dd=addDays(m,i);if(S.off[dd])return;const src=blocksFor(sd).map(b=>JSON.parse(JSON.stringify(b)));S.days[dd]={blocks:src}});save();render();toast('Copied.')},
 copyt:copyTable,wimg:weekImage,print:()=>window.print(),
 mshift:e=>{let{y,m}=V.month;m+=+e.dataset.v;if(m<0){m=11;y--}if(m>11){m=0;y++}V.month={y,m};render()},mnow:()=>{const d=new Date();V.month={y:d.getFullYear(),m:d.getMonth()};render()},mjump:e=>{V.month.m=+e.dataset.v;render()},
 evadd:e=>{const n=$('#evN'),v=n.value.trim();if(!v)return n.focus();(S.events[e.dataset.d]=S.events[e.dataset.d]||[]).push({id:uid(),t:v,time:$('#evT').value||''});S.events[e.dataset.d].sort((a,b)=>(a.time||'').localeCompare(b.time||''));save();render()},
 evdel:e=>{S.events[e.dataset.d]=S.events[e.dataset.d].filter(x=>x.id!==e.dataset.id);save();render()},
 markoff:e=>{const n=prompt('Why is there no school? (e.g. Labour Day, Teacher only day)','Teacher only day');if(n===null)return;S.off[e.dataset.d]=n.trim()||'No school';save();render()},
 unoff:e=>{delete S.off[e.dataset.d];save();render()},
 tdadd:()=>{const n=$('#tdN'),v=n.value.trim();if(!v)return n.focus();S.todos.push({id:uid(),t:v,tag:$('#tdG').value,due:$('#tdD').value,done:false});save();render()},
 tdone:e=>{const t=S.todos.find(x=>x.id===e.dataset.id);if(t){t.done=!t.done;save();render()}},tdel:e=>{S.todos=S.todos.filter(x=>x.id!==e.dataset.id);save();render()},tclear:()=>{S.todos=S.todos.filter(x=>!x.done);save();render()},
 rep:e=>{S.rep.d=Math.max(0,Math.min(S.rep.n,S.rep.d+ +e.dataset.v));save();render()},
 nsave:()=>{const t=$('#noteTx').value;if(!t.trim())return toast('Type something first.');const ex=S.noteList.find(n=>n.id===V.curNote);if(ex){ex.text=t;ex.ts=Date.now()}else{const n={id:uid(),text:t,ts:Date.now()};S.noteList.push(n);V.curNote=n.id}save();render();toast('Note saved.')},
 nnew:()=>{V.curNote=null;render();$('#noteTx').focus()},nopen:e=>{V.curNote=e.dataset.id;render()},ndel:e=>{if(!confirm('Delete this note?'))return;S.noteList=S.noteList.filter(n=>n.id!==e.dataset.id);if(V.curNote===e.dataset.id)V.curNote=null;save();render()},
 tday:e=>{TDAY=e.dataset.v;render()},
 ttadd:()=>{const L=S.template[TDAY],last=L[L.length-1],s=last?last.e:'08:50';L.push(mkBlock(TDAY,L.length,s,pad(Math.floor((tm(s)+30)/60))+':'+pad((tm(s)+30)%60),'Other'));L[L.length-1].id=uid();save();render()},
 ttdel:e=>{S.template[TDAY].splice(+e.dataset.i,1);save();render()},
 ttcopy:()=>{if(!confirm(`Copy ${TDAY}’s timetable to every other weekday?`))return;WD.forEach(d=>{if(d!==TDAY)S.template[d]=S.template[TDAY].map((b,i)=>({...b,id:`t-${d}-${i}`}))});save();toast('Copied.')},
 ttreset:()=>{if(!confirm('Reset the typical day to your usual timetable?'))return;S.template=defaultTemplate();save();render()},
 build:builderOpen,dobuild:doBuild,mclose:closeModal,msave:editorSave,
 mdel:()=>{if(!confirm('Delete this lesson from this day?'))return;const day=ensureDay(M.d);day.blocks=day.blocks.filter(x=>x.id!==M.id);closeModal();save();render()},
 termset:e=>termSettings(e.dataset.id),termnew:termNew,
 termsave:()=>{const t=S.terms.find(x=>x.id===M.tid),s=$('#tS').value;if(!s)return toast('Pick a start date.');t.name=$('#tN').value.trim()||t.name;t.start=mondayOf(s);t.weeks=Math.max(1,Math.min(14,+$('#tW').value||10));{const e=$('#tE').value;if(e)t.end=e;else delete t.end}closeModal();save();render()},
 termdel:()=>{if(!confirm('Delete this term? Planned lessons stay saved by date.'))return;S.terms=S.terms.filter(x=>x.id!==M.tid);if(S.termId===M.tid)S.termId=null;closeModal();save();render()},
 relief:reliefOpen,reliefprint:reliefPrint,
 mapv:e=>{(V.map=V.map||{}).tab=e.dataset.v;render();scrollTo(0,0)},cview:e=>{EV().tab=e.dataset.v;render()},cshift:e=>{const E=EV();E.m+=+e.dataset.v;if(E.m<0){E.m=11;E.y--}if(E.m>11){E.m=0;E.y++}render()},cnow:()=>{const E=EV(),d=P(homeIso);E.y=d.getFullYear();E.m=d.getMonth();render()},
 cmonth:e=>{const E=EV(),d=e.dataset.d?P(e.dataset.d):null;if(d){E.y=d.getFullYear();E.m=d.getMonth()}else E.m=+e.dataset.m;E.tab='month';render();scrollTo(0,0)},
 cnew:e=>calModal(null,e.dataset.d),cedit:e=>calModal(e.dataset.id),coff:e=>offModal(e.dataset.d,e.dataset.to),
 cfilt:e=>{const E=EV(),k=e.dataset.v,i=E.f.indexOf(k);if(i>=0)E.f.splice(i,1);else E.f.push(k);render()},
 csave:()=>{const t=$('#cT').value.trim(),f=$('#cF').value,e2=$('#cE').value,c=$('#cC').value;if(!t)return $('#cT').focus();if(!f)return toast('Pick a date.');
  const to=e2&&e2>f?e2:'',old=M&&M.cal;
  if(c==='off'){for(let d=f;d<=(to||f);d=addDays(d,1))if(!isWeekend(d))S.off[d]=t;if(old)S.cal=calAll().filter(x=>x.id!==old)}
  else{const o={id:old||uid(),t,cat:c,from:f,to,time:$('#cTm').value||'',note:$('#cN').value.trim(),half:$('#cH').checked},i=calAll().findIndex(x=>x.id===o.id);if(i>=0)S.cal[i]=o;else S.cal.push(o)}
  closeModal();save();render()},
 cdel:()=>{if(!confirm('Delete this event?'))return;S.cal=calAll().filter(x=>x.id!==M.cal);closeModal();save();render()},
 osave:()=>{const t=$('#oT').value.trim()||'No school';offDays(M.off,M.to).forEach(d=>S.off[d]=t);closeModal();save();render()},
 odel:()=>{offDays(M.off,M.to).forEach(d=>delete S.off[d]);closeModal();save();render()},

 ckm:e=>{CK.mode=e.dataset.v;CK.cd.done=false;render()},ckgo:ckGo,ckreset:()=>{if(CK.mode==='cd'){const v=Math.max(1,Math.min(600,+($('#cdMin')?.value)||CK.cd.min));CK.cd={min:v,left:v*6e4,run:false,end:0,done:false}}else CK.sw={ms:0,run:false,start:0};render()},
 exp:()=>download('teacher-planner3-backup.json',JSON.stringify(S)),
 imp:()=>$('#fileIn').click(),
 imp2:()=>{const raw=localStorage.getItem(OLDKEY);if(!raw)return toast('No planner2 data found in this browser.');if(!confirm('Import your planner2 week, events, tasks and notes into this planner?'))return;try{migrateV1(S,raw);save();render();toast('Imported from planner2.')}catch(e){toast('Could not import.')}}
};
let ev=null;
document.addEventListener('click',e=>{ev=e;const b=e.target.closest('[data-a]');if(!b)return;
 // buttons inside a clickable lesson row should win
 const inner=e.target.closest('button[data-a],a[href]');if(inner&&inner!==b&&inner.dataset.a)return A[inner.dataset.a]?.(inner);
 if(b.matches('input[type=checkbox]'))return;A[b.dataset.a]?.(b)});
document.addEventListener('change',e=>{const t=e.target,c=t.dataset&&t.dataset.ch;
 if(t.matches('input[type=checkbox][data-a]'))return A[t.dataset.a]?.(t);
 if(t.id&&/^m(Keep|Use)-/.test(t.id)){const kk=t.id.replace(/^m(Keep|Use)-/,''),el=$('#mPick-'+kk);if(el)el.hidden=/^mKeep/.test(t.id)?t.checked:!t.checked;return}
 if(t.id==='mKeep'){$('#mPick').hidden=t.checked;return}
 if(!c)return;
 if(c==='pick')pickChange(t);else if(c==='mtopic')planPane(t.value,M&&M.id?ensureDay(M.d).blocks.find(x=>x.id===M.id):null);
 else if(c==='mhw')hwPrev();else if(c==='datepick'){if(t.value){V.date=nextSchoolDay(t.value);render()}}
 else if(c==='wpart'){V.lp={sk:t.value,sel:[],day:0};render()}else if(c==='hwtype'){V.lp.hw=t.value;V.lp.day=0;render()}else if(c==='lpsel'){const l=+t.dataset.l;V.lp.sel=V.lp.sel.slice(0,l);V.lp.sel[l]=t.value;V.lp.day=0;render()}
  else if(c==='termsel'){S.termId=t.value;save();render()}
 else if(c==='reliefdate'){const d=t.value;$('#rN').value=S.relief[d]||''}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();
 if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.enter){const a=e.target.dataset.enter;A[a]?.(e.target)}});
document.addEventListener('input',e=>{const t=e.target,b=t.dataset&&t.dataset.bind;if(t.id==='cdMin'&&!CK.cd.run){const v=Math.max(1,Math.min(600,+t.value||1));CK.cd.min=v;CK.cd.left=v*6e4;CK.cd.done=false;return}
 if(!b)return;
 if(b==='daynote')S.dayNotes[t.dataset.d]=t.value;
 else if(b==='weeknote'){S.weekNotes[t.dataset.d]=t.value}
 else if(b==='repn'){S.rep.n=Math.max(1,+t.value||1);S.rep.d=Math.min(S.rep.d,S.rep.n)}
 else if(b==='name')S.name=t.value||'Teacher';
 else if(b==='tt'){const x=S.template[TDAY][+t.dataset.i];if(x)x[t.dataset.f]=t.value}
 saveSoon()});
$('#fileIn').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);
 if(d&&d.v===3){S=d;const b=blankState();Object.keys(b).forEach(k=>{if(S[k]===undefined)S[k]=b[k]});try{cal27(S)}catch(x){}}
 else if(Array.isArray(d)||d.week){migrateV1(S,JSON.stringify(Array.isArray(d)?{week:d}:d))}else throw 0;
 save();render();toast('Backup loaded.')}catch(x){toast('That isn’t a planner backup file.')}};r.readAsText(f);e.target.value=''});
window.addEventListener('beforeprint',()=>{if(!document.body.classList.contains('printing-relief'))$('#printArea').innerHTML=''});
if(S.sel)V.date=null;
render();
