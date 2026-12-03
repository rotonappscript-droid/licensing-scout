(function(){
const GROUPS=[
 {id:'sec',name:'SECURED',cls:'',sub:[['secured','']],score:'Scor Secured',cols:['chg','title','artist','label','isrc','release','pos','weeks','trend','share','est','score']},
 {id:'ear',name:'EARLY',cls:'early',sub:[['early_rel','RELEVANTE'],['early_watch','DE URMĂRIT']],score:'Scor Early',cols:['chg','title','artist','label','isrc','release','pos','weeks','trend','share','est','near','pe','score']}];
const COL={chg:['Față de',88],title:['Piesă',120],artist:['Artist',96],label:['Label',90],isrc:['ISRC',82],release:['Lansare',80],pos:['Poziție UPFR',46,1],weeks:['Săptămâni în Top 100',54,1],
 trend:['Trend',44],share:['Cotă de piață %',56,1],est:['Cotă estimată / săpt. %',60,1],near:['Apropiere de Top 100 %',60,1],pe:['Șansă de intrare %',60,1],score:['Scor',70,1]};
let PREVW='',PREV=null,RANK=new Map(),D=null,tab='all',done=new Map(),fail=new Map(),EXTRA=[];const NO='nu|',SEP=' ‖ ';const S={sec:['score',-1],ear:['score',-1]};
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clean=t=>String(t).replace(/\s*\((official|ft|feat)[^)]*\)/gi,'').trim();
const yr=i=>i&&i.length>6?'20'+i.slice(5,7):'';
const dim=t=>`<span class="dim">${t}</span>`;
const num=(x,d)=>x==null?dim('–'):Number(x).toLocaleString('ro-RO',{minimumFractionDigits:d,maximumFractionDigits:d});
const TR={'urcă':'↑','coboară':'↓','stabilă':'→'};
/* Identitatea unei piese = titlu + primul artist normalizate (fără paranteze, feat, majuscule), ca în calcul.
   Așa o piesă rămâne aceeași chiar dacă UPFR îi scrie titlul altfel de la o săptămână la alta. */
const rid=s=>s.id||(s.title+'|'+s.artist);
const id=s=>ENGINE.key(s.title,s.artist);
const idOfRaw=raw=>{const i=raw.lastIndexOf('|');return i<0?raw:ENGINE.key(raw.slice(0,i),raw.slice(i+1));};
const songOf=k=>D.songs.find(x=>id(x)===k)||EXTRA.find(x=>id(x)===k);
const now=()=>new Date().toISOString();
const takenAt=k=>{const a=done.get(k),b=fail.get(k);return [a&&a.at,b&&b.at].filter(Boolean).sort().pop()||'';};
const dRO=s=>s?new Date(s).toLocaleDateString('ro-RO',{day:'2-digit',month:'2-digit',year:'numeric'}):'';
function val(s,k){
 if(k==='near')return s.pos==null?s.impact_ratio:null;
 if(k==='pe')return s.pos==null?(s.p_enter??s.p_used):null;
 if(k==='release')return s.release||(yr(s.isrc)?yr(s.isrc)+'-00-00':null);
 if(k==='trend')return {'urcă':2,'stabilă':1,'coboară':0}[s.trend];
 if(k==='est')return s.value8; if(k==='weeks')return s.weeks||0;
 if(k==='share')return s.pos!=null?s.share:null; return s[k]??null;}
/* Față de săptămâna anterioară: NOU, schimbare de categorie, sau urcare/coborâre în aceeași categorie (după Scor) */
const CN={secured:'Secured',early_rel:'Early',early_watch:'Urmărit'},CL={early_watch:0,early_rel:1,secured:2};
function ranks(L,sc){const r=new Map();Object.keys(CN).forEach(c=>L.filter(x=>x.cat===c).sort((a,b)=>sc(b)-sc(a)).forEach((x,i)=>r.set(id(x),{cat:c,rank:i+1})));return r;}
function mark(s){if(!PREV)return'';const p=PREV.get(id(s));if(!p)return'<span class="nou">NOU</span>';
 if(p.cat!==s.cat){const up=CL[s.cat]>CL[p.cat];return `<span class="mv ${up?'up':'dn'}" title="Săptămâna trecută: ${CN[p.cat]} #${p.rank}">${up?'↑':'↓'} din ${CN[p.cat]}</span>`;}
 const c=RANK.get(id(s)),d=c?p.rank-c.rank:0;if(!d)return'';
 return `<span class="rk ${d>0?'up':'dn'}" title="Săptămâna trecută: #${p.rank}">${d>0?'▲':'▼'}${Math.abs(d)}</span>`;}
function cell(s,k){const v=val(s,k);
 switch(k){case'title':return `<td class="t" title="${esc(s.title)}">${esc(clean(s.title))}</td>`;
  case'chg':return tab==='done'?`<td class="chg">${dRO(takenAt(id(s)))}${s._gone?`<div class="gone">ieșit după ${s._gone}</div>`:''}</td>`:`<td class="chg">${mark(s)}</td>`;
  case'artist':return `<td title="${esc(s.artist)}">${esc(s.artist)}</td>`;
  case'label':return `<td title="${esc(s.label||s.label_other)}">${esc(s.label||s.label_other||'–')}</td>`;
  case'isrc':return `<td class="mono" title="${esc(s.isrc||'')}">${esc(s.isrc||'–')}</td>`;
  case'release':return `<td>${s.release?s.release.split('-').reverse().join('.'):dim(yr(s.isrc)||'–')}</td>`;
  case'trend':return `<td>${TR[s.trend]||'–'}</td>`;
  case'share':case'est':return `<td class="n">${num(v,2)}</td>`;
  case'near':case'pe':return `<td class="n">${num(v,0)}</td>`;
  case'score':return `<td class="n"><span class="bar" style="width:${Math.max(2,Math.round(30*v/100))}px"></span>${v}</td>`;
  default:return `<td class="n">${v??dim('–')}</td>`;}}
function table(g,list){const [sk,sd]=S[g.id];
 const cmp=(a,b)=>{const x=val(a,sk),y=val(b,sk);if(x==null&&y==null)return 0;if(x==null)return 1;if(y==null)return -1;return(typeof x==='string'?x.localeCompare(y):x-y)*sd;};
 const n=g.cols.length+2;let body='',total=0;
 g.sub.forEach(([c,lab])=>{const L=list.filter(s=>s.cat===c).sort(cmp);total+=L.length;
  if(tab==='done'&&!L.length)return;
  if(lab)body+=`<tr class="cat"><td colspan="${n}">${lab}<span>${L.length}</span></td></tr>`;
  body+=L.map((s,i)=>{const k=id(s),d=done.has(k),f=fail.get(k),e=esc(k);
   const ctl=f?`<button class="pb nf" data-act="edit" data-id="${e}">Nu a funcționat</button>`
     :`<button class="pb" data-act="take" data-id="${e}">${d?'Preluat':'Preia'}</button><button class="nb" data-act="fail" data-id="${e}">Nu a funcționat</button>`;
   return `<tr class="${f?'fail':d?'done':''}"><td class="n dim">${i+1}</td>${g.cols.map(c=>cell(s,c)).join('')}<td class="act">${ctl}</td></tr>`
     +(f?`<tr class="fail why"><td></td><td colspan="${n-1}"><span>Motiv</span>${esc(f.reason)}</td></tr>`:'');}).join('');});
 if(tab==='done'&&!total)return '';
 const head=`<tr><th class="n">#</th>${g.cols.map(k=>{const c=COL[k],lbl=k==='score'?g.score:c[0];if(k==='chg')return `<th>${tab==='done'?'Preluat la':PREVW?'Față de '+PREVW:''}</th>`;return `<th class="${c[2]?'n':''}${k==='score'?' sc':''}" data-g="${g.id}" data-k="${k}">${lbl}${k===sk?(sd<0?' ↓':' ↑'):''}</th>`;}).join('')}<th></th></tr>`;
 const cg=`<colgroup><col style="width:32px">${g.cols.map(k=>`<col style="width:${COL[k][1]}px">`).join('')}<col style="width:104px"></colgroup>`;
 return `<div class="grp ${g.cls}"><h2>${g.name}<span>${total}</span></h2><div class="tw"><table>${cg}<thead>${head}</thead><tbody>${body}</tbody></table></div></div>`;}
function render(){
 if(!D){$('#groups').innerHTML='<p class="dim" style="padding:24px 0">0</p>';return;}
 const taken=[...D.songs,...EXTRA].filter(s=>done.has(id(s))||fail.has(id(s)));let h;
 if(tab==='done'){const lim=new Date(Date.now()-7*864e5).toISOString(),rec=taken.filter(s=>takenAt(id(s))>=lim),old=taken.filter(s=>takenAt(id(s))<lim);
   const sec=(t,L)=>`<div class="sech">${t}<span>${L.length}</span></div>`+(L.length?GROUPS.map(g=>table(g,L)).join(''):'<p class="dim" style="padding:14px 0 6px">0</p>');
   h=sec('PRELUATE ÎN ULTIMELE 7 ZILE',rec)+sec('PRELUATE ÎNAINTE',old);}
 else h=GROUPS.map(g=>table(g,D.songs)).join('');
 $('#groups').innerHTML=h;$('#nd').textContent=taken.length;
 document.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{const k=b.dataset.id,act=b.dataset.act;
  if(act==='take'){const old=done.get(k);if(old){done.delete(k);render();save(()=>DB.del('preluate','song_id',old.raw),()=>{done.set(k,old);});}
    else{const raw=rid(songOf(k));done.set(k,{raw,at:now()});render();save(()=>DB.upsert('preluate',[{song_id:raw}],'song_id'),()=>{done.delete(k);});}}
  else openMod(k);});
 document.querySelectorAll('th[data-k]').forEach(t=>t.onclick=()=>{const g=t.dataset.g,k=t.dataset.k;const s=S[g];if(s[0]===k)s[1]=-s[1];else{s[0]=k;s[1]=['title','artist','label','isrc','pos'].includes(k)?1:-1;}render();});}
