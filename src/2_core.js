/* ================= utilities ================= */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const num=v=>{if(v==null||v==='')return null;const n=+String(v).replace(',','.');return isFinite(n)?n:null};
const pad=n=>String(n).padStart(2,'0');
const ymd=dt=>dt.getFullYear()+'-'+pad(dt.getMonth()+1)+'-'+pad(dt.getDate());
const today=()=>ymd(new Date());
const pd=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
const diffD=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const dow=s=>(pd(s).getDay()+6)%7;
const wkStart=s=>addD(s,-dow(s));
const isDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&ymd(pd(s))===s;
const DOW=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const DOW1=['M','T','W','T','F','S','S'];
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtD=s=>{const d=pd(s);return DOW[dow(s)]+' '+d.getDate()+' '+MON[d.getMonth()]};
const fmtDs=s=>{const d=pd(s);return d.getDate()+' '+MON[d.getMonth()]+(d.getFullYear()!==pd(today()).getFullYear()?' '+d.getFullYear():'')};
const fmtN=(n,dp=1)=>n==null||!isFinite(n)?'–':(+n).toLocaleString('en-US',{maximumFractionDigits:Math.abs(n)>=100?0:dp});
const plural=(n,w,ws)=>fmtN(n)+' '+(Math.abs(n)===1?w:(ws||w+'s'));
function fmtDur(sec){sec=Math.round(sec||0);if(sec<60)return sec+' s';const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;if(h)return h+'h '+pad(m)+'m';return s?m+':'+pad(s)+' min':m+' min'}
const fmtHrs=sec=>{const h=sec/3600;return h<1?Math.round(sec/60)+' min':fmtN(h,1)+' h'};
const fmtPace=p=>{if(!p||!isFinite(p))return'–';let m=Math.floor(p/60),s=Math.round(p%60);if(s===60){m++;s=0}return m+':'+pad(s)};
const uid=p=>(p||'')+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const graphemes=s=>{try{return[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s)].map(x=>x.segment)}catch(e){return Array.from(s)}};
const cut3=s=>graphemes(String(s||'').trim()).slice(0,3).join('');
const okColor=c=>typeof c==='string'&&/^#[0-9a-fA-F]{6}$/.test(c)?c:'#8b5cf6';
const COLORS=['#ff4d8d','#ffb703','#ff7a45','#e83fd0','#8b5cf6','#6366f1','#3b82f6','#06b6d4','#10b981','#84cc16','#f43f5e','#64748b'];
const FT={check:'Tick box',number:'Number',dur:'Time spent',choice:'Pick one',multi:'Pick several',rating:'Rating 1–5',text:'Note',item:'Item (book, song, course…)',sets:'Exercises (sets × reps × kg)'};
const MEAS=['number','dur','sets'];
const LIFTS=['Back squat','Front squat','Deadlift','Romanian deadlift','Bench press','Incline bench press','Overhead press','Barbell row','Pull-up','Chin-up','Lat pulldown','Seated cable row','Dumbbell bench press','Dumbbell row','Dumbbell shoulder press','Lunge','Bulgarian split squat','Leg press','Leg curl','Leg extension','Hip thrust','Calf raise','Bicep curl','Hammer curl','Tricep pushdown','Skull crusher','Dip','Lateral raise','Face pull','Push-up','Plank'];
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ================= state ================= */
const S={habits:{},logs:{},tab:'today',date:today(),okH:false,okL:false,cached:false,sheet:null,hmF:'all',hmY:null,rev:0,auth:true};
let TODAY=today();

