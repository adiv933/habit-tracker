/* Built from src/ by build.sh — edit src/, not this file. */
(()=>{
"use strict";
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

/* ================= habit icons (24×24 line drawings, drawn in the badge colour's white) ================= */
const ICONS={
 run:['Running','<circle cx="15" cy="4.5" r="1.8"/><path d="M5 20l4-5 3 2.5 1.5 4.5"/><path d="M9 15l2.2-6 4 2 2.3 3.5"/><path d="M11.2 9L8 10.2 6 13"/>'],
 walk:['Walking','<circle cx="13" cy="4.5" r="1.8"/><path d="M9.5 21l2.5-6.5 3 3V21"/><path d="M12 14.5l-.8-5 3.8 2 2 3"/><path d="M11.2 9.5L8 11.5l-1 3"/>'],
 bike:['Cycling','<circle cx="6" cy="16.5" r="3.5"/><circle cx="18" cy="16.5" r="3.5"/><path d="M6 16.5l4-8h5l3 8M10 8.5l3 8M13.5 5.5h3"/>'],
 swim:['Swimming','<circle cx="16" cy="6" r="1.8"/><path d="M6.5 12l5-4 4 3.2M3 17c2 1.3 4 1.3 6 0s4-1.3 6 0 4 1.3 6 0"/>'],
 hike:['Hiking','<path d="M3 20l6-10 4 6 3-4 5 8z"/>'],
 dumbbell:['Strength','<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>'],
 yoga:['Yoga / meditation','<path d="M12 20c-4 0-8-2-9-6 3 0 6 1 9 4 3-3 6-4 9-4-1 4-5 6-9 6z"/><path d="M12 17.5c-2-3-2-7 0-11 2 4 2 8 0 11z"/>'],
 heart:['Health','<path d="M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z"/>'],
 water:['Water','<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'],
 apple:['Eat well','<path d="M12 7.5c-2-1.5-6-1-7 3s1 9.5 4 9.5c1.2 0 1.8-.6 3-.6s1.8.6 3 .6c3 0 5-5.5 4-9.5s-5-4.5-7-3z"/><path d="M12 7.5c0-2 1-3.5 3-4.5"/>'],
 leaf:['Greens / vegan','<path d="M5 19C5 11 10 5 20 5c0 10-6 15-14 15"/><path d="M5 19l7-7"/>'],
 pill:['Medicine / vitamins','<path d="M10.5 20.5l10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7z"/><path d="M8.5 8.5l7 7"/>'],
 sleep:['Sleep','<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5 7.5 7.5 0 1 0 19.5 14.5z"/><path d="M15 3h3.5L15 6.5h3.5"/>'],
 tooth:['Teeth / floss','<path d="M7 3C5 3 4 5 4 7c0 3 1.5 4 2 7s1 7 2.5 7S10 16 12 16s2 5 3.5 5 2-4 2.5-7 2-4 2-7c0-2-1-4-3-4-2.5 0-3 1.5-5 1.5S9.5 3 7 3z"/>'],
 sun:['Morning','<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'],
 book:['Reading','<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 5.5v15A2.5 2.5 0 0 0 6.5 23"/><path d="M20 18v3H6.5"/>'],
 bulb:['Learning / ideas','<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>'],
 cap:['Study','<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c2 2 10 2 12 0v-5M22 9v6"/>'],
 lang:['Language','<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'],
 pen:['Journal / writing','<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'],
 code:['Coding','<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>'],
 music:['Music practice','<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'],
 headphones:['Listening / podcasts','<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><path d="M4 15h3v5H5a1 1 0 0 1-1-1zM20 15h-3v5h2a1 1 0 0 0 1-1z"/>'],
 palette:['Art / drawing','<path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><path d="M7.5 11h.01M10 7.5h.01M15 7.5h.01"/>'],
 camera:['Photography','<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'],
 target:['Focus / goal','<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'],
 clock:['Time block','<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'],
 check:['Done / to-do','<path d="M5 12.5l4.5 4.5L19 7.5"/>'],
 calendar:['Routine','<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/><path d="M9 15l2 2 4-4"/>'],
 star:['Something special','<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'],
 flame:['Streak / energy','<path d="M12 3c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.6 1.4-4.3 2.6-5.4.3 2 1.2 3 2.4 3.4C11 8 11 5 12 3z"/>'],
 smile:['Mood','<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4 4 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>'],
 coffee:['Coffee / tea','<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 10h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M12 3v3"/>'],
 home:['Home / chores','<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>'],
 sparkle:['Clean / tidy','<path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8zM18.5 15l.8 1.7 1.7.8-1.7.8-.8 1.7-.8-1.7-1.7-.8 1.7-.8z"/>'],
 sprout:['Growth / plants','<path d="M12 21v-8M12 13c0-4-3-6-7-6 0 4 3 6 7 6zM12 11c0-3.5 2.5-6 7-6 0 4-3 6-7 6z"/>'],
 paw:['Pet','<path d="M12 13c-3 0-5 3-5 5 0 1.5 1 2 2 2 1.2 0 1.8-.6 3-.6s1.8.6 3 .6c1 0 2-.5 2-2 0-2-2-5-5-5z"/><circle cx="6" cy="10" r="1.6"/><circle cx="9.5" cy="5.8" r="1.6"/><circle cx="14.5" cy="5.8" r="1.6"/><circle cx="18" cy="10" r="1.6"/>'],
 people:['Friends / family','<circle cx="9" cy="7.5" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4a3.5 3.5 0 0 1 0 7M18 14c2 .6 3 3 3 6"/>'],
 wallet:['Money / saving','<path d="M4 7h15a1 1 0 0 1 1 1v11H5a1 1 0 0 1-1-1z"/><path d="M4 7l12-3v3M16 13h.01"/>'],
 scale:['Weight','<path d="M4 5h16v15H4z"/><path d="M9 10a3 3 0 0 1 6 0M12 10l1.5-1.5"/>'],
 phoneOff:['Screen time','<path d="M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2"/><path d="M3 3l18 18"/>'],
 tv:['TV / streaming','<path d="M3 6h18v12H3zM8 21h8M9 3l3 3 3-3"/>'],
 game:['Gaming','<path d="M6 9h12a4 4 0 0 1 0 8c-1.5 0-2.3-1-3-2H9c-.7 1-1.5 2-3 2a4 4 0 0 1 0-8z"/><path d="M8 11v3M6.5 12.5h3M15.5 12h.01M17.5 14h.01"/>'],
 noSmoke:['No smoking','<path d="M3 14h11v3H3zM17 14v3M20 14v3M17 10.5c0-2 3-2 3-4.5"/><path d="M3 3l18 18"/>'],
 wine:['Alcohol','<path d="M8 3h8l-1 7a3 3 0 0 1-6 0z"/><path d="M12 13v7M8 21h8"/>'],
 candy:['Sugar / sweets','<circle cx="12" cy="12" r="4"/><path d="M8 12l-4-3v6zM16 12l4-3v6z"/>'],
 ban:['Quit / avoid','<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>'],
};
const iconSvg=(id,sw=2.1)=>ICONS[id]?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[id][1]}</svg>`:'';
/** letters for a badge when no icon is picked: initials of two words, else the first letter (any script) */
function autoLabel(name){const w=String(name||'').trim().split(/\s+/).filter(Boolean);if(!w.length)return'·';const g=s=>graphemes(s)[0]||'';
  if(w.length>1&&/^[\p{L}\p{N}]/u.test(w[1]))return(g(w[0])+g(w[1])).toUpperCase();return g(w[0]).toUpperCase()}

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

/* ================= sync with the server =================
   The page keeps a full copy of your data in localStorage, so it opens instantly (and offline).
   Every change goes into an outbox that is sent to the server one write at a time, each with the
   version it was based on. If another device changed the same item first, the server refuses
   (409) and the newer version wins here, so nothing you wrote elsewhere is silently overwritten. */
const CK='ht-cache-v1',QK='ht-outbox-v1',UK='ht-ui-v1';
let VER={},SINCE=0,OUT=[],syncing=false,pumping=false,synced=false,UID=null,CFG={signups:'open'};
function note(t){$('#note').textContent=t||''}
function bump(){S.rev++;render();if(S.sheet&&!$('#shw').classList.contains('open'))openSheet()}
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function saveCache(){lsSet(CK,{uid:UID,user:S.user,habits:S.habits,logs:S.logs,ver:VER,since:SINCE})}
function loadCache(){const c=lsGet(CK,null);if(c){UID=c.uid||null;S.user=c.user||null;S.habits=c.habits||{};S.logs=c.logs||{};VER=c.ver||{};SINCE=c.since||0;S.cached=true}OUT=lsGet(QK,[])}
/** a different account on this device: drop the previous account's copy and unsent changes */
function switchUser(u){if(UID&&u&&UID===u.id){S.user=u;return}REM.loaded=false;UID=u?u.id:null;S.user=u||null;S.habits={};S.logs={};VER={};SINCE=0;OUT=[];lsSet(QK,OUT);S.okH=S.okL=false;synced=false;saveCache();bump()}
class HttpErr extends Error{constructor(s,b){super('HTTP '+s);this.status=s;this.body=b}}
async function api(method,url,body){
  if(method!=='GET'&&!body)body={};
  let r;try{r=await fetch(url,{method,headers:body?{'content-type':'application/json'}:{},body:body?JSON.stringify(body):undefined,credentials:'same-origin',cache:'no-store'})}catch(e){throw new HttpErr(0)}
  const ct=r.headers.get('content-type')||'';const j=ct.includes('application/json')?await r.json().catch(()=>null):null;
  if(!r.ok)throw new HttpErr(r.status,j);
  if(!j)throw new HttpErr(503);/* e.g. the host's "waking up" page instead of our API */
  return j;
}
const keyOf=o=>o.c+'/'+o.id;
const pending=k=>OUT.some(o=>keyOf(o)===k);
function statusNote(){
  if(!S.auth)return note('');const n=OUT.length;
  if(S.offline)note(n?`Offline — ${plural(n,'change')} will sync when you’re back online.`:'Offline — showing the copy saved on this device.');
  else if(S.waking)note('Waking the server up (free hosting sleeps when idle)… your saved copy is shown meanwhile.');
  else note(n>2?`Syncing ${plural(n,'change')}…`:'');
}
async function sync(){
  if(syncing||!S.auth)return;syncing=true;
  const wake=setTimeout(()=>{S.waking=true;statusNote()},4000);
  try{
    if(!UID){const me=await api('GET','/api/me');switchUser(me.user)}
    const j=await api('GET','/api/sync?since='+encodeURIComponent(SINCE));
    if(j.user&&j.user.id!==UID){switchUser(j.user);syncing=false;clearTimeout(wake);return sync()}
    S.user=j.user||S.user;let ch=false;
    for(const c of['habits','logs'])for(const d of j[c]||[]){const k=c+'/'+d.id;if(pending(k))continue;
      if(d.deleted){if(S[c][d.id]){delete S[c][d.id];ch=true}}else{S[c][d.id]=d.data;ch=true}VER[k]=d.v}
    SINCE=j.now;S.okH=S.okL=true;S.cached=true;S.offline=false;saveCache();
    if(ch||!synced)bump();synced=true;pump();
  }catch(e){if(e.status===401)showLogin();else S.offline=true}
  finally{clearTimeout(wake);S.waking=false;syncing=false;statusNote()}
}
/** optimistic local write + queue for the server. Resolves at once. */
function put(c,id,o){
  if(o==null)delete S[c][id];else S[c][id]=o;S.rev++;saveCache();
  const k=c+'/'+id;OUT=OUT.filter((x,i)=>(pumping&&i===0)||keyOf(x)!==k);/* only the latest change to an item needs sending */
  OUT.push({c,id,data:o??null});lsSet(QK,OUT);statusNote();setTimeout(pump,0);return Promise.resolve(true);
}
async function pump(){
  if(pumping||!OUT.length||!S.auth)return;pumping=true;let conflicts=0;
  try{
    while(OUT.length){
      const o=OUT[0],k=keyOf(o);
      try{const r=await api(o.data==null?'DELETE':'PUT',`/api/${o.c}/${encodeURIComponent(o.id)}`,{data:o.data,base:VER[k]||0});VER[k]=r.v}
      catch(e){
        if(e.status===409&&e.body&&e.body.current){const cur=e.body.current;VER[k]=cur.v;
          if(cur.deleted&&o.data!=null)continue;/* it was deleted elsewhere: safe to write again on top */
          if(!(cur.deleted&&o.data==null)){/* changed on another device: keep that version */
            if(cur.deleted)delete S[o.c][o.id];else S[o.c][o.id]=cur.data;conflicts++}}
        else if(e.status===401){showLogin();break}
        else if(e.status===0||e.status>=500){S.offline=true;break}
        else toast('A change couldn’t be saved ('+e.status+') and was skipped.');
      }
      OUT.shift();lsSet(QK,OUT);if(!OUT.length)S.offline=false;
    }
  }finally{pumping=false;saveCache();statusNote();if(conflicts){bump();toast(`${plural(conflicts,'item')} changed on another device — showing the latest version.`)}}
}
function showLogin(){S.auth=false;note('');renderLogin();$('#login').hidden=false;setTimeout(()=>($('#em')||$('#pw'))?.focus(),60)}
let LMODE='in';
function renderLogin(){const up=LMODE==='up',can=CFG.signups!=='closed';
  $('#ltabs').innerHTML=can?`<div class="seg" style="margin-bottom:16px"><button type="button" class="${!up?'on':''}" data-lmode="in">Sign in</button><button type="button" class="${up?'on':''}" data-lmode="up">Create account</button></div>`:'';
  $('#lname').hidden=!up;$('#linv').hidden=!(up&&CFG.signups==='invite');
  $('#pw').autocomplete=up?'new-password':'current-password';$('#lhint').textContent=up?'At least 8 characters.':'';
  $('#lbtn').textContent=up?'Create account':'Sign in';$('#lsub').textContent=up?'Make an account to keep your habits in sync across your devices.':'Sign in to open your habits on this device.';$('#lerr').textContent=''}
const LERR={wrong_login:'That email and password don’t match.',email_taken:'There’s already an account with that email — sign in instead.',bad_email:'That doesn’t look like an email address.',weak_password:'Use at least 8 characters for the password.',bad_invite:'That invite code isn’t right.',signups_closed:'New accounts aren’t open right now.',too_many_tries:'Too many tries — wait a while and try again.'};
async function doLogin(e){
  e.preventDefault();const b=$('#lbtn'),up=LMODE==='up';$('#lerr').textContent='';b.disabled=true;const label=b.textContent;b.textContent=up?'Creating…':'Signing in…';
  try{const body={email:$('#em').value,password:$('#pw').value};if(up){body.name=$('#nm').value;body.invite=$('#inv').value}
    const r=await api('POST',up?'/api/signup':'/api/login',body);
    switchUser(r.user);S.auth=true;$('#login').hidden=true;$('#pw').value='';await sync();if(up)toast(`Welcome${r.user.name?', '+esc(r.user.name):''}! Add your first habit to get started.`)}
  catch(er){$('#lerr').textContent=(er.body&&LERR[er.body.error])||(er.status?'Something went wrong ('+er.status+'). Try again.':'Can’t reach the server — it may be waking up. Try again in a moment.')}
  finally{b.disabled=false;b.textContent=label}
}
function clearLocal(){for(const k of[CK,QK,UK])try{localStorage.removeItem(k)}catch(e){}}
async function logout(everywhere){
  if(OUT.length){toast(`Wait until ${plural(OUT.length,'change')} ${OUT.length===1?'has':'have'} synced, then sign out.`);return}
  try{await api('POST',everywhere?'/api/signout-everywhere':'/api/logout')}catch(e){if(everywhere){toast('Couldn’t reach the server — try again.');return}}
  clearLocal();location.reload();
}
let uiT=0;
function saveUI(){clearTimeout(uiT);uiT=setTimeout(()=>lsSet(UK,{tab:S.tab,date:S.date,sheet:S.sheet,hmF:S.hmF,hmY:S.hmY,t:Date.now()}),250)}
function initStore(){
  api('GET','/api/config').then(c=>{CFG=c;if(!S.auth)renderLogin()}).catch(()=>{});
  loadCache();if(S.cached)bump();statusNote();sync();
  setInterval(()=>{if(document.visibilityState==='visible'){sync();pump()}},30000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync()});
  addEventListener('online',()=>{S.offline=false;sync();pump()});
  addEventListener('focus',()=>sync());
}
const ready=()=>S.okH&&S.okL;
/* ================= daily reminders (web push) ================= */
const REM={loaded:false,available:false,on:false,time:'20:00',devices:0,here:false,busy:false,err:''};
const pushOK=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const tzName=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'}catch(e){return'UTC'}};
function b64key(s){const p='='.repeat((4-s.length%4)%4),b=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0))}
async function loadReminder(){
  try{const r=await api('GET','/api/reminder');Object.assign(REM,r,{loaded:true});
    if(pushOK()&&navigator.serviceWorker.controller){const reg=await navigator.serviceWorker.ready;REM.here=!!(await reg.pushManager.getSubscription())}}
  catch(e){REM.loaded=true}
  if(S.tab==='me')render();
}
async function subscribeHere(){
  const reg=await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64key(CFG.push)});
  const r=await api('POST','/api/push/subscribe',{subscription:sub.toJSON()});REM.devices=r.devices;REM.here=true;
}
async function setReminder(on,time){
  REM.err='';REM.busy=true;render();
  try{
    if(on){
      if(!pushOK())throw new Error('unsupported');
      const perm=Notification.permission==='granted'?'granted':await Notification.requestPermission();
      if(perm!=='granted')throw new Error('denied');
      await subscribeHere();
    }
    await api('POST','/api/reminder',{on,time:time||REM.time,tz:tzName()});
    REM.on=on;if(time)REM.time=time;
    toast(on?`Reminder set for <b>${esc(fmtTime(REM.time))}</b> every day`:'Daily reminder turned off');
  }catch(e){REM.err=e.message==='denied'?'Notifications are blocked for this app. Allow them in your phone’s settings, then try again.':e.message==='unsupported'?'This browser can’t show notifications.':'Couldn’t save the reminder — check your connection and try again.'}
  finally{REM.busy=false;render()}
}
function fmtTime(t){const[h,m]=String(t||'20:00').split(':').map(Number);const d=new Date(2000,0,1,h,m);try{return d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}catch(e){return t}}
function reminderCard(){
  if(!REM.loaded){loadReminder();return`<div class="card mut" style="font-size:14px">Loading reminder settings…</div>`}
  if(!REM.available||!CFG.push)return`<div class="card"><p class="mut" style="margin:0;font-size:14px">Reminders aren’t switched on for this server yet (it needs its notification keys — see the README).</p></div>`;
  let warn='';
  if(isIOS()&&!standalone())warn='On iPhone, add this app to your Home Screen first (Share → Add to Home Screen), then open it from there to turn on reminders.';
  else if(!pushOK())warn='This browser can’t show notifications. Try Chrome on Android, or the Home Screen app on iPhone.';
  else if(Notification.permission==='denied')warn='Notifications are blocked for this app. Allow them in your phone’s settings to get reminders.';
  const can=!warn;
  return`<div class="card"><button class="tg ${REM.on?'on':''}" data-act="remToggle" ${can&&!REM.busy?'':'disabled'}><span>Remind me about open habits<br><span class="mini" style="margin:0">One notification a day listing what’s still not done</span></span><span class="sw"></span></button>
   <div class="ug" style="margin-top:12px"><label class="lbl" for="remTime" style="margin:0;flex:1">Time</label><input class="inp" id="remTime" type="time" value="${esc(REM.time)}" style="max-width:150px" ${can?'':'disabled'}></div>
   ${warn?`<div class="warnbox" style="margin:12px 0 0">${esc(warn)}</div>`:''}${REM.err?`<div class="errbox" style="margin:12px 0 0">${esc(REM.err)}</div>`:''}
   ${REM.on&&can?`<p class="mini" style="margin:10px 0 0">${REM.here?'This device gets reminders.':'This device isn’t set up yet — tap the switch off and on here to add it.'} ${plural(REM.devices||0,'device')} in total. Times use ${esc(tzName())}.</p><button class="btn sm" style="margin-top:10px" data-act="remTest">Send a test now</button>`:''}</div>`;
}
/* ================= small renderers ================= */
const badge=(h,cls='')=>`<span class="bdg ${cls}${ICONS[h.icon]?' ic':''}" style="--c:${okColor(h.color)}">${ICONS[h.icon]?iconSvg(h.icon):esc(autoLabel(h.name))}</span>`;
function ring(p,c,size=44,sw=5,inner=''){const r=(size-sw)/2,C=2*Math.PI*r,o=C*(1-clamp(p||0,0,1));
  return`<svg class="rg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle class="rt" cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke-width="${sw}"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${o}" transform="rotate(-90 ${size/2} ${size/2})"/>${inner}</svg>`}
function checkRing(p,c,done,size=44){const s=size/2;const inner=done?`<circle cx="${s}" cy="${s}" r="${s-1}" fill="${c}"/><path d="M${s-7} ${s+.5}l4.5 4.5 9-9.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`:'';return ring(done?1:p,c,size,5,inner)}
const ICON={
 chev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
 chevr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
 x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
 up:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>',
 down:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
 edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
 plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
 trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
 flame:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 4 5 5.5 5 11a5 5 0 01-10 0c0-2.6 1.4-4.3 2.6-5.4.3 2 1.2 3 2.4 3.4C11 8 11 5 12 2z"/></svg>',
 moon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/></svg>',
};

/** one-line summary of what was logged */
function logSummary(h,l){
  if(!l||!l.v)return'';const v=l.v;if(v._skip)return'Rest day — streak protected';const out=[];
  for(const f of fieldsOf(h)){const x=v[f.id];if(x==null||x===''||(Array.isArray(x)&&!x.length))continue;
    switch(f.type){
      case'check':if(x)out.push(f.label);break;
      case'number':out.push(fmtN(num(x),2)+(f.unit?' '+f.unit:''));break;
      case'dur':out.push(fmtDur(x));break;
      case'choice':out.push(String(x));break;
      case'multi':if(Array.isArray(x))out.push(x.join(', '));break;
      case'rating':out.push(f.label+' '+x+'/5');break;
      case'item':if(x.n)out.push(x.n+(x.done?' (finished)':''));break;
      case'sets':{const ex=setsOf(x).filter(e=>e.n);if(ex.length)out.push(plural(ex.length,'exercise')+' · '+plural(nSets(x),'set')+(vol(x)?' · '+fmtN(vol(x)/1000,2)+' t':''));break}
      case'text':out.push('“'+String(x).slice(0,60)+'”');break}}
  const dt=distTime(h);if(dt){const ds=num(v[dt.d.id]),ts=secsOf(dt.t,v[dt.t.id]);if(ds>0&&ts>0)out.push(fmtPace(ts/ds)+' /'+dt.d.unit)}
  if(h.accumulate&&v._n>1)out.push(v._n+' adds');
  return out.join(' · ');
}
function streakText(h,an,d){
  if(isQuit(h))return`${plural(an.cur,'day')} clean · best ${an.best}`;
  if(isAny(h)){const w=wkStart(d);let c=0;for(let i=0;i<7;i++)if(dayInfo(h,addD(w,i)).v>=1)c++;return`Anytime · ${c} this week · ${an.done} total${an.cur>1?` · ${an.cur}-day run`:''}`}
  const t=T(h);let s=schedText(h);
  if(t.t==='weekly'){const wi=weekInfo(h,d);s=`${wi.c} of ${wi.eff||t.n||1} this week`;if(an.cur)s+=` · ${an.cur}-week streak`;return s}
  if(an.cur)s+=` · ${an.cur}-day streak`;return s;
}

/* ================= header ================= */
function renderHeader(M){
  const y=pd(TODAY).getFullYear();
  if(TODAY<'2027-01-01'){$('#hYear').textContent='2027';$('#hDay').textContent=plural(diffD(TODAY,'2027-01-01'),'day')+' to 2027';}
  else{const len=(y%4===0&&y%100!==0)||y%400===0?366:365;$('#hYear').textContent=y;$('#hDay').textContent=`Day ${diffD(y+'-01-01',TODAY)+1} of ${len}`}
  $('#hLvl').textContent=M.lv.L;$('#hTitle').textContent=M.lv.title;$('#hXp').textContent=`${fmtN(M.lv.into)} / ${fmtN(M.lv.need)} XP · ${fmtN(M.xp)} total`;
  $('#hBar').style.width=Math.round(M.lv.into/M.lv.need*100)+'%';
}

/* ================= Today ================= */
function todayView(M){
  const D=S.date,isT=D===TODAY;
  if(!M.act.length)return dateNav(D)+emptyHabits();
  const cards=M.act.map(h=>{const inf=dayInfo(h,D);const due=dueOn(h,D);const done=isQuit(h)?true:inf.skip||inf.v>=1;return{h,inf,due,done}});
  const dueL=cards.filter(c=>!isQuit(c.h)&&c.due&&!c.done),doneL=cards.filter(c=>c.done&&(c.due||isQuit(c.h)||c.inf.log)),
        anyL=cards.filter(c=>isAny(c.h)&&!dueL.includes(c)&&!doneL.includes(c)),nd=cards.filter(c=>!dueL.includes(c)&&!doneL.includes(c)&&!anyL.includes(c));
  const dueN=cards.filter(c=>c.due).length,okN=cards.filter(c=>c.due&&c.done).length;
  const xp=M.xpDay[D]||0;
  let msg;if(!dueN)msg='Nothing due '+(isT?'today':'this day')+' — log anything you did';else if(okN===dueN)msg=isT?'All done. Great day.':'Everything done that day.';else msg=`${dueN-okN} to go`;
  const pc=dueN?okN/dueN:(cards.some(c=>c.inf.log)?1:0);
  return dateNav(D)+`<div class="card sum">${ring(pc,'var(--acc)',72,8,`<text x="36" y="41" text-anchor="middle" font-family="Sora,sans-serif" font-weight="800" font-size="16" fill="currentColor">${okN}/${dueN}</text>`)}
   <div><h1>${esc(msg)}</h1><p>${fmtN(xp)} XP earned ${isT?'today':'this day'}${M.perfect.has(D)?' · perfect day':''}</p></div></div>`
   +(dueL.length?`<div class="sec"><h2>To do</h2><span class="mut">${dueL.length}</span></div><div class="stack">${dueL.map(c=>hcard(c,M)).join('')}</div>`:'')
   +(doneL.length?`<div class="sec"><h2>Done</h2><span class="mut">${doneL.length}</span></div><div class="stack">${doneL.map(c=>hcard(c,M)).join('')}</div>`:'')
   +(anyL.length?`<div class="sec"><h2>Anytime</h2><span class="mut">log whenever you like</span></div><div class="stack">${anyL.map(c=>hcard(c,M)).join('')}</div>`:'')
   +(nd.length?`<div class="sec"><h2>Not due ${isT?'today':'this day'}</h2><span class="mut">log anyway</span></div><div class="stack nd">${nd.map(c=>hcard(c,M)).join('')}</div>`:'');
}
function dateNav(D){const isT=D===TODAY;const lab=isT?'Today':D===addD(TODAY,-1)?'Yesterday':fmtD(D);
  return`<div class="dnav"><button class="ib" data-act="day" data-n="-1" aria-label="Previous day">${ICON.chev}</button><div class="dl">${esc(lab)}<small>${isT?esc(fmtD(D)):`<button data-act="day" data-n="0" style="color:var(--acc2);font-weight:600">Back to today</button>`}</small></div><button class="ib" data-act="day" data-n="1" aria-label="Next day" ${isT?'disabled':''}>${ICON.chevr}</button></div>`}
function emptyHabits(){return`<div class="card empty" style="margin-top:12px"><h3>${ready()?'No habits yet':'Loading your habits…'}</h3>${ready()?`<p>Add anything you want to do more of, keep under a limit, or quit.</p><button class="btn pri" data-act="newHabit">${ICON.plus} New habit</button>`:''}</div>`}
function hcard(c,M){
  const{h,inf}=c,an=M.an[h.id],col=okColor(h.color),D=S.date;
  let meta=streakText(h,an,D),line='',extra='',p=0,done=c.done;
  if(isQuit(h)){
    if(inf.slip){line='Slip logged — a fresh start. Best run: '+plural(an.best,'day');done=false}
    else line=D<startOf(h)?'Before you started':'Clean'+(D===TODAY?' so far today':'')+' · tap to log a slip';
  }else{
    line=inf.log?logSummary(h,inf.log):(c.due||isAny(h)?'':T(h).t==='weekly'&&weekInfo(h,D).eff>0&&weekInfo(h,D).c>=weekInfo(h,D).eff?'Week target met':D<startOf(h)?'Before you started':'');
    const tf=tgtF(h);
    if(tf&&!inf.skip){const g=h.goal,x=inf.x??0,gv=+g.v,u=tf.type==='dur'?'min':tf.type==='sets'?'kg':(tf.unit||'');
      if(g.op==='<='){const over=inf.log&&x>gv;extra=`<div class="bar" style="--c:${over?'var(--bad)':col}"><i style="width:${inf.log?clamp(x/gv,0,1)*100:0}%"></i></div><div class="tgt"><span>${inf.log?fmtN(x)+' / '+fmtN(gv)+' '+esc(u):'Limit '+fmtN(gv)+' '+esc(u)}</span><span>${inf.log?(over?'<b style="color:var(--bad)">Over by '+fmtN(x-gv)+'</b>':'Under the limit'):''}</span></div>`;p=inf.log&&!over?1:0}
      else{p=inf.v||0;extra=`<div class="bar" style="--c:${col}"><i style="width:${p*100}%"></i></div><div class="tgt"><span>${fmtN(x)} / ${fmtN(gv)} ${esc(u)}</span><span>${Math.round(p*100)}%</span></div>`}}
    else p=done?1:0;
  }
  return`<button class="hc ${done&&!isQuit(h)?'dn':''}" data-act="log" data-h="${esc(h.id)}">${badge(h)}<div><div class="hn">${esc(h.name)}</div><div class="hm">${esc(meta)}</div>${line?`<div class="hl">${esc(line)}</div>`:''}${extra}</div><span class="rgb">${inf.skip?`<span style="color:var(--mut)">${ICON.moon}</span>`:checkRing(p,col,done)}</span></button>`;
}

/* ================= Progress ================= */
function dayRate(M,d){let due=0,ok=0,any=false;for(const h of M.all){if(dueOn(h,d)){due++;if(doneOn(h,d))ok++}else if(!isQuit(h)&&dayInfo(h,d).v>=1)any=true}return due?ok/due:any?1:null}
function rangeRate(M,a,b,hs){let due=0,ok=0;for(let d=a;d<=b;d=addD(d,1))for(const h of hs||M.all){if(dueOn(h,d)){due++;if(doneOn(h,d))ok++}}return due?ok/due:null}
function rangeXP(M,a,b){let x=0;for(let d=a;d<=b;d=addD(d,1))x+=M.xpDay[d]||0;return x}
function delta(a,b,fmt){if(a==null||b==null)return'';const d=a-b;if(Math.abs(d)<1e-9)return'<span class="d mut">same as last week</span>';return`<span class="d ${d>0?'up':'dn2'}">${d>0?'▲':'▼'} ${fmt(Math.abs(d))} vs last week</span>`}
function progressView(M){
  if(!M.all.length)return emptyHabits();
  const hs=M.act.length?M.act:M.all;
  const rings=`<div class="rings">${hs.map(h=>{const a=M.an[h.id],c=okColor(h.color);return`<button class="rc" data-act="goPanel" data-h="${esc(h.id)}">${ring(a.str,c,64,7,`<text x="32" y="37" text-anchor="middle" font-family="Sora,sans-serif" font-weight="800" font-size="14" fill="currentColor">${Math.round(a.str*100)}%</text>`)}<div class="nm">${esc(h.name)}</div><div class="sb">${isQuit(h)?plural(a.cur,'day')+' clean':a.cur?a.cur+(a.unit==='w'?'-wk':'-day')+' streak':'strength'}</div></button>`}).join('')}</div>`;
  // weekly recap
  const w0=wkStart(TODAY),lw=addD(w0,-7),lwEnd=addD(w0,-1),lwSame=addD(lw,dow(TODAY));
  const r1=rangeRate(M,w0,TODAY),r0=rangeRate(M,lw,lwEnd),x1=rangeXP(M,w0,TODAY),x0=rangeXP(M,lw,lwEnd);
  const b30=[];for(let i=29;i>=0;i--){const d=addD(TODAY,-i);b30.push([d,dayRate(M,d)])}
  const recap=`<div class="card"><div class="cmp"><div class="kv"><div class="k">Done this week</div><div class="v">${r1==null?'–':Math.round(r1*100)+'%'}</div>${delta(r1==null?null:r1*100,r0==null?null:r0*100,v=>Math.round(v)+' pts')}</div><div class="kv"><div class="k">XP this week</div><div class="v">${fmtN(x1)}</div>${delta(x1,x0,v=>fmtN(v))}</div></div>
   <div class="bars" aria-label="Daily completion, last 30 days">${b30.map(([d,r])=>`<i class="${r==null||r===0?'z':''} ${d===TODAY?'t':''}" style="height:${r==null?2:Math.max(3,r*100)}%" title="${esc(fmtD(d))}: ${r==null?'nothing due':Math.round(r*100)+'%'}"></i>`).join('')}</div><div class="axis"><span>${esc(fmtDs(b30[0][0]))}</span><span>Daily completion · 30 days</span><span>Today</span></div></div>`;
  // monthly
  const m0=TODAY.slice(0,8)+'01',pm=ymd(new Date(pd(m0).getFullYear(),pd(m0).getMonth()-1,1)),pmEnd=addD(m0,-1);
  const imp=[],slip=[];for(const h of M.act){if(isQuit(h))continue;const a=rangeRate(M,m0,TODAY,[h]),b=rangeRate(M,pm,pmEnd,[h]);if(a==null||b==null)continue;const d=(a-b)*100;if(d>=10)imp.push([h,d]);else if(d<=-10)slip.push([h,d])}
  const risk=M.goals.filter(x=>!x.h.archived&&(x.st.status==='behind'));
  const month=`<div class="card"><div class="cmp"><div class="kv"><div class="k">${MON[pd(TODAY).getMonth()]} so far</div><div class="v">${(()=>{const r=rangeRate(M,m0,TODAY);return r==null?'–':Math.round(r*100)+'%'})()}</div></div><div class="kv"><div class="k">${MON[pd(pm).getMonth()]}</div><div class="v">${(()=>{const r=rangeRate(M,pm,pmEnd);return r==null?'–':Math.round(r*100)+'%'})()}</div></div></div>
   <div class="gs" style="font-size:14px;margin-top:12px;display:grid;gap:6px">${imp.length?`<div><b class="up">Improved:</b> ${imp.map(([h,d])=>esc(h.name)+' (+'+Math.round(d)+' pts)').join(', ')}</div>`:''}${slip.length?`<div><b class="dn2">Slipped:</b> ${slip.map(([h,d])=>esc(h.name)+' ('+Math.round(d)+' pts)').join(', ')}</div>`:''}${risk.length?`<div><b style="color:var(--warn)">Goals at risk:</b> ${risk.map(x=>esc(goalName(x.h,x.g))).join(', ')}</div>`:''}${!imp.length&&!slip.length&&!risk.length?'<div class="mut">No big swings versus last month, and no goals at risk.</div>':''}</div></div>`;
  const goals=M.goals.filter(x=>!x.h.archived);
  const goalsH=goals.length?`<div class="card gl">${goals.map(x=>goalRow(x)).join('')}</div>`:`<div class="card empty" style="padding:18px"><p style="margin:0">No goals yet. Open a habit’s panel below and tap <b>Set goals</b>.</p></div>`;
  return rings+`<div class="sec"><h2>This week</h2></div>`+recap+`<div class="sec"><h2>This month vs last</h2></div>`+month
   +`<div class="sec"><h2>Goals</h2><span class="mut">${M.goalsDone} achieved</span></div>`+goalsH
   +`<div class="sec"><h2>Year</h2></div>`+heatmap(M)
   +`<div class="sec"><h2>Habits</h2></div><div class="pgrid stack">${hs.map(h=>panel(h,M)).join('')}</div>`;
}
function goalRow({h,g,st}){const[sl,sc]=GS[st.status],u=goalUnit(h,g),col=okColor(h.color);
  const valTxt=g.m==='manual'?(st.done?'Done':'Not yet'):`${fmtN(st.val)} / ${fmtN(st.target)} ${esc(u)}`;
  const mk=st.exp!=null&&!st.done?`<b style="left:${clamp(st.exp/st.target,0,1)*100}%" title="Where you’d be on a straight line"></b>`:'';
  let pw='';if(st.perWk!=null&&!st.done){const p=st.perWk;pw=p>=1||p===0?`≈ ${fmtN(p)} ${esc(u)} a week to finish`:`≈ 1 ${esc(u.replace(/s$/,''))} every ${fmtN(1/p,0)} weeks`}
  return`<div class="gi"><div class="gt">${badge(h,'s')}<b>${esc(goalName(h,g))}</b><span class="pill ${sc}">${sl}</span></div><div class="bar" style="--c:${col}"><i style="width:${st.pct*100}%"></i>${mk}</div><div class="gs"><span>${valTxt}</span>${pw?`<span>${pw}</span>`:''}${st.by?`<span>by ${esc(fmtDs(st.by))}</span>`:''}</div></div>`}
function heatColor(v,c){if(v==null)return'';if(v<=0)return'';return`background:color-mix(in srgb,${c} ${Math.round(18+v*82)}%,var(--soft))`}
function heatmap(M){
  const years=new Set([pd(TODAY).getFullYear(),2027]);for(const l of Object.values(S.logs))if(l&&isDate(l.d))years.add(+l.d.slice(0,4));
  const ys=[...years].sort();let Y=S.hmY&&ys.includes(S.hmY)?S.hmY:pd(TODAY).getFullYear();
  const f=S.hmF,h=f==='all'?null:M.all.find(x=>x.id===f),col=h?okColor(h.color):'var(--band2)';
  let cells='';for(let m=0;m<12;m++){cells+=`<span class="ml">${MON[m].slice(0,1)}${MON[m].slice(1,3)}</span>`;const dim=new Date(Y,m+1,0).getDate();
    for(let d=1;d<=31;d++){if(d>dim){cells+='<i class="x"></i>';continue}const ds=Y+'-'+pad(m+1)+'-'+pad(d);let st='',cl='';
      if(ds<=TODAY){if(h){const inf=dayInfo(h,ds);if(inf.skip)cl='sk';else if(ds>=startOf(h))st=heatColor(isQuit(h)?inf.v:inf.v,col)}else st=heatColor(dayRate(M,ds),col)}
      if(ds===TODAY)cl+=' td';cells+=`<i class="${cl}" style="${st}" title="${esc(fmtD(ds))}"></i>`}}
  return`<div class="card"><div style="display:flex;align-items:center;gap:6px">${ys.length>1?`<button class="ib" data-act="hmY" data-n="-1" ${ys.indexOf(Y)<=0?'disabled':''} aria-label="Previous year">${ICON.chev}</button>`:''}<b style="font:700 17px Sora,sans-serif">${Y}</b>${ys.length>1?`<button class="ib" data-act="hmY" data-n="1" ${ys.indexOf(Y)>=ys.length-1?'disabled':''} aria-label="Next year">${ICON.chevr}</button>`:''}</div>
   <div class="scr" style="margin-top:8px"><button class="chip ${f==='all'?'on':''}" data-act="hmF" data-h="all">All habits</button>${M.all.map(x=>`<button class="chip ${f===x.id?'on':''}" data-act="hmF" data-h="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div>
   <div class="hmg">${cells}</div><div class="leg">Less <i style="background:var(--soft)"></i><i style="${heatColor(.33,col)}"></i><i style="${heatColor(.66,col)}"></i><i style="${heatColor(1,col)}"></i> More</div></div>`;
}
function cal5(h){const w=addD(wkStart(TODAY),-28);let o=DOW1.map(x=>`<span class="h">${x}</span>`).join('');const col=okColor(h.color);
  for(let i=0;i<35;i++){const d=addD(w,i);if(d>TODAY){o+='<i class="x"></i>';continue}const inf=dayInfo(h,d);let cl='',st='';
    if(inf.skip)cl='sk';else if(inf.v>0&&d>=startOf(h)){st=`background:${inf.v>=1?col:`color-mix(in srgb,${col} ${Math.round(25+inf.v*50)}%,var(--soft))`}`;cl='f'}
    else if(!isQuit(h)&&!schedOn(h,d))cl='o';if(isQuit(h)&&inf.slip){st='background:var(--line)';cl=''}
    if(d===TODAY)cl+=' td';o+=`<i class="${cl}" style="${st}">${pd(d).getDate()}</i>`}
  return`<div class="cal">${o}</div>`}
function weeks12(h){const f=mainF(h),w0=addD(wkStart(TODAY),-77),vals=[];
  for(let i=0;i<12;i++){const a=addD(w0,i*7),b=addD(a,6);let s=0;for(const l of LOGS_BY[h.id]||[]){if(l.d<a||l.d>b||l.v?._skip)continue;if(f){const x=fnum(f,l.v?.[f.id]);if(x!=null)s+=x}else if(dayInfo(h,l.d).v>=1)s++}
    if(isQuit(h)){let c=0;for(let d=a;d<=b&&d<=TODAY;d=addD(d,1))if(dayInfo(h,d).v===1)c++;s=c}vals.push(s)}
  const mx=Math.max(...vals,0)||1,col=okColor(h.color);
  const lab=isQuit(h)?'clean days':f?(f.type==='dur'?'time':f.type==='sets'?'volume':f.label.toLowerCase()):'days done';
  const fmtv=v=>!f||isQuit(h)?fmtN(v):f.type==='dur'?fmtHrs(v):f.type==='sets'?fmtN(v/1000,2)+' t':fmtN(v)+' '+(f.unit||'');
  return`<div class="bars" style="height:60px;--c:${col}">${vals.map((v,i)=>`<i class="${v?'':'z'}" style="height:${v?Math.max(4,v/mx*100):2}%" title="Week of ${esc(fmtDs(addD(w0,i*7)))}: ${esc(fmtv(v))}"></i>`).join('')}</div><div class="axis"><span>12 weeks ago</span><span>${esc(lab)} per week</span><span>This week</span></div>`}
function panel(h,M){
  const a=M.an[h.id],col=okColor(h.color),stats=[];
  if(isQuit(h)){stats.push([plural(a.cur,'day'),'clean now'],[plural(a.best,'day'),'best run'],[fmtN(a.slips),a.slips===1?'slip':'slips'])}
  else{stats.push([a.cur+(a.unit==='w'?' wk':' d'),'current streak'],[a.best+(a.unit==='w'?' wk':' d'),'best streak'],[fmtN(a.done),'times done'])}
  const mf=mainF(h);
  if(mf&&!isQuit(h)){const fs=fieldStats(h,mf);if(fs.cnt){
    if(mf.type==='dur')stats.push([fmtHrs(fs.sum),'total '+mf.label.toLowerCase()]);
    else if(mf.type==='sets')stats.push([fmtN(fs.sum/1000,2)+' t','total volume']);
    else{const tk=isTimeUnit(mf.unit);stats.push([tk?fmtHrs(fs.sum*tk):fmtN(fs.sum)+(mf.unit?' '+mf.unit:''),'total '+mf.label.toLowerCase()])}}}
  const dt=distTime(h);if(dt){let far=0,bp=null;for(const l of LOGS_BY[h.id]||[]){const ds=num(l.v?.[dt.d.id]),ts=secsOf(dt.t,l.v?.[dt.t.id]);if(ds>far)far=ds;if(ds>0&&ts>0){const p=ts/ds;if(bp==null||p<bp)bp=p}}
    if(far)stats.push([fmtN(far,2)+' '+dt.d.unit,'longest']);if(bp)stats.push([fmtPace(bp)+' /'+dt.d.unit,'best pace'])}
  for(const f of fieldsOf(h).filter(f=>f.type==='rating')){const rs=(LOGS_BY[h.id]||[]).map(l=>num(l.v?.[f.id])).filter(x=>x!=null).slice(-8);if(rs.length)stats.push([fmtN(rs.reduce((x,y)=>x+y,0)/rs.length,1)+' / 5','avg '+f.label.toLowerCase()])}
  const tr=tierOf(a.done),tc=tr.cur?tr.cur[2]:'var(--line)';
  const tier=`<div class="tier"><span class="medal" style="background:${tc}" title="${tr.cur?tr.cur[1]:'No tier yet'}">${tr.cur?tr.cur[1][0]:''}</span><div class="bar" style="--c:${tr.next?tr.next[2]:tc}"><i style="width:${tr.next?clamp(a.done/tr.next[0],0,1)*100:100}%"></i></div><small>${tr.next?`${a.done}/${tr.next[0]} to ${tr.next[1]}`:'Platinum'}</small></div>`;
  let lib='';for(const f of fieldsOf(h).filter(f=>f.type==='item')){const its=fieldStats(h,f).items.sort((x,y)=>(y.doneD||y.last)<(x.doneD||x.last)?-1:1);if(!its.length)continue;
    lib+=`<div class="sub">${esc(f.label)} library · ${its.filter(i=>i.doneD).length} finished</div><div class="lib">${its.slice(0,12).map(i=>`<div><span>${esc(i.n)}</span><span class="mut">${i.doneD?'Finished '+esc(fmtDs(i.doneD)):'In progress · '+plural(i.sessions,'session')}</span></div>`).join('')}</div>`}
  let lifts='';for(const f of fieldsOf(h).filter(f=>f.type==='sets')){const best={};for(const l of LOGS_BY[h.id]||[])for(const e of setsOf(l.v?.[f.id])){if(!e.n)continue;const k=exKey(e.n);for(const s of e.s||[]){const v=e1(s.w,s.r);if(v>0&&(!best[k]||v>best[k].v))best[k]={n:e.n,v,s}}}
    const arr=Object.values(best).sort((x,y)=>y.v-x.v);if(arr.length)lifts+=`<div class="sub">Best sets</div><div class="lib">${arr.slice(0,10).map(b=>`<div><span>${esc(b.n)}</span><span class="mut">${fmtN(+b.s.w,1)} kg × ${esc(b.s.r)} · est. 1RM ${fmtN(b.v,0)} kg</span></div>`).join('')}</div>`}
  const gs=M.goals.filter(x=>x.h===h);
  return`<div class="card panel" id="p-${esc(h.id)}"><div class="ph">${badge(h)}<div style="flex:1;min-width:0"><h3>${esc(h.name)}</h3><div class="hm">${esc(schedText(h))}${h.archived?' · archived':''}</div></div>${ring(a.str,col,52,6,`<text x="26" y="30" text-anchor="middle" font-family="Sora,sans-serif" font-weight="800" font-size="12" fill="currentColor">${Math.round(a.str*100)}%</text>`)}</div>
   <div class="stats">${stats.map(([v,k])=>`<div><div class="v">${esc(v)}</div><div class="k">${esc(k)}</div></div>`).join('')}</div>${tier}
   <div class="sub">Last 12 weeks</div>${weeks12(h)}<div class="sub">Last 5 weeks</div>${cal5(h)}${lib}${lifts}
   ${gs.length?`<div class="sub">Goals</div><div class="gl">${gs.map(goalRow).join('')}</div>`:''}
   <div class="acts"><button class="btn sm" data-act="editHabit" data-h="${esc(h.id)}" data-focus="goals">Set goals</button><button class="btn sm" data-act="editHabit" data-h="${esc(h.id)}">Edit habit</button></div></div>`;
}

/* ================= Habits ================= */
function habitsView(M){
  const act=M.act,arc=M.all.filter(h=>h.archived);
  return`<div class="sec" style="margin-top:6px"><h2>Your habits</h2><span class="mut">${act.length} active</span></div>
   ${act.length?`<div class="stack">${act.map((h,i)=>`<div class="hr">${badge(h)}<div class="tx"><b>${esc(h.name)}</b><span>${esc(schedText(h))}${goalsOf(h).length?' · '+plural(goalsOf(h).length,'goal'):''}</span></div>
     <button class="ib" data-act="move" data-h="${esc(h.id)}" data-n="-1" ${i===0?'disabled':''} aria-label="Move up">${ICON.up}</button><button class="ib" data-act="move" data-h="${esc(h.id)}" data-n="1" ${i===act.length-1?'disabled':''} aria-label="Move down">${ICON.down}</button><button class="ib" data-act="editHabit" data-h="${esc(h.id)}" aria-label="Edit ${esc(h.name)}">${ICON.edit}</button></div>`).join('')}</div>`:`<div class="card empty"><p>${ready()?'No active habits.':'Loading…'}</p></div>`}
   <button class="btn pri wide" style="margin-top:12px" data-act="newHabit">${ICON.plus} New habit</button>
   ${arc.length?`<div class="sec"><h2>Archived</h2><span class="mut">history still counts</span></div><div class="stack">${arc.map(h=>`<div class="hr">${badge(h)}<div class="tx"><b>${esc(h.name)}</b><span>Archived${h.archivedAt?' '+esc(fmtDs(h.archivedAt)):''}</span></div><button class="btn sm" data-act="restore" data-h="${esc(h.id)}">Restore</button><button class="ib" data-act="editHabit" data-h="${esc(h.id)}" aria-label="Edit">${ICON.edit}</button></div>`).join('')}</div>`:''}`;
}

/* ================= Me ================= */
const BICON=(c)=>`<svg viewBox="0 0 40 40"><path d="M20 3l4.6 4.2 6.2-.6 1.3 6.1 5.3 3.2-2.6 5.7 2.6 5.7-5.3 3.2-1.3 6.1-6.2-.6L20 39l-4.6-4.2-6.2.6-1.3-6.1-5.3-3.2 2.6-5.7-2.6-5.7 5.3-3.2 1.3-6.1 6.2.6z" fill="${c}"/><path d="M14 21l4 4 8-9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function meView(M){
  const lv=M.lv,earned=BDG.filter(b=>M.badges[b[0]]).length;
  const bc=['#ff4d8d','#8b5cf6','#ffb703','#06b6d4','#ff7a45','#10b981'];
  return`<div class="card" style="display:flex;gap:16px;align-items:center;margin-top:6px">${ring(lv.into/lv.need,'var(--acc)',84,9,`<text x="42" y="40" text-anchor="middle" font-family="Sora,sans-serif" font-weight="800" font-size="22" fill="currentColor">${lv.L}</text><text x="42" y="56" text-anchor="middle" font-size="10" fill="currentColor" opacity=".6">LEVEL</text>`)}
   <div><h2 style="font-size:22px">${esc(lv.title)}</h2><div class="mut" style="font-size:14px;margin-top:4px">${fmtN(lv.need-lv.into)} XP to level ${lv.L+1} · ${fmtN(M.xp)} XP total</div><div class="mut" style="font-size:13px;margin-top:2px">${M.perfect.size} perfect days · ${M.showed.size} days showed up · ${M.goalsDone} goals</div></div></div>
   <div class="sec"><h2>Reminders</h2></div>${reminderCard()}
   <div class="sec"><h2>Look</h2></div>${lookCard()}
   <div class="sec"><h2>Badges</h2><span class="mut">${earned} of ${BDG.length}</span></div>
   <div class="bgs">${BDG.map((b,i)=>{const on=M.badges[b[0]];let pr='';if(!on&&b[4]){try{const[v,t]=b[4](M);pr=`${fmtN(Math.min(v,t))} / ${t}`}catch(e){}}return`<div class="bgi ${on?'':'off'}">${BICON(bc[i%bc.length])}<b>${esc(b[1])}</b><span>${esc(on?b[2]:pr||b[2])}</span></div>`}).join('')}</div>
   <div class="sec"><h2>How XP works</h2></div>
   <div class="card" style="font-size:14px;line-height:1.6"><div>Completed entry <b>+10</b> · partial <b>+5</b> · effort bonus up to <b>+30</b> (1 per 5 min, 1 per set, 20 per finished item)</div><div>Clean day on a quit habit <b>+10</b> · weekly target met <b>+25</b> · perfect day <b>+15</b> · goal achieved <b>+100</b></div><div class="mut" style="margin-top:6px">Tiers per habit: Bronze 10 · Silver 50 · Gold 150 · Platinum 300 times done.</div></div>
   <div class="sec"><h2>Backup</h2></div>
   <div class="card"><p class="mut" style="margin:0 0 12px;font-size:14px">${plural(Object.keys(S.habits).length,'habit')} and ${plural(Object.keys(S.logs).length,'entry','entries')}. Synced to your server; a copy is kept on this device for offline use.${OUT.length?' '+plural(OUT.length,'change')+' waiting to sync.':''}</p>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-act="dl">Download JSON</button><button class="btn sm" data-act="copy">Copy JSON</button><button class="btn sm" data-act="restoreOpen">Restore from backup</button></div></div>
   <div class="sec"><h2>Account</h2></div><div class="card"><p style="margin:0 0 4px;font-weight:600">${esc(S.user?.name||S.user?.email||'Signed in')}</p>${S.user?.name?`<p class="mut" style="margin:0;font-size:14px">${esc(S.user.email)}</p>`:''}<p class="mini" style="margin:8px 0 12px">Signing out also clears the offline copy on this device.</p>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-act="pwOpen">Change password</button><button class="btn sm" data-act="logout">Sign out</button><button class="btn sm" data-act="logoutAll">Sign out everywhere</button><button class="btn sm dang" data-act="delAcctOpen">Delete account…</button></div></div>`;
}

function look(){return lsGet('ht2027-look',{})}
function lookCard(){const L=look(),cur=L.theme||'sunset',mode=L.mode||'system';
  return`<div class="card"><div class="thg">${window.HT_THEMES.map(t=>`<button class="thb ${cur===t.id?'on':''}" data-act="theme" data-v="${t.id}" aria-pressed="${cur===t.id}"><span class="sw3" style="background:${t.band[0]}"><i style="left:5px;background:${t.acc}"></i><i style="left:22px;background:${t.sun}"></i></span><b>${esc(t.name)}</b></button>`).join('')}</div>
   <div class="lbl" style="margin-top:16px">Appearance</div><div class="seg">${[['system','Match phone'],['light','Light'],['dark','Dark']].map(([k,l])=>`<button class="${mode===k?'on':''}" data-act="mode" data-v="${k}">${l}</button>`).join('')}</div></div>`}
/* ================= render ================= */
function render(){
  TODAY=today();if(S.date>TODAY)S.date=TODAY;
  const M=model();renderHeader(M);
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===S.tab));
  const v=$('#view');
  if(!ready()&&!Object.keys(S.habits).length){v.innerHTML=`<div class="empty card" style="margin-top:6px"><h3>Loading your habits…</h3><p>${S.offline?'You’re offline and nothing is saved on this device yet.':'Connecting to the server — the first load after a quiet spell can take up to a minute.'}</p></div>`;saveUI();return}
  v.innerHTML=S.tab==='progress'?progressView(M):S.tab==='habits'?habitsView(M):S.tab==='me'?meView(M):todayView(M);
  saveUI();
}
/* ================= toasts + confetti ================= */
/* One toast at a time. A new message replaces the current one; celebrations queue up and play in turn.
   Tap a toast to dismiss it. Toasts with an action (Undo) stay longer and show a countdown bar. */