const save=async(fn,undo)=>{try{await fn();}catch(e){undo();render();status('Eroare la salvare');setTimeout(label,4000);}};
/* Nu a funcționat: motiv obligatoriu */
let modK=null;
function openMod(k){modK=k;const s=songOf(k),f=fail.get(k);
 $('#modSong').textContent=s?`${clean(s.title)} · ${s.artist}`:k;$('#modTxt').value=f?f.reason:'';$('#modErr').textContent='';
 $('#modDel').hidden=!f;$('#mod').hidden=false;setTimeout(()=>$('#modTxt').focus(),0);}
const closeMod=()=>{$('#mod').hidden=true;modK=null;};
$('#modNo').onclick=closeMod;
$('#mod').onclick=e=>{if(e.target.id==='mod')closeMod();};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#mod').hidden)closeMod();});
$('#modTxt').oninput=()=>{$('#modErr').textContent='';};
$('#modOk').onclick=()=>{const k=modK,r=$('#modTxt').value.replace(/\s+/g,' ').trim();
 if(!r){$('#modErr').textContent='Scrie motivul.';$('#modTxt').focus();return;}
 const old=fail.get(k),raw=NO+rid(songOf(k))+SEP+r;fail.set(k,{reason:r,raw,at:old?old.at:now()});closeMod();render();
 save(async()=>{if(old&&old.raw!==raw)await DB.del('preluate','song_id',old.raw);await DB.upsert('preluate',[{song_id:raw}],'song_id');},()=>{old?fail.set(k,old):fail.delete(k);});};
