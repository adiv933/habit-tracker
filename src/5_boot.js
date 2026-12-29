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