/* ================= habit semantics ================= */
const T=h=>h.target||{t:'daily'};
const isQuit=h=>h.kind==='quit';
const isWeekly=h=>!isQuit(h)&&T(h).t==='weekly';
const isAny=h=>!isQuit(h)&&T(h).t==='any';
const fieldsOf=h=>Array.isArray(h.fields)?h.fields:[];
const goalsOf=h=>Array.isArray(h.goals)?h.goals:[];
const fById=(h,id)=>fieldsOf(h).find(f=>f.id===id);
const setsOf=v=>Array.isArray(v)?v:[];
const exVol=e=>(e.s||[]).reduce((b,s)=>b+(+s.r||0)*(+s.w||0),0);
const vol=v=>setsOf(v).reduce((a,e)=>a+exVol(e),0);
const nSets=v=>setsOf(v).reduce((a,e)=>a+(e.s||[]).filter(s=>+s.r>0).length,0);
const e1=(w,r)=>{w=+w||0;r=+r||0;if(!w||!r)return 0;return r===1?w:w*(1+r/30)};
const exKey=n=>String(n||'').trim().toLowerCase();
const isTimeUnit=u=>/^(min|mins|minutes?)$/i.test(String(u||'').trim())?60:/^(h|hr|hrs|hours?)$/i.test(String(u||'').trim())?3600:0;
const isDistUnit=u=>/^(km|kms|mi|miles?|m|metres?|meters?)$/i.test(String(u||'').trim());
/** seconds represented by a value, if the field measures time */
function secsOf(f,v){if(v==null||v==='')return null;if(f.type==='dur'){const n=+v;return isFinite(n)?n:null}if(f.type==='number'){const k=isTimeUnit(f.unit),n=num(v);return k&&n!=null?n*k:null}return null}
/** numeric value of a field entry, in the field's natural unit (dur → seconds, sets → volume kg) */
function fnum(f,v){if(v==null||v==='')return null;switch(f.type){case'number':return num(v);case'dur':return num(v);case'sets':return vol(v);case'check':return v?1:0;case'rating':return num(v);default:return null}}
/** value in daily-target units (dur → minutes) */
const tval=(f,v)=>{const x=fnum(f,v);return x==null?null:f.type==='dur'?x/60:x};
const fUnit=f=>f.type==='dur'?'min':f.type==='sets'?'kg volume':(f.unit||'');
const tgtF=h=>{const g=h.goal;return g&&g.v!=null&&g.v!==''&&!isQuit(h)?fById(h,g.f):null};
const measF=h=>fieldsOf(h).filter(f=>MEAS.includes(f.type));
const mainF=h=>tgtF(h)||measF(h)[0]||null;
function distTime(h){const fs=fieldsOf(h);const d=fs.find(f=>f.type==='number'&&isDistUnit(f.unit));const t=fs.find(f=>f.type==='dur')||fs.find(f=>f.type==='number'&&isTimeUnit(f.unit));return d&&t?{d,t}:null}
function startOf(h){const f=FIRST[h.id];const c=isDate(h.created)?h.created:TODAY;return f&&f<c?f:c}
function endOf(h){if(!h.archived)return TODAY;const a=isDate(h.archivedAt)?h.archivedAt:TODAY;return a<TODAY?a:TODAY}
const schedOn=(h,d)=>{const t=T(h);return t.t==='days'?(t.days||[]).includes(dow(d)):true};
const logOf=(h,d)=>S.logs[d+'_'+h.id];
function schedText(h){const t=T(h);if(isQuit(h))return'Quitting';if(t.t==='weekly')return`${t.n||1}× a week`;if(t.t==='any')return'Anytime';if(t.t==='days'){const d=(t.days||[]).slice().sort();if(d.length===7)return'Every day';if(d.length===5&&d.every(x=>x<5))return'Weekdays';if(d.length===2&&d[0]===5&&d[1]===6)return'Weekends';return d.map(x=>DOW[x]).join(' · ')||'No days picked'}return'Every day'}
function freezesOf(h){if(isQuit(h)||isAny(h))return 0;const n=h.freezes;return n==null?2:clamp(+n||0,0,10)}