$('#modDel').onclick=()=>{const k=modK,old=fail.get(k);fail.delete(k);closeMod();render();
 save(()=>DB.del('preluate','song_id',old.raw),()=>{fail.set(k,old);});};
const status=t=>{$('#wk').textContent=t;if(!$('#busy').hidden)$('#busyP').textContent=t;};
function busyOn(auto){$('#busyT').textContent=auto?'Auto-fetch în curs. Așteaptă să se termine, datele din pagină se actualizează la final.':'Fetch în curs. Așteaptă să se termine, datele din pagină se actualizează la final.';$('#busyP').textContent='';$('#busy').hidden=false;$('#groups').classList.add('stale');}
function busyOff(){$('#busy').hidden=true;$('#groups').classList.remove('stale');}
const label=()=>status(D?`UPFR W${D.week} ${D.year}`:'');
async function load(){
 const [cur,prev]=await Promise.all([DB.latest(),DB.previous()]);D=cur;if(D)D.songs.forEach(x=>x.score=SCORE.score(x,D));
 PREV=prev&&D&&!(prev.week===D.week&&prev.year===D.year)?ranks(prev.songs,x=>SCORE.score(x,prev)):null;PREVW=PREV?`W${prev.week}`:'';RANK=D?ranks(D.songs,x=>x.score):new Map();
 const rows=await DB.preluate();done=new Map();fail=new Map();
 rows.forEach(({song_id:raw,taken_at:at})=>{if(!raw.startsWith(NO)){done.set(idOfRaw(raw),{raw,at});return;}
   const r=raw.slice(NO.length),p=r.indexOf(SEP);fail.set(idOfRaw(p<0?r:r.slice(0,p)),{reason:p<0?'':r.slice(p+SEP.length),raw,at});});
 /* piese preluate care nu mai sunt în lista săptămânii: se iau din ultima săptămână în care au apărut */
 EXTRA=[];const inList=new Set(D?D.songs.map(id):[]),miss=new Set([...done.keys(),...fail.keys()].filter(k=>!inList.has(k)));
 if(miss.size){try{const snaps=await DB.get('snapshots?select=year,week,data&order=year.desc,week.desc');
   for(const sn of snaps){for(const x of (sn.data.songs||[])){const k=id(x);if(miss.has(k)){miss.delete(k);EXTRA.push(Object.assign({},x,{score:SCORE.score(x,sn.data),_gone:`W${sn.week}`}));}}if(!miss.size)break;}}catch(e){}}
 label();render();}
