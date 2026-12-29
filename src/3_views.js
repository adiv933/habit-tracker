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