/** completion info for one habit on one day: v ∈ [0,1] or null (not applicable), skip, x (target value) */
function dayInfo(h,d){
  const l=logOf(h,d);
  if(isQuit(h)){if(d<startOf(h)||d>endOf(h))return{v:null};return{v:l&&l.v&&l.v.slip?0:1,log:l,slip:!!(l&&l.v&&l.v.slip)}}
  if(!l)return{v:0};
  if(l.v&&l.v._skip)return{v:null,skip:true,log:l};
  const f=tgtF(h);if(!f)return{v:1,log:l};
  const g=h.goal,x=tval(f,l.v?.[f.id]),gv=+g.v;
  if(g.op==='<=')return{v:x==null||x<=gv?1:0,x,log:l,over:x!=null&&x>gv};
  return{v:x==null?0:gv>0?clamp(x/gv,0,1):1,x,log:l};
}
/** weekly-habit details for the week containing d */
function weekInfo(h,d){
  const w=wkStart(d),st=startOf(h),en=endOf(h),n=T(h).n||1;let c=0,sk=0,pc=0,avail=0,before=0;
  for(let i=0;i<7;i++){const x=addD(w,i);if(x<st||(h.archived&&x>en))continue;avail++;if(x>en)continue;const inf=dayInfo(h,x);if(inf.skip)sk++;else if(inf.v>=1){c++;if(x<d)before++}else if(inf.v>0)pc+=inf.v}
  return{c,sk,pc,before,eff:Math.min(Math.max(0,n-sk),avail),n};
}
/** is the habit "due" on day d (for Today and for perfect days) */
function dueOn(h,d){
  if(isQuit(h)||isAny(h))return false;
  if(d<startOf(h)||d>endOf(h))return false;
  if(T(h).t==='weekly'){const wi=weekInfo(h,d);return wi.eff>0&&wi.before<wi.eff}
  return schedOn(h,d);
}
const doneOn=(h,d)=>{const i=dayInfo(h,d);return i.skip||i.v>=1};

/* ================= analysis (memoised per data revision) ================= */
let FIRST={},MEMO={rev:-1};
const A_DAY=.07,A_DAYS=.1,A_WEEK=.25;
function analyse(h){
  const st=startOf(h),en=endOf(h);let run=0,best=0,str=0,done=0,partial=0,skips=0,slips=0;
  if(isQuit(h)){
    for(let d=st;d<=en;d=addD(d,1)){const i=dayInfo(h,d);if(i.v===1){run++;done++;if(run>best)best=run}else{run=0;slips++}str+=(i.v-str)*A_DAY}
    return{cur:run,best,str,done,slips,unit:'d',partial:0,skips:0};
  }
  if(isAny(h)){/* casual habit: streak = days in a row with an entry; strength = share of recent weeks with at least one */
    const tw=wkStart(TODAY);
    for(let d=st;d<=en;d=addD(d,1)){const i=dayInfo(h,d);if(i.v>=1){done++;run++;if(run>best)best=run}else if(d!==TODAY)run=0}
    for(let w=wkStart(st);w<=en;w=addD(w,7)){let c=0;for(let k=0;k<7;k++){const x=addD(w,k);if(x>=st&&x<=en&&dayInfo(h,x).v>=1)c++}if(w===tw&&!c)continue;str+=((c?1:0)-str)*A_WEEK}
    return{cur:run,best,str,done,partial:0,skips:0,unit:'d'};
  }
  if(T(h).t==='weekly'){
    const tw=wkStart(TODAY);
    for(let w=wkStart(st);w<=en;w=addD(w,7)){
      const wi=weekInfo(h,w);done+=wi.c;skips+=wi.sk;
      if(wi.eff===0)continue;
      if(w===tw&&wi.c<wi.eff)continue;
      const v=Math.min(1,(wi.c+wi.pc)/wi.eff);
      if(wi.c>=wi.eff){run++;if(run>best)best=run}else run=0;
      str+=(v-str)*A_WEEK;
    }
    return{cur:run,best,str,done,partial,skips,unit:'w'};
  }
  const a=T(h).t==='days'?A_DAYS:A_DAY;
  for(let d=st;d<=en;d=addD(d,1)){
    const i=dayInfo(h,d);
    if(!schedOn(h,d)){if(i.v>=1)done++;continue}
    if(i.skip){skips++;continue}
    if(i.v>=1)done++;else if(i.v>0)partial++;
    if(d===TODAY&&i.v<1)continue;
    if(i.v>=1){run++;if(run>best)best=run}else run=0;
    str+=(i.v-str)*a;
  }
  return{cur:run,best,str,done,partial,skips,unit:'d'};
}
/** XP for one log entry (excluding perfect-day and weekly bonuses) */
function entryXP(h,d){
  const i=dayInfo(h,d);if(!i.log||i.skip||isQuit(h))return 0;
  let base=i.v>=1?10:i.v>0?5:0;
  const tf=tgtF(h),lim=tf&&h.goal.op==='<='?tf.id:null;let bonus=0;
  for(const f of fieldsOf(h)){if(f.id===lim)continue;const v=i.log.v?.[f.id];
    if(f.type==='dur')bonus+=Math.floor((+v||0)/300);
    else if(f.type==='sets')bonus+=nSets(v);
    else if(f.type==='item'&&v&&v.done)bonus+=20;}
  return base+(base?Math.min(30,bonus):0);
}
const LVT=['Beginner','Getting going','Committed','Consistent','Dedicated','Relentless','Unstoppable','Legend'];
const LVB=[1,3,5,8,11,15,20,30];
const lvlNeed=L=>100+50*(L-1);
function levelOf(xp){let L=1,base=0;while(xp>=base+lvlNeed(L)){base+=lvlNeed(L);L++}let ti=0;LVB.forEach((b,i)=>{if(L>=b)ti=i});return{L,into:xp-base,need:lvlNeed(L),title:LVT[ti]}}
const TIERS=[[10,'Bronze','#b8763a'],[50,'Silver','#8d99a6'],[150,'Gold','#d9a400'],[300,'Platinum','#1aa3b3']];
function tierOf(n){let cur=null,next=TIERS[0];for(const t of TIERS){if(n>=t[0]){cur=t;next=TIERS[TIERS.indexOf(t)+1]||null}}return{cur,next}}

