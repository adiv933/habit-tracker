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
