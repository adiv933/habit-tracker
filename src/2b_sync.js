/* ================= sync with the server =================
   The page keeps a full copy of your data in localStorage, so it opens instantly (and offline).
   Every change goes into an outbox that is sent to the server one write at a time, each with the
   version it was based on. If another device changed the same item first, the server refuses
   (409) and the newer version wins here, so nothing you wrote elsewhere is silently overwritten. */
const CK='ht-cache-v1',QK='ht-outbox-v1',UK='ht-ui-v1';
let VER={},SINCE=0,OUT=[],syncing=false,pumping=false,synced=false;
function note(t){$('#note').textContent=t||''}
function bump(){S.rev++;render();if(S.sheet&&!$('#shw').classList.contains('open'))openSheet()}
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function saveCache(){lsSet(CK,{habits:S.habits,logs:S.logs,ver:VER,since:SINCE})}
function loadCache(){const c=lsGet(CK,null);if(c){S.habits=c.habits||{};S.logs=c.logs||{};VER=c.ver||{};SINCE=c.since||0;S.cached=true}OUT=lsGet(QK,[])}
class HttpErr extends Error{constructor(s,b){super('HTTP '+s);this.status=s;this.body=b}}
async function api(method,url,body){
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
    const j=await api('GET','/api/sync?since='+encodeURIComponent(SINCE));
    let ch=false;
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
function showLogin(){S.auth=false;note('');$('#login').hidden=false;setTimeout(()=>$('#pw')?.focus(),60)}
async function doLogin(e){
  e.preventDefault();const b=$('#lbtn');$('#lerr').textContent='';b.disabled=true;b.textContent='Signing in…';
  try{await api('POST','/api/login',{password:$('#pw').value});S.auth=true;$('#login').hidden=true;$('#pw').value='';await sync()}
  catch(er){$('#lerr').textContent=er.status===401?'That password isn’t right.':er.status===429?'Too many tries — wait 15 minutes and try again.':'Can’t reach the server — it may be waking up. Try again in a moment.'}
  finally{b.disabled=false;b.textContent='Sign in'}
}
async function logout(){
  if(OUT.length){toast(`Wait until ${plural(OUT.length,'change')} ${OUT.length===1?'has':'have'} synced, then sign out.`);return}
  try{await api('POST','/api/logout')}catch(e){}
  for(const k of[CK,QK,UK])try{localStorage.removeItem(k)}catch(e){}
  location.reload();
}
let uiT=0;
function saveUI(){clearTimeout(uiT);uiT=setTimeout(()=>lsSet(UK,{tab:S.tab,date:S.date,sheet:S.sheet,hmF:S.hmF,hmY:S.hmY,t:Date.now()}),250)}
function initStore(){
  loadCache();if(S.cached)bump();statusNote();sync();
  setInterval(()=>{if(document.visibilityState==='visible'){sync();pump()}},30000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync()});
  addEventListener('online',()=>{S.offline=false;sync();pump()});
  addEventListener('focus',()=>sync());
}
const ready=()=>S.okH&&S.okL;