/** history-derived figures used by goals, panels and pre-fill */
function fieldStats(h,f,from,to){
  let sum=0,max=null,cnt=0,maxLog=null;const it={};
  for(const l of LOGS_BY[h.id]||[]){if(from&&l.d<from)continue;if(to&&l.d>to)continue;const v=l.v?.[f.id];if(v==null||v===''||l.v._skip)continue;
    if(f.type==='item'){if(v&&v.n){const k=String(v.n).trim();const o=it[k]||(it[k]={n:k,first:l.d,last:l.d,sessions:0,doneD:null});o.sessions++;if(l.d<o.first)o.first=l.d;if(l.d>o.last)o.last=l.d;if(v.done&&(!o.doneD||l.d<o.doneD))o.doneD=l.d}continue}
    const x=fnum(f,v);if(x==null)continue;cnt++;sum+=x;if(max==null||x>max){max=x;maxLog=l}}
  return{sum,max,cnt,maxLog,items:Object.values(it)};
}
function bestLift(h,f,exName,from,to){const k=exKey(exName);let b=0;for(const l of LOGS_BY[h.id]||[]){if(from&&l.d<from)continue;if(to&&l.d>to)continue;for(const e of setsOf(l.v?.[f.id]))if(exKey(e.n)===k)for(const s of e.s||[])if(+s.r>0&&+s.w>b)b=+s.w}return b}

/* ================= goals ================= */
const GM={sum:'Total',max:'Best single entry',count:'Days done',items:'Items finished',streak:'Best streak',manual:'Self-ticked milestone'};
function goalUnit(h,g){const f=fById(h,g.f);if(g.m==='count')return'days';if(g.m==='streak')return isWeekly(h)?'weeks':'days';if(g.m==='items')return'items';if(!f)return'';if(f.type==='dur')return g.m==='sum'?'hours':'min';if(f.type==='sets')return g.m==='max'&&g.ex?'kg':'kg volume';return f.unit||''}
function goalName(h,g){if(g.title&&String(g.title).trim())return String(g.title).trim();const f=fById(h,g.f),fl=f?f.label:'';const t=fmtN(+g.target),u=goalUnit(h,g);
  switch(g.m){case'sum':return`${fl}: ${t} ${u} in total`;case'max':return g.ex?`${g.ex}: ${t} kg`:`${fl}: ${t} ${u} in one go`;case'count':return`Done on ${t} days`;case'items':return`Finish ${t} ${fl?fl.toLowerCase()+(+g.target===1?'':'s'):'items'}`;case'streak':return`Reach a ${t}-${isWeekly(h)?'week':'day'} streak`;default:return'Milestone'}}
