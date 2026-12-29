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