const TICON={ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',err:'<path d="M12 7v6M12 17h.01"/>',info:'<path d="M12 11v6M12 7h.01"/>',undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',party:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'};
const TQ=[];let tCur=null;
function toast(html,opt={}){
  const kind=opt.kind||(opt.action?'undo':/couldn’t|didn’t|can’t|skipped|failed/i.test(html)?'err':/^wait|offline/i.test(html)?'info':'ok');
  const item={html,opt:{...opt,kind}};
  if(opt.queue){TQ.push(item);if(!tCur)nextToast();else if(!tCur.keep)tCur.shorten(1400);return}
  showToast(item);/* queued celebrations still play after it */
}
function nextToast(){const it=TQ.shift();if(it)showToast(it);else tCur=null}
function showToast({html,opt}){
  const box=$('#toasts');if(tCur)tCur.gone();box.textContent='';
  const ms=opt.ms||(opt.action?6000:opt.kind==='party'?2200:opt.kind==='err'?4500:2600);
  const el=document.createElement('div');el.className='toast '+opt.kind;el.setAttribute('role',opt.kind==='err'?'alert':'status');
  el.innerHTML=`<span class="tic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${TICON[opt.kind]||TICON.ok}</svg></span><span class="tx">${html}</span>${opt.action?'<span class="tp"></span>':''}`;
  let timer=0,done=false;
  const me={el,keep:!!opt.action,
    gone(){if(done)return;done=true;clearTimeout(timer);el.remove()},
    dismiss(){if(done)return;done=true;clearTimeout(timer);el.classList.add('out');setTimeout(()=>{el.remove();if(tCur===me){tCur=null;nextToast()}},170)},
    shorten(n){clearTimeout(timer);timer=setTimeout(()=>me.dismiss(),n)}};
  if(opt.action){const b=document.createElement('button');b.className='ta';b.type='button';b.textContent=opt.action;
    b.addEventListener('click',e=>{e.stopPropagation();me.dismiss();opt.onAction()});el.appendChild(b);el.querySelector('.tp').style.animationDuration=ms+'ms'}
  el.addEventListener('click',()=>me.dismiss());
  box.appendChild(el);tCur=me;timer=setTimeout(()=>me.dismiss(),ms);
}
function confetti(){if(reduced())return;const c=$('#fx'),x=c.getContext('2d'),dpr=devicePixelRatio||1;c.width=innerWidth*dpr;c.height=innerHeight*dpr;x.scale(dpr,dpr);
  const cols=['#ff4d8d','#ffb703','#8b5cf6','#ffffff','#06b6d4','#ff7a45','#e83fd0'];const P=Array.from({length:140},()=>({x:innerWidth/2+(Math.random()-.5)*120,y:innerHeight*.35,vx:(Math.random()-.5)*11,vy:-Math.random()*12-4,r:Math.random()*Math.PI,vr:(Math.random()-.5)*.3,w:5+Math.random()*6,h:3+Math.random()*4,c:cols[Math.random()*cols.length|0]}));
  const t0=performance.now();const step=t=>{const k=(t-t0)/1800;x.clearRect(0,0,innerWidth,innerHeight);if(k>1)return;for(const p of P){p.vy+=.32;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;x.save();x.globalAlpha=1-k*k;x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.fillRect(-p.w/2,-p.h/2,p.w,p.h);x.restore()}requestAnimationFrame(step)};requestAnimationFrame(step)}

/* ================= celebration diff ================= */
function snap(D){const M=model();let due=0,ok=0;for(const h of M.act)if(dueOn(h,D)){due++;if(doneOn(h,D))ok++}
  return{xp:M.xp,L:M.lv.L,title:M.lv.title,b:{...M.badges},g:new Set(M.goals.filter(x=>x.st.done).map(x=>x.h.id+'/'+x.g.id)),all:due>0&&ok===due,goals:M.goals}}
function celebrate(a,b,D,extra=[]){
  let party=false;const msgs=[];
  if(b.L>a.L){msgs.push(`<b>Level ${b.L}</b> — ${esc(b.title)}`);party=true}
  for(const x of BDG)if(b.b[x[0]]&&!a.b[x[0]]){msgs.push(`New badge: <b>${esc(x[1])}</b>`);party=true}
  for(const x of b.goals)if(x.st.done&&!a.g.has(x.h.id+'/'+x.g.id)){msgs.push(`Goal achieved: <b>${esc(goalName(x.h,x.g))}</b> +100 XP`);party=true}
  if(b.all&&!a.all){msgs.push(D===TODAY?'<b>All done.</b> Great day.':`Everything done for ${esc(fmtD(D))}.`);party=true}
  for(const e of extra){msgs.push(e);party=true}
  if(party)confetti();
  msgs.forEach(m=>toast(m,{kind:'party',queue:true}));
}

/* ================= sheet frame ================= */
function openSheet(){const sh=S.sheet,w=$('#shw');if(!sh){w.classList.remove('open');w.setAttribute('aria-hidden','true');return}
  const body=$('#sh .body'),keep=body&&w.classList.contains('open')?body.scrollTop:0;
  const r=sh.k==='log'?logSheet(sh):sh.k==='edit'?editSheet(sh):sh.k==='new'?newSheet():sh.k==='restore'?restoreSheet(sh):sh.k==='copy'?copySheet(sh):sh.k==='pw'?pwSheet(sh):sh.k==='delacct'?delAcctSheet(sh):null;
  if(!r){if(!S.okH){w.classList.remove('open');return}S.sheet=null;return openSheet()}
  $('#sh').innerHTML=`<div class="grab"></div><div class="top">${r.icon||''}<div style="flex:1;min-width:0"><h2>${r.title}</h2>${r.sub?`<div class="sub">${r.sub}</div>`:''}</div><button class="ib" data-act="closeSheet" aria-label="Close">${ICON.x}</button></div><div class="body">${r.body}</div>${r.foot?`<div class="foot">${r.foot}</div>`:''}`;
  w.classList.add('open');w.setAttribute('aria-hidden','false');$('#sh .body').scrollTop=keep;
  if(sh.focus){const el=document.getElementById(sh.focus);if(el)el.scrollIntoView({block:'start'});sh.focus=null}
  if(sh.k==='log')updateLive();
  saveUI();
}
function closeSheet(){S.sheet=null;openSheet();saveUI()}

/* ================= log sheet ================= */
const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
function priorLogs(h,d){return(LOGS_BY[h.id]||[]).filter(l=>l.d!==d&&!l.v?._skip)}
function lastUnfinished(h,f,d){const ls=priorLogs(h,d).filter(l=>l.d<d).reverse();const fin=new Set();for(const l of(LOGS_BY[h.id]||[]))if(l.v?.[f.id]?.done)fin.add(exKey(l.v[f.id].n));for(const l of ls){const it=l.v?.[f.id];if(it&&it.n&&!fin.has(exKey(it.n)))return it.n}return''}
function lastSession(h,f,d,cf,cv){const ls=priorLogs(h,d);const before=ls.filter(l=>l.d<d).reverse(),after=ls.filter(l=>l.d>d);for(const l of[...before,...after]){const s=setsOf(l.v?.[f.id]).filter(e=>e.n);if(!s.length)continue;if(cf&&l.v?.[cf.id]!==cv)continue;return s.map(e=>({n:e.n,s:(e.s||[]).map(x=>({r:x.r,w:x.w}))}))}return null}
function openLog(id,D){const h=S.habits[id];if(!h)return;model();const l=logOf(h,D);const sh={k:'log',h:id,d:D,exist:!!l,v:l?clone(l.v)||{}:{},mode:'edit'};
  if(l&&h.accumulate&&!l.v?._skip&&!isQuit(h)){sh.mode='add';for(const f of fieldsOf(h))if(f.type==='number'||f.type==='dur')delete sh.v[f.id]}
  if(!l){for(const f of fieldsOf(h)){if(f.type==='item'){const n=lastUnfinished(h,f,D);if(n)sh.v[f.id]={n,done:false}}
    if(f.type==='sets'&&!fieldsOf(h).some(c=>c.type==='choice'&&(c.options||[]).length)){const s=lastSession(h,f,D);if(s){sh.v[f.id]=s;sh.pre=true}}}}
  if(sh.v._skip)sh.v={};
  S.sheet=sh;openSheet()}
function fieldBlock(h,f,sh){const v=sh.v[f.id],id=esc(f.id);let inner='',mut='';
  switch(f.type){
    case'check':inner=`<button class="tg ${v?'on':''}" data-act="tick" data-f="${id}"><span>${esc(f.label)}</span><span class="sw"></span></button>`;return`<div class="fld" data-fid="${id}">${inner}</div>`;
    case'number':{const q=(f.quick||[]).filter(x=>x!=null);inner=`<div class="ug"><input class="inp" id="in-${id}" inputmode="decimal" autocomplete="off" data-f="${id}" value="${v!=null?esc(v):''}" placeholder="${sh.mode==='add'?'Add':'0'}"><span class="u">${esc(f.unit||'')}</span></div>${q.length?`<div class="chips" style="margin-top:8px">${q.map(x=>`<button class="chip" data-act="qv" data-f="${id}" data-val="${esc(x)}">${sh.mode==='add'?'+':''}${esc(fmtN(x,2))}</button>`).join('')}</div>`:''}`;
      if(sh.mode==='add'){const prev=num(logOf(h,sh.d)?.v?.[f.id]);if(prev!=null)mut=`so far ${fmtN(prev,2)} ${esc(f.unit||'')}`}break}
    case'dur':{const s=+v||0,q=(f.quick&&f.quick.length?f.quick:[10,15,20,30,45,60]);inner=`<div class="dur"><input class="inp" id="in-${id}-m" inputmode="numeric" autocomplete="off" data-f="${id}" data-part="m" value="${v!=null&&v!==''?Math.floor(s/60):''}" placeholder="min" aria-label="${esc(f.label)} minutes"><span class="mut">:</span><input class="inp" id="in-${id}-s" inputmode="numeric" autocomplete="off" data-f="${id}" data-part="s" value="${v!=null&&v!==''&&s%60?pad(s%60):''}" placeholder="sec" aria-label="${esc(f.label)} seconds"></div><div class="chips" style="margin-top:8px">${q.map(x=>`<button class="chip" data-act="qd" data-f="${id}" data-val="${esc(x)}">${sh.mode==='add'?'+':''}${esc(x)} min</button>`).join('')}</div>`;
      if(sh.mode==='add'){const prev=+logOf(h,sh.d)?.v?.[f.id]||0;if(prev)mut='so far '+fmtDur(prev)}else mut='min : sec';break}
    case'choice':case'multi':{const ops=f.options||[];if(!ops.length)return'';const on=x=>f.type==='multi'?Array.isArray(v)&&v.includes(x):v===x;inner=`<div class="chips">${ops.map((o,i)=>`<button class="chip ${on(o)?'on':''}" data-act="pick" data-f="${id}" data-i="${i}">${esc(o)}</button>`).join('')}</div>`;if(f.type==='multi')mut='pick any';break}
    case'rating':inner=`<div class="rts">${[1,2,3,4,5].map(n=>`<button class="${+v===n?'on':''}" data-act="rate" data-f="${id}" data-val="${n}" aria-label="${n} of 5">${n}</button>`).join('')}</div>`;mut='1 low · 5 high';break;
    case'text':inner=`<textarea class="inp" id="in-${id}" data-f="${id}" rows="2" placeholder="Optional">${esc(v||'')}</textarea>`;break;
    case'item':{const names=[...new Set((LOGS_BY[h.id]||[]).map(l=>l.v?.[f.id]?.n).filter(Boolean))];inner=`<input class="inp" id="in-${id}" list="dl-${id}" autocomplete="off" data-f="${id}" data-part="n" value="${esc(v?.n||'')}" placeholder="Name"><datalist id="dl-${id}">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist><button class="tg ${v?.done?'on':''}" style="margin-top:8px" data-act="itemDone" data-f="${id}"><span>Finished it</span><span class="sw"></span></button>`;break}
    case'sets':inner=setsBlock(h,f,sh);mut=sh.pre?'pre-filled from last time — change what changed':'';break;
    default:return'';
  }
  return`<div class="fld" data-fid="${id}"><div class="lbl">${esc(f.label)}${mut?`<span class="mut">${mut}</span>`:''}</div>${inner}</div>`;
}
function lastTimeEx(h,f,d,name){const k=exKey(name);if(!k)return null;const ls=priorLogs(h,d);const order=[...ls.filter(l=>l.d<d).reverse(),...ls.filter(l=>l.d>d)];for(const l of order)for(const e of setsOf(l.v?.[f.id]))if(exKey(e.n)===k&&(e.s||[]).length)return{d:l.d,s:e.s};return null}
function priorBest(h,f,d,name){const k=exKey(name);let b=0;for(const l of priorLogs(h,d))for(const e of setsOf(l.v?.[f.id]))if(exKey(e.n)===k)for(const s of e.s||[])b=Math.max(b,e1(s.w,s.r));return b}
function setsBlock(h,f,sh){const ex=setsOf(sh.v[f.id]),id=esc(f.id);
  const hist=new Set();for(const l of LOGS_BY[h.id]||[])for(const e of setsOf(l.v?.[f.id]))if(e.n)hist.add(e.n);const names=[...new Set([...hist,...LIFTS])];
  return`<datalist id="dl-ex-${id}">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>${ex.map((e,ei)=>{const lt=lastTimeEx(h,f,sh.d,e.n);
    return`<div class="ex"><div class="eh"><input class="inp" id="ex-${id}-${ei}" list="dl-ex-${id}" autocomplete="off" placeholder="Exercise" data-f="${id}" data-ei="${ei}" data-part="n" value="${esc(e.n||'')}"><button class="ib" data-act="delEx" data-f="${id}" data-ei="${ei}" aria-label="Remove exercise">${ICON.trash}</button></div>
    <div class="last" id="lt-${id}-${ei}">${lt?`Last time (${esc(fmtDs(lt.d))}): ${esc(lt.s.map(s=>fmtN(+s.w,1)+'×'+s.r).join(', '))}`:''}</div>
    ${(e.s||[]).map((s,si)=>`<div class="st"><span class="n">${si+1}</span><input class="inp" inputmode="numeric" autocomplete="off" aria-label="Reps" placeholder="reps" data-f="${id}" data-ei="${ei}" data-si="${si}" data-part="r" value="${s.r??''}"><span class="x">×</span><input class="inp" inputmode="decimal" autocomplete="off" aria-label="Kilograms" placeholder="kg" data-f="${id}" data-ei="${ei}" data-si="${si}" data-part="w" value="${s.w??''}"><button class="ib" data-act="delSet" data-f="${id}" data-ei="${ei}" data-si="${si}" aria-label="Remove set">${ICON.x}</button></div>`).join('')}
    <div style="display:flex;align-items:center;gap:8px;margin-top:8px"><button class="btn sm" data-act="addSet" data-f="${id}" data-ei="${ei}">${ICON.plus} Set</button><span class="pr" id="pr-${id}-${ei}"></span></div></div>`}).join('')}
    <button class="btn sm" data-act="addEx" data-f="${id}">${ICON.plus} Exercise</button>`}
function logSheet(sh){const h=S.habits[sh.h];if(!h)return null;const an=model().an[h.id],D=sh.d,l=logOf(h,D);
  const sub=(D===TODAY?'Today':esc(fmtD(D)))+' · '+esc(streakText(h,an,D));
  if(isQuit(h)){const slip=l&&l.v?.slip;
    const body=`<p style="margin:0 0 16px">${slip?'A slip is logged for this day. You can edit the details or remove it.':`<b>${plural(an.cur,'day')} clean.</b> If you slipped, log it — it starts a fresh count, and that’s fine. It’s all useful data.`}</p>${fieldsOf(h).map(f=>fieldBlock(h,f,sh)).join('')}`;
    return{icon:badge(h),title:esc(h.name),sub,body,foot:`${slip?`<button class="btn dang" data-act="delLog">Remove slip</button>`:''}<button class="btn pri" data-act="saveLog">${slip?'Save':'Log a slip'}</button>`}}
  const fz=freezesOf(h),used=freezeUsed(h,D),isSkip=l&&l.v?._skip;
  let top='';if(sh.mode==='add'&&l)top=`<div class="warnbox" style="background:var(--soft)">So far: <b>${esc(logSummary(h,l)||'logged')}</b><div class="seg" style="margin-top:8px"><button class="on">Add more</button><button data-act="accMode">Edit the total</button></div></div>`;
  if(isSkip)top=`<div class="warnbox">This day is marked as a rest day — it doesn’t break your streak. Log it below to replace that.</div>`;
  const fs=fieldsOf(h).map(f=>fieldBlock(h,f,sh)).join('');
  const body=top+(fs||`<p class="mut" style="margin:0 0 12px">Nothing to fill in — just save to mark it done.</p>`)+`<div class="live" id="live"></div>`+
    (!isSkip&&fz>0?`<button class="btn sm" data-act="skipDay" ${used>=fz?'disabled':''} style="margin-top:4px">${ICON.moon} Rest day${used>=fz?' — none left this month':` (${fz-used} of ${fz} left this month)`}</button><p class="mini">A rest, sick or travel day that doesn’t break your streak or strength.</p>`:'');
  return{icon:badge(h),title:esc(h.name),sub,body,foot:`${l?`<button class="btn dang" data-act="delLog">${isSkip?'Remove rest day':'Remove entry'}</button>`:''}<button class="btn pri" data-act="saveLog">${sh.mode==='add'&&l?'Add':l&&!isSkip?'Save changes':fs?'Save':'Mark done'}</button>`}}
function freezeUsed(h,D){const m=D.slice(0,7);return(LOGS_BY[h.id]||[]).filter(l=>l.d.slice(0,7)===m&&l.d!==D&&l.v?._skip).length}
function updateLive(){const sh=S.sheet;if(!sh||sh.k!=='log')return;const el=$('#live');const h=S.habits[sh.h];if(!h)return;const out=[];
  const merged=mergedV(h,sh);
  const tf=tgtF(h);if(tf&&!isQuit(h)){const x=tval(tf,merged[tf.id]),gv=+h.goal.v,u=tf.type==='dur'?'min':tf.type==='sets'?'kg':(tf.unit||'');
    if(x!=null){if(h.goal.op==='<=')out.push(x>gv?`<b style="color:var(--bad)">Over the limit by ${fmtN(x-gv)} ${esc(u)}</b>`:`<b>${fmtN(x)} / ${fmtN(gv)} ${esc(u)}</b> — under the limit`);else out.push(`<b>${fmtN(x)} / ${fmtN(gv)} ${esc(u)}</b> · ${Math.round(clamp(x/gv,0,1)*100)}% of target`)}}
  const dt=distTime(h);if(dt){const ds=num(merged[dt.d.id]),ts=secsOf(dt.t,merged[dt.t.id]);if(ds>0&&ts>0)out.push(`Pace <b>${fmtPace(ts/ds)} /${esc(dt.d.unit)}</b>`)}
  for(const f of fieldsOf(h).filter(f=>f.type==='sets')){const v=merged[f.id];if(vol(v))out.push(`Volume <b>${fmtN(vol(v))} kg</b> · ${plural(nSets(v),'set')}`);
    setsOf(sh.v[f.id]).forEach((e,ei)=>{const pe=document.getElementById(`pr-${f.id}-${ei}`);if(!pe)return;const cur=Math.max(0,...(e.s||[]).map(s=>e1(s.w,s.r))),pb=priorBest(h,f,sh.d,e.n);pe.textContent=cur>0&&pb>0&&cur>pb+1e-9?`New PR · est. 1RM ${fmtN(cur,0)} kg`:''})}
  if(el)el.innerHTML=out.join(' · ');}
/** what the day's entry would become if saved now */
function mergedV(h,sh){const v=cleanV(h,sh.v);const l=logOf(h,sh.d);if(!(h.accumulate&&sh.mode==='add'&&l&&!l.v?._skip))return v;const o={...clone(l.v)};
  for(const f of fieldsOf(h)){const x=v[f.id];if(x==null)continue;if(f.type==='number'||f.type==='dur')o[f.id]=Math.round(((num(o[f.id])||0)+num(x))*1000)/1000;else o[f.id]=x}o._n=(l.v._n||1)+1;return o}
function cleanV(h,v){const o={};for(const f of fieldsOf(h)){let x=v[f.id];if(x==null||x==='')continue;
  switch(f.type){case'check':if(x)o[f.id]=true;break;case'number':{const n=num(x);if(n!=null)o[f.id]=n;break}case'dur':{const n=Math.round(+x);if(n>0)o[f.id]=n;break}
   case'choice':if((f.options||[]).includes(x))o[f.id]=x;break;case'multi':if(Array.isArray(x)&&x.length)o[f.id]=x.filter(y=>(f.options||[]).includes(y));if(o[f.id]&&!o[f.id].length)delete o[f.id];break;
   case'rating':{const n=num(x);if(n>=1&&n<=5)o[f.id]=Math.round(n);break}case'text':if(String(x).trim())o[f.id]=String(x).trim().slice(0,2000);break;
   case'item':if(x&&String(x.n||'').trim())o[f.id]={n:String(x.n).trim().slice(0,120),done:!!x.done};break;
   case'sets':{const ex=setsOf(x).map(e=>({n:String(e.n||'').trim().slice(0,60),s:(e.s||[]).map(s=>({r:Math.round(num(s.r)||0),w:num(s.w)||0})).filter(s=>s.r>0)})).filter(e=>e.n&&e.s.length);if(ex.length)o[f.id]=ex;break}}}
  if(v._n)o._n=v._n;return o}
async function saveLog(skip){const sh=S.sheet,h=S.habits[sh.h];if(!h)return;const D=sh.d,id=D+'_'+h.id,prev=S.logs[id];
  let v;if(skip)v={_skip:true};else if(isQuit(h)){v=cleanV(h,sh.v);v.slip=true}else{v=mergedV(h,sh);if(h.accumulate&&!prev)v._n=1}
  const before=snap(D);model();
  // PRs and finished items, relative to history before this save
  const extra=[];let pct='',lim='';
  if(!skip&&!isQuit(h)){for(const f of fieldsOf(h)){if(f.type==='sets')for(const e of setsOf(v[f.id])){const cur=Math.max(0,...e.s.map(s=>e1(s.w,s.r))),pb=priorBest(h,f,D,e.n),was=prev?Math.max(0,...setsOf(prev.v?.[f.id]).filter(x=>exKey(x.n)===exKey(e.n)).flatMap(x=>x.s||[]).map(s=>e1(s.w,s.r))):0;if(pb>0&&cur>pb+1e-9&&cur>was+1e-9)extra.push(`Personal record: <b>${esc(e.n)}</b> · est. 1RM ${fmtN(cur,0)} kg`)}
      if(f.type==='item'&&v[f.id]?.done&&!(prev?.v?.[f.id]?.done))extra.push(`Finished: <b>${esc(v[f.id].n)}</b> — added to your library`)}}
  const log={id,d:D,h:h.id,v,t:Date.now()};S.sheet=null;openSheet();
  const ok=await put('logs',id,log);if(!ok)return;
  const after=snap(D);render();
  if(!skip&&!isQuit(h)){const inf=dayInfo(h,D);const tf=tgtF(h);if(tf){if(h.goal.op==='<=')lim=inf.over?' · over the limit':' · under the limit';else if(inf.v<1)pct=` · ${Math.round(inf.v*100)}% of target`}}
  const dx=after.xp-before.xp;
  toast(skip?'Rest day marked — streak protected':isQuit(h)?'Slip logged. Fresh start from here — you’ve got this.':`Saved${dx>0?` · <b>+${dx} XP</b>`:''}${pct}${lim}`);
  celebrate(before,after,D,extra);
}
async function delLog(){const sh=S.sheet,h=S.habits[sh.h];const id=sh.d+'_'+sh.h,prev=S.logs[id];if(!prev)return closeSheet();closeSheet();
  if(!(await put('logs',id,null)))return;render();toast(isQuit(h)?'Slip removed':'Entry removed',{action:'Undo',onAction:async()=>{await put('logs',id,prev);render();toast('Restored')}})}

/* ================= habit editor ================= */
const TPL=[
 ['Yes / no','Did it or didn’t — a single tap.','<path d="M5 12.5l4.5 4.5L19 7.5"/>',{icon:'check',target:{t:'daily'},fields:[{id:'note',type:'text',label:'Note'}]}],
 ['Count an amount','Water, pages, words, steps — any number.','<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>',{icon:'water',target:{t:'daily'},fields:[{id:'amt',type:'number',label:'Amount',unit:'',quick:[]},{id:'note',type:'text',label:'Note'}]}],
 ['Time practising','Minutes spent on a skill or routine.','<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',{icon:'clock',target:{t:'daily'},fields:[{id:'time',type:'dur',label:'Time spent'},{id:'how',type:'rating',label:'How it went'},{id:'note',type:'text',label:'Note'}]}],
 ['Work through items','Books, songs, courses — finish them one by one.','<path d="M4 5a2 2 0 012-2h12v16H6a2 2 0 00-2 2zM4 5v16M8 7h6"/>',{icon:'book',target:{t:'daily'},fields:[{id:'item',type:'item',label:'Item'},{id:'amt',type:'number',label:'Progress',unit:''},{id:'note',type:'text',label:'Note'}]}],
 ['Distance & pace','Walks, runs, rides, swims.','<path d="M4 18c3-6 6-9 9-9s5 3 7 9"/><circle cx="13" cy="5" r="2"/>',{icon:'run',target:{t:'weekly',n:3},fields:[{id:'dist',type:'number',label:'Distance',unit:'km',step:.01},{id:'time',type:'dur',label:'Time'},{id:'effort',type:'rating',label:'Effort'},{id:'note',type:'text',label:'Note'}]}],
 ['Sets & reps','Strength sessions: exercises, sets, reps, kg.','<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>',{icon:'dumbbell',target:{t:'weekly',n:3},fields:[{id:'type',type:'choice',label:'Session type',options:['Session A','Session B']},{id:'ex',type:'sets',label:'Exercises'},{id:'time',type:'dur',label:'Duration'},{id:'note',type:'text',label:'Note'}]}],
 ['Keep it under','A daily limit: screen time, spending, caffeine.','<path d="M4 20h16M7 16V9M12 16V4M17 16v-5"/>',{icon:'phoneOff',target:{t:'daily'},goal:{f:'amt',op:'<=',v:null},fields:[{id:'amt',type:'number',label:'Amount',unit:'min'},{id:'note',type:'text',label:'Note'}]}],
 ['Quit something','Every day counts as clean until you log a slip.','<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>',{icon:'ban',kind:'quit',target:{t:'daily'},fields:[{id:'trig',type:'choice',label:'What triggered it',options:['Stress','Boredom','Social','Tired','Other']},{id:'note',type:'text',label:'What happened'}]}],
 ['Daily check-in','Mood, energy, sleep quality — a 1–5 rating.','<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4 4 0 007 0M9 9.5h.01M15 9.5h.01"/>',{icon:'smile',target:{t:'daily'},fields:[{id:'rate',type:'rating',label:'Rating'},{id:'note',type:'text',label:'Note'}]}]];
function newSheet(){return{title:'New habit',sub:'Pick a starting shape — you can change everything after.',body:`<div class="tpl">${TPL.map((t,i)=>`<button data-act="tpl" data-i="${i}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${t[2]}</svg><b>${esc(t[0])}</b><span>${esc(t[1])}</span></button>`).join('')}</div>`}}
function openEditor(id,draft,focus){const h=id?S.habits[id]:null;const d=clone(draft||h);if(!d)return;d.fields=fieldsOf(d);d.goals=goalsOf(d);d.target=d.target||{t:'daily'};d.kind=d.kind||'build';
  S.sheet={k:'edit',id:id||null,d,base:id?JSON.stringify(h):null,focus:focus==='goals'?'e-goals':null,err:'',confirmDel:false};openSheet()}
const getPath=(o,p)=>p.split('.').reduce((a,k)=>a==null?a:a[k],o);
function setPath(o,p,v){const ks=p.split('.');let a=o;for(let i=0;i<ks.length-1;i++){if(a[ks[i]]==null)a[ks[i]]=/^\d+$/.test(ks[i+1])?[]:{};a=a[ks[i]]}if(v===undefined)delete a[ks.at(-1)];else a[ks.at(-1)]=v}
function coerce(el){const t=el.dataset.t,v=el.value;if(t==='num'){return num(v)??undefined}if(t==='int'){const n=parseInt(v,10);return isFinite(n)?n:undefined}if(t==='list')return v.split(',').map(s=>s.trim()).filter(Boolean);if(t==='nums')return v.split(',').map(s=>num(s.trim())).filter(x=>x!=null);if(t==='date')return isDate(v)?v:undefined;return v}
const bindIn=(p,v,extra='')=>`data-b="${p}" ${extra} value="${esc(v??'')}"`;
function fieldEditor(d,f,i,used){const n=d.fields.length;const id=`fe-${i}`;
  return`<div class="fc" id="${id}"><div class="fh"><select class="inp" data-b="fields.${i}.type" data-re="1" aria-label="Field type">${Object.entries(FT).map(([k,v])=>`<option value="${k}" ${f.type===k?'selected':''}>${esc(v)}</option>`).join('')}</select>
   <button class="ib" data-act="fMove" data-i="${i}" data-n="-1" ${i===0?'disabled':''} aria-label="Move field up">${ICON.up}</button><button class="ib" data-act="fMove" data-i="${i}" data-n="1" ${i===n-1?'disabled':''} aria-label="Move field down">${ICON.down}</button><button class="ib" data-act="fDel" data-i="${i}" aria-label="Remove field">${ICON.trash}</button></div>
   <input class="inp" placeholder="Label, e.g. ${f.type==='number'?'Pages':f.type==='item'?'Book':'Label'}" ${bindIn(`fields.${i}.label`,f.label)} maxlength="40">
   ${f.type==='number'?`<div class="g2" style="margin-top:8px"><input class="inp" placeholder="Unit (pages, km, ml…)" ${bindIn(`fields.${i}.unit`,f.unit)} maxlength="12"><input class="inp" placeholder="Quick picks: 10, 20, 30" inputmode="decimal" ${bindIn(`fields.${i}.quick`,(f.quick||[]).join(', '),'data-t="nums"')}></div>`:''}
   ${f.type==='dur'?`<input class="inp" style="margin-top:8px" placeholder="Quick picks in minutes (default 10, 15, 20, 30, 45, 60)" inputmode="decimal" ${bindIn(`fields.${i}.quick`,(f.quick||[]).join(', '),'data-t="nums"')}>`:''}
   ${f.type==='choice'||f.type==='multi'?`<input class="inp" style="margin-top:8px" placeholder="Options, separated by commas" ${bindIn(`fields.${i}.options`,(f.options||[]).join(', '),'data-t="list"')}>`:''}
   ${used?`<p class="mini">${f._t&&f._t!==f.type?'Changing the type of a field with history can hide its old values.':'Has history — its values stay with this field.'}</p>`:''}</div>`}
function goalEditor(d,g,i){const fs=d.fields.filter(f=>g.m==='items'?f.type==='item':MEAS.includes(f.type));const f=d.fields.find(x=>x.id===g.f);const pseudo={...d};const u=goalUnit(pseudo,g);
  return`<div class="fc ${g._new?'new':''}"><div class="fh"><select class="inp" data-b="goals.${i}.m" data-re="1" aria-label="Measure">${Object.entries(GM).map(([k,v])=>`<option value="${k}" ${g.m===k?'selected':''}>${esc(v)}</option>`).join('')}</select><button class="ib" data-act="gDel" data-i="${i}" aria-label="Remove goal">${ICON.trash}</button></div>
   ${['sum','max','items'].includes(g.m)?(fs.length?`<select class="inp" style="margin-bottom:8px" data-b="goals.${i}.f" data-re="1" aria-label="Field">${fs.map(x=>`<option value="${esc(x.id)}" ${g.f===x.id?'selected':''}>${esc(x.label||FT[x.type])}</option>`).join('')}</select>`:`<p class="mini" style="margin:0 0 8px;color:var(--warn)">Add ${g.m==='items'?'an Item':'a Number, Time or Exercises'} field first.</p>`):''}
   ${g.m==='max'&&f&&f.type==='sets'?`<input class="inp" style="margin-bottom:8px" list="dl-glift" placeholder="Exercise (blank = best session volume)" ${bindIn(`goals.${i}.ex`,g.ex,'data-re="1"')}><datalist id="dl-glift">${LIFTS.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`:''}
   ${g.m==='manual'?`<input class="inp" placeholder="What you want to achieve" ${bindIn(`goals.${i}.title`,g.title)} maxlength="80"><button class="tg ${g.done?'on':''}" style="margin-top:8px" data-act="gDone" data-i="${i}"><span>Achieved</span><span class="sw"></span></button>`:
   `<div class="ug"><input class="inp" inputmode="decimal" placeholder="Target" ${bindIn(`goals.${i}.target`,g.target,'data-t="num"')}><span class="u">${esc(u)}</span></div><input class="inp" style="margin-top:8px" placeholder="Name (optional — auto-named if blank)" ${bindIn(`goals.${i}.title`,g.title)} maxlength="80">`}
   <div class="g2" style="margin-top:8px"><label><span class="mini">Start</span><input class="inp" type="date" ${bindIn(`goals.${i}.from`,g.from,'data-t="date"')}></label><label><span class="mini">Deadline</span><input class="inp" type="date" ${bindIn(`goals.${i}.by`,g.by,'data-t="date"')}></label></div></div>`}
function editSheet(sh){const d=sh.d,isNew=!sh.id,t=d.target,q=d.kind==='quit';const meas=d.fields.filter(f=>MEAS.includes(f.type));
  const used=new Set();if(sh.id)for(const l of LOGS_BY[sh.id]||[])for(const k in l.v||{})used.add(k);
  const g=d.goal;const gf=g&&d.fields.find(f=>f.id===g.f);
  const body=`${sh.err?`<div class="errbox">${esc(sh.err)}</div>`:''}${sh.conflict?`<div class="warnbox">This habit was changed on another device after you opened it. <b>Save anyway</b> replaces that change; close to keep it.</div>`:''}
  <div class="hsec">Basics</div>
  <label class="fld" style="display:block"><span class="lbl">Name</span><input class="inp" ${bindIn('name',d.name)} maxlength="40" placeholder="e.g. Read"></label>
  <div class="fld"><div class="lbl">Icon <span class="mut" id="e-icname">${esc(ICONS[d.icon]?ICONS[d.icon][0]:'None — shows letters from the name')}</span></div><div class="icg" style="--c:${okColor(d.color)}"><button class="${ICONS[d.icon]?'':'on'}" data-act="eIcon" data-v="" aria-label="No icon, use letters" id="e-iclet">${esc(autoLabel(d.name))}</button>${Object.entries(ICONS).map(([k,v])=>`<button class="${d.icon===k?'on':''}" data-act="eIcon" data-v="${k}" aria-label="${esc(v[0])}" title="${esc(v[0])}">${iconSvg(k)}</button>`).join('')}</div></div>
  <div class="fld"><div class="lbl">Colour</div><div class="sw8">${COLORS.map(c=>`<button class="${okColor(d.color)===c?'on':''}" style="--c:${c}" data-act="eColor" data-c="${c}" aria-label="Colour ${c}"></button>`).join('')}</div></div>
  <div class="fld"><div class="lbl">Kind</div><div class="seg"><button class="${!q?'on':''}" data-act="eKind" data-v="build">Build — do more</button><button class="${q?'on':''}" data-act="eKind" data-v="quit">Quit — log slips</button></div>${q?'<p class="mini">Every day counts as clean automatically. You only log slips.</p>':''}</div>
  ${q?'':`<div class="fld"><div class="lbl">Schedule</div><div class="seg"><button class="${t.t==='daily'?'on':''}" data-act="eSched" data-v="daily">Daily</button><button class="${t.t==='days'?'on':''}" data-act="eSched" data-v="days">Some days</button><button class="${t.t==='weekly'?'on':''}" data-act="eSched" data-v="weekly">N a week</button><button class="${t.t==='any'?'on':''}" data-act="eSched" data-v="any">Anytime</button></div>
   ${t.t==='any'?'<p class="mini">No schedule and nothing “due” — log it as often or as rarely as you like. Every entry still counts for XP, totals and goals.</p>':''}
   ${t.t==='days'?`<div class="days" style="margin-top:8px">${DOW.map((x,i)=>`<button class="${(t.days||[]).includes(i)?'on':''}" data-act="eDay" data-i="${i}">${x}</button>`).join('')}</div>`:''}
   ${t.t==='weekly'?`<div style="display:flex;align-items:center;gap:12px;margin-top:8px"><div class="step"><button data-act="eN" data-n="-1" aria-label="Fewer">−</button><span>${t.n||1}</span><button data-act="eN" data-n="1" aria-label="More">+</button></div><span class="mut">times a week, any days</span></div>`:''}</div>`}
  <div class="hsec">Fields <span class="mut" style="font:500 13px Inter;margin-left:auto">what you fill in each time</span></div>
  ${d.fields.map((f,i)=>fieldEditor(d,f,i,used.has(f.id))).join('')||`<p class="mini" style="margin:0 0 10px">${q?'No fields: a slip is logged with one tap.':'No fields: logging is a single tap to mark it done.'}</p>`}
  <button class="btn sm" data-act="fAdd">${ICON.plus} Add field</button>
  ${q?'':`<div class="hsec">Daily target <span class="mut" style="font:500 13px Inter;margin-left:auto">optional</span></div>
   ${meas.length?`<div class="fld"><select class="inp" data-b="goal.f" data-re="1" aria-label="Target field"><option value="">No daily target — any entry counts</option>${meas.map(f=>`<option value="${esc(f.id)}" ${g&&g.f===f.id?'selected':''}>${esc(f.label||FT[f.type])}</option>`).join('')}</select>
    ${gf?`<div class="seg" style="margin-top:8px"><button class="${g.op!=='<='?'on':''}" data-act="eOp" data-v=">=">At least</button><button class="${g.op==='<='?'on':''}" data-act="eOp" data-v="<=">At most (a limit)</button></div><div class="ug" style="margin-top:8px"><input class="inp" inputmode="decimal" placeholder="Value" ${bindIn('goal.v',g.v,'data-t="num"')}><span class="u">${esc(fUnit(gf))}</span></div><p class="mini">${g.op==='<='?'The day counts as done when you stay at or under this.':'The day counts as done when you reach this; less shows as partial progress.'}</p>`:''}</div>`:'<p class="mini">Add a Number, Time or Exercises field to set a daily target.</p>'}
   <div class="hsec">Options</div>
   ${t.t==='any'?'':`<div class="fld"><div class="lbl">Rest days per month <span class="mut">don’t break streaks</span></div><div class="step"><button data-act="eFz" data-n="-1" aria-label="Fewer">−</button><span>${freezesOf(d)}</span><button data-act="eFz" data-n="1" aria-label="More">+</button></div></div>`}
   ${d.fields.some(f=>f.type==='number'||f.type==='dur')?`<button class="tg ${d.accumulate?'on':''}" data-act="eAcc"><span>Log several times a day<br><span class="mini" style="margin:0">Each entry adds to the day’s total (e.g. water)</span></span><span class="sw"></span></button>`:''}`}
  <div class="hsec" id="e-goals">Goals <span class="mut" style="font:500 13px Inter;margin-left:auto">tracked automatically</span></div>
  ${d.goals.map((x,i)=>goalEditor(d,x,i)).join('')||'<p class="mini" style="margin:0 0 10px">No goals yet. Add one: a total, a best single entry, days done, items finished, a streak, or a milestone you tick yourself.</p>'}
  <button class="btn sm" data-act="gAdd">${ICON.plus} Add goal</button>
  ${isNew?'':`<div class="hsec">Manage</div><div style="display:flex;gap:8px;flex-wrap:wrap">${d.archived?`<button class="btn sm" data-act="eArchive" data-v="0">Restore</button>`:`<button class="btn sm" data-act="eArchive" data-v="1">Archive</button>`}<button class="btn sm dang" data-act="eDelAsk">Delete…</button></div>
   ${sh.confirmDel?`<div class="errbox" style="margin-top:10px">Delete <b>${esc(S.habits[sh.id]?.name)}</b> and its ${plural((LOGS_BY[sh.id]||[]).length,'entry','entries')}? This can’t be undone. Archiving keeps the history instead.<div style="display:flex;gap:8px;margin-top:10px"><button class="btn sm" data-act="eDelNo">Keep it</button><button class="btn sm pri" style="background:var(--bad);border-color:var(--bad)" data-act="eDelYes">Delete forever</button></div></div>`:''}`}`;
  return{icon:badge(d),title:isNew?'New habit':'Edit habit',sub:isNew?'Fully editable later':esc(d.name||''),body,foot:`<button class="btn" data-act="closeSheet">Cancel</button><button class="btn pri" data-act="saveHabit">${sh.conflict?'Save anyway':'Save'}</button>`};
}
const safeId=(s,taken)=>{let b=String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,20);if(!/^[a-z]/.test(b))b='f'+b;b=b||'f';let x=b,i=2;while(taken.has(x))x=b+'_'+i++;return x};
function normHabit(d,isNew){
  const name=String(d.name||'').trim().slice(0,40);if(!name)throw'Give the habit a name.';
  const h={...d,name};if(ICONS[d.icon])h.icon=d.icon;else delete h.icon;h.label=autoLabel(name);h.color=okColor(d.color);h.kind=d.kind==='quit'?'quit':'build';
  const t=d.target||{t:'daily'};h.target=t.t==='days'?{t:'days',days:[...new Set((t.days||[]).filter(x=>Number.isInteger(x)&&x>=0&&x<=6))].sort()}:t.t==='weekly'?{t:'weekly',n:clamp(parseInt(t.n)||1,1,7)}:t.t==='any'?{t:'any'}:{t:'daily'};
  if(h.target.t==='days'&&!h.target.days.length)throw'Pick at least one day for the schedule.';
  if(h.kind==='quit')h.target={t:'daily'};
  const taken=new Set();h.fields=fieldsOf(d).map(f=>{const o={id:f.id,type:FT[f.type]?f.type:'text',label:String(f.label||'').trim().slice(0,40)||FT[f.type]?.split(' (')[0]||'Field'};
    if(!o.id||!/^[a-z][a-z0-9_]{0,23}$/.test(o.id)||taken.has(o.id))o.id=safeId(o.label,taken);taken.add(o.id);
    if(o.type==='number'){if(f.unit)o.unit=String(f.unit).trim().slice(0,12);if(f.step)o.step=+f.step||undefined}
    if((o.type==='number'||o.type==='dur')&&Array.isArray(f.quick)){const q=f.quick.map(num).filter(x=>x!=null&&x>=0&&x<1e6).slice(0,8);if(q.length)o.quick=q}
    if(o.type==='choice'||o.type==='multi'){o.options=[...new Set((f.options||[]).map(s=>String(s).trim().slice(0,30)).filter(Boolean))].slice(0,16);if(!o.options.length)throw`Add some options to “${o.label}”, separated by commas.`}
    for(const k in o)if(o[k]===undefined)delete o[k];return o});
  if(h.kind==='quit'||!d.goal||!d.goal.f)delete h.goal;else{const f=h.fields.find(x=>x.id===d.goal.f);const v=num(d.goal.v);if(!f||!MEAS.includes(f.type))delete h.goal;else{if(v==null||v<=0)throw`Set the daily ${d.goal.op==='<='?'limit':'target'} value (or choose “No daily target”).`;h.goal={f:f.id,op:d.goal.op==='<='?'<=':'>=',v}}}
  h.goals=goalsOf(d).map(g=>{const o={id:g.id||uid('g'),m:GM[g.m]?g.m:'manual'};
    if(['sum','max','items'].includes(o.m)){const f=h.fields.find(x=>x.id===g.f&&(o.m==='items'?x.type==='item':MEAS.includes(x.type)));if(!f)throw`A “${GM[o.m]}” goal needs ${o.m==='items'?'an Item':'a Number, Time or Exercises'} field.`;o.f=f.id;if(o.m==='max'&&f.type==='sets'&&String(g.ex||'').trim())o.ex=String(g.ex).trim().slice(0,60)}
    if(o.m==='manual'){o.target=1;if(g.done)o.done=true;if(!String(g.title||'').trim())throw'Describe the milestone goal.'}else{const v=num(g.target);if(v==null||v<=0||v>1e7)throw`Set a target for the “${GM[o.m]}” goal.`;o.target=v}
    if(String(g.title||'').trim())o.title=String(g.title).trim().slice(0,80);if(isDate(g.from))o.from=g.from;if(isDate(g.by))o.by=g.by;if(o.from&&o.by&&o.by<o.from)throw'A goal’s deadline is before its start date.';return o});
  if(h.kind==='quit'||!h.fields.some(f=>f.type==='number'||f.type==='dur'))delete h.accumulate;else if(!d.accumulate)delete h.accumulate;else h.accumulate=true;
  if(h.kind==='quit'||h.target.t==='any')delete h.freezes;else h.freezes=clamp(parseInt(d.freezes??2)||0,0,10);
  if(isNew){h.created=TODAY;h.order=Math.max(0,...Object.values(S.habits).map(x=>+x.order||0))+1}
  if(!h.archived){delete h.archived;delete h.archivedAt}
  h.fields.forEach(f=>delete f._t);return JSON.parse(JSON.stringify(h));
}
async function saveHabit(){const sh=S.sheet;let h;try{h=normHabit(sh.d,!sh.id)}catch(e){sh.err=typeof e==='string'?e:'Something in the form isn’t valid.';openSheet();$('#sh .body').scrollTop=0;return}
  if(sh.id&&!sh.conflict&&S.habits[sh.id]&&JSON.stringify(S.habits[sh.id])!==sh.base){sh.conflict=true;sh.err='';openSheet();$('#sh .body').scrollTop=0;return}
  if(!sh.id)h.id=safeId(h.name,new Set(Object.keys(S.habits)))+'_'+Math.random().toString(36).slice(2,6);
  const before=snap(TODAY);closeSheet();if(!(await put('habits',h.id,h)))return;const after=snap(TODAY);render();toast(sh.id?'Habit saved':`Added <b>${esc(h.name)}</b>`);celebrate(before,after,TODAY);
}
/* ================= backup ================= */
function backupJSON(){const n=new Date();return JSON.stringify({app:'habit-tracker',format:2,exported:ymd(n)+' '+pad(n.getHours())+':'+pad(n.getMinutes()),habits:S.habits,logs:S.logs},null,1)}
function copySheet(sh){return{title:'Copy backup',sub:'Select all and copy',body:`<p class="mini" style="margin:0 0 8px">Your browser blocked automatic copying. Tap the box, select all, and copy.</p><textarea class="inp" id="cpy" rows="10" readonly>${esc(backupJSON())}</textarea>`}}
function restoreSheet(sh){const p=sh.preview;return{title:'Restore from backup',sub:'Adds or replaces items — nothing else is deleted',
  body:`${sh.err?`<div class="errbox">${esc(sh.err)}</div>`:''}${sh.busy?`<div class="warnbox">Restoring… ${esc(sh.busy)}</div>`:''}
   <div class="fld"><div class="lbl">Choose a backup file</div><input type="file" accept=".json,application/json,text/plain" id="rfile" class="inp"></div>
   <div class="fld"><div class="lbl">…or paste the JSON</div><textarea class="inp" id="rtext" data-r="text" rows="6" placeholder='{"habits":{…},"logs":{…}}'>${esc(sh.text||'')}</textarea></div>
   ${p?`<div class="warnbox" style="background:var(--soft)">Found <b>${plural(p.h.length,'habit')}</b> and <b>${plural(p.l.length,'entry','entries')}</b>. Items with the same id will be replaced.</div>`:''}`,
  foot:p?`<button class="btn" data-act="closeSheet">Cancel</button><button class="btn pri" data-act="restoreGo" ${sh.busy?'disabled':''}>Restore</button>`:`<button class="btn" data-act="closeSheet">Cancel</button><button class="btn pri" data-act="restoreCheck">Check backup</button>`}}
function pwSheet(sh){return{title:'Change password',sub:'Other devices will be signed out',body:`${sh.err?`<div class="errbox">${esc(sh.err)}</div>`:''}<div class="fld"><label class="lbl" for="pw0">Current password</label><input class="inp" id="pw0" type="password" autocomplete="current-password"></div><div class="fld"><label class="lbl" for="pw1">New password <span class="mut">at least 8 characters</span></label><input class="inp" id="pw1" type="password" autocomplete="new-password"></div>`,foot:`<button class="btn" data-act="closeSheet">Cancel</button><button class="btn pri" data-act="pwGo">Change password</button>`}}
function delAcctSheet(sh){return{title:'Delete account',sub:'This can’t be undone',body:`${sh.err?`<div class="errbox">${esc(sh.err)}</div>`:''}<p style="margin:0 0 14px">This permanently deletes your account and every habit and entry in it, on all devices. Download a backup first if you might want your data later.</p><button class="btn sm" data-act="dl" style="margin-bottom:14px">Download backup first</button><div class="fld"><label class="lbl" for="pwd">Type your password to confirm</label><input class="inp" id="pwd" type="password" autocomplete="current-password"></div>`,foot:`<button class="btn" data-act="closeSheet">Keep my account</button><button class="btn pri" style="background:var(--bad);border-color:var(--bad);color:#fff" data-act="delAcctGo">Delete everything</button>`}}
function parseBackup(txt){let j;try{j=JSON.parse(txt)}catch(e){throw'That isn’t valid JSON.'}if(!j||typeof j!=='object')throw'That isn’t a backup.';
  const arr=x=>Array.isArray(x)?x:x&&typeof x==='object'?Object.values(x):[];
  const h=arr(j.habits).filter(x=>x&&typeof x.id==='string'&&/^[\w-]{1,80}$/.test(x.id)&&typeof x.name==='string'&&Array.isArray(x.fields));
  const l=arr(j.logs).filter(x=>x&&isDate(x.d)&&typeof x.h==='string'&&x.id===x.d+'_'+x.h&&x.v&&typeof x.v==='object');
  if(!h.length&&!l.length)throw'No habits or entries found in that backup.';return{h,l}}

/* ================= actions ================= */
const A={
  tab:el=>{S.tab=el.dataset.t;render();scrollTo(0,0)},
  day:el=>{const n=+el.dataset.n;S.date=n===0?TODAY:addD(S.date,n);if(S.date>TODAY)S.date=TODAY;render()},
  log:el=>openLog(el.dataset.h,S.date),
  closeSheet:()=>closeSheet(),
  goPanel:el=>{const p=document.getElementById('p-'+el.dataset.h);if(p)p.scrollIntoView({behavior:reduced()?'auto':'smooth'})},
  hmF:el=>{S.hmF=el.dataset.h;render()},
  hmY:el=>{const M=model();const ys=[...new Set([pd(TODAY).getFullYear(),2027,...Object.values(S.logs).filter(l=>l&&isDate(l.d)).map(l=>+l.d.slice(0,4))])].sort();const cur=S.hmY&&ys.includes(S.hmY)?S.hmY:pd(TODAY).getFullYear();S.hmY=ys[clamp(ys.indexOf(cur)+(+el.dataset.n),0,ys.length-1)];render()},
  newHabit:()=>{S.sheet={k:'new'};openSheet()},
  tpl:el=>{const t=TPL[+el.dataset.i];const d={name:'',label:'',color:COLORS[Object.keys(S.habits).length%COLORS.length],kind:'build',goals:[],...clone(t[3])};openEditor(null,d)},
  editHabit:el=>openEditor(el.dataset.h,null,el.dataset.focus),
  move:async el=>{const M=model(),act=M.act,i=act.findIndex(h=>h.id===el.dataset.h),j=i+(+el.dataset.n);if(i<0||j<0||j>=act.length)return;const arr=act.slice();[arr[i],arr[j]]=[arr[j],arr[i]];
    for(let k=0;k<arr.length;k++){if((arr[k].order||0)!==k+1){await put('habits',arr[k].id,{...arr[k],order:k+1})}}render()},
  restore:async el=>{const h=S.habits[el.dataset.h];if(!h)return;const o={...h};delete o.archived;delete o.archivedAt;await put('habits',h.id,o);render();toast(`Restored <b>${esc(h.name)}</b>`)},
  // log sheet
  tick:el=>{const sh=S.sheet;sh.v[el.dataset.f]=!sh.v[el.dataset.f];el.classList.toggle('on',!!sh.v[el.dataset.f]);updateLive()},
  qv:el=>{const sh=S.sheet,f=el.dataset.f;sh.v[f]=num(el.dataset.val);const i=document.getElementById('in-'+f);if(i)i.value=sh.v[f];updateLive()},
  qd:el=>{const sh=S.sheet,f=el.dataset.f,m=num(el.dataset.val)||0;sh.v[f]=Math.round(m*60);const a=document.getElementById(`in-${f}-m`),b=document.getElementById(`in-${f}-s`);if(a)a.value=Math.floor(m);if(b)b.value=m%1?pad(Math.round(m%1*60)):'';updateLive()},
  pick:el=>{const sh=S.sheet,h=S.habits[sh.h],f=fById(h,el.dataset.f),o=(f.options||[])[+el.dataset.i];
    if(f.type==='multi'){const a=Array.isArray(sh.v[f.id])?sh.v[f.id]:[];sh.v[f.id]=a.includes(o)?a.filter(x=>x!==o):[...a,o]}
    else{sh.v[f.id]=sh.v[f.id]===o?undefined:o;
      if(sh.v[f.id]&&!sh.exist){for(const sf of fieldsOf(h).filter(x=>x.type==='sets')){if(sh.touched)continue;const s=lastSession(h,sf,sh.d,f,o);if(s){sh.v[sf.id]=s;sh.pre=true;rerenderField(h,sf)}}}}
    rerenderField(h,f);updateLive()},
  rate:el=>{const sh=S.sheet,n=+el.dataset.val;sh.v[el.dataset.f]=sh.v[el.dataset.f]===n?undefined:n;rerenderField(S.habits[sh.h],fById(S.habits[sh.h],el.dataset.f))},
  itemDone:el=>{const sh=S.sheet,f=el.dataset.f;const it=sh.v[f]||{n:'',done:false};it.done=!it.done;sh.v[f]=it;el.classList.toggle('on',it.done)},
  addEx:el=>{const sh=S.sheet,f=el.dataset.f;sh.touched=true;(sh.v[f]=setsOf(sh.v[f])).push({n:'',s:[{r:'',w:''}]});const h=S.habits[sh.h];rerenderField(h,fById(h,f));const i=document.getElementById(`ex-${f}-${sh.v[f].length-1}`);i&&i.focus()},
  delEx:el=>{const sh=S.sheet,f=el.dataset.f;sh.touched=true;sh.v[f].splice(+el.dataset.ei,1);const h=S.habits[sh.h];rerenderField(h,fById(h,f));updateLive()},
  addSet:el=>{const sh=S.sheet,f=el.dataset.f,e=sh.v[f][+el.dataset.ei];sh.touched=true;const last=(e.s||[]).at(-1);(e.s=e.s||[]).push(last?{r:last.r,w:last.w}:{r:'',w:''});const h=S.habits[sh.h];rerenderField(h,fById(h,f));updateLive()},
  delSet:el=>{const sh=S.sheet,f=el.dataset.f;sh.touched=true;sh.v[f][+el.dataset.ei].s.splice(+el.dataset.si,1);const h=S.habits[sh.h];rerenderField(h,fById(h,f));updateLive()},
  accMode:()=>{const sh=S.sheet;const l=logOf(S.habits[sh.h],sh.d);sh.mode='edit';sh.v=clone(l.v);openSheet()},
  saveLog:()=>saveLog(false),
  skipDay:()=>saveLog(true),
  delLog:()=>delLog(),
  // editor
  eColor:el=>{S.sheet.d.color=el.dataset.c;openSheet()},
  eIcon:el=>{const d=S.sheet.d;if(el.dataset.v)d.icon=el.dataset.v;else delete d.icon;openSheet()},
  eKind:el=>{S.sheet.d.kind=el.dataset.v;openSheet()},
  eSched:el=>{const d=S.sheet.d,v=el.dataset.v;d.target=v==='days'?{t:'days',days:d.target.days||[0,1,2,3,4]}:v==='weekly'?{t:'weekly',n:d.target.n||3}:v==='any'?{t:'any'}:{t:'daily'};openSheet()},
  eDay:el=>{const t=S.sheet.d.target,i=+el.dataset.i;t.days=(t.days||[]).includes(i)?t.days.filter(x=>x!==i):[...(t.days||[]),i].sort();openSheet()},
  eN:el=>{const t=S.sheet.d.target;t.n=clamp((t.n||1)+(+el.dataset.n),1,7);openSheet()},
  eFz:el=>{const d=S.sheet.d;d.freezes=clamp(freezesOf(d)+(+el.dataset.n),0,10);openSheet()},
  eAcc:()=>{const d=S.sheet.d;d.accumulate=!d.accumulate;openSheet()},
  eOp:el=>{S.sheet.d.goal.op=el.dataset.v;openSheet()},
  fAdd:()=>{const d=S.sheet.d,taken=new Set(d.fields.map(f=>f.id));d.fields.push({id:safeId('field',taken),type:'number',label:'',_t:'number'});S.sheet.focus='fe-'+(d.fields.length-1);openSheet()},
  fDel:el=>{const d=S.sheet.d,i=+el.dataset.i,f=d.fields[i];d.fields.splice(i,1);if(d.goal&&d.goal.f===f.id)delete d.goal;openSheet()},
  fMove:el=>{const a=S.sheet.d.fields,i=+el.dataset.i,j=i+(+el.dataset.n);if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];openSheet()},
  gAdd:()=>{const d=S.sheet.d;const mf=d.fields.find(f=>MEAS.includes(f.type));d.goals.push({id:uid('g'),m:mf?'sum':'count',f:mf?.id,from:TODAY,_new:true});openSheet()},
  gDel:el=>{S.sheet.d.goals.splice(+el.dataset.i,1);openSheet()},
  gDone:el=>{const g=S.sheet.d.goals[+el.dataset.i];g.done=!g.done;el.classList.toggle('on',g.done)},
  eArchive:async el=>{const sh=S.sheet,h=S.habits[sh.id];if(!h)return;const o={...h};if(el.dataset.v==='1'){o.archived=true;o.archivedAt=TODAY}else{delete o.archived;delete o.archivedAt}closeSheet();await put('habits',h.id,o);render();toast(el.dataset.v==='1'?`Archived <b>${esc(h.name)}</b> — its history still counts`:`Restored <b>${esc(h.name)}</b>`)},
  eDelAsk:()=>{S.sheet.confirmDel=true;openSheet();const b=$('#sh .body');b.scrollTop=b.scrollHeight},
  eDelNo:()=>{S.sheet.confirmDel=false;openSheet()},
  eDelYes:async()=>{const id=S.sheet.id,h=S.habits[id];closeSheet();const ls=Object.keys(S.logs).filter(k=>S.logs[k]?.h===id);
    for(const k of ls)await put('logs',k,null);await put('habits',id,null);render();toast(`Deleted <b>${esc(h?.name||'habit')}</b>`)},
  saveHabit:()=>saveHabit(),
  theme:el=>{const L=look();L.theme=el.dataset.v;try{localStorage.setItem('ht2027-look',JSON.stringify(L))}catch(e){}window.htApplyTheme(L.theme,L.mode);render()},
  mode:el=>{const L=look();L.mode=el.dataset.v;try{localStorage.setItem('ht2027-look',JSON.stringify(L))}catch(e){}window.htApplyTheme(L.theme,L.mode);render()},
  // backup
  dl:()=>{try{const u=URL.createObjectURL(new Blob([backupJSON()],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=`habit-backup-${TODAY}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('Backup downloaded')}catch(e){toast('Download didn’t work here. Try Copy JSON instead.')}},
  logout:()=>logout(false),
  logoutAll:()=>logout(true),
  remToggle:()=>setReminder(!REM.on,$('#remTime')?.value),
  remTest:async()=>{try{if(!REM.here)await subscribeHere();const r=await api('POST','/api/push/test',{tz:tzName()});toast(r.sent?'Test sent — check your notifications':'Couldn’t reach this device. Turn reminders off and on, then try again.')}catch(e){toast('Couldn’t send the test — check your connection.')}},
  pwOpen:()=>{S.sheet={k:'pw',err:''};openSheet()},
  pwGo:async()=>{const sh=S.sheet;try{await api('POST','/api/password',{current:$('#pw0').value,password:$('#pw1').value});closeSheet();toast('Password changed. Other devices are signed out.')}catch(e){sh.err=e.body?.error==='wrong_password'?'Your current password isn’t right.':e.body?.error==='weak_password'?'Use at least 8 characters.':'Couldn’t change it — check your connection.';openSheet()}},
  delAcctOpen:()=>{S.sheet={k:'delacct',err:''};openSheet()},
  delAcctGo:async()=>{const sh=S.sheet;try{await api('POST','/api/delete-account',{password:$('#pwd').value});clearLocal();location.reload()}catch(e){sh.err=e.body?.error==='wrong_password'?'That password isn’t right.':'Couldn’t delete it — check your connection.';openSheet()}},
  copy:async()=>{try{await navigator.clipboard.writeText(backupJSON());toast('Backup copied to the clipboard')}catch(e){S.sheet={k:'copy'};openSheet()}},
  restoreOpen:()=>{S.sheet={k:'restore',text:'',err:'',preview:null};openSheet()},
  restoreCheck:()=>{const sh=S.sheet;try{sh.preview=parseBackup(sh.text||'');sh.err=''}catch(e){sh.err=typeof e==='string'?e:'Couldn’t read that backup.';sh.preview=null}openSheet()},
  restoreGo:async()=>{const sh=S.sheet,p=sh.preview;let n=0;const tot=p.h.length+p.l.length;
    for(const h of p.h){sh.busy=`${++n} of ${tot}`;openSheet();if(!(await put('habits',h.id,h))){sh.err='Stopped: a write failed. Try again.';sh.busy='';openSheet();return}}
    for(const l of p.l){sh.busy=`${++n} of ${tot}`;if(n%10===0)openSheet();if(!(await put('logs',l.id,l))){sh.err='Stopped: a write failed. Try again.';sh.busy='';openSheet();return}}
    closeSheet();render();toast(`Restored ${plural(p.h.length,'habit')} and ${plural(p.l.length,'entry','entries')}`)},
};
function rerenderField(h,f){const el=document.querySelector(`#sh .fld[data-fid="${CSS.escape(f.id)}"]`);if(el){const tmp=document.createElement('div');tmp.innerHTML=fieldBlock(h,f,S.sheet);el.replaceWith(tmp.firstElementChild||document.createTextNode(''))}}

document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el||el.disabled)return;const fn=A[el.dataset.act];if(fn){e.preventDefault();fn(el)}});
function onField(e){const el=e.target,sh=S.sheet;if(!sh)return;
  saveUI();
  if(sh.k==='edit'&&el.dataset.b){const v=coerce(el);setPath(sh.d,el.dataset.b,v===''&&el.dataset.t?undefined:v);
    if(el.dataset.b.endsWith('.type')){const i=+el.dataset.b.split('.')[1],f=sh.d.fields[i];if(f._t==null)f._t=S.habits[sh.id]?.fields?.find(x=>x.id===f.id)?.type||'';if((f.type==='choice'||f.type==='multi')&&!f.options)f.options=[]}
    if(el.dataset.b==='goal.f'){if(!el.value)delete sh.d.goal;else sh.d.goal={op:'>=',...(sh.d.goal||{}),f:el.value}}
    if(/^goals\.\d+\.m$/.test(el.dataset.b)){const g=sh.d.goals[+el.dataset.b.split('.')[1]];const fs=sh.d.fields.filter(f=>g.m==='items'?f.type==='item':MEAS.includes(f.type));if(['sum','max','items'].includes(g.m)){if(!fs.some(f=>f.id===g.f))g.f=fs[0]?.id}else delete g.f}
    if(el.dataset.b==='name'){const L=autoLabel(sh.d.name),b=$('#sh .top .bdg');if(b&&!ICONS[sh.d.icon])b.textContent=L;const x=$('#e-iclet');if(x)x.textContent=L}
    if(el.dataset.re&&e.type==='change')openSheet();return}
  if(sh.k==='restore'&&el.dataset.r){sh[el.dataset.r]=el.value;sh.preview=null;return}
  if(sh.k!=='log'||!el.dataset.f)return;
  const h=S.habits[sh.h],f=fById(h,el.dataset.f);if(!f)return;const p=el.dataset.part;
  if(f.type==='dur'){const m=num($(`#in-${CSS.escape(f.id)}-m`)?.value),s=num($(`#in-${CSS.escape(f.id)}-s`)?.value);sh.v[f.id]=m==null&&s==null?undefined:Math.round((m||0)*60+(s||0))}
  else if(f.type==='item'){const it=sh.v[f.id]||{n:'',done:false};it.n=el.value;sh.v[f.id]=it}
  else if(f.type==='sets'){sh.touched=true;const e2=sh.v[f.id][+el.dataset.ei];if(p==='n'){e2.n=el.value;if(e.type==='change'){const lt=lastTimeEx(h,f,sh.d,e2.n),o=document.getElementById(`lt-${f.id}-${el.dataset.ei}`);if(o)o.textContent=lt?`Last time (${fmtDs(lt.d)}): ${lt.s.map(s=>fmtN(+s.w,1)+'×'+s.r).join(', ')}`:''}}else e2.s[+el.dataset.si][p]=el.value}
  else sh.v[f.id]=el.value;
  updateLive();saveUI()}
document.addEventListener('input',onField);document.addEventListener('change',e=>{if(e.target.id==='remTime'){const t=e.target.value;if(/^\d\d:\d\d$/.test(t)){if(REM.on)setReminder(true,t);else{REM.time=t}}return}if(e.target.id==='rfile'){const fl=e.target.files?.[0];if(fl)fl.text().then(t=>{S.sheet.text=t;A.restoreCheck()});return}onField(e)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.sheet)closeSheet()});

/* ================= boot ================= */
$('#lform').addEventListener('submit',doLogin);
$('#login').addEventListener('click',e=>{const b=e.target.closest('[data-lmode]');if(b){LMODE=b.dataset.lmode;renderLogin()}});
setInterval(()=>{if(today()!==TODAY){const was=TODAY;TODAY=today();if(S.date===was)S.date=TODAY;S.rev++;if(!S.sheet)render()}},60000);
{const d=lsGet(UK,null);if(d&&Date.now()-(d.t||0)<12*3600e3){if(d.tab)S.tab=d.tab;if(isDate(d.date)&&d.date<=today())S.date=d.date;S.sheet=d.sheet||null;S.hmF=d.hmF||'all';S.hmY=d.hmY||null}}
render();initStore();
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>{const L=look();window.htApplyTheme(L.theme,L.mode)});if(S.sheet&&Object.keys(S.habits).length)openSheet();
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('/sw.js').catch(()=>{});

})();