/** current value of a goal, in the goal's own unit */
function goalValue(h,g,an){const f=fById(h,g.f),from=isDate(g.from)?g.from:null,to=null;
  switch(g.m){
    case'sum':{if(!f)return 0;const s=fieldStats(h,f,from,to).sum;return f.type==='dur'?s/3600:s}
    case'max':{if(!f)return 0;if(f.type==='sets'&&g.ex)return bestLift(h,f,g.ex,from,to);const m=fieldStats(h,f,from,to).max||0;return f.type==='dur'?m/60:m}
    case'count':{let c=0;for(const l of LOGS_BY[h.id]||[]){if(from&&l.d<from)continue;if(dayInfo(h,l.d).v>=1)c++}if(isQuit(h)){c=0;for(let d=from&&from>startOf(h)?from:startOf(h);d<=endOf(h);d=addD(d,1))if(dayInfo(h,d).v===1)c++}return c}
    case'items':{if(!f)return 0;return fieldStats(h,f,from,to).items.filter(i=>i.doneD).length}
    case'streak':return an.best;
    default:return g.done?1:0}}
function goalState(h,g,an){
  const target=g.m==='manual'?1:+g.target||0,val=goalValue(h,g,an);
  const from=isDate(g.from)?g.from:startOf(h),by=isDate(g.by)?g.by:null;
  const done=g.m==='manual'?!!g.done:target>0&&val>=target;
  let status='prog',exp=null,perWk=null;
  if(done)status='done';
  else if(by&&TODAY>by)status='miss';
  else if(TODAY<from)status='wait';
  else if(by&&['sum','count','items'].includes(g.m)){
    const span=diffD(from,by)+1,el=clamp(diffD(from,TODAY)+1,0,span);exp=target*el/span;
    const r=exp>0?val/exp:1;status=r>=1.1?'ahead':r>=.9?'pace':'behind';
    const wl=Math.max(1,(diffD(TODAY,by)+1)/7);perWk=Math.max(0,target-val)/wl;
  }
  return{val,target,done,status,exp,perWk,by,from,pct:target>0?clamp(val/target,0,1):0};
}
const GS={done:['Achieved','ok'],ahead:['Ahead','ok'],pace:['On pace','acc'],behind:['Behind','warn'],miss:['Missed','bad'],prog:['In progress',''],wait:['Not started','']};