document.querySelectorAll('button.tb').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tb').forEach(x=>x.classList.remove('on'));b.classList.add('on');tab=b.dataset.t;render();});
/* Auto-fetch: ziua și ora se aleg din pagină; rulează dacă pagina e deschisă atunci sau la prima deschidere de după. */
const LS={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}},set:(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}}};
const ad=$('#ad'),at=$('#at');let busy=false;
ad.value=LS.get('ls_auto_day','3');at.value=LS.get('ls_auto_time','16:00');
ad.onchange=()=>{LS.set('ls_auto_day',ad.value);};at.onchange=()=>{LS.set('ls_auto_time',at.value||'16:00');};
function lastSlot(){const d=+ad.value;if(d<0)return 0;const [h,m]=(at.value||'16:00').split(':').map(Number),n=new Date(),s=new Date(n);
 s.setHours(h,m||0,0,0);s.setDate(s.getDate()-((s.getDay()-d+7)%7));if(s>n)s.setDate(s.getDate()-7);return s.getTime();}
async function doFetch(force,auto){if(busy)return;busy=true;const b=$('#fx');b.disabled=true;b.textContent='…';busyOn(auto);
 try{
   const local=FETCHER.supported()&&(auto||force||!D||await FETCHER.hasFolder());
   if(local){await FETCHER.run(status,force,auto);LS.set('ls_last_fetch',String(Date.now()));}
   busyOff();await load();
 }catch(err){busyOff();status(err&&err.name==='AbortError'?'':String(err.message||err));setTimeout(label,6000);}
 b.disabled=false;b.textContent='Fetch';busy=false;}
window.addEventListener('beforeunload',e=>{if(busy){e.preventDefault();e.returnValue='';}});
async function autoCheck(){const s=lastSlot();if(!s||+LS.get('ls_last_fetch','0')>=s||!FETCHER.supported())return;
 if(await FETCHER.canAuto())doFetch(false,true);}
$('#fx').onclick=e=>doFetch(e.shiftKey,false);
setInterval(autoCheck,60000);
if(!DB.hasKey()){document.body.innerHTML='';return;}
load().then(autoCheck).catch(e=>status(String(e.message||e)));
if(!FETCHER.supported())$('#auto').style.display='none';
})();