/* ================= whole model ================= */
let LOGS_BY={};
function model(){
  if(MEMO.rev===S.rev&&MEMO.day===TODAY)return MEMO;
  FIRST={};LOGS_BY={};
  for(const l of Object.values(S.logs)){if(!l||!isDate(l.d)||!l.h)continue;(LOGS_BY[l.h]||(LOGS_BY[l.h]=[])).push(l);if(!FIRST[l.h]||l.d<FIRST[l.h])FIRST[l.h]=l.d}
  for(const k in LOGS_BY)LOGS_BY[k].sort((a,b)=>a.d<b.d?-1:1);
  const all=Object.values(S.habits).filter(h=>h&&h.id&&h.name).sort((a,b)=>(a.order||0)-(b.order||0)||String(a.name).localeCompare(b.name));
  const act=all.filter(h=>!h.archived);
  const an={};all.forEach(h=>an[h.id]=analyse(h));
  // per-day XP, perfect days, show-up days
  const xpDay={},perfect=new Set(),showed=new Set();let first=TODAY;
  all.forEach(h=>{const s=startOf(h);if(s<first)first=s});
  for(let d=first;d<=TODAY;d=addD(d,1)){
    let xp=0,due=0,ok=0,real=0;
    for(const h of all){
      if(d<startOf(h)||d>endOf(h))continue;
      if(isQuit(h)){if(dayInfo(h,d).v===1)xp+=10;continue}
      const e=entryXP(h,d);xp+=e;const inf=dayInfo(h,d);if(inf.log&&!inf.skip)showed.add(d);
      if(dueOn(h,d)){due++;if(inf.skip||inf.v>=1)ok++;if(inf.v>=1)real++}
      if(isWeekly(h)&&inf.v>=1){const wi=weekInfo(h,d);if(wi.eff>0&&wi.before+1===wi.eff)xp+=25}
    }
    if(due>0&&ok===due&&real>0){perfect.add(d);xp+=15}
    if(xp)xpDay[d]=xp;
  }
  // goals
  const goals=[];let goalsDone=0;
  all.forEach(h=>goalsOf(h).forEach(g=>{const st=goalState(h,g,an[h.id]);goals.push({h,g,st});if(st.done)goalsDone++}));
  let xp=Object.values(xpDay).reduce((a,b)=>a+b,0)+goalsDone*100;
  const lv=levelOf(xp);
  const M={rev:S.rev,day:TODAY,all,act,an,xpDay,perfect,showed,goals,goalsDone,xp,lv,first};
  M.badges=badges(M);
  MEMO=M;return M;
}
/* ================= badges ================= */
function perfectRun(M,len){ // calendar weeks (len 'w') or months ('m') where every day with something due was perfect
  let n=0;const keys={};
  for(let d=M.first;d<=TODAY;d=addD(d,1)){
    const k=len==='w'?wkStart(d):d.slice(0,7);const o=keys[k]||(keys[k]={ok:true,any:false,end:len==='w'?addD(k,6):ymd(new Date(pd(d).getFullYear(),pd(d).getMonth()+1,0))});
    let due=0;for(const h of M.all)if(dueOn(h,d))due++;
    if(due){if(M.perfect.has(d))o.any=true;else o.ok=false}
  }
  for(const k in keys){const o=keys[k];if(o.ok&&o.any&&o.end<=TODAY)n++}
  return n;
}
const BDG=[
  ['first','First step','Log your first entry',M=>M.showed.size||M.all.some(h=>isQuit(h)&&M.an[h.id].done),null],
  ['p1','Perfect day','Everything due, done',M=>M.perfect.size>=1,M=>[M.perfect.size,1]],
  ['p10','10 perfect days','Ten days with everything done',M=>M.perfect.size>=10,M=>[M.perfect.size,10]],
  ['pw','Perfect week','A full week, nothing missed',M=>perfectRun(M,'w')>=1,null],
  ['pm','Perfect month','A whole month, nothing missed',M=>perfectRun(M,'m')>=1,null],
  ['s7','7-day streak','Any habit, 7 days running',M=>maxDayStreak(M)>=7,M=>[maxDayStreak(M),7]],
  ['s30','30-day streak','Any habit, 30 days running',M=>maxDayStreak(M)>=30,M=>[maxDayStreak(M),30]],
  ['s100','100-day streak','Any habit, 100 days running',M=>maxDayStreak(M)>=100,M=>[maxDayStreak(M),100]],
  ['root','Rooted','A habit reaches 80% strength',M=>M.all.some(h=>M.an[h.id].str>=.8),M=>[Math.round(Math.max(0,...M.all.map(h=>M.an[h.id].str))*100),80]],
  ['fin','Finisher','Finish an item you were working through',M=>M.all.some(h=>fieldsOf(h).some(f=>f.type==='item'&&fieldStats(h,f).items.some(i=>i.doneD))),null],
  ['g1','Goal getter','Achieve a goal',M=>M.goalsDone>=1,M=>[M.goalsDone,1]],
  ['g5','High achiever','Achieve 5 goals',M=>M.goalsDone>=5,M=>[M.goalsDone,5]],
  ['d30','Showed up ×30','Log something on 30 days',M=>M.showed.size>=30,M=>[M.showed.size,30]],
  ['d100','Showed up ×100','Log something on 100 days',M=>M.showed.size>=100,M=>[M.showed.size,100]],
  ['d300','Showed up ×300','Log something on 300 days',M=>M.showed.size>=300,M=>[M.showed.size,300]],
  ['l5','Level 5','Reach level 5',M=>M.lv.L>=5,M=>[M.lv.L,5]],
  ['l10','Level 10','Reach level 10',M=>M.lv.L>=10,M=>[M.lv.L,10]],
  ['l20','Level 20','Reach level 20',M=>M.lv.L>=20,M=>[M.lv.L,20]]];
function maxDayStreak(M){let b=0;for(const h of M.all){const a=M.an[h.id];if(a.unit==='d')b=Math.max(b,a.best)}return b}
function badges(M){const out={};for(const b of BDG){let ok=false;try{ok=!!b[3](M)}catch(e){}out[b[0]]=ok}return out}

