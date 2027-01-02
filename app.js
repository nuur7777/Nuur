var SUPABASE_URL='https://azgzqkmxghswncytlibx.supabase.co';
var sb=sb||null,authBound=authBound||false,authMode=authMode||'login',currentUser=currentUser||null,profile=profile||null,storageInfo=storageInfo||null,expFolderFilter=expFolderFilter||'all',debtFilter=debtFilter||'all',contactFilter=contactFilter||'all',msgFilter=msgFilter||'all',custSort=custSort||'sales',activeSaleMsgId=activeSaleMsgId||null,activeDebtMsgId=activeDebtMsgId||null,activeBatchMsgId=activeBatchMsgId||null,activeNuurMsgId=activeNuurMsgId||null;
var profiles=profiles||[],invites=invites||[],batches=batches||[],sales=sales||[],auditLogs=auditLogs||[],expenses=expenses||[],debts=debts||[],debtPayments=debtPayments||[],contacts=contacts||[],moneyMsgs=moneyMsgs||[],mbPhotos=mbPhotos||[],salePhotos=salePhotos||[],cart=cart||[],dCart=dCart||[];
var currency=localStorage.getItem('nuur_curr')||'$',hideProfit=localStorage.getItem('nuur_hide_p')==='1',unlockedNow=false,bioBusy=false,pickingFile=false;
var NUUR_FOLDERS=['Nuur','Reerka','Qaaran','Cashuurta','Sadaqo','Wll','Ayuuto','Kiro','Meel la dhisayo','Shaqaale'];

const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fmt=n=>currency+Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmtP=n=>hideProfit?'••••':fmt(n);
const uid=()=>crypto.randomUUID?crypto.randomUUID():'off_'+Date.now()+'_'+Math.random().toString(36).slice(2);
const qKey=()=>'nuur_offline_q_'+(currentUser?currentUser.id:'anon');
const cKey=()=>'nuur_cache_'+(currentUser?currentUser.id:'anon');
const fKey=()=>'nuur_faceid_'+(currentUser?currentUser.id:'anon');
const dKey=()=>'nuur_msg_dests_'+(currentUser?currentUser.id:'anon');
const getMsgDests=()=>{try{return JSON.parse(localStorage.getItem(dKey())||'{}')}catch{return{}}};
function setMsgDest(id,dest){if(!id)return;const d=getMsgDests();if(dest)d[id]=dest;else delete d[id];localStorage.setItem(dKey(),JSON.stringify(d));}
const bufToB64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const b64ToBuf=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const parseP=v=>!v?[]:Array.isArray(v)?v.filter(Boolean):String(v).trim().startsWith('[')?(()=>{try{return JSON.parse(v).filter(Boolean)}catch{return[]}})():[v];
const packP=u=>{const c=[...new Set(u.filter(Boolean))];return !c.length?null:c.length===1?c[0]:JSON.stringify(c);};
const normPhone=p=>{let d=String(p||'').replace(/\D/g,'');if(/^252[0-9]{9}$/.test(d))d='0'+d.slice(3);return d;};
function matchPerson(name,phone,q,extra=''){
  if(!q)return true;
  const ql=q.trim().toLowerCase(),words=ql.split(/\s+/).filter(Boolean),nl=(name||'').toLowerCase(),el=(extra||'').toLowerCase();
  const np=normPhone(phone),qp=ql.replace(/\D/g,''),qNorm=qp.length>=2?(/^252/.test(qp)?'0'+qp.slice(3):qp):'';
  const nameHit=words.every(w=>nl.includes(w)||el.includes(w));
  const phoneHit=qNorm?(np.includes(qNorm)||String(phone||'').toLowerCase().includes(ql)):false;
  return nameHit||phoneHit;
}
function viewPhoto(u){const l=document.getElementById('nuur-lightbox');if(!l)return;document.getElementById('nuur-lb-img').src=u;l.classList.remove('hidden');}
function updateEyeBtn(){const b=document.getElementById('profit-eye-btn');if(b){b.textContent=hideProfit?'🙈':'👁️';b.className=(hideProfit?'btn-amber':'btn-light')+' btn-sm';}const dc=document.getElementById('debt-cost');if(dc)dc.type=hideProfit?'password':'number';}
function toggleProfitEye(){hideProfit=!hideProfit;localStorage.setItem('nuur_hide_p',hideProfit?'1':'0');updateEyeBtn();renderAll();}
function showAlert(m,t='ok',id='global-alert'){const e=document.getElementById(id);if(!e)return;e.innerHTML=`<div class="alert ${t==='err'?'a-err':t==='warn'?'a-warn':'a-ok'}">${esc(m)}</div>`;if(id==='global-alert')setTimeout(()=>e.innerHTML='',4500);}
function getSavedKey(){if(location.hash&&location.hash.startsWith('#k=')){const k=decodeURIComponent(location.hash.slice(3)).trim().replace(/^['"]|['"]$/g,'');if(k.startsWith('sb_publishable_')||k.startsWith('eyJ')){localStorage.setItem('nuur_sb_key',k);history.replaceState(null,'',location.pathname+location.search);}}return localStorage.getItem('nuur_sb_key')||'';}
function saveSetupKey(){const k=document.getElementById('setup-key').value.trim().replace(/^['"]|['"]$/g,'');if(!k)return showAlert('Fadlan geli Publishable key.','err','setup-msg');if(k.startsWith('sb_secret_'))return showAlert('Ha gelin Secret key! Geli Publishable key.','err','setup-msg');localStorage.setItem('nuur_sb_key',k);startSupabase(k);}
function resetSetupKey(){localStorage.removeItem('nuur_sb_key');location.reload();}
function copyStaffLink(){const u=location.origin+location.pathname+'#k='+encodeURIComponent(getSavedKey());navigator.clipboard.writeText(u).then(()=>showAlert('Link-ga shaqaalaha waa la koobiyeyey!','ok')).catch(()=>prompt('Koobiyeey:',u));}

function startSupabase(key){
  sb=window.supabase.createClient(SUPABASE_URL,key);
  document.getElementById('setup-screen').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
  if(!authBound){authBound=true;sb.auth.onAuthStateChange((_e,s)=>{if(!s){currentUser=null;unlockedNow=false;document.getElementById('auth-screen').classList.remove('hidden');document.getElementById('app-shell').classList.add('hidden');document.getElementById('pending-screen').classList.add('hidden');const ls=document.getElementById('lock-screen');if(ls)ls.classList.add('hidden');return;}if(currentUser&&currentUser.id===s.user.id&&!document.getElementById('app-shell').classList.contains('hidden'))return;currentUser=s.user;setTimeout(()=>initApp(),0);});}
}
function changeCurrency(v){currency=v;localStorage.setItem('nuur_curr',v);renderAll();}
function updateNetUI(){const on=navigator.onLine,b=document.getElementById('net-badge');b.textContent=on?'Online':'Offline';b.className='badge '+(on?'b-green':'b-amber');const q=JSON.parse(localStorage.getItem(qKey())||'[]');document.getElementById('sync-cnt').textContent=q.length;document.getElementById('sync-btn').classList.toggle('hidden',!q.length);}
function setAuthMode(m){authMode=m;document.getElementById('signup-name-wrap').classList.toggle('hidden',m==='login');document.getElementById('tab-login').className=m==='login'?'btn-primary':'btn-light';document.getElementById('tab-signup').className=m==='signup'?'btn-primary':'btn-light';document.getElementById('auth-submit').textContent=m==='login'?'Soo Gal':'Is-diiwaangeli';document.getElementById('auth-msg').innerHTML='';}

async function handleAuth(){
  const email=document.getElementById('auth-email').value.trim().toLowerCase(),password=document.getElementById('auth-pass').value,fullName=document.getElementById('auth-name').value.trim();
  if(!email||!password)return showAlert('Fadlan geli Gmail iyo Password.','err','auth-msg');
  if(authMode==='login'){unlockedNow=true;const{error}=await sb.auth.signInWithPassword({email,password});if(error){unlockedNow=false;showAlert('Khalad: '+error.message,'err','auth-msg');}}
  else{if(!fullName)return showAlert('Fadlan qor magacaaga buuxa.','err','auth-msg');const{data,error}=await sb.auth.signUp({email,password,options:{data:{full_name:fullName}}});if(error)return showAlert('Khalad: '+error.message,'err','auth-msg');if(data.session)unlockedNow=true;else showAlert('Akoonka waa la abuuray! Fur Gmail-kaaga oo xaqiiji link-ga, kadibna soo gal.','ok','auth-msg');}
}
async function logout(){unlockedNow=false;if(sb)await sb.auth.signOut();location.reload();}

function showLockScreen(){
  document.getElementById('app-shell').classList.add('hidden');
  const ls=document.getElementById('lock-screen');if(!ls)return;
  document.getElementById('lock-user').textContent=`${profile.full_name} (${profile.email})`;
  document.getElementById('lock-pass').value='';document.getElementById('lock-msg').innerHTML='';
  const hasF=!!localStorage.getItem(fKey())&&!!window.PublicKeyCredential;
  document.getElementById('lock-face-btn').classList.toggle('hidden',!hasF);
  ls.classList.remove('hidden');
}
function lockApp(){if(!profile||!profile.is_active)return;unlockedNow=false;showLockScreen();}
async function unlockWithFaceID(){
  const cred=localStorage.getItem(fKey());if(!cred)return;bioBusy=true;
  try{
    await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rpId:location.hostname,allowCredentials:[{id:b64ToBuf(cred),type:'public-key',transports:['internal']}],userVerification:'required',timeout:60000}});
    unlockedNow=true;document.getElementById('lock-screen').classList.add('hidden');await openAppShell();
  }catch(e){showAlert('Face ID lama xaqiijin — geli Password-kaaga.','warn','lock-msg');}finally{bioBusy=false;}
}
async function unlockWithPassword(){
  const pw=document.getElementById('lock-pass').value;if(!pw)return showAlert('Fadlan geli Password-kaaga.','err','lock-msg');
  if(!navigator.onLine)return showAlert('Password-ku wuxuu u baahan yahay internet (ama isticmaal Face ID).','err','lock-msg');
  const btn=document.getElementById('lock-pw-btn');btn.disabled=true;
  const{error}=await sb.auth.signInWithPassword({email:profile.email,password:pw});btn.disabled=false;
  if(error)return showAlert('Password-ku ma saxna!','err','lock-msg');
  unlockedNow=true;document.getElementById('lock-screen').classList.add('hidden');await openAppShell();
}
async function registerFaceID(){
  if(!window.PublicKeyCredential)return showAlert('Browser-kan ma taageero Face ID.','err');bioBusy=true;
  try{
    const cred=await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:'NUUR',id:location.hostname},user:{id:new TextEncoder().encode(currentUser.id),name:profile.email,displayName:profile.full_name},pubKeyCredParams:[{alg:-7,type:'public-key'},{alg:-257,type:'public-key'}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'preferred'},timeout:60000}});
    localStorage.setItem(fKey(),bufToB64(cred.rawId));
    showAlert('✅ Face ID waa la xiray!','ok');renderDashboard();
  }catch(e){showAlert('Face ID lama samayn karin: '+(e.message||e),'err');}finally{bioBusy=false;}
}
function disableFaceID(){localStorage.removeItem(fKey());showAlert('Face ID waa laga saaray.','warn');renderDashboard();}

async function initApp(){
  try{
    showAlert('Fadlan sug, xogta waa la furayaa...','warn','auth-msg');
    const r=await sb.from('profiles').select('*').eq('id',currentUser.id).single();
    if(r.error||!r.data){const c=JSON.parse(localStorage.getItem(cKey())||'null');if(!c){document.getElementById('auth-screen').classList.remove('hidden');return showAlert('Khalad: '+(r.error?r.error.message:'Lama helin'),'err','auth-msg');}profile=c.profile;profiles=c.profiles||[];batches=c.batches||[];sales=c.sales||[];expenses=c.expenses||[];debts=c.debts||[];debtPayments=c.debtPayments||[];contacts=c.contacts||[];moneyMsgs=c.moneyMsgs||[];}else profile=r.data;
    document.getElementById('auth-screen').classList.add('hidden');
    if(!profile.is_active){document.getElementById('pending-screen').classList.remove('hidden');document.getElementById('pending-email').textContent=profile.email;return;}
    document.getElementById('pending-screen').classList.add('hidden');
    if(!unlockedNow){showLockScreen();return;}
    await openAppShell();
  }catch(e){document.getElementById('auth-screen').classList.remove('hidden');showAlert('Khalad: '+(e.message||e),'err','auth-msg');}
}

async function openAppShell(){
  document.getElementById('app-shell').classList.remove('hidden');
  document.getElementById('hdr-role').textContent=profile.role==='admin'?'Admin':profile.staff_slot;
  document.getElementById('hdr-user').textContent=`${profile.full_name} (${profile.email})`;
  const isA=profile.role==='admin';
  document.getElementById('nav-users').classList.toggle('hidden',!isA);
  const nn=document.getElementById('nav-nuur');if(nn)nn.classList.toggle('hidden',!isA);
  const mhw=document.getElementById('msg-hook-wrap');if(mhw)mhw.classList.toggle('hidden',!isA);
  document.getElementById('btn-add-batch').classList.toggle('hidden',!isA&&!profile.can_manage_inventory);
  document.getElementById('sale-form-card').classList.toggle('hidden',!isA&&!profile.can_sell);
  await refreshData();updateNetUI();if(navigator.onLine)await syncOfflineQueue();
}

async function refreshData(){
  if(!navigator.onLine){const c=JSON.parse(localStorage.getItem(cKey())||'null');if(c){profiles=c.profiles;batches=c.batches;sales=c.sales;expenses=c.expenses||[];debts=c.debts||[];debtPayments=c.debtPayments||[];contacts=c.contacts||[];moneyMsgs=c.moneyMsgs||[];}applyOffline();return renderAll();}
  const[pr,br,sr,dr,dp,ct,mm]=await Promise.all([sb.from('profiles').select('*').order('created_at'),sb.from('inventory_batches').select('*').order('batch_date',{ascending:true}).order('created_at',{ascending:true}),sb.from('sales').select('*').order('sale_time',{ascending:false}).limit(1000),sb.from('debts').select('*').order('created_at',{ascending:false}).limit(1000),sb.from('debt_payments').select('*').order('paid_at',{ascending:false}).limit(1000),sb.from('contacts').select('*').order('full_name'),sb.from('money_messages').select('*').order('created_at',{ascending:false}).limit(500)]);
  if(pr.data)profiles=pr.data;if(br.data)batches=br.data;if(sr.data)sales=sr.data;if(dr.data)debts=dr.data;if(dp.data)debtPayments=dp.data;if(ct.data)contacts=ct.data;if(mm.data)moneyMsgs=mm.data;
  if(profile.role==='admin'){
    const[ir,ar,st,ex]=await Promise.all([sb.from('user_invites').select('*').order('created_at',{ascending:false}),sb.from('audit_logs').select('*').order('created_at',{ascending:false}).limit(100),sb.rpc('get_storage_usage_rpc'),sb.from('expenses').select('*').order('expense_date',{ascending:false}).order('created_at',{ascending:false}).limit(1000)]);
    if(ir.data)invites=ir.data;if(ar.data)auditLogs=ar.data;if(st.data)storageInfo=st.data;if(ex.data)expenses=ex.data;
  }
  localStorage.setItem(cKey(),JSON.stringify({profile,profiles,batches,sales,expenses,debts,debtPayments,contacts,moneyMsgs}));
  applyOffline();populateFilters();renderAll();
}

function applyOffline(){
  JSON.parse(localStorage.getItem(qKey())||'[]').forEach(i=>{
    if(!sales.some(s=>s.offline_id===i.p_offline_id))sales.unshift({id:i.p_offline_id,offline_id:i.p_offline_id,owner_id:i.p_owner_id,created_by:currentUser.id,product_name:i.p_product_name,purchase_price_group:i.p_purchase_price,jml_summary:'Offline (Sugitaan)',allocations:[],quantity:i.p_qty,unit_price:i.p_unit_price,total_amount:i.p_qty*i.p_unit_price,amount_paid:i.p_amount_paid,profit:(i.p_unit_price-i.p_purchase_price)*i.p_qty,status:'completed',sale_time:i.p_sale_time,photo_url:i.p_photo_url||null,customer_name:i.p_customer_name||null,customer_phone:i.p_customer_phone||null,_pending:true});
  });
}

async function syncOfflineQueue(){
  const q=JSON.parse(localStorage.getItem(qKey())||'[]');if(!q.length||!navigator.onLine)return;
  const rem=[];for(const i of q){const{error}=await sb.rpc('record_sale_rpc',i);if(error)rem.push(i);}
  localStorage.setItem(qKey(),JSON.stringify(rem));updateNetUI();
  if(rem.length<q.length){showAlert('Iibkii Offline-ka waa la kaydiyey!','ok');await refreshData();}
}

function getGroups(list=batches){
  const m={};list.forEach(b=>{
    const k=`${b.owner_id}__${b.name.trim().toLowerCase()}__${Number(b.purchase_price).toFixed(2)}`,rq=Number(b.remaining_qty);
    if(!m[k])m[k]={key:k,owner_id:b.owner_id,name:b.name.trim(),purchase_price:Number(b.purchase_price),selling_price:Number(b.selling_price),totalQty:0,totalCost:0,photos:[],batches:[]};
    m[k].totalQty+=rq;m[k].totalCost+=rq*Number(b.purchase_price);m[k].selling_price=Number(b.selling_price);
    parseP(b.photo_url).forEach(u=>{if(!m[k].photos.includes(u))m[k].photos.push(u);});m[k].batches.push(b);
  });return Object.values(m).map(g=>{g.batches.sort((a,b)=>new Date(a.created_at||0)-new Date(b.created_at||0));return g;});
}
const calcStock=l=>l.reduce((a,b)=>({qty:a.qty+Number(b.remaining_qty||0),cost:a.cost+Number(b.remaining_qty||0)*Number(b.purchase_price||0)}),{qty:0,cost:0});
const ownerName=id=>{const p=profiles.find(x=>x.id===id);return p?`${p.full_name} (${p.role==='admin'?'Admin':p.staff_slot})`:'Milkiile';};

function populateFilters(){
  const canAll=profile.role==='admin'||profile.can_view_other_staff,opts=`<option value="all">Dhammaan</option>`+profiles.map(p=>`<option value="${p.id}">${esc(p.full_name)} (${esc(p.staff_slot)})</option>`).join('');
  ['inv-owner-filter','rep-staff'].forEach(id=>document.getElementById(id).innerHTML=opts);
  document.getElementById('inv-owner-filter').classList.toggle('hidden',!canAll);
  document.getElementById('rep-staff').classList.toggle('hidden',profile.role!=='admin');
  document.getElementById('mb-owner').innerHTML=profiles.map(p=>`<option value="${p.id}">${esc(p.full_name)} (${esc(p.staff_slot)})</option>`).join('');
  document.getElementById('mb-owner-wrap').classList.toggle('hidden',profile.role!=='admin');
  document.getElementById('sale-owner-wrap').innerHTML=profile.role==='admin'?`<div style="width:100%"><label>Alaabta laga iibinayo</label><select id="sale-owner-sel" onchange="populateSaleGroups()">${profiles.map(p=>`<option value="${p.id}" ${p.id===currentUser.id?'selected':''}>${esc(p.full_name)} (${esc(p.staff_slot)})</option>`).join('')}</select></div>`:'';
  const dow=document.getElementById('debt-owner-wrap');
  if(dow)dow.innerHTML=profile.role==='admin'?`<div style="width:100%"><label>Milkiilaha Deynta / Alaabta</label><select id="debt-owner-sel" onchange="populateDebtGroups()">${profiles.map(p=>`<option value="${p.id}" ${p.id===currentUser.id?'selected':''}>${esc(p.full_name)} (${esc(p.staff_slot)})</option>`).join('')}</select></div>`:'';
  populateSaleGroups();populateDebtGroups();populateContactLists();
}

function switchTab(t){['dash','inv','sales','debts','msgs','contacts','customers','nuur','reports','users'].forEach(x=>{const el=document.getElementById('view-'+x);if(el)el.classList.toggle('hidden',x!==t);});document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));renderAll();}
function renderAll(){if(!unlockedNow)return;renderDashboard();renderInventory();populateSaleGroups();renderPendingSaleMsgs();renderCart();renderSalesList();populateDebtGroups();renderDebtActiveMsg();renderDebtCart();renderDebts();renderMoneyMsgs();populateContactLists();renderContacts();renderCustomers();renderReports();if(profile&&profile.role==='admin'){renderNuur();renderUsers();}updateEyeBtn();}

function inPeriod(ds,p,fId,tId){
  const d=new Date(ds),n=new Date(),st=new Date(n.getFullYear(),n.getMonth(),n.getDate());
  if(p==='today')return d>=st;
  if(p==='week'){const w=new Date(st);w.setDate(w.getDate()-7);return d>=w;}
  if(p==='month')return d.getMonth()===n.getMonth()&&d.getFullYear()===n.getFullYear();
  if(p==='custom'){const f=fId?document.getElementById(fId)?.value:'',t=tId?document.getElementById(tId)?.value:'';if(f&&d<new Date(f+'T00:00:00'))return false;if(t&&d>new Date(t+'T23:59:59.999'))return false;return true;}
  return true;
}

function barHtml(label,usedBytes,limitMB,extra=''){
  const usedMB=usedBytes/1048576,pct=Math.min(100,(usedMB/limitMB)*100),remMB=Math.max(0,limitMB-usedMB),remPct=Math.max(0,100-pct),clr=pct>85?'#dc2626':pct>60?'#d97706':'#059669';
  return `<div style="margin-bottom:10px;"><div class="row between" style="font-size:13px;"><b>${label}</b><span>La isticmaalay: <b>${usedMB.toFixed(2)} MB</b> (${pct.toFixed(2)}%)</span></div><div style="background:#e2e8f0;height:10px;border-radius:99px;overflow:hidden;margin:5px 0;"><div style="width:${Math.max(1,pct)}%;background:${clr};height:100%;"></div></div><div class="row between" style="font-size:12px;color:#64748b;"><span>Kuu haray: <b style="color:#0f172a;">${remMB.toFixed(1)} MB (${remPct.toFixed(2)}%)</b></span><span>${extra}Xadka Free: ${limitMB} MB</span></div></div>`;
}
function renderStorageCard(){return(profile.role!=='admin'||!storageInfo)?'':`<div class="card"><h3 style="margin:0 0 10px;">Kaydka Kuu Banaan (100%)</h3>${barHtml('Sawirrada (Storage)',storageInfo.storage_bytes,1024,storageInfo.photo_count+' sawir | ')}${barHtml('Xisaabaadka & Alaabta (DB)',storageInfo.db_bytes,500,'')}</div>`;}

function renderDashboard(){
  const isA=profile.role==='admin',myS=isA?sales:sales.filter(s=>s.owner_id===currentUser.id||s.created_by===currentUser.id),myB=isA?batches:batches.filter(b=>b.owner_id===currentUser.id),act=myS.filter(s=>s.status==='completed');
  const myD=isA?debts:debts.filter(d=>d.owner_id===currentUser.id||d.created_by===currentUser.id),myDP=isA?debtPayments:debtPayments.filter(p=>p.owner_id===currentUser.id||p.created_by===currentUser.id);
  const sum=(a,k)=>a.reduce((t,x)=>t+Number(x[k]||0),0),stk=calcStock(myB),low=getGroups(myB).filter(g=>g.totalQty<=5),totExp=isA?sum(expenses,'amount'):0;
  const revS=sum(act,'total_amount'),revD=sum(myDP,'amount'),prfS=sum(act,'profit'),prfD=sum(myDP,'profit_portion'),debtRem=myD.reduce((a,d)=>a+(Number(d.total_sell)-Number(d.amount_paid)),0);
  const perRev=p=>sum(act.filter(s=>inPeriod(s.sale_time,p)),'total_amount')+sum(myDP.filter(x=>inPeriod(x.paid_at,p)),'amount');
  const unrecMsgs=moneyMsgs.filter(m=>!m.is_recorded&&(isA||m.owner_id===currentUser.id)).length;
  const hasF=!!localStorage.getItem(fKey());
  const bioBar=window.PublicKeyCredential?`<div class="card" style="background:#f8fafc;"><div class="row between"><div><b>🔐 Amniga Telefoonkan</b><div style="font-size:12px;color:#64748b;">${hasF?'Face ID wuu shaqaynayaa mar walba':'Daar Face ID si aad si degdeg ah ugu gasho'}</div></div>${hasF?`<button class="btn-light btn-sm" onclick="disableFaceID()">Dami Face ID</button>`:`<button class="btn-primary btn-sm" onclick="registerFaceID()">🔐 Daar Face ID</button>`}</div></div>`:'';
  const stf=isA?`<div class="card"><h3 style="margin:0 0 10px;">Iibka & Kaydka Shaqaalaha</h3><div class="grid">${profiles.map(p=>{const ps=act.filter(s=>s.owner_id===p.id||s.created_by===p.id),pdp=myDP.filter(x=>x.owner_id===p.id||x.created_by===p.id),pb=calcStock(batches.filter(b=>b.owner_id===p.id));return `<div class="kpi"><div class="lbl">${esc(p.staff_slot)}: ${esc(p.full_name)}</div><div class="val">${fmt(sum(ps,'total_amount')+sum(pdp,'amount'))}</div><div class="lbl">Faa'iido: ${fmtP(sum(ps,'profit')+sum(pdp,'profit_portion'))}</div><div class="lbl">Alaab taal: ${pb.qty} (${fmtP(pb.cost)})</div></div>`;}).join('')}</div></div>`:'';
  const expKpi=isA?`<div class="kpi"><div class="lbl">Kharashka Baxay (Nuur)</div><div class="val" style="color:#dc2626;">${fmt(totExp)}</div></div>`:'';
  document.getElementById('view-dash').innerHTML=`${bioBar}<div class="card"><h3 style="margin:0 0 10px;">${isA?'Dashboard-ka Guud (Admin)':'Dashboard-kaaga ('+esc(profile.staff_slot)+')'}</h3><div class="grid"><div class="kpi"><div class="lbl">Lacag Qabashada Guud</div><div class="val" style="color:#1d4ed8;">${fmt(revS+revD)}</div><div class="lbl">Iib: ${fmt(revS)} + Deyn: ${fmt(revD)}</div></div><div class="kpi"><div class="lbl">Wadarta Faa'iidada</div><div class="val" style="color:#059669;">${fmtP(prfS+prfD)}</div><div class="lbl">Iib: ${fmtP(prfS)} + Deyn: ${fmtP(prfD)}</div></div><div class="kpi"><div class="lbl">Deynta Kugu Maqan</div><div class="val" style="color:#d97706;">${fmt(debtRem)}</div></div>${expKpi}<div class="kpi" onclick="switchTab('msgs')" style="cursor:pointer;"><div class="lbl">Fariimo Meelna Aan La Gayn ❌</div><div class="val" style="color:${unrecMsgs?'#dc2626':'#059669'};">${unrecMsgs}</div></div><div class="kpi"><div class="lbl">Wadarta Alaabta Taal</div><div class="val">${stk.qty} xabbo</div></div><div class="kpi"><div class="lbl">Rasamaal Ahaan (Kaydka)</div><div class="val">${fmtP(stk.cost)}</div></div><div class="kpi"><div class="lbl">Maanta</div><div class="val">${fmt(perRev('today'))}</div></div><div class="kpi"><div class="lbl">Toddobaadkan</div><div class="val">${fmt(perRev('week'))}</div></div><div class="kpi"><div class="lbl">Bishan</div><div class="val">${fmt(perRev('month'))}</div></div></div></div>${stf}${renderStorageCard()}<div class="card"><h3 style="margin:0 0 8px;">Alaabta Dhammaanaysa (Kayd <= 5)</h3>${low.length?low.map(g=>`<div class="row between" style="padding:6px 0;border-bottom:1px solid #f1f5f9;"><span><b>${esc(g.name)}</b> (${g.totalQty} × ${fmtP(g.purchase_price)} = <b>${fmtP(g.totalCost)}</b>)</span><span class="badge b-red">Haray: ${g.totalQty}</span></div>`).join(''):'<div style="color:#64748b;font-size:13px;">Ma jirto alaab hadda dhammaanaysa.</div>'}</div>`;
}

const thumbsHtml=u=>!u.length?'':`<div class="row" style="margin-top:6px;">${u.map(x=>`<img class="thumb" src="${esc(x)}" onclick="viewPhoto('${esc(x)}')" style="cursor:pointer;" />`).join('')}</div>`;

function renderInventory(){
  const q=(document.getElementById('inv-search').value||'').trim().toLowerCase(),sort=document.getElementById('inv-sort').value,ow=document.getElementById('inv-owner-filter').value||'all',canM=profile.role==='admin'||profile.can_manage_inventory;
  const f=batches.filter(b=>(profile.role==='admin'||profile.can_view_other_staff||b.owner_id===currentUser.id)&&(ow==='all'||b.owner_id===ow)&&(!q||b.name.toLowerCase().includes(q)||b.jml_code.toLowerCase().includes(q)||String(b.purchase_price).includes(q)||String(b.selling_price).includes(q)||matchPerson(b.supplier_name,b.supplier_phone,q)));
  const gs=getGroups(f);
  const minT=g=>Math.min(...g.batches.map(b=>new Date(b.created_at||0).getTime())),maxT=g=>Math.max(...g.batches.map(b=>new Date(b.created_at||0).getTime()));
  if(sort==='old')gs.sort((a,b)=>minT(a)-minT(b));else if(sort==='new')gs.sort((a,b)=>maxT(b)-maxT(a));else if(sort==='az')gs.sort((a,b)=>a.name.localeCompare(b.name,'so'));else if(sort==='low')gs.sort((a,b)=>a.totalQty-b.totalQty);
  const stk=calcStock(f),el=document.getElementById('inv-list');
  const sumH=`<div class="card" style="background:#f8fafc;"><div style="font-size:13px;font-weight:800;margin-bottom:8px;">${q?'🔍 Natiijada Raadinta: '+gs.length+' nooc':'Alaabta Kuu Taal (Tiro Ahaan & Rasamaal Ahaan)'}</div><div class="grid"><div class="kpi" style="background:#fff;"><div class="lbl">Wadarta Alaabta</div><div class="val">${stk.qty} xabbo</div><div class="lbl">${gs.length} nooc</div></div><div class="kpi" style="background:#fff;"><div class="lbl">Rasamaal Ahaan</div><div class="val" style="color:#1d4ed8;">${fmtP(stk.cost)}</div></div></div></div>`;
  if(!gs.length){el.innerHTML=sumH+'<div class="card" style="color:#64748b;">Alaab lama helin.</div>';return;}
  el.innerHTML=sumH+gs.map(g=>`<div class="card"><div class="row between"><div style="flex:1;"><div style="font-weight:800;font-size:16px;">${esc(g.name)}</div><div style="font-size:13px;margin-top:2px;"><b>${g.totalQty} × ${fmtP(g.purchase_price)} = ${fmtP(g.totalCost)}</b></div><div style="font-size:12px;color:#64748b;">Qiimaha iibka (1 xabbo): ${fmt(g.selling_price)} | ${esc(ownerName(g.owner_id))}</div></div><span class="badge ${g.totalQty<=5?'b-red':'b-green'}" style="font-size:13px;">${g.totalQty} xabbo | ${fmtP(g.totalCost)}</span></div>${thumbsHtml(g.photos)}<div style="margin-top:10px;border-top:1px solid #f1f5f9;padding-top:8px;">${g.batches.map(b=>`<div class="row between" style="padding:5px 0;font-size:13px;"><div><span class="badge b-blue">${esc(b.jml_code)}</span> <span style="color:#64748b;">${esc(b.batch_date)}</span> — <b>${b.remaining_qty}</b>/${b.initial_qty} × ${fmtP(b.purchase_price)} = <b>${fmtP(b.remaining_qty*b.purchase_price)}</b>${b.supplier_name?`<div style="font-size:11px;color:#475569;">📦 Laga gatay: ${esc(b.supplier_name)}${b.supplier_phone?' ('+esc(b.supplier_phone)+')':''}</div>`:''}</div>${canM&&(profile.role==='admin'||b.owner_id===currentUser.id)?`<div class="row"><button class="btn-light btn-sm" onclick="openBatchModal('${b.id}')">Beddel</button><button class="btn-red btn-sm" onclick="deleteBatch('${b.id}')">Tirtir</button></div>`:''}</div>`).join('')}</div></div>`).join('');
}

function updateBatchNote(){const q=parseInt(document.getElementById('mb-qty').value,10)||0,b=Number(document.getElementById('mb-buy').value)||0,n=document.getElementById('mb-calc-note');if(n)n.textContent=(q>0&&b>0)?`1 xabbo = ${fmtP(b)} | Wadar ${q} xabbo = ${fmtP(b*q)}`:'';}
function onTotalOrQty(fromT){const q=parseInt(document.getElementById('mb-qty').value,10)||0,te=document.getElementById('mb-total-buy'),be=document.getElementById('mb-buy'),t=Number(te.value);if(q>0&&te&&te.value!==''&&!isNaN(t)&&t>=0)be.value=(t/q).toFixed(2);else if(!fromT&&q>0&&be.value!==''&&te)te.value=(Number(be.value)*q).toFixed(2);updateBatchNote();}
function onUnitBuy(){const q=parseInt(document.getElementById('mb-qty').value,10)||0,be=document.getElementById('mb-buy'),te=document.getElementById('mb-total-buy');if(q>0&&be.value!==''&&!isNaN(Number(be.value))&&te)te.value=(Number(be.value)*q).toFixed(2);updateBatchNote();}
function renderPrev(id,list,fn){const b=document.getElementById(id);if(b)b.innerHTML=list.map((x,i)=>`<div style="position:relative;display:inline-block;"><img class="thumb" src="${esc(x.preview||x.url)}" onclick="viewPhoto('${esc(x.preview||x.url)}')" /><button type="button" onclick="${fn}(${i})" style="position:absolute;top:-5px;right:-5px;width:20px;height:20px;padding:0;border-radius:50%;background:#dc2626;color:#fff;font-size:11px;">×</button></div>`).join('');}
function removeMbPhoto(i){mbPhotos.splice(i,1);renderPrev('mb-photo-previews',mbPhotos,'removeMbPhoto');}
function removeSalePhoto(i){salePhotos.splice(i,1);renderPrev('sale-photo-previews',salePhotos,'removeSalePhoto');}
async function pickPhotos(inp,list,cid,fn){try{for(const f of Array.from(inp.files||[])){const bl=await compressImg(f);list.push({blob:bl,preview:URL.createObjectURL(bl)});}inp.value='';renderPrev(cid,list,fn);}finally{setTimeout(()=>{pickingFile=false;},1000);}}

function openBatchModal(id=null){
  if(!id)activeBatchMsgId=null;
  document.getElementById('mb-id').value=id||'';document.getElementById('mb-photo').value='';
  const b=id?batches.find(x=>x.id===id):null;
  document.getElementById('mb-title').textContent=b?'Wax Ka Beddel Alaabta':'Ku Dar Alaab Cusub';
  document.getElementById('mb-owner').value=b?b.owner_id:currentUser.id;
  document.getElementById('mb-name').value=b?b.name:'';
  document.getElementById('mb-jml').value=b?b.jml_code:'JML-'+Math.floor(100+Math.random()*900);
  document.getElementById('mb-date').value=b?b.batch_date:new Date().toISOString().slice(0,10);
  document.getElementById('mb-buy').value=b?b.purchase_price:'';
  document.getElementById('mb-sell').value=b?b.selling_price:'';
  document.getElementById('mb-qty').value=b?b.remaining_qty:'';
  const sn=document.getElementById('mb-sup-name'),sp=document.getElementById('mb-sup-phone'),bm=document.getElementById('mb-active-msg');
  if(sn)sn.value=b?(b.supplier_name||''):'';if(sp)sp.value=b?(b.supplier_phone||''):'';
  if(bm){bm.classList.add('hidden');bm.innerHTML='';}
  mbPhotos=b?parseP(b.photo_url).map(u=>({url:u,preview:u})):[];renderPrev('mb-photo-previews',mbPhotos,'removeMbPhoto');
  const te=document.getElementById('mb-total-buy');if(te)te.value=b?(Number(b.purchase_price)*Number(b.remaining_qty)).toFixed(2):'';
  updateBatchNote();document.getElementById('modal-batch').classList.remove('hidden');
}
function closeModal(id){if(id==='modal-batch')activeBatchMsgId=null;document.getElementById(id).classList.add('hidden');}
function compressImg(f){return new Promise(r=>{const img=new Image();img.onload=()=>{let w=img.width,h=img.height,m=800;if(w>m||h>m){if(w>h){h=Math.round(h*m/w);w=m;}else{w=Math.round(w*m/h);h=m;}}const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);c.toBlob(b=>r(b),'image/jpeg',0.72);};img.src=URL.createObjectURL(f);});}

async function uploadList(list,folder){
  const u=[];for(let i=0;i<list.length;i++){if(list[i].url){u.push(list[i].url);continue;}const p=`${folder}/${Date.now()}_${i}_${Math.random().toString(36).slice(2,5)}.jpg`;const{error}=await sb.storage.from('product-photos').upload(p,list[i].blob,{contentType:'image/jpeg'});if(error)throw new Error(error.message);u.push(sb.storage.from('product-photos').getPublicUrl(p).data.publicUrl);}return packP(u);
}

async function autoSaveContact(type,name,phone,oid){
  try{
    if(!navigator.onLine||!name||!name.trim())return;
    const nm=name.trim(),ph=normPhone(phone)||(phone||'').trim()||null,own=oid||currentUser.id;
    const ex=contacts.find(c=>c.owner_id===own&&c.full_name.trim().toLowerCase()===nm.toLowerCase());
    if(!ex){await sb.from('contacts').insert({owner_id:own,contact_type:type,full_name:nm,phone:ph});}
    else{const up={};if(ex.contact_type!==type&&ex.contact_type!=='both')up.contact_type='both';if(ph&&!ex.phone)up.phone=ph;if(Object.keys(up).length)await sb.from('contacts').update(up).eq('id',ex.id);}
  }catch(_){}
}

async function markMsgDone(id,dest=''){if(!id)return;if(dest)setMsgDest(id,dest);if(!navigator.onLine)return;await sb.from('money_messages').update({is_recorded:true,recorded_by:currentUser.id,recorded_at:new Date().toISOString()}).eq('id',id);}

async function saveBatch(){
  if(!navigator.onLine)return alert('Internet ayaa loo baahan yahay.');
  const id=document.getElementById('mb-id').value,owner_id=profile.role==='admin'?document.getElementById('mb-owner').value:currentUser.id;
  const name=document.getElementById('mb-name').value.trim(),jml_code=document.getElementById('mb-jml').value.trim(),batch_date=document.getElementById('mb-date').value;
  const purchase_price=Number(document.getElementById('mb-buy').value),selling_price=Number(document.getElementById('mb-sell').value),qty=parseInt(document.getElementById('mb-qty').value,10);
  const supplier_name=(document.getElementById('mb-sup-name')?.value||'').trim()||null,supplier_phone=(document.getElementById('mb-sup-phone')?.value||'').trim()||null;
  if(!name||!jml_code||isNaN(purchase_price)||isNaN(selling_price)||isNaN(qty))return alert('Buuxi dhammaan meelaha muhiimka ah.');
  let photo_url=null;try{photo_url=await uploadList(mbPhotos,owner_id);}catch(e){return alert(e.message);}
  if(id){const{error}=await sb.from('inventory_batches').update({owner_id,name,jml_code,batch_date,purchase_price,selling_price,remaining_qty:qty,photo_url,supplier_name,supplier_phone,updated_at:new Date().toISOString()}).eq('id',id);if(error)return alert(error.message);await sb.from('audit_logs').insert({actor_id:currentUser.id,actor_email:profile.email,action:'EDIT_BATCH',entity_type:'inventory_batches',entity_id:id,details:{name,jml_code,qty}});}
  else{const{data,error}=await sb.from('inventory_batches').insert({owner_id,name,jml_code,batch_date,purchase_price,selling_price,initial_qty:qty,remaining_qty:qty,photo_url,supplier_name,supplier_phone}).select().single();if(error)return alert(error.message);await sb.from('audit_logs').insert({actor_id:currentUser.id,actor_email:profile.email,action:'ADD_BATCH',entity_type:'inventory_batches',entity_id:data.id,details:{name,jml_code,qty}});}
  if(activeBatchMsgId){const mid=activeBatchMsgId;activeBatchMsgId=null;await markMsgDone(mid,'jumlo');}
  if(supplier_name)await autoSaveContact('supplier',supplier_name,supplier_phone,owner_id);
  closeModal('modal-batch');showAlert('Alaabta waa la kaydiyey!','ok');await refreshData();
}

async function deleteBatch(id){
  if(!confirm('Ma hubtaa inaad tirtirto JML-kan?'))return;
  const b=batches.find(x=>x.id===id),{error}=await sb.from('inventory_batches').delete().eq('id',id);if(error)return alert(error.message);
  await sb.from('audit_logs').insert({actor_id:currentUser.id,actor_email:profile.email,action:'DELETE_BATCH',entity_type:'inventory_batches',entity_id:id,details:{name:b?.name,jml:b?.jml_code}});
  showAlert('JML-ka waa la tirtiray.','ok');await refreshData();
}

function renderPendingSaleMsgs(){
  const box=document.getElementById('sale-pending-msgs'),actEl=document.getElementById('sale-active-msg');
  if(!box)return;
  const pending=moneyMsgs.filter(m=>!m.is_recorded&&(profile.role==='admin'||profile.can_view_other_staff||m.owner_id===currentUser.id));
  if(!pending.length){box.classList.add('hidden');box.innerHTML='';}
  else{
    box.classList.remove('hidden');
    box.innerHTML=`<div class="row between" style="margin-bottom:6px;"><b style="color:#991b1b;font-size:14px;">💬 Lacag Meelna Aan La Gayn (${pending.length})</b><button type="button" class="btn-light btn-sm" onclick="switchTab('msgs')">Eeg Dhammaan</button></div>${pending.slice(0,15).map(m=>{const on=activeSaleMsgId===m.id,am=msgAmt(m);return `<div class="row between" style="border-top:1px solid #fecaca;padding:7px 4px;font-size:13px;background:${on?'#dcfce7':'transparent'};border-radius:8px;"><div style="flex:1;"><b>👤 ${esc(m.sender_name||'Magac ma jiro')}</b> <b style="color:#059669;">${fmt(am)}</b><div style="font-size:11px;color:#64748b;">${m.sender_phone?esc(m.sender_phone)+' • ':''}${new Date(m.created_at).toLocaleString()}</div></div><button type="button" class="${on?'btn-green':'btn-primary'} btn-sm" onclick="pickSaleMsg('${m.id}')">${on?'✅ La Doortay':'🛒 Xaree Iibka'}</button></div>`;}).join('')}`;
  }
  if(actEl){
    const am=activeSaleMsgId?moneyMsgs.find(x=>x.id===activeSaleMsgId):null;
    if(!am){activeSaleMsgId=null;actEl.classList.add('hidden');actEl.innerHTML='';}
    else{actEl.classList.remove('hidden');actEl.innerHTML=`<div class="alert a-ok row between" style="margin-bottom:8px;"><span>✅ Xaraynta Iibka: <b>${esc(am.sender_name||am.sender_phone||'Macmiil')}</b> (${fmt(msgAmt(am))})</span><button type="button" class="btn-light btn-sm" onclick="clearSaleMsg()">×</button></div>`;}
  }
}
function pickSaleMsg(id){
  const m=moneyMsgs.find(x=>x.id===id);if(!m)return;
  activeSaleMsgId=m.id;
  const cn=document.getElementById('sale-cust-name'),cp=document.getElementById('sale-cust-phone'),sp=document.getElementById('sale-paid'),amt=msgAmt(m);
  if(cn)cn.value=m.sender_name||'';if(cp)cp.value=m.sender_phone||'';if(sp&&amt>0)sp.value=amt.toFixed(2);
  renderPendingSaleMsgs();document.getElementById('sale-form-card')?.scrollIntoView({behavior:'smooth',block:'start'});
}
function clearSaleMsg(){activeSaleMsgId=null;['sale-cust-name','sale-cust-phone'].forEach(id=>{const e=document.getElementById(id);if(e)e.value='';});renderPendingSaleMsgs();}

const cartQtyOf=key=>cart.filter(c=>c.key===key).reduce((a,c)=>a+c.qty,0);
function populateSaleGroups(){
  const so=document.getElementById('sale-owner-sel'),oid=so?so.value:currentUser.id,q=(document.getElementById('sale-search')?.value||'').trim().toLowerCase();
  const gs=getGroups(batches.filter(b=>b.owner_id===oid&&b.remaining_qty>0)).filter(g=>!q||g.name.toLowerCase().includes(q)||g.batches.some(b=>b.jml_code.toLowerCase().includes(q))).sort((a,b)=>a.name.localeCompare(b.name,'so'));
  document.getElementById('sale-group-sel').innerHTML=gs.length?gs.map(g=>`<option value="${esc(g.key)}">${esc(g.name)} — Iibsi: ${fmtP(g.purchase_price)} (Kayd: ${g.totalQty})</option>`).join(''):`<option value="">${q?'🔍 Alaabtaas lama helin':'Kayd bannaan ma jiro'}</option>`;
  onSaleGroupSelect();
}
function onSaleGroupSelect(){
  const g=getGroups(batches).find(x=>x.key===document.getElementById('sale-group-sel').value),p=document.getElementById('sale-group-preview');
  if(!g){p.innerHTML='';document.getElementById('sale-calc-info').innerHTML='';return;}
  document.getElementById('sale-price').value=g.selling_price;
  const inC=cartQtyOf(g.key),avail=g.totalQty-inC;
  p.innerHTML=`<div style="width:100%">${thumbsHtml(g.photos)}<div style="font-size:12px;color:#475569;margin-top:4px;"><div><b>Kaydka Guud:</b> ${g.totalQty} xabbo ${inC?`(Dambiisha: ${inC} | Haray: ${avail})`:''}</div><div><b>JML:</b> ${esc(g.batches.filter(b=>b.remaining_qty>0).map(b=>b.jml_code+': '+b.remaining_qty).join(' | '))}</div></div></div>`;
  calcSalePreview();
}
function calcSalePreview(){
  const g=getGroups(batches).find(x=>x.key===document.getElementById('sale-group-sel').value);if(!g)return;
  const q=parseInt(document.getElementById('sale-qty').value,10)||0,pr=Number(document.getElementById('sale-price').value)||0,tot=q*pr;
  const am=activeSaleMsgId?moneyMsgs.find(x=>x.id===activeSaleMsgId):null,mAmt=am?msgAmt(am):0;
  document.getElementById('sale-paid').value=(am&&tot===0&&mAmt>0)?mAmt.toFixed(2):tot.toFixed(2);
  document.getElementById('sale-calc-info').innerHTML=`Wadar: <span style="color:#1d4ed8;">${fmt(tot)}</span> | Faa'iido: <span style="color:#059669;">${fmtP((pr-g.purchase_price)*q)}</span>`;
}
function addToCart(){
  const g=getGroups(batches).find(x=>x.key===document.getElementById('sale-group-sel').value);if(!g)return alert('Dooro alaab.');
  const q=parseInt(document.getElementById('sale-qty').value,10),up=Number(document.getElementById('sale-price').value);
  if(!q||q<=0)return alert('Tiradu waa inay ka badnaataa 0.');
  if(q+cartQtyOf(g.key)>g.totalQty)return alert(`Kaydka ${g.name} (${g.totalQty}) kuma filna! Dambiisha waxaa ku jira ${cartQtyOf(g.key)}.`);
  const ex=cart.find(c=>c.key===g.key&&c.unitPrice===up);
  if(ex)ex.qty+=q;else cart.push({key:g.key,owner_id:g.owner_id,name:g.name,purchase_price:g.purchase_price,maxQty:g.totalQty,qty:q,unitPrice:up,photo:g.photos[0]||''});
  document.getElementById('sale-qty').value='1';
  const ss=document.getElementById('sale-search');if(ss){ss.value='';populateSaleGroups();}else onSaleGroupSelect();
  renderCart();showAlert(`🛒 ${g.name} × ${q} waa lagu daray dambiisha!`,'ok');
}
function chCartQty(i,d){const c=cart[i];if(!c)return;if(c.qty+d<=0)cart.splice(i,1);else if(d>0&&cartQtyOf(c.key)+d>c.maxQty)return alert('Kaydka kuma filna!');else c.qty+=d;renderCart();onSaleGroupSelect();}
function clearCart(){cart=[];renderCart();onSaleGroupSelect();}
function renderCart(){
  const box=document.getElementById('cart-box');if(!box)return;
  if(!cart.length){box.classList.add('hidden');box.innerHTML='';return;}
  box.classList.remove('hidden');
  const tot=cart.reduce((a,c)=>a+c.qty*c.unitPrice,0),prf=cart.reduce((a,c)=>a+(c.unitPrice-c.purchase_price)*c.qty,0),cnt=cart.reduce((a,c)=>a+c.qty,0);
  box.innerHTML=`<div class="row between" style="margin-bottom:8px;"><h3 style="margin:0;color:#1d4ed8;">🛒 Dambiisha Iibka (${cart.length} nooc • ${cnt} xabbo)</h3><button type="button" class="btn-light btn-sm" onclick="clearCart()">Faaruqi</button></div>${cart.map((c,i)=>`<div class="row between" style="border-bottom:1px solid #e2e8f0;padding:7px 0;font-size:13px;"><div class="row" style="flex:1;">${c.photo?`<img src="${esc(c.photo)}" style="width:36px;height:36px;border-radius:6px;object-fit:cover;" />`:''}<div><b>${esc(c.name)}</b><div style="font-size:11px;color:#64748b;">${fmt(c.unitPrice)} × ${c.qty} = <b>${fmt(c.qty*c.unitPrice)}</b></div></div></div><div class="row" style="gap:4px;"><button type="button" class="btn-light btn-sm" onclick="chCartQty(${i},-1)">-</button><b>${c.qty}</b><button type="button" class="btn-light btn-sm" onclick="chCartQty(${i},1)">+</button><button type="button" class="btn-red btn-sm" onclick="chCartQty(${i},-99999)">×</button></div></div>`).join('')}<div style="margin:10px 0;font-size:14px;font-weight:800;">Wadarta Dambiisha: <span style="color:#1d4ed8;">${fmt(tot)}</span> | Faa'iido: <span style="color:#059669;">${fmtP(prf)}</span></div><button id="cart-checkout-btn" type="button" class="btn-green" style="width:100%;" onclick="checkoutCart()">✅ Xaqiiji Dhammaan (${cart.length} Shay — ${fmt(tot)})</button>`;
}
async function checkoutCart(){
  if(!cart.length)return;
  const btn=document.getElementById('cart-checkout-btn');btn.disabled=true;
  const cname=(document.getElementById('sale-cust-name')?.value||'').trim()||null,cphone=(document.getElementById('sale-cust-phone')?.value||'').trim()||null;
  let p_photo_url=null;if(salePhotos.length&&navigator.onLine){try{p_photo_url=await uploadList(salePhotos,'sales/'+cart[0].owner_id);}catch(e){btn.disabled=false;return alert(e.message);}}
  const nowIso=new Date().toISOString();
  if(!navigator.onLine){
    const ar=JSON.parse(localStorage.getItem(qKey())||'[]');
    cart.forEach(c=>ar.push({p_owner_id:c.owner_id,p_product_name:c.name,p_purchase_price:c.purchase_price,p_qty:c.qty,p_unit_price:c.unitPrice,p_amount_paid:c.qty*c.unitPrice,p_sale_time:nowIso,p_offline_id:uid(),p_photo_url:null,p_customer_name:cname,p_customer_phone:cphone}));
    localStorage.setItem(qKey(),JSON.stringify(ar));cart=[];salePhotos=[];renderPrev('sale-photo-previews',salePhotos,'removeSalePhoto');
    ['sale-cust-name','sale-cust-phone'].forEach(id=>{const e=document.getElementById(id);if(e)e.value='';});
    updateNetUI();applyOffline();renderAll();return showAlert('Dambiishii Offline baa lagu kaydiyey!','warn');
  }
  let done=0,oid0=cart[0].owner_id;
  while(cart.length){
    const c=cart[0];btn.textContent=`Waa la xaraynayaa (${done+1}/${done+cart.length})...`;
    const{error}=await sb.rpc('record_sale_rpc',{p_owner_id:c.owner_id,p_product_name:c.name,p_purchase_price:c.purchase_price,p_qty:c.qty,p_unit_price:c.unitPrice,p_amount_paid:c.qty*c.unitPrice,p_sale_time:nowIso,p_offline_id:uid(),p_photo_url,p_customer_name:cname,p_customer_phone:cphone});
    if(error){btn.disabled=false;renderCart();await refreshData();return alert(`Khalad (${c.name}): `+error.message);}
    cart.shift();done++;
  }
  if(activeSaleMsgId){const mid=activeSaleMsgId;activeSaleMsgId=null;await markMsgDone(mid,'iib');}
  if(cname)await autoSaveContact('customer',cname,cphone,oid0);
  salePhotos=[];renderPrev('sale-photo-previews',salePhotos,'removeSalePhoto');
  ['sale-cust-name','sale-cust-phone'].forEach(id=>{const e=document.getElementById(id);if(e)e.value='';});
  showAlert(`✅ ${done} shay si guul leh baa loo wada xareeyey!`,'ok');await refreshData();
}
async function submitSale(){
  const g=getGroups(batches).find(x=>x.key===document.getElementById('sale-group-sel').value);if(!g)return alert('Dooro alaab.');
  const q=parseInt(document.getElementById('sale-qty').value,10),up=Number(document.getElementById('sale-price').value),pd=Number(document.getElementById('sale-paid').value);
  const cname=(document.getElementById('sale-cust-name')?.value||'').trim()||null,cphone=(document.getElementById('sale-cust-phone')?.value||'').trim()||null;
  if(!q||q<=0)return alert('Tiradu waa inay ka badnaataa 0.');if(q>g.totalQty)return alert(`Kaydka (${g.totalQty}) kuma filna ${q}!`);
  let p_photo_url=null;if(salePhotos.length&&navigator.onLine){try{p_photo_url=await uploadList(salePhotos,'sales/'+g.owner_id);}catch(e){return alert(e.message);}}
  const pay={p_owner_id:g.owner_id,p_product_name:g.name,p_purchase_price:g.purchase_price,p_qty:q,p_unit_price:up,p_amount_paid:pd,p_sale_time:new Date().toISOString(),p_offline_id:uid(),p_photo_url,p_customer_name:cname,p_customer_phone:cphone};
  if(!navigator.onLine){const ar=JSON.parse(localStorage.getItem(qKey())||'[]');ar.push(pay);localStorage.setItem(qKey(),JSON.stringify(ar));updateNetUI();applyOffline();renderAll();return showAlert('Offline baa lagu kaydiyey!','warn');}
  const{error}=await sb.rpc('record_sale_rpc',pay);if(error)return alert('Khalad: '+error.message);
  if(activeSaleMsgId){const mid=activeSaleMsgId;activeSaleMsgId=null;await markMsgDone(mid,'iib');}
  if(cname)await autoSaveContact('customer',cname,cphone,g.owner_id);
  salePhotos=[];renderPrev('sale-photo-previews',salePhotos,'removeSalePhoto');
  ['sale-search','sale-cust-name','sale-cust-phone'].forEach(id=>{const e=document.getElementById(id);if(e)e.value='';});
  showAlert('Iibka waa la diiwaangeliyey!','ok');await refreshData();
}

function renderSalesList(){
  const q=(document.getElementById('sales-search').value||'').trim().toLowerCase();
  const list=sales.filter(s=>(profile.role==='admin'||profile.can_view_other_staff||s.owner_id===currentUser.id||s.created_by===currentUser.id)&&(!q||s.product_name.toLowerCase().includes(q)||s.jml_summary.toLowerCase().includes(q)||matchPerson(s.customer_name,s.customer_phone,q)));
  const el=document.getElementById('sales-list');if(!list.length){el.innerHTML='<div style="color:#64748b;font-size:13px;">Weli iib lama samayn.</div>';return;}
  el.innerHTML=list.slice(0,80).map(s=>{const canE=s.status==='completed'&&!s._pending&&(profile.role==='admin'||((s.owner_id===currentUser.id||s.created_by===currentUser.id)&&profile.can_edit_own_sales));return `<div style="border-bottom:1px solid #f1f5f9;padding:10px 0;"><div class="row between"><div><b>${esc(s.product_name)}</b> × ${s.quantity} <span class="badge ${s.status==='completed'?'b-green':'b-red'}">${s.status==='completed'?'La iibiyey':'La celiyey'}</span>${s._pending?' <span class="badge b-amber">Offline</span>':''}</div><b>${fmt(s.total_amount)}</b></div>${s.customer_name?`<div style="font-size:12px;color:#1d4ed8;margin-top:2px;">👤 Macmiil: <b>${esc(s.customer_name)}</b>${s.customer_phone?' ('+esc(s.customer_phone)+')':''}</div>`:''}<div style="font-size:12px;color:#64748b;margin-top:3px;">JML: ${esc(s.jml_summary)} | Faa'iido: ${fmtP(s.profit)} | ${new Date(s.sale_time).toLocaleString()} | ${esc(ownerName(s.created_by))}</div>${thumbsHtml(parseP(s.photo_url))}${canE?`<div class="row" style="margin-top:6px;"><button class="btn-amber btn-sm" onclick="openEditSale('${s.id}')">Beddel</button><button class="btn-red btn-sm" onclick="returnSale('${s.id}')">Undo / Celi</button></div>`:''}</div>`;}).join('');
}
function openEditSale(id){const s=sales.find(x=>x.id===id);document.getElementById('es-id').value=id;document.getElementById('es-info').textContent=`${s.product_name} (${s.jml_summary})`;document.getElementById('es-qty').value=s.quantity;document.getElementById('es-price').value=s.unit_price;document.getElementById('es-paid').value=s.amount_paid;document.getElementById('modal-edit-sale').classList.remove('hidden');}
async function saveEditSale(){const{error}=await sb.rpc('edit_sale_rpc',{p_sale_id:document.getElementById('es-id').value,p_new_qty:parseInt(document.getElementById('es-qty').value,10),p_new_unit_price:Number(document.getElementById('es-price').value),p_new_amount_paid:Number(document.getElementById('es-paid').value)});if(error)return alert(error.message);closeModal('modal-edit-sale');showAlert('Iibka waa la saxay!','ok');await refreshData();}
async function returnSale(p_sale_id){if(!confirm('Ma hubtaa inaad celiso iibkan?'))return;const{error}=await sb.rpc('return_sale_rpc',{p_sale_id});if(error)return alert(error.message);showAlert('Iibka waa la celiyey!','ok');await refreshData();}

function renderDebtActiveMsg(){
  const el=document.getElementById('debt-active-msg');if(!el)return;
  const am=activeDebtMsgId?moneyMsgs.find(x=>x.id===activeDebtMsgId):null;
  if(!am){activeDebtMsgId=null;el.classList.add('hidden');el.innerHTML='';}
  else{el.classList.remove('hidden');el.innerHTML=`<div class="alert a-ok row between" style="margin-bottom:8px;"><span>✅ Fariin Deyn: <b>${esc(am.sender_name||am.sender_phone||'Macmiil')}</b> (${fmt(msgAmt(am))})</span><button type="button" class="btn-light btn-sm" onclick="activeDebtMsgId=null;renderDebtActiveMsg();">×</button></div>`;}
}

const dCartQtyOf=key=>dCart.filter(c=>c.key===key).reduce((a,c)=>a+c.qty,0);
function populateDebtGroups(){
  const sel=document.getElementById('debt-group-sel');if(!sel)return;
  const oid=document.getElementById('debt-owner-sel')?.value||currentUser.id,q=(document.getElementById('debt-prod-search')?.value||'').trim().toLowerCase();
  const gs=getGroups(batches.filter(b=>b.owner_id===oid&&b.remaining_qty>0)).filter(g=>!q||g.name.toLowerCase().includes(q)||g.batches.some(b=>b.jml_code.toLowerCase().includes(q))).sort((a,b)=>a.name.localeCompare(b.name,'so'));
  sel.innerHTML=gs.map(g=>`<option value="${esc(g.key)}">${esc(g.name)} — Rasamaal: ${fmtP(g.purchase_price)} (Kayd: ${g.totalQty})</option>`).join('')+`<option value="manual">-- Gacanta ku qor (Kayd ka baxsan) --</option>`;
  if(!gs.length&&q)sel.innerHTML=`<option value="manual">🔍 Kaydka lagama helin (Gacanta ku qor)</option>`;
  onDebtGroupSelect();
}
function onDebtGroupSelect(){
  const sel=document.getElementById('debt-group-sel');if(!sel)return;
  const g=getGroups(batches).find(x=>x.key===sel.value),prev=document.getElementById('debt-group-prev'),costEl=document.getElementById('debt-cost'),prodEl=document.getElementById('debt-prod');
  if(g){prodEl.value=g.name;prodEl.readOnly=true;costEl.value=g.purchase_price;costEl.readOnly=true;document.getElementById('debt-sell').value=g.selling_price;const inC=dCartQtyOf(g.key),avail=g.totalQty-inC;if(prev)prev.innerHTML=`${thumbsHtml(g.photos)}<div style="font-size:12px;color:#059669;font-weight:700;margin-top:4px;">✅ Kaydka buu toos uga go'ayaa: ${g.totalQty} xabbo ${inC?`(Dambiisha: ${inC} | Haray: ${avail})`:''} (${esc(g.batches.filter(b=>b.remaining_qty>0).map(b=>b.jml_code+': '+b.remaining_qty).join(' | '))})</div>`;}
  else{prodEl.readOnly=false;costEl.readOnly=false;if(prev)prev.innerHTML='';}
  calcDebtPreview();
}
function calcDebtPreview(){
  const el=document.getElementById('debt-calc-info');if(!el)return;
  const q=parseInt(document.getElementById('debt-qty').value,10)||0,cu=Number(document.getElementById('debt-cost').value)||0,su=Number(document.getElementById('debt-sell').value)||0,pd=Number(document.getElementById('debt-paid').value)||0;
  el.innerHTML=`Rasamaal: <b>${fmtP(q*cu)}</b> | Laga siiyey: <b style="color:#1d4ed8;">${fmt(q*su)}</b> | Faa'iido: <b style="color:#059669;">${fmtP(q*su-q*cu)}</b> | Hartay: <b style="color:#dc2626;">${fmt(q*su-pd)}</b>`;
}
function addToDebtCart(){
  const pname=(document.getElementById('debt-prod').value||'').trim(),qty=parseInt(document.getElementById('debt-qty').value,10),cu=Number(document.getElementById('debt-cost').value),su=Number(document.getElementById('debt-sell').value);
  if(!pname||!qty||qty<=0||isNaN(cu)||isNaN(su))return alert('Dooro alaabta, tirada, rasamaalka, iyo inta laga siiyey.');
  const g=getGroups(batches).find(x=>x.key===document.getElementById('debt-group-sel').value);
  if(g&&qty+dCartQtyOf(g.key)>g.totalQty)return alert(`Kaydka ${g.name} (${g.totalQty}) kuma filna! Dambiisha waxaa ku jira ${dCartQtyOf(g.key)}.`);
  const key=g?g.key:`man_${pname.toLowerCase()}_${cu}`,oid=g?g.owner_id:(document.getElementById('debt-owner-sel')?.value||currentUser.id),ex=dCart.find(c=>c.key===key&&c.sellUnit===su);
  if(ex)ex.qty+=qty;else dCart.push({key,owner_id:oid,name:g?g.name:pname,deduct:!!g,groupPrice:g?g.purchase_price:null,maxQty:g?g.totalQty:999999,qty,costUnit:cu,sellUnit:su,photo:g?.photos?.[0]||''});
  document.getElementById('debt-qty').value='1';const dps=document.getElementById('debt-prod-search');if(dps){dps.value='';populateDebtGroups();}else onDebtGroupSelect();
  renderDebtCart();showAlert(`📒 ${g?g.name:pname} × ${qty} waxaa lagu daray dambiisha deynta!`,'ok');
}
function chDCartQty(i,d){const c=dCart[i];if(!c)return;if(c.qty+d<=0)dCart.splice(i,1);else if(d>0&&c.deduct&&dCartQtyOf(c.key)+d>c.maxQty)return alert('Kaydka kuma filna!');else c.qty+=d;renderDebtCart();onDebtGroupSelect();}
function clearDCart(){dCart=[];renderDebtCart();onDebtGroupSelect();}
function renderDebtCart(){
  const box=document.getElementById('dcart-box');if(!box)return;
  if(!dCart.length){box.classList.add('hidden');box.innerHTML='';return;}
  box.classList.remove('hidden');
  const totC=dCart.reduce((a,c)=>a+c.qty*c.costUnit,0),totS=dCart.reduce((a,c)=>a+c.qty*c.sellUnit,0),totP=totS-totC,cnt=dCart.reduce((a,c)=>a+c.qty,0);
  box.innerHTML=`<div class="row between" style="margin-bottom:8px;"><h3 style="margin:0;color:#b45309;">🛒 Dambiisha Deynta (${dCart.length} nooc • ${cnt} xabbo)</h3><button type="button" class="btn-light btn-sm" onclick="clearDCart()">Faaruqi</button></div>${dCart.map((c,i)=>`<div class="row between" style="border-bottom:1px solid #fde68a;padding:7px 0;font-size:13px;"><div class="row" style="flex:1;">${c.photo?`<img src="${esc(c.photo)}" style="width:36px;height:36px;border-radius:6px;object-fit:cover;" />`:''}<div><b>${esc(c.name)}</b><div style="font-size:11px;color:#64748b;">${fmt(c.sellUnit)} × ${c.qty} = <b>${fmt(c.qty*c.sellUnit)}</b> (Rasamaal: ${fmtP(c.qty*c.costUnit)})</div></div></div><div class="row" style="gap:4px;"><button type="button" class="btn-light btn-sm" onclick="chDCartQty(${i},-1)">-</button><b>${c.qty}</b><button type="button" class="btn-light btn-sm" onclick="chDCartQty(${i},1)">+</button><button type="button" class="btn-red btn-sm" onclick="chDCartQty(${i},-99999)">×</button></div></div>`).join('')}<div style="margin:8px 0;font-size:13px;font-weight:800;">Rasamaal: ${fmtP(totC)} | Laga siiyey: <span style="color:#1d4ed8;">${fmt(totS)}</span> | Faa'iido: <span style="color:#059669;">${fmtP(totP)}</span></div><label>Inta uu Hadda Wadarta Ka Bixiyey ($)</label><input id="dcart-paid" type="number" step="0.01" value="0" style="margin-bottom:10px;" /><button id="dcart-checkout-btn" type="button" class="btn-green" style="width:100%;" onclick="checkoutDebtCart()">✅ Xaqiiji Deynta Oo Dhan (${dCart.length} Shay — ${fmt(totS)})</button>`;
}
async function checkoutDebtCart(){
  if(!navigator.onLine)return alert('Internet ayaa loo baahan yahay.');if(!dCart.length)return;
  const cname=(document.getElementById('debt-cust').value||'').trim(),cphone=(document.getElementById('debt-phone').value||'').trim(),note=(document.getElementById('debt-note').value||'').trim(),dt=document.getElementById('debt-date').value;
  if(!cname)return alert('Fadlan kor ku qor Magaca Qofka deynta qaadanaya!');
  const totS=dCart.reduce((a,c)=>a+c.qty*c.sellUnit,0);let remPay=Number(document.getElementById('dcart-paid').value)||0;
  if(remPay<0||remPay>totS)return alert('Lacagta la bixiyey kama badnaan karto wadarta deynta ('+fmt(totS)+').');
  const btn=document.getElementById('dcart-checkout-btn');btn.disabled=true;let done=0,oid0=dCart[0].owner_id;
  while(dCart.length){
    const c=dCart[0],itemS=+(c.qty*c.sellUnit).toFixed(2),payThis=Math.min(remPay,itemS);btn.textContent=`Waa la xaraynayaa (${done+1}/${done+dCart.length})...`;
    const{error}=await sb.rpc('record_debt_rpc',{p_owner_id:c.owner_id,p_customer_name:cname,p_customer_phone:cphone,p_product_name:c.name,p_qty:c.qty,p_cost_unit:c.costUnit,p_sell_unit:c.sellUnit,p_amount_paid:payThis,p_deduct_stock:c.deduct,p_purchase_price_group:c.groupPrice,p_note:note,p_debt_date:dt});
    if(error){btn.disabled=false;renderDebtCart();await refreshData();return alert(`Khalad (${c.name}): `+error.message);}
    remPay=+(remPay-payThis).toFixed(2);dCart.shift();done++;
  }
  if(activeDebtMsgId){const mid=activeDebtMsgId;activeDebtMsgId=null;await markMsgDone(mid,'deyn');}
  await autoSaveContact('customer',cname,cphone,oid0);
  ['debt-cust','debt-phone','debt-note','debt-prod-search'].forEach(id=>{const e=document.getElementById(id);if(e)e.value='';});
  document.getElementById('debt-qty').value='1';document.getElementById('debt-paid').value='0';
  showAlert(`✅ ${done} shay oo deyn ah waa loo wada qoray ${cname}!`,'ok');await refreshData();
}
async function submitDebt(){
  if(!navigator.onLine)return alert('Internet ayaa loo baahan yahay.');
  const cname=(document.getElementById('debt-cust').value||'').trim(),cphone=(document.getElementById('debt-phone').value||'').trim(),pname=(document.getElementById('debt-prod').value||'').trim();
  const qty=parseInt(document.getElementById('debt-qty').value,10),cu=Number(document.getElementById('debt-cost').value),su=Number(document.getElementById('debt-sell').value),pd=Number(document.getElementById('debt-paid').value)||0;
  if(!cname||!pname||!qty||qty<=0||isNaN(cu)||isNaN(su))return alert('Geli magaca qofka, alaabta, tirada, rasamaalka, iyo inta laga siiyey.');
  const g=getGroups(batches).find(x=>x.key===document.getElementById('debt-group-sel').value);
  if(g&&qty>g.totalQty)return alert(`Kaydka kuu yaal (${g.totalQty}) kuma filna ${qty}!`);
  const oid=g?g.owner_id:(document.getElementById('debt-owner-sel')?.value||currentUser.id);
  const{error}=await sb.rpc('record_debt_rpc',{p_owner_id:oid,p_customer_name:cname,p_customer_phone:cphone,p_product_name:g?g.name:pname,p_qty:qty,p_cost_unit:cu,p_sell_unit:su,p_amount_paid:pd,p_deduct_stock:!!g,p_purchase_price_group:g?g.purchase_price:null,p_note:(document.getElementById('debt-note').value||'').trim(),p_debt_date:document.getElementById('debt-date').value});
  if(error)return alert('Khalad: '+error.message);
  if(activeDebtMsgId){const mid=activeDebtMsgId;activeDebtMsgId=null;await markMsgDone(mid,'deyn');}
  await autoSaveContact('customer',cname,cphone,oid);
  ['debt-cust','debt-phone','debt-prod','debt-cost','debt-sell','debt-note','debt-prod-search'].forEach(id=>{const e=document.getElementById(id);if(e)e.value='';});
  document.getElementById('debt-qty').value='1';document.getElementById('debt-paid').value='0';
  showAlert('Deynta waa la kaydiyey, kaydkaana laga jaray!','ok');await refreshData();
}
function setDebtFilter(f){debtFilter=f;['all','unpaid','paid'].forEach(x=>{const b=document.getElementById('df-'+x);if(b)b.className=(x===f?'btn-primary':'btn-light')+' btn-sm';});renderDebts();}
async function payCustDebt(cname,rem){const m=activeDebtMsgId?moneyMsgs.find(x=>x.id===activeDebtMsgId):null,def=m?msgAmt(m):rem;const v=prompt(`${cname}: Imisa lacag ah buu bixiyey? (Baaqiga haray: ${fmt(rem)})`,Number(def||rem).toFixed(2));if(v===null)return;const amt=Number(v);if(!amt||amt<=0)return alert('Geli lacag sax ah.');const{error}=await sb.rpc('pay_customer_debt_rpc',{p_customer_name:cname,p_pay_amount:amt});if(error)return alert('Khalad: '+error.message);if(activeDebtMsgId){const mid=activeDebtMsgId;activeDebtMsgId=null;await markMsgDone(mid,'deyn');}showAlert(`✅ ${fmt(amt)} waa laga jaray ${cname}, waxaana lagu daray Lacag Qabashada!`,'ok');await refreshData();}
async function payCustDebtFull(cname,rem){if(!confirm(`Ma hubtaa in ${cname} uu wada bixiyey ${fmt(rem)}?`))return;const{error}=await sb.rpc('pay_customer_debt_rpc',{p_customer_name:cname,p_pay_amount:rem});if(error)return alert('Khalad: '+error.message);if(activeDebtMsgId){const mid=activeDebtMsgId;activeDebtMsgId=null;await markMsgDone(mid,'deyn');}showAlert(`✅ ${cname} wuu wada bixiyey deyntii!`,'ok');await refreshData();}
async function editDebtPrompt(id){const d=debts.find(x=>x.id===id);if(!d)return;const cn=prompt('Magaca qofka:',d.customer_name);if(cn===null)return;const su=prompt('Qiimaha 1 xabbo laga siiyey:',d.sell_unit);if(su===null)return;const pd=prompt('Wadarta lacagta uu bixiyey:',d.amount_paid);if(pd===null)return;const{error}=await sb.rpc('edit_debt_rpc',{p_debt_id:id,p_customer_name:cn,p_customer_phone:d.customer_phone||'',p_sell_unit:Number(su),p_amount_paid:Number(pd),p_note:d.note||''});if(error)return alert(error.message);showAlert('Deynta waa la saxay!','ok');await refreshData();}
async function deleteDebt(id){if(!confirm('Ma hubtaa inaad tirtirto shaygan? (Kaydka dib baa loogu celinayaa)'))return;const{error}=await sb.rpc('delete_debt_rpc',{p_debt_id:id});if(error)return alert(error.message);showAlert('Shayga waa la tirtiray.','ok');await refreshData();}
function renderDebts(){
  const sumEl=document.getElementById('debt-summary'),listEl=document.getElementById('debt-list');if(!sumEl||!listEl)return;
  const q=(document.getElementById('debt-search')?.value||'').trim().toLowerCase(),fc=document.getElementById('debt-form-card');if(fc)fc.classList.toggle('hidden',q.length>0);
  const mine=debts.filter(d=>profile.role==='admin'||profile.can_view_other_staff||d.owner_id===currentUser.id||d.created_by===currentUser.id);
  const totCost=mine.reduce((a,d)=>a+Number(d.total_cost),0),totSell=mine.reduce((a,d)=>a+Number(d.total_sell),0),totPrf=mine.reduce((a,d)=>a+Number(d.profit),0),totPaid=mine.reduce((a,d)=>a+Number(d.amount_paid),0),totRem=totSell-totPaid;
  sumEl.innerHTML=q?'':`<div class="card" style="background:#f8fafc;"><div class="grid"><div class="kpi" style="background:#fff;"><div class="lbl">Wadarta Laga Siiyey</div><div class="val" style="color:#1d4ed8;">${fmt(totSell)}</div></div><div class="kpi" style="background:#fff;"><div class="lbl">Rasamaalka</div><div class="val">${fmtP(totCost)}</div></div><div class="kpi" style="background:#fff;"><div class="lbl">Faa'iidada</div><div class="val" style="color:#059669;">${fmtP(totPrf)}</div></div><div class="kpi" style="background:#fff;"><div class="lbl">La Soo Celiyey</div><div class="val">${fmt(totPaid)}</div></div><div class="kpi" style="background:#fff;"><div class="lbl">Baaqiga Haray</div><div class="val" style="color:#dc2626;">${fmt(totRem)}</div></div></div></div>`;
  const grp={};
  mine.forEach(d=>{const k=d.customer_name.trim().toLowerCase();if(!grp[k])grp[k]={name:d.customer_name.trim(),phone:d.customer_phone||'',cost:0,sell:0,prf:0,paid:0,items:[],ids:new Set()};grp[k].cost+=Number(d.total_cost);grp[k].sell+=Number(d.total_sell);grp[k].prf+=Number(d.profit);grp[k].paid+=Number(d.amount_paid);if(!grp[k].phone&&d.customer_phone)grp[k].phone=d.customer_phone;grp[k].items.push(d);grp[k].ids.add(d.id);});
  const custs=Object.values(grp).filter(c=>{const rem=c.sell-c.paid;return(debtFilter==='all'||(debtFilter==='unpaid'&&rem>0.009)||(debtFilter==='paid'&&rem<=0.009))&&(!q||matchPerson(c.name,c.phone,q)||c.items.some(d=>d.product_name.toLowerCase().includes(q)));});
  if(!custs.length){listEl.innerHTML='<div class="card" style="color:#64748b;">Qof deyn leh lama helin.</div>';return;}
  listEl.innerHTML=custs.map(c=>{
    const rem=c.sell-c.paid,pmap={};debtPayments.filter(p=>c.ids.has(p.debt_id)).forEach(p=>{const tk=p.paid_at.slice(0,16);if(!pmap[tk])pmap[tk]={dt:p.paid_at,amt:0};pmap[tk].amt+=Number(p.amount);});
    const pHist=Object.values(pmap).map(x=>`${new Date(x.dt).toLocaleDateString()} (${fmt(x.amt)})`).join(', ');
    return `<div class="card"><div class="row between"><div><b style="font-size:16px;">👤 ${esc(c.name)}</b> ${c.phone?`<span style="font-size:12px;color:#64748b;">(${esc(c.phone)})</span>`:''}</div><span class="badge ${rem>0.009?'b-red':'b-green'}" style="font-size:12px;">${rem>0.009?'Baaqi: '+fmt(rem):'✅ Wada Bixiyey'}</span></div><div style="background:#f8fafc;border-radius:10px;padding:8px 10px;margin:7px 0;font-size:13px;"><div class="row between"><span>Laga siiyey: <b>${fmt(c.sell)}</b></span><span>Bixiyey: <b style="color:#059669;">-${fmt(c.paid)}</b></span><span>Baaqi haray: <b style="color:${rem>0.009?'#dc2626':'#059669'};">${rem>0.009?fmt(rem):'✅ $0.00'}</b></span></div><div style="font-size:11px;color:#64748b;margin-top:3px;">Rasamaal: ${fmtP(c.cost)} | Faa'iido: ${fmtP(c.prf)}${pHist?` | 💵 Bixiyey: ${esc(pHist)}`:''}</div></div>${rem>0.009?`<div class="row" style="margin-bottom:8px;"><button class="btn-green btn-sm" data-cust="${esc(c.name)}" data-rem="${rem}" onclick="payCustDebt(this.dataset.cust,Number(this.dataset.rem))">💵 Bixi Lacag (${fmt(rem)})</button><button class="btn-primary btn-sm" data-cust="${esc(c.name)}" data-rem="${rem}" onclick="payCustDebtFull(this.dataset.cust,Number(this.dataset.rem))">✅ Wada Bixi Dhammaan</button></div>`:''}<div style="border-top:1px solid #f1f5f9;padding-top:6px;">${c.items.map((d,idx)=>`<div style="padding:6px 0;border-bottom:1px solid #f8fafc;font-size:13px;"><div class="row between"><span><b>${idx+1}. ${esc(d.product_name)}</b> × ${d.quantity} <span style="color:#64748b;font-size:11px;">(${esc(d.debt_date)}${d.jml_summary?' • '+esc(d.jml_summary):''})</span></span><b>${fmt(d.total_sell)}</b></div><div class="row between" style="font-size:11px;color:#64748b;margin-top:2px;"><span>Rasamaal: ${fmtP(d.total_cost)} | Faa'iido: ${fmtP(d.profit)}${d.note?' • '+esc(d.note):''}</span><div class="row" style="gap:4px;"><button class="btn-light btn-sm" onclick="editDebtPrompt('${d.id}')">Beddel</button><button class="btn-red btn-sm" onclick="deleteDebt('${d.id}')">Tirtir</button></div></div></div>`).join('')}</div></div>`;
  }).join('');
}

function getAllDirectory(){
  const map={};
  const add=(name,phone,type,id,note,owner_id,saved)=>{
    if(!name||!name.trim())return;const k=name.trim().toLowerCase(),ph=normPhone(phone)||phone||'';
    if(!map[k])map[k]={id:id||null,owner_id:owner_id||currentUser.id,name:name.trim(),phone:ph,type:type==='msg'?'customer':type,note:note||'',saved:!!saved};
    else{if(id)map[k].id=id;if(saved)map[k].saved=true;if(!map[k].phone&&ph)map[k].phone=ph;if(note&&!map[k].note)map[k].note=note;if(type!=='msg'&&map[k].type!==type)map[k].type='both';}
  };
  contacts.filter(c=>profile.role==='admin'||profile.can_view_other_staff||c.owner_id===currentUser.id).forEach(c=>add(c.full_name,c.phone,c.contact_type,c.id,c.note,c.owner_id,true));
  batches.filter(b=>profile.role==='admin'||profile.can_view_other_staff||b.owner_id===currentUser.id).forEach(b=>add(b.supplier_name,b.supplier_phone,'supplier',null,'',b.owner_id,false));
  sales.filter(s=>profile.role==='admin'||profile.can_view_other_staff||s.owner_id===currentUser.id||s.created_by===currentUser.id).forEach(s=>add(s.customer_name,s.customer_phone,'customer',null,'',s.owner_id,false));
  debts.filter(d=>profile.role==='admin'||profile.can_view_other_staff||d.owner_id===currentUser.id||d.created_by===currentUser.id).forEach(d=>add(d.customer_name,d.customer_phone,'customer',null,'',d.owner_id,false));
  moneyMsgs.filter(m=>profile.role==='admin'||profile.can_view_other_staff||m.owner_id===currentUser.id).forEach(m=>{
    const ph=normPhone(m.sender_phone);if(m.sender_name)add(m.sender_name,ph,'msg',null,'',m.owner_id,false);
    else if(ph&&!Object.values(map).some(x=>normPhone(x.phone)===ph))add(ph,ph,'msg',null,'',m.owner_id,false);
  });
  return Object.values(map).sort((a,b)=>a.name.localeCompare(b.name,'so'));
}
function lookupNameByPhone(ph){
  if(!ph)return '';const p7=normPhone(ph).slice(-7);if(p7.length<6)return '';
  const hit=getAllDirectory().find(x=>normPhone(x.phone).endsWith(p7));
  return hit?hit.name:'';
}
function populateContactLists(){
  const dir=getAllDirectory();
  const sl=document.getElementById('sup-list'),cl=document.getElementById('cust-list'),dl=document.getElementById('debt-cust-list');
  if(sl)sl.innerHTML=dir.filter(x=>x.type!=='customer').map(x=>`<option value="${esc(x.name)}">`).join('');
  const custOpts=dir.filter(x=>x.type!=='supplier').map(x=>`<option value="${esc(x.name)}">`).join('');
  if(cl)cl.innerHTML=custOpts;if(dl)dl.innerHTML=custOpts;
}
function renderPeoplePicker(boxId,nameId,phoneId,q){
  const box=document.getElementById(boxId);if(!box)return;
  const qt=(q||'').trim();if(!qt){box.classList.add('hidden');box.innerHTML='';return;}
  const hits=getAllDirectory().filter(x=>matchPerson(x.name,x.phone,qt,x.note)).slice(0,15);
  if(!hits.length){box.classList.add('hidden');box.innerHTML='';return;}
  box.classList.remove('hidden');
  box.innerHTML=`<div class="row between" style="padding:5px 8px;background:#eff6ff;border-bottom:1px solid #bfdbfe;font-size:11px;font-weight:700;color:#1e40af;"><span>🔍 Kuwa u eg (${hits.length}) — Dooro midka saxda ah</span><button type="button" class="btn-light btn-sm" style="padding:2px 7px;" onclick="document.getElementById('${boxId}').classList.add('hidden')">×</button></div>`+hits.map(x=>{
    const lbl=x.type==='supplier'?'Ganacsade':x.type==='both'?'Labadaba':'Macmiil';
    return `<div data-n="${esc(x.name)}" data-p="${esc(x.phone)}" onclick="pickDirectoryPerson('${nameId}','${phoneId}','${boxId}',this.dataset.n,this.dataset.p)" style="padding:8px 10px;border-bottom:1px solid #f1f5f9;cursor:pointer;font-size:13px;display:flex;justify-content:space-between;align-items:center;gap:8px;"><span><b>${esc(x.name)}</b> <span class="badge b-blue" style="font-size:10px;">${lbl}</span></span><span style="color:#059669;font-weight:700;font-size:12px;">${esc(x.phone||'Lambar ma leh')}</span></div>`;
  }).join('');
}
function pickDirectoryPerson(nameId,phoneId,boxId,n,p){
  const ne=document.getElementById(nameId),pe=document.getElementById(phoneId),bx=document.getElementById(boxId);
  if(ne)ne.value=n||'';if(pe&&p)pe.value=p;if(bx)bx.classList.add('hidden');
}
function autoFillPhone(nameId,phoneId,preferType){
  const nm=(document.getElementById(nameId)?.value||'').trim().toLowerCase(),phEl=document.getElementById(phoneId);
  if(!nm||!phEl)return;
  const hit=getAllDirectory().find(x=>x.name.toLowerCase()===nm&&(x.type===preferType||x.type==='both'||!preferType));
  if(hit&&hit.phone&&!phEl.value)phEl.value=hit.phone;
}
function setContactFilter(f){contactFilter=f;['all','customer','supplier'].forEach(x=>{const b=document.getElementById('cf-'+x);if(b)b.className=(x===f?'btn-primary':'btn-light')+' btn-sm';});renderContacts();}
function cancelEditContact(){document.getElementById('ct-id').value='';document.getElementById('ct-name').value='';document.getElementById('ct-phone').value='';document.getElementById('ct-note').value='';document.getElementById('ct-type').value='customer';document.getElementById('ct-save-btn').textContent='Kaydi Qofka';document.getElementById('ct-cancel-btn').classList.add('hidden');}
function editContact(id){
  const c=contacts.find(x=>x.id===id);if(!c)return;
  document.getElementById('ct-id').value=c.id;document.getElementById('ct-type').value=c.contact_type;document.getElementById('ct-name').value=c.full_name;document.getElementById('ct-phone').value=c.phone||'';document.getElementById('ct-note').value=c.note||'';
  document.getElementById('ct-save-btn').textContent='Cusbooneysii';document.getElementById('ct-cancel-btn').classList.remove('hidden');window.scrollTo({top:0,behavior:'smooth'});
}
async function saveContact(){
  if(!navigator.onLine)return alert('Internet ayaa loo baahan yahay.');
  const id=document.getElementById('ct-id').value,contact_type=document.getElementById('ct-type').value,full_name=(document.getElementById('ct-name').value||'').trim(),phone=normPhone(document.getElementById('ct-phone').value)||(document.getElementById('ct-phone').value||'').trim()||null,note=(document.getElementById('ct-note').value||'').trim()||null;
  if(!full_name)return alert('Fadlan geli magaca qofka.');
  if(id){const{error}=await sb.from('contacts').update({contact_type,full_name,phone,note}).eq('id',id);if(error)return alert(error.message);}
  else{const{error}=await sb.from('contacts').insert({owner_id:currentUser.id,contact_type,full_name,phone,note});if(error)return alert(error.message);}
  cancelEditContact();showAlert('Xogta qofka waa la kaydiyey!','ok');await refreshData();
}
async function quickSaveContact(name,phone,type){
  if(!navigator.onLine)return alert('Internet ayaa loo baahan yahay.');
  const{error}=await sb.from('contacts').insert({owner_id:currentUser.id,contact_type:type,full_name:name,phone:normPhone(phone)||phone||null});
  if(error)return alert(error.message);showAlert('Qofka waa la kaydiyey!','ok');await refreshData();
}
async function deleteContact(id){if(!confirm('Ma tirtirtaa qofkan diiwaanka xiriirka?'))return;const{error}=await sb.from('contacts').delete().eq('id',id);if(error)return alert(error.message);await refreshData();}
function renderContacts(){
  const sumEl=document.getElementById('ct-summary'),listEl=document.getElementById('ct-list');if(!sumEl||!listEl)return;
  const q=(document.getElementById('ct-search')?.value||'').trim(),fc=document.getElementById('ct-form-card');
  if(fc&&!document.getElementById('ct-id')?.value)fc.classList.toggle('hidden',q.length>0);
  const all=getAllDirectory();
  const cCnt=all.filter(x=>x.type==='customer'||x.type==='both').length,sCnt=all.filter(x=>x.type==='supplier'||x.type==='both').length;
  sumEl.innerHTML=q?'':`<div class="card" style="background:#f8fafc;"><div class="grid"><div class="kpi" style="background:#fff;"><div class="lbl">Wadarta Dadka</div><div class="val">${all.length}</div></div><div class="kpi" style="background:#fff;"><div class="lbl">🛒 Macaamiil (Wax laga iibiyo)</div><div class="val" style="color:#059669;">${cCnt}</div></div><div class="kpi" style="background:#fff;"><div class="lbl">📦 Ganacsato (Wax laga gado)</div><div class="val" style="color:#1d4ed8;">${sCnt}</div></div></div></div>`;
  const shown=all.filter(x=>(contactFilter==='all'||x.type===contactFilter||x.type==='both')&&matchPerson(x.name,x.phone,q,x.note));
  if(!shown.length){listEl.innerHTML='<div class="card" style="color:#64748b;">Qof magacaas ama lambarkaas leh lama helin.</div>';return;}
  listEl.innerHTML=shown.map(x=>{
    const kl=x.name.toLowerCase(),myS=sales.filter(s=>s.status==='completed'&&(s.customer_name||'').trim().toLowerCase()===kl),myD=debts.filter(d=>d.customer_name.trim().toLowerCase()===kl),myB=batches.filter(b=>(b.supplier_name||'').trim().toLowerCase()===kl);
    const sTot=myS.reduce((a,s)=>a+Number(s.total_amount),0),dRem=myD.reduce((a,d)=>a+(Number(d.total_sell)-Number(d.amount_paid)),0);
    const lbl=x.type==='supplier'?'📦 Ganacsade (Laga Gado)':x.type==='both'?'🔄 Macmiil & Ganacsade':'🛒 Macmiil (La Iibiyo)';
    const cls=x.type==='supplier'?'b-blue':x.type==='both'?'b-amber':'b-green';
    return `<div class="card"><div class="row between"><div><b style="font-size:16px;">👤 ${esc(x.name)}</b> <span class="badge ${cls}">${lbl}</span></div>${x.phone?`<a href="tel:${esc(x.phone)}" style="text-decoration:none;background:#059669;color:#fff;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:700;">📞 ${esc(x.phone)}</a>`:'<span style="font-size:12px;color:#94a3b8;">Lambar ma jiro</span>'}</div>${x.note?`<div style="font-size:12px;color:#475569;margin-top:4px;">📝 ${esc(x.note)}</div>`:''}<div style="font-size:12px;color:#64748b;margin-top:5px;">${myS.length?`Iib: <b>${myS.length}</b> (${fmt(sTot)}) • `:''}${myD.length?`Deyn baaqi: <b style="color:${dRem>0?'#dc2626':'#059669'};">${fmt(dRem)}</b> • `:''}${myB.length?`Alaab laga gatay: <b>${myB.length}</b> mar`:''}</div><div class="row" style="margin-top:6px;">${x.saved?`<button class="btn-light btn-sm" onclick="editContact('${x.id}')">Beddel</button><button class="btn-red btn-sm" onclick="deleteContact('${x.id}')">Tirtir</button>`:`<button class="btn-primary btn-sm" data-n="${esc(x.name)}" data-p="${esc(x.phone)}" data-t="${esc(x.type)}" onclick="quickSaveContact(this.dataset.n,this.dataset.p,this.dataset.t)">+ Ku Kaydi Xiriirka</button>`}</div></div>`;
  }).join('');
}

function setCustSort(s){custSort=s;['sales','profit','count'].forEach(x=>{const b=document.getElementById('cs-'+x);if(b)b.className=(x===s?'btn-primary':'btn-light')+' btn-sm';});renderCustomers();}
function renderCustomers(){
  const sumEl=document.getElementById('cust-summary'),listEl=document.getElementById('cust-list');if(!sumEl||!listEl)return;
  const per=document.getElementById('cust-period')?.value||'all',q=(document.getElementById('cust-search')?.value||'').trim().toLowerCase();
  const mine=sales.filter(s=>s.status==='completed'&&inPeriod(s.sale_time,per,'cust-from','cust-to')&&(profile.role==='admin'||profile.can_view_other_staff||s.owner_id===currentUser.id||s.created_by===currentUser.id));
  const map={};let anonTot=0,anonCnt=0;
  mine.forEach(s=>{
    let nm=(s.customer_name||'').trim(),ph=normPhone(s.customer_phone)||(s.customer_phone||'').trim();
    if(!nm&&ph)nm=lookupNameByPhone(ph);
    if(!nm&&!ph){anonTot+=Number(s.total_amount||0);anonCnt++;return;}
    const key=(nm||ph).toLowerCase();
    if(!map[key])map[key]={key,name:nm||ph,phone:ph,total:0,profit:0,qty:0,count:0,lastTime:s.sale_time,prods:{},items:[]};
    const c=map[key];if(!c.phone&&ph)c.phone=ph;
    c.total+=Number(s.total_amount||0);c.profit+=Number(s.profit||0);c.qty+=Number(s.quantity||0);c.count++;
    if(new Date(s.sale_time)>new Date(c.lastTime))c.lastTime=s.sale_time;
    const pn=(s.product_name||'Alaab').trim();c.prods[pn]=(c.prods[pn]||0)+Number(s.quantity||0);c.items.push(s);
  });
  const list=Object.values(map);
  if(custSort==='profit')list.sort((a,b)=>b.profit-a.profit||b.total-a.total);
  else if(custSort==='count')list.sort((a,b)=>b.qty-a.qty||b.count-a.count||b.total-a.total);
  else list.sort((a,b)=>b.total-a.total||b.profit-a.profit);
  const grandTot=list.reduce((a,c)=>a+c.total,0),grandPrf=list.reduce((a,c)=>a+c.profit,0),top=list[0];
  sumEl.innerHTML=q?'':`<div class="card" style="background:#f8fafc;"><div class="grid"><div class="kpi" style="background:#fff;"><div class="lbl">Macaamiisha Magac Leh</div><div class="val">${list.length} qof</div>${anonCnt?`<div class="lbl">Magac la'aan: ${anonCnt} iib (${fmt(anonTot)})</div>`:''}</div><div class="kpi" style="background:#fff;"><div class="lbl">Wadarta Iibkooda</div><div class="val" style="color:#1d4ed8;">${fmt(grandTot)}</div></div><div class="kpi" style="background:#fff;"><div class="lbl">Faa'iidada Laga Helay</div><div class="val" style="color:#059669;">${fmtP(grandPrf)}</div></div><div class="kpi" style="background:#fff;"><div class="lbl">🥇 Ugu Iibsi Badan</div><div class="val" style="font-size:16px;color:#d97706;">${top?esc(top.name):'Weli ma jiro'}</div><div class="lbl">${top?fmt(top.total)+' • Faa\'iido: '+fmtP(top.profit):''}</div></div></div></div>`;
  const ranked=list.map((c,i)=>({...c,rank:i+1})).filter(c=>matchPerson(c.name,c.phone,q)||c.items.some(s=>(s.product_name||'').toLowerCase().includes(q)));
  if(!ranked.length){listEl.innerHTML='<div class="card" style="color:#64748b;">Macmiil wax laga iibiyey lama helin. (Marka aad wax iibinayso qor Magaca Macmiilka si uu halkan si automatic ah ugu soo galo).</div>';return;}
  listEl.innerHTML=ranked.map(c=>{
    const pct=grandTot>0?(c.total/grandTot)*100:0,medal=c.rank===1?'🥇 #1':c.rank===2?'🥈 #2':c.rank===3?'🥉 #3':'#'+c.rank;
    const topP=Object.entries(c.prods).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([n,qn])=>`${esc(n)} (${qn})`).join(', '),hid='ch-'+c.rank;
    return `<div class="card"><div class="row between"><div><span class="badge ${c.rank<=3?'b-amber':'b-blue'}" style="font-size:12px;">${medal}</span> <b style="font-size:16px;">${esc(c.name)}</b></div>${c.phone?`<a href="tel:${esc(c.phone)}" style="text-decoration:none;background:#059669;color:#fff;padding:5px 9px;border-radius:8px;font-size:12px;font-weight:700;">📞 ${esc(c.phone)}</a>`:''}</div><div class="grid" style="margin:8px 0;"><div class="kpi" style="padding:8px;"><div class="lbl">Wadarta Iibka</div><div class="val" style="font-size:17px;color:#1d4ed8;">${fmt(c.total)}</div><div class="lbl">${pct.toFixed(1)}% iibka guud</div></div><div class="kpi" style="padding:8px;"><div class="lbl">Faa'iidada uu Soo Geliyey</div><div class="val" style="font-size:17px;color:#059669;">${fmtP(c.profit)}</div><div class="lbl">${c.count} mar • ${c.qty} xabbo</div></div></div><div style="font-size:12px;color:#475569;">${topP?`🛒 Alaabta: <b>${topP}</b> • `:''}🕒 Ugu dambeysay: ${new Date(c.lastTime).toLocaleDateString()}</div><div style="margin-top:6px;"><button type="button" class="btn-light btn-sm" onclick="document.getElementById('${hid}').classList.toggle('hidden')">👁️ Eeg Taariikhda Iibkiisa (${c.items.length})</button></div><div id="${hid}" class="hidden" style="margin-top:8px;border-top:1px solid #f1f5f9;padding-top:6px;">${c.items.slice(0,50).map(s=>`<div class="row between" style="font-size:12px;padding:4px 0;border-bottom:1px solid #f8fafc;"><span><b>${esc(s.product_name)}</b> × ${s.quantity} <span style="color:#64748b;">(${new Date(s.sale_time).toLocaleDateString()})</span></span><span><b>${fmt(s.total_amount)}</b> <span style="color:#059669;">(+${fmtP(s.profit)})</span></span></div>`).join('')}</div></div>`;
  }).join('');
}

function parseSmsInfo(raw){
  const t=(raw||'').trim();
  const clean=t.replace(/Tix\s*:?\s*[0-9]+/ig,'').replace(/Tar\s*:?\s*[0-9\/: ]+/ig,'').replace(/Haraag(?:aagu)?\s+waa\s*\$?\s*[0-9.,]+/ig,'');
  const am=clean.match(/(?:\$\s*|usd\s*)([0-9]+(?:[.,][0-9]+)?)|([0-9]+(?:[.,][0-9]+)?)\s*(?:\$|usd)/i);
  const amount=am?Number((am[1]||am[2]).replace(',','.')):0;
  const phm=clean.match(/\((252[0-9]{9})\)/)||clean.match(/(?:\b|[^0-9])((?:252|0)(?:90|61|63|65|66|68|62|71)[0-9]{6,8})(?:\b|[^0-9])/)||clean.match(/\b(0[0-9]{7,10})\b/);
  let phone=phm?(phm[1]||phm[0]):'';
  if(/^252[0-9]{9}$/.test(phone))phone='0'+phone.slice(3);
  let name='';
  const nm1=clean.match(/(?:ka\s+heshay|u\s+dirtay|u\s+xawishay|siisay|bixisay|ku\s+iibsatay|from|to)\s+([^(\n,0-9]+)/i);
  if(nm1)name=nm1[1].replace(/\s+/g,' ').trim();
  if(!name){const pm=clean.match(/\(([A-Za-z\s]{3,})\)/);if(pm)name=pm[1].trim();}
  if(!name&&phone)name=lookupNameByPhone(phone);
  return{name,phone,amount};
}
const msgAmt=m=>Number(m?.amount)>0?Number(m.amount):parseSmsInfo(m?.raw_text||'').amount;
function onMsgTextInput(){
  const p=parseSmsInfo(document.getElementById('msg-text').value);
  if(p.name)document.getElementById('msg-name').value=p.name;
  if(p.phone)document.getElementById('msg-phone').value=p.phone;
  if(p.amount>0)document.getElementById('msg-amt').value=p.amount.toFixed(2);
}
function setMsgFilter(f){msgFilter=f;['all','no','nolink','yes'].forEach(x=>{const b=document.getElementById('mf-'+x);if(b)b.className=(x===f?'btn-primary':'btn-light')+' btn-sm';});renderMoneyMsgs();}
async function saveMoneyMsg(isRec){
  if(!navigator.onLine)return alert('Internet ayaa loo baahan yahay.');
  const raw=(document.getElementById('msg-text').value||'').trim();if(!raw)return alert('Paste garee fariinta lacagta.');
  let chunks=raw.split(/\n\s*\n|\n(?=\s*(?:[0-9]+[.)]\s*)?\[?(?:Sahal|EVC|ZAAD|eDahab)\s*[\]:-])|(?=(?:\[|\b[0-9]+[.)]\s+\[?)(?:Sahal|EVC|ZAAD|eDahab)\b)/i).map(x=>x.trim()).filter(Boolean);
  if(!chunks.length)chunks=[raw];
  let saved=0,dups=0;
  for(let i=0;i<chunks.length;i++){
    const txt=chunks[i],p=parseSmsInfo(txt);
    const sender_name=chunks.length===1?((document.getElementById('msg-name').value||'').trim()||p.name||null):(p.name||null);
    const sender_phone=chunks.length===1?(normPhone(document.getElementById('msg-phone').value)||(document.getElementById('msg-phone').value||'').trim()||p.phone||null):(p.phone||null);
    const amount=chunks.length===1?(Number(document.getElementById('msg-amt').value)||p.amount||0):(p.amount||0);
    const msg_hash=txt.toLowerCase().replace(/\s+/g,' ').slice(0,220);
    const{error}=await sb.from('money_messages').insert({owner_id:currentUser.id,raw_text:txt,sender_name,sender_phone,amount,is_recorded:isRec,recorded_by:isRec?currentUser.id:null,recorded_at:isRec?new Date().toISOString():null,msg_hash});
    if(error){if(error.code==='23505')dups++;else return alert(error.message);}
    else{saved++;if(sender_name)await autoSaveContact('customer',sender_name,sender_phone,currentUser.id);}
  }
  ['msg-text','msg-name','msg-phone','msg-amt'].forEach(id=>document.getElementById(id).value='');
  const mpb=document.getElementById('msg-pp-box');if(mpb)mpb.classList.add('hidden');
  showAlert(saved?`✅ ${saved} fariin waa la kaydiyey!${dups?' ('+dups+' horay bay u jireen)':''}`:'Fariintan horay baa loo geliyey!',saved?'ok':'warn');
  await refreshData();
}
async function toggleMoneyMsg(id,val){
  if(!val)setMsgDest(id,'');
  const{error}=await sb.from('money_messages').update({is_recorded:val,recorded_by:val?currentUser.id:null,recorded_at:val?new Date().toISOString():null}).eq('id',id);
  if(error)return alert(error.message);await refreshData();
}
async function deleteMoneyMsg(id){if(!confirm('Ma tirtirtaa fariintan?'))return;setMsgDest(id,'');const{error}=await sb.from('money_messages').delete().eq('id',id);if(error)return alert(error.message);await refreshData();}
function sendMsgToSale(id){
  const m=moneyMsgs.find(x=>x.id===id);if(!m)return;
  activeSaleMsgId=m.id;
  switchTab('sales');
  const cn=document.getElementById('sale-cust-name'),cp=document.getElementById('sale-cust-phone'),sp=document.getElementById('sale-paid'),amt=msgAmt(m);
  if(cn)cn.value=m.sender_name||'';if(cp)cp.value=m.sender_phone||'';if(sp&&amt>0)sp.value=amt.toFixed(2);
  renderPendingSaleMsgs();
  showAlert('Macmiilka & lacagta waxaa loo diray Iibka! Markaad iibiso si otomaatig ah buu u qorayaa "✅ La geeyey: Iibka".','ok');
}
function sendMsgToDebt(id){
  const m=moneyMsgs.find(x=>x.id===id);if(!m)return;
  activeDebtMsgId=m.id;
  switchTab('debts');
  const ds=document.getElementById('debt-search'),dc=document.getElementById('debt-cust'),dp=document.getElementById('debt-phone'),da=document.getElementById('debt-paid'),amt=msgAmt(m);
  if(ds&&(m.sender_name||m.sender_phone)){ds.value=m.sender_name||m.sender_phone;renderDebts();}
  if(dc)dc.value=m.sender_name||'';if(dp)dp.value=m.sender_phone||'';if(da&&amt>0)da.value=amt.toFixed(2);
  renderDebtActiveMsg();
  showAlert('Waxaa loo diray Deynta! Markaad xarayso si otomaatig ah buu u qorayaa "✅ La geeyey: Deynta".','ok');
}
function sendMsgToBatch(id){
  const m=moneyMsgs.find(x=>x.id===id);if(!m)return;
  switchTab('inv');openBatchModal();
  activeBatchMsgId=m.id;
  const tb=document.getElementById('mb-total-buy'),sn=document.getElementById('mb-sup-name'),sp=document.getElementById('mb-sup-phone'),bm=document.getElementById('mb-active-msg'),amt=msgAmt(m);
  if(tb&&amt>0)tb.value=amt.toFixed(2);
  if(sn)sn.value=m.sender_name||'';if(sp)sp.value=m.sender_phone||'';
  if(bm){bm.classList.remove('hidden');bm.innerHTML=`<div class="alert a-ok" style="margin:6px 0;">✅ Jumlo Fariin: <b>${esc(m.sender_name||m.sender_phone||'Ganacsade')}</b> (${fmt(amt)}). Geli magaca alaabta & tirada — markaad kaydiso si otomaatig ah buu u qorayaa "✅ La geeyey: Jumlo/Alaab"!</div>`;}
  onTotalOrQty(true);
}
function sendMsgToNuur(id){
  const m=moneyMsgs.find(x=>x.id===id);if(!m)return;
  activeNuurMsgId=m.id;
  switchTab('nuur');
  NUUR_FOLDERS.forEach((_,i)=>{const n=document.getElementById('exp-n-'+i);if(n&&!n.value&&(m.sender_name||m.sender_phone))n.value=m.sender_name||m.sender_phone;});
  renderNuurActiveMsg();calcBulkExp();
  showAlert('Lacagta waxaa loo diray Nuur! U qaybi 10-ka folder ee hoose kadibna taabo Kaydi Dhammaan ✅.','ok');
}
async function saveSmsSecret(){
  const sec=(document.getElementById('msg-hook-sec').value||'').trim();
  if(sec.length<12)return alert('Furaha sirta ahi waa inuu noqdaa ugu yaraan 12 xaraf.');
  const{error}=await sb.rpc('set_sms_secret_rpc',{p_secret:sec});
  if(error)return alert(error.message);
  document.getElementById('msg-hook-info').innerHTML=`<div class="alert a-ok">✅ Furaha waa la kaydiyey! iPhone Shortcuts ku xir:<br><b>URL:</b> ${SUPABASE_URL}/rest/v1/rpc/ingest_money_sms_rpc<br><b>Headers:</b> apikey = (Publishable key), Content-Type = application/json<br><b>JSON:</b> {"p_secret":"${esc(sec)}","p_raw_text":"[Shortcut Input]"}</div>`;
}
function renderMoneyMsgs(){
  const sumEl=document.getElementById('msg-summary'),listEl=document.getElementById('msg-list');if(!sumEl||!listEl)return;
  const mine=moneyMsgs.filter(m=>profile.role==='admin'||profile.can_view_other_staff||m.owner_id===currentUser.id);
  const dests=getMsgDests(),destMap={iib:'🛒 Iibka',deyn:'📒 Deynta',jumlo:'📦 Jumlo/Alaab',nuur:'📁 Nuur'};
  const no=mine.filter(m=>!m.is_recorded),noLink=mine.filter(m=>m.is_recorded&&!dests[m.id]),linked=mine.filter(m=>m.is_recorded&&!!dests[m.id]);
  const sumA=a=>a.reduce((t,x)=>t+msgAmt(x),0);
  sumEl.innerHTML=`<div class="card" style="background:#f8fafc;"><div class="grid"><div class="kpi" style="background:#fff;"><div class="lbl">❌ Meelna lama gayn</div><div class="val" style="color:#dc2626;">${fmt(sumA(no))}</div><div class="lbl">${no.length} fariimood</div></div><div class="kpi" style="background:#fff;"><div class="lbl">⚠️ Saar ✅ (Meel lama xirin)</div><div class="val" style="color:#d97706;">${fmt(sumA(noLink))}</div><div class="lbl">${noLink.length} fariimood</div></div><div class="kpi" style="background:#fff;"><div class="lbl">✅ Meel la geeyey (Iib/Jumlo/Nuur/Deyn)</div><div class="val" style="color:#059669;">${fmt(sumA(linked))}</div><div class="lbl">${linked.length} fariimood</div></div><div class="kpi" style="background:#fff;"><div class="lbl">Wadarta Fariimaha</div><div class="val" style="color:#1d4ed8;">${fmt(sumA(mine))}</div><div class="lbl">${mine.length} fariimood</div></div></div></div>`;
  const q=(document.getElementById('msg-search')?.value||'').trim(),isA=profile.role==='admin';
  const list=mine.filter(m=>(msgFilter==='all'||(msgFilter==='no'&&!m.is_recorded)||(msgFilter==='nolink'&&(!m.is_recorded||!dests[m.id]))||(msgFilter==='yes'&&m.is_recorded&&!!dests[m.id]))&&matchPerson(m.sender_name,m.sender_phone,q,m.raw_text));
  if(!list.length){listEl.innerHTML='<div style="color:#64748b;font-size:13px;">Fariin lama helin.</div>';return;}
  listEl.innerHTML=list.map(m=>{
    const isOut=/(?:u\s+dirtay|u\s+xawishay|siisay|bixisay|ku\s+iibsatay|sent|paid)/i.test(m.raw_text),amt=msgAmt(m),dest=dests[m.id]||'';
    const dirB=`<span class="badge ${isOut?'b-amber':'b-blue'}">${isOut?'📤 Diray':'📥 Helay'}</span>`;
    const stB=!m.is_recorded?`<span class="badge b-red">❌ Meelna lama gayn</span>`:(dest?`<span class="badge b-green">✅ La geeyey: ${destMap[dest]||dest}</span>`:`<span class="badge b-amber">⚠️ Saar ✅ (Meel lama xirin)</span>`);
    const nuurBtn=isA?`<button class="btn-light btn-sm" onclick="sendMsgToNuur('${m.id}')">📁 Nuur Gali</button>`:'';
    return `<div style="border-bottom:1px solid #f1f5f9;padding:10px 0;"><div class="row between"><div>${stB} ${dirB} <b style="font-size:15px;">${fmt(amt)}</b></div><span style="font-size:11px;color:#64748b;">${new Date(m.created_at).toLocaleString()}</span></div><div class="row between" style="margin:5px 0;font-size:13px;"><span>👤 <b>${esc(m.sender_name||'Magac ma jiro')}</b></span>${m.sender_phone?`<a href="tel:${esc(m.sender_phone)}" style="text-decoration:none;color:#059669;font-weight:700;">📞 ${esc(m.sender_phone)}</a>`:''}</div><div style="font-size:12px;background:#f8fafc;padding:8px;border-radius:8px;color:#334155;white-space:pre-wrap;">${esc(m.raw_text)}</div><div class="row" style="margin-top:6px;gap:5px;"><button class="btn-sm ${m.is_recorded?'btn-light':'btn-green'}" onclick="toggleMoneyMsg('${m.id}',${!m.is_recorded})">${m.is_recorded?'Ka noqo ❌':'Saar ✅'}</button><button class="btn-primary btn-sm" onclick="sendMsgToSale('${m.id}')">🛒 Iibka Gali</button><button class="btn-amber btn-sm" onclick="sendMsgToDebt('${m.id}')">📒 Deynta Gali</button><button class="btn-light btn-sm" onclick="sendMsgToBatch('${m.id}')">📦 Jumlo/Alaab</button>${nuurBtn}<button class="btn-red btn-sm" onclick="deleteMoneyMsg('${m.id}')">Tirtir</button></div></div>`;
  }).join('');
}

function renderNuurActiveMsg(){
  const el=document.getElementById('nuur-active-msg');if(!el)return;
  const am=activeNuurMsgId?moneyMsgs.find(x=>x.id===activeNuurMsgId):null;
  if(!am){activeNuurMsgId=null;el.classList.add('hidden');el.innerHTML='';}
  else{el.classList.remove('hidden');el.innerHTML=`<div class="alert a-ok row between" style="margin:8px 0;"><span>✅ Qaybinta Lacagta: <b>${esc(am.sender_name||am.sender_phone||'Qof')}</b> (<b>${fmt(msgAmt(am))}</b>)</span><button type="button" class="btn-light btn-sm" onclick="activeNuurMsgId=null;renderNuurActiveMsg();calcBulkExp();">×</button></div>`;}
}
function setExpFolder(f){expFolderFilter=f;renderNuur();}
function calcBulkExp(){
  let t=0;NUUR_FOLDERS.forEach((_,i)=>{const v=Number(document.getElementById('exp-b-'+i)?.value);if(v>0)t+=v;});
  const el=document.getElementById('exp-bulk-tot');if(!el)return;
  const am=activeNuurMsgId?moneyMsgs.find(x=>x.id===activeNuurMsgId):null,aAmt=am?msgAmt(am):0;
  if(am&&aAmt>0){const rem=aAmt-t;el.innerHTML=`Wadarta La Qaybiyey: <b>${fmt(t)}</b> / ${fmt(aAmt)} • <span style="color:${Math.abs(rem)<0.01?'#059669':'#d97706'};">${Math.abs(rem)<0.01?'✅ Wada Qaybiyey!':'Kuu haray: '+fmt(rem)}</span>`;}
  else el.textContent='Wadarta Hadda: '+fmt(t);
}
async function saveBulkExpenses(){
  if(!navigator.onLine)return alert('Internet ayaa loo baahan yahay.');
  const dt=document.getElementById('exp-bulk-date').value||new Date().toISOString().slice(0,10),rows=[];
  NUUR_FOLDERS.forEach((f,i)=>{const amt=Number(document.getElementById('exp-b-'+i).value),note=(document.getElementById('exp-n-'+i).value||'').trim();if(amt>0)rows.push({owner_id:currentUser.id,folder:f,amount:amt,note:note||null,expense_date:dt});});
  if(!rows.length)return alert('Fadlan geli ugu yaraan hal lacag.');
  const btn=document.getElementById('exp-bulk-btn');btn.disabled=true;const{error}=await sb.from('expenses').insert(rows);btn.disabled=false;if(error)return alert(error.message);
  await sb.from('audit_logs').insert({actor_id:currentUser.id,actor_email:profile.email,action:'ADD_BULK_EXPENSES',entity_type:'expenses',details:{count:rows.length,total:rows.reduce((a,r)=>a+r.amount,0)}});
  if(activeNuurMsgId){const mid=activeNuurMsgId;activeNuurMsgId=null;await markMsgDone(mid,'nuur');}
  NUUR_FOLDERS.forEach((_,i)=>{document.getElementById('exp-b-'+i).value='';document.getElementById('exp-n-'+i).value='';});renderNuurActiveMsg();calcBulkExp();showAlert(rows.length+' kharash waa la wada kaydiyey!','ok');await refreshData();
}
function editExpense(id){const e=expenses.find(x=>x.id===id);if(!e)return;document.getElementById('ee-id').value=e.id;document.getElementById('ee-folder').value=e.folder;document.getElementById('ee-amt').value=e.amount;document.getElementById('ee-note').value=e.note||'';document.getElementById('ee-date').value=e.expense_date;document.getElementById('exp-edit-card').classList.remove('hidden');window.scrollTo({top:0,behavior:'smooth'});}
function cancelEditExp(){document.getElementById('exp-edit-card').classList.add('hidden');}
async function updateExpense(){const id=document.getElementById('ee-id').value,folder=document.getElementById('ee-folder').value,amount=Number(document.getElementById('ee-amt').value),note=(document.getElementById('ee-note').value||'').trim(),expense_date=document.getElementById('ee-date').value;if(!amount||amount<=0)return alert('Geli lacag sax ah.');const{error}=await sb.from('expenses').update({folder,amount,note,expense_date}).eq('id',id);if(error)return alert(error.message);await sb.from('audit_logs').insert({actor_id:currentUser.id,actor_email:profile.email,action:'EDIT_EXPENSE',entity_type:'expenses',entity_id:id,details:{folder,amount}});cancelEditExp();showAlert('Kharashka waa la saxay!','ok');await refreshData();}
async function deleteExpense(id){if(!confirm('Ma tirtirtaa kharashkan?'))return;const e=expenses.find(x=>x.id===id),{error}=await sb.from('expenses').delete().eq('id',id);if(error)return alert(error.message);await sb.from('audit_logs').insert({actor_id:currentUser.id,actor_email:profile.email,action:'DELETE_EXPENSE',entity_type:'expenses',entity_id:id,details:{folder:e?.folder,amount:e?.amount}});await refreshData();}
function renderNuur(){
  renderNuurActiveMsg();
  const sumEl=document.getElementById('nuur-summary'),listEl=document.getElementById('nuur-list');if(!sumEl||!listEl)return;
  const per=document.getElementById('exp-period')?.value||'all',filtered=expenses.filter(e=>inPeriod(e.expense_date+'T12:00:00',per,'exp-from','exp-to')),grand=filtered.reduce((a,e)=>a+Number(e.amount),0);
  const totals=NUUR_FOLDERS.map((f,idx)=>{const items=filtered.filter(e=>e.folder===f);return{idx:idx+1,folder:f,tot:items.reduce((a,e)=>a+Number(e.amount),0),cnt:items.length};});
  const top=[...totals].sort((a,b)=>b.tot-a.tot)[0];
  sumEl.innerHTML=`<div class="card" style="background:#f8fafc;"><div class="grid" style="margin-bottom:10px;"><div class="kpi" style="background:#fff;"><div class="lbl">Wadarta Lacagta Baxday</div><div class="val" style="color:#dc2626;">${fmt(grand)}</div></div><div class="kpi" style="background:#fff;"><div class="lbl">Meesha Ugu Badan</div><div class="val" style="font-size:17px;color:#d97706;">${top&&top.tot>0?esc(top.folder)+' ('+fmt(top.tot)+')':'Weli ma jirto'}</div><div class="lbl">${top&&grand>0?((top.tot/grand)*100).toFixed(1)+'% wadarta':''}</div></div></div><div class="grid">${totals.map(t=>{const pct=grand>0?(t.tot/grand)*100:0,act=expFolderFilter===t.folder;return `<div class="kpi" onclick="setExpFolder('${esc(t.folder)}')" style="cursor:pointer;background:#fff;border:2px solid ${act?'#1d4ed8':'#e2e8f0'};"><div class="lbl">${t.idx}. 📁 ${esc(t.folder)}</div><div class="val" style="font-size:18px;">${fmt(t.tot)}</div><div class="lbl">${t.cnt} jeer • ${pct.toFixed(0)}%</div></div>`;}).join('')}</div>${expFolderFilter!=='all'?`<button class="btn-light btn-sm" style="margin-top:8px;" onclick="setExpFolder('all')">Tus Dhammaan (10-ka Folder)</button>`:''}</div>`;
  const shown=filtered.filter(e=>expFolderFilter==='all'||e.folder===expFolderFilter);
  if(!shown.length){listEl.innerHTML='<div style="color:#64748b;font-size:13px;">Weli kharash laguma qorin.</div>';return;}
  listEl.innerHTML=shown.map(e=>`<div style="border-bottom:1px solid #f1f5f9;padding:9px 0;"><div class="row between"><div><span class="badge b-amber">${esc(e.folder)}</span> <span style="font-size:12px;color:#64748b;">${esc(e.expense_date)}</span></div><b style="color:#dc2626;">${fmt(e.amount)}</b></div>${e.note?`<div style="font-size:13px;margin-top:3px;color:#334155;">${esc(e.note)}</div>`:''}<div class="row" style="margin-top:5px;"><button class="btn-light btn-sm" onclick="editExpense('${e.id}')">Beddel</button><button class="btn-red btn-sm" onclick="deleteExpense('${e.id}')">Tirtir</button></div></div>`).join('');
}

function getReportSales(){const per=document.getElementById('rep-period').value,stf=document.getElementById('rep-staff').value||'all';return sales.filter(s=>s.status==='completed'&&inPeriod(s.sale_time,per,'rep-from','rep-to')&&(profile.role==='admin'?(stf==='all'||s.owner_id===stf||s.created_by===stf):(s.owner_id===currentUser.id||s.created_by===currentUser.id)));}
function renderReports(){
  const per=document.getElementById('rep-period').value,stf=document.getElementById('rep-staff').value||'all',fs=getReportSales();
  const fdp=debtPayments.filter(p=>inPeriod(p.paid_at,per,'rep-from','rep-to')&&(profile.role==='admin'?(stf==='all'||p.owner_id===stf||p.created_by===stf):(p.owner_id===currentUser.id||p.created_by===currentUser.id)));
  const fd=debts.filter(d=>inPeriod(d.debt_date+'T12:00:00',per,'rep-from','rep-to')&&(profile.role==='admin'?(stf==='all'||d.owner_id===stf||d.created_by===stf):(d.owner_id===currentUser.id||d.created_by===currentUser.id)));
  const fb=batches.filter(b=>b.remaining_qty>0&&(profile.role==='admin'?(stf==='all'||b.owner_id===stf):b.owner_id===currentUser.id));
  const fg=getGroups(fb).sort((a,b)=>a.name.localeCompare(b.name,'so')),stk=calcStock(fb),revS=fs.reduce((a,s)=>a+Number(s.total_amount),0),prfS=fs.reduce((a,s)=>a+Number(s.profit),0),revD=fdp.reduce((a,p)=>a+Number(p.amount),0),prfD=fdp.reduce((a,p)=>a+Number(p.profit_portion),0),totRev=revS+revD,totPrf=prfS+prfD;
  const fExp=expenses.filter(e=>inPeriod(e.expense_date+'T12:00:00',per,'rep-from','rep-to')),totExp=fExp.reduce((a,e)=>a+Number(e.amount),0),dSell=fd.reduce((a,d)=>a+Number(d.total_sell),0),dCost=fd.reduce((a,d)=>a+Number(d.total_cost),0),dPrf=fd.reduce((a,d)=>a+Number(d.profit),0),dPaid=fd.reduce((a,d)=>a+Number(d.amount_paid),0);
  const rTag=per==='custom'?`<div class="alert a-ok" style="margin-bottom:10px;">📅 Xisaabta Taariikhda: <b>${esc(document.getElementById('rep-from')?.value||'...')}</b> — <b>${esc(document.getElementById('rep-to')?.value||'...')}</b></div>`:'';
  const debtRep=`<div class="card"><h3 style="margin:0 0 8px;">Warbixinta Deymaha (${fd.length})</h3><div class="grid" style="margin-bottom:8px;"><div class="kpi"><div class="lbl">Laga Siiyey</div><div class="val">${fmt(dSell)}</div></div><div class="kpi"><div class="lbl">Rasamaal</div><div class="val">${fmtP(dCost)}</div></div><div class="kpi"><div class="lbl">Faa'iido</div><div class="val" style="color:#059669;">${fmtP(dPrf)}</div></div><div class="kpi"><div class="lbl">Hartay</div><div class="val" style="color:#dc2626;">${fmt(dSell-dPaid)}</div></div></div></div>`;
  const expRep=profile.role==='admin'?`<div class="card"><h3 style="margin:0 0 8px;">Kharashaadka Nuur (${fmt(totExp)})</h3><div class="table-wrap"><table><tr><th>Folder</th><th>Tiro</th><th>Wadar</th></tr>${NUUR_FOLDERS.map(f=>{const x=fExp.filter(e=>e.folder===f);return `<tr><td>${esc(f)}</td><td>${x.length}</td><td><b>${fmt(x.reduce((a,e)=>a+Number(e.amount),0))}</b></td></tr>`;}).join('')}</table></div></div>`:'';
  const aud=profile.role==='admin'?`<div class="card"><h3 style="margin:0 0 8px;">Raadraaca Isbeddellada</h3><div class="table-wrap"><table><tr><th>Wakhti</th><th>Qofka</th><th>Falka</th><th>Faahfaahin</th></tr>${auditLogs.slice(0,30).map(a=>`<tr><td>${new Date(a.created_at).toLocaleString()}</td><td>${esc(a.actor_email)}</td><td><span class="badge b-blue">${esc(a.action)}</span></td><td>${esc(JSON.stringify(a.details))}</td></tr>`).join('')}</table></div></div>`:'';
  document.getElementById('rep-content').innerHTML=`${rTag}<div class="card"><h3 style="margin:0 0 10px;">Lacag Qabashada & Faa'iidada (Iib + Deyn La Bixiyey)</h3><div class="grid"><div class="kpi"><div class="lbl">Lacag Qabashada</div><div class="val">${fmt(totRev)}</div><div class="lbl">Iib: ${fmt(revS)} + Deyn: ${fmt(revD)}</div></div><div class="kpi"><div class="lbl">Asalka (Rasamaal)</div><div class="val">${fmtP(totRev-totPrf)}</div></div><div class="kpi"><div class="lbl">Faa'iidada</div><div class="val" style="color:${totPrf>=0?'#059669':'#dc2626'};">${fmtP(totPrf)}</div></div></div></div>${debtRep}${expRep}<div class="card"><h3 style="margin:0 0 10px;">Alaabta Taal (Tiro & Rasamaal)</h3><div class="grid" style="margin-bottom:10px;"><div class="kpi"><div class="lbl">Wadarta Alaabta</div><div class="val">${stk.qty} xabbo</div></div><div class="kpi"><div class="lbl">Rasamaal Ahaan</div><div class="val" style="color:#1d4ed8;">${fmtP(stk.cost)}</div></div></div><div class="table-wrap"><table><tr><th>Alaabta</th><th>Tiro</th><th>Qiime</th><th>Rasamaal Ahaan</th></tr>${fg.map(g=>`<tr><td>${esc(g.name)}</td><td>${g.totalQty}</td><td>${fmtP(g.purchase_price)}</td><td><b>${fmtP(g.totalCost)}</b></td></tr>`).join('')}</table></div></div><div class="card"><h3 style="margin:0 0 8px;">Liiska Iibka (${fs.length})</h3><div class="table-wrap"><table><tr><th>Taariikh</th><th>Alaabta</th><th>JML</th><th>Tiro</th><th>Wadar</th><th>Faa'iido</th></tr>${fs.map(s=>`<tr><td>${new Date(s.sale_time).toLocaleDateString()}</td><td>${esc(s.product_name)}</td><td>${esc(s.jml_summary)}</td><td>${s.quantity}</td><td>${fmt(s.total_amount)}</td><td>${fmtP(s.profit)}</td></tr>`).join('')}</table></div></div>${aud}`;
}

function exportCSV(){const r=[['Taariikh','Alaabta','JML','Tiro','Qiime','Wadar','Faa\'iido','Macmiil','Xaaladda','Shaqaalaha']];getReportSales().forEach(s=>r.push([new Date(s.sale_time).toISOString(),s.product_name,s.jml_summary,s.quantity,s.unit_price,s.total_amount,s.profit,s.customer_name||'',s.status,ownerName(s.created_by)]));const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+r.map(x=>x.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n')],{type:'text/csv;charset=utf-8;'}));a.download=`NUUR_${new Date().toISOString().slice(0,10)}.csv`;a.click();}
function exportJSON(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({exported_at:new Date().toISOString(),profiles,batches,sales,debts,debtPayments,expenses,contacts,moneyMsgs},null,2)],{type:'application/json'}));a.download=`NUUR_Backup_${new Date().toISOString().slice(0,10)}.json`;a.click();}

async function inviteUser(){
  const email=document.getElementById('inv-email').value.trim().toLowerCase(),full_name=document.getElementById('inv-fname').value.trim();if(!email||!full_name)return alert('Geli Gmail iyo Magac.');
  const{error}=await sb.from('user_invites').upsert({email,full_name,role:document.getElementById('inv-role').value,staff_slot:document.getElementById('inv-slot').value,can_sell:document.getElementById('inv-p-sell').checked,can_manage_inventory:document.getElementById('inv-p-inv').checked,can_edit_own_sales:document.getElementById('inv-p-edit').checked,can_view_other_staff:document.getElementById('inv-p-other').checked,invited_by:currentUser.id});
  if(error)return alert(error.message);showAlert(`Gmail-ka ${email} waa la diiwaangeliyey!`,'ok');document.getElementById('inv-email').value='';document.getElementById('inv-fname').value='';await refreshData();
}
async function toggleUserProp(id,f,v){const{error}=await sb.from('profiles').update({[f]:v}).eq('id',id);if(error)return alert(error.message);await refreshData();}
function renderUsers(){
  const pH=profiles.map(p=>`<div style="border-bottom:1px solid #f1f5f9;padding:10px 0;"><div class="row between"><div><b>${esc(p.full_name)}</b> (${esc(p.email)}) — <span class="badge b-blue">${esc(p.staff_slot)}</span></div><span class="badge ${p.is_active?'b-green':'b-red'}">${p.is_active?'Firfircoon':'Xiran'}</span></div>${p.id!==currentUser.id?`<div class="row" style="margin-top:8px;font-size:12px;"><button class="btn-sm ${p.is_active?'btn-red':'btn-green'}" onclick="toggleUserProp('${p.id}','is_active',${!p.is_active})">${p.is_active?'Xir':'Furo'}</button><label><input type="checkbox" ${p.can_sell?'checked':''} onchange="toggleUserProp('${p.id}','can_sell',this.checked)" style="width:auto;" /> Iib</label><label><input type="checkbox" ${p.can_manage_inventory?'checked':''} onchange="toggleUserProp('${p.id}','can_manage_inventory',this.checked)" style="width:auto;" /> Alaab</label><label><input type="checkbox" ${p.can_edit_own_sales?'checked':''} onchange="toggleUserProp('${p.id}','can_edit_own_sales',this.checked)" style="width:auto;" /> Beddel/Celin</label><label><input type="checkbox" ${p.can_view_other_staff?'checked':''} onchange="toggleUserProp('${p.id}','can_view_other_staff',this.checked)" style="width:auto;" /> Arko Kale</label></div>`:''}</div>`).join('');
  const iH=invites.map(i=>`<div style="font-size:13px;padding:4px 0;">📩 <b>${esc(i.email)}</b> — ${esc(i.full_name)} (${esc(i.staff_slot)})</div>`).join('');
  document.getElementById('users-list').innerHTML=pH+'<hr style="margin:12px 0;border-color:#e2e8f0;" /><h4>Casuumaadaha</h4>'+(iH||'<div style="font-size:13px;color:#64748b;">Weli ma jirto.</div>');
}

if(!window.__NUUR_BOOTED__){
  window.__NUUR_BOOTED__=true;
  const today=new Date().toISOString().slice(0,10);
  ['setup-screen','auth-screen','pending-screen','app-shell','modal-batch','modal-edit-sale'].forEach(id=>{const e=document.querySelectorAll('#'+id);for(let i=1;i<e.length;i++)e[i].remove();});
  const ae=document.getElementById('auth-email'),ap=document.getElementById('auth-pass');
  if(ae)ae.setAttribute('autocomplete','username');if(ap)ap.setAttribute('autocomplete','current-password');
  if(!document.getElementById('lock-screen')){
    const ls=document.createElement('div');ls.id='lock-screen';ls.className='container hidden';ls.style.cssText='max-width:440px;margin-top:35px;';
    ls.innerHTML=`<div class="card" style="text-align:center;"><div style="font-size:32px;">🔒</div><h2 style="margin:6px 0 4px;color:#1d4ed8;">NUUR Wuu Xiran Yahay</h2><div id="lock-user" style="font-size:13px;color:#64748b;margin-bottom:12px;"></div><div id="lock-msg"></div><button id="lock-face-btn" type="button" class="btn-primary hidden" style="width:100%;margin-bottom:10px;padding:13px;" onclick="unlockWithFaceID()">🔐 Ku Gal Face ID</button><label style="text-align:left;">Ama Geli Password-kaaga</label><input id="lock-pass" type="password" autocomplete="current-password" placeholder="Password-ka sirta ah" /><button id="lock-pw-btn" type="button" class="btn-green" style="width:100%;margin-top:10px;" onclick="unlockWithPassword()">Fur App-ka</button><button type="button" class="btn-light" style="width:100%;margin-top:8px;" onclick="logout()">Ka Bax / Gal Akoon Kale</button></div>`;
    document.body.insertBefore(ls,document.getElementById('app-shell'));
  }
  const curSel=document.getElementById('currency-sel');
  if(curSel&&!document.getElementById('profit-eye-btn')){
    const lb=document.createElement('button');lb.type='button';lb.className='btn-amber btn-sm';lb.textContent='🔒';lb.onclick=lockApp;curSel.parentNode.insertBefore(lb,curSel);
    const eb=document.createElement('button');eb.id='profit-eye-btn';eb.type='button';eb.onclick=toggleProfitEye;curSel.parentNode.insertBefore(eb,curSel);updateEyeBtn();
  }
  const repPer=document.getElementById('rep-period');
  if(repPer&&!document.getElementById('rep-date-range')){
    const opt=document.createElement('option');opt.value='custom';opt.textContent='📅 Dooro Taariikh (Laga bilaabo - Ilaa)';repPer.appendChild(opt);
    const dr=document.createElement('div');dr.id='rep-date-range';dr.className='grid hidden';dr.style.marginTop='8px';
    dr.innerHTML=`<div><label>Laga bilaabo</label><input id="rep-from" type="date" value="${today}" onchange="renderReports()" /></div><div><label>Ilaa</label><input id="rep-to" type="date" value="${today}" onchange="renderReports()" /></div>`;
    repPer.parentNode.parentNode.appendChild(dr);repPer.onchange=()=>{dr.classList.toggle('hidden',repPer.value!=='custom');renderReports();};
  }
  const invS=document.getElementById('inv-search');
  if(invS&&!document.getElementById('inv-search-clr')){invS.placeholder='🔍 Raadi alaab, JML, ama ganacsade...';invS.style.border='2px solid #93c5fd';const clr=document.createElement('button');clr.id='inv-search-clr';clr.type='button';clr.className='btn-light btn-sm';clr.textContent='×';clr.onclick=()=>{invS.value='';renderInventory();};invS.parentNode.insertBefore(clr,invS.nextSibling);}
  const invSort=document.getElementById('inv-sort');
  if(invSort&&!invSort.querySelector('option[value="old"]')){const o=document.createElement('option');o.value='old';o.textContent='Sidii loo kala hor xareeyay';invSort.insertBefore(o,invSort.firstChild);const sv=localStorage.getItem('nuur_inv_sort');invSort.value=['old','new','az','low'].includes(sv)?sv:'old';invSort.onchange=()=>{localStorage.setItem('nuur_inv_sort',invSort.value);renderInventory();};}
  const sgs=document.getElementById('sale-group-sel');
  if(sgs&&!document.getElementById('sale-search')){const sw=document.createElement('div');sw.innerHTML=`<label>🔍 Raadi Alaabta Aad Iibinayso</label><div class="row" style="gap:6px;"><input id="sale-search" type="text" placeholder="🔍 Qor magaca alaabta ama JML..." oninput="populateSaleGroups()" style="flex:1;border:2px solid #93c5fd;" /><button type="button" class="btn-light btn-sm" onclick="document.getElementById('sale-search').value='';populateSaleGroups();">×</button></div>`;sgs.parentNode.insertBefore(sw,sgs.previousElementSibling);}
  const be=document.getElementById('mb-buy');
  if(be&&!document.getElementById('mb-total-buy')){const bm=document.createElement('div');bm.id='mb-active-msg';bm.className='hidden';const g=be.closest('.grid');g.parentNode.insertBefore(bm,g);const w=document.createElement('div');w.innerHTML=`<label>Wadarta Lacagta Jumlada (Isagaa xabbadda u qaybinaya)</label><input id="mb-total-buy" type="number" step="0.01" placeholder="Tusaale: 2 (oo 12 xabbo ah)" /><div id="mb-calc-note" style="font-size:12px;color:#059669;font-weight:700;margin-top:4px;"></div>`;g.parentNode.insertBefore(w,g);if(be.previousElementSibling)be.previousElementSibling.textContent='Qiimaha Iibsiga (1 Xabbo)';document.getElementById('mb-total-buy').oninput=()=>onTotalOrQty(true);document.getElementById('mb-qty').oninput=()=>onTotalOrQty(false);be.oninput=onUnitBuy;}
  const mp=document.getElementById('mb-photo');
  if(mp&&!document.getElementById('mb-sup-name')){
    const sd=document.createElement('div');sd.className='grid';sd.innerHTML=`<div><label>Qofka Laga Soo Iibsaday (Magac/Lambar)</label><input id="mb-sup-name" list="sup-list" type="text" placeholder="🔍 Magac ama lambar..." oninput="autoFillPhone('mb-sup-name','mb-sup-phone','supplier');renderPeoplePicker('mb-pp-box','mb-sup-name','mb-sup-phone',this.value);" /><datalist id="sup-list"></datalist></div><div><label>Lambarkiisa (Ikhtiyaari)</label><input id="mb-sup-phone" type="tel" placeholder="🔍 090... (ama raadi)" oninput="renderPeoplePicker('mb-pp-box','mb-sup-name','mb-sup-phone',this.value)" /></div>`;
    mp.parentNode.insertBefore(sd,mp.previousElementSibling);
    const pb=document.createElement('div');pb.id='mb-pp-box';pb.className='hidden';pb.style.cssText='border:1px solid #93c5fd;border-radius:10px;background:#fff;margin-top:4px;max-height:180px;overflow-y:auto;';mp.parentNode.insertBefore(pb,sd.nextSibling);
  }
  if(mp&&!document.getElementById('mb-photo-previews')){mp.multiple=true;const p=document.createElement('div');p.id='mb-photo-previews';p.className='row';p.style.marginTop='8px';mp.parentNode.insertBefore(p,mp.nextSibling);mp.onclick=()=>{pickingFile=true;};mp.onchange=()=>pickPhotos(mp,mbPhotos,'mb-photo-previews','removeMbPhoto');}
  const sc=document.getElementById('sale-form-card');
  if(sc&&!document.getElementById('cart-box')){
    const pm=document.createElement('div');pm.id='sale-pending-msgs';pm.className='card hidden';pm.style.cssText='border:2px solid #dc2626;background:#fef2f2;';sc.parentNode.insertBefore(pm,sc);
    const am=document.createElement('div');am.id='sale-active-msg';am.className='hidden';const h3=sc.querySelector('h3');if(h3)h3.parentNode.insertBefore(am,h3.nextSibling);
    const btn=sc.querySelector('button.btn-green');
    const cd=document.createElement('div');cd.className='grid';cd.style.marginBottom='4px';cd.innerHTML=`<div><label>Magaca Macmiilka (Raadi Magac/Lambar)</label><input id="sale-cust-name" list="cust-list" type="text" placeholder="🔍 Qor magac ama lambar..." oninput="autoFillPhone('sale-cust-name','sale-cust-phone','customer');renderPeoplePicker('sale-pp-box','sale-cust-name','sale-cust-phone',this.value);" /><datalist id="cust-list"></datalist></div><div><label>Lambarka Macmiilka</label><input id="sale-cust-phone" type="tel" placeholder="🔍 090... (ama raadi)" oninput="renderPeoplePicker('sale-pp-box','sale-cust-name','sale-cust-phone',this.value)" /></div>`;
    sc.insertBefore(cd,btn);
    const spb=document.createElement('div');spb.id='sale-pp-box';spb.className='hidden';spb.style.cssText='border:1px solid #93c5fd;border-radius:10px;background:#fff;margin-bottom:8px;max-height:180px;overflow-y:auto;';sc.insertBefore(spb,btn);
    const d=document.createElement('div');d.style.marginBottom='10px';d.innerHTML=`<label>Sawirrada Iibka (Ikhtiyaari - Sawirro badan)</label><input id="sale-photo" type="file" accept="image/*" multiple /><div id="sale-photo-previews" class="row" style="margin-top:8px;"></div>`;
    sc.insertBefore(d,btn);const sp=document.getElementById('sale-photo');sp.onclick=()=>{pickingFile=true;};sp.onchange=()=>pickPhotos(sp,salePhotos,'sale-photo-previews','removeSalePhoto');
    const brow=document.createElement('div');brow.className='row';brow.style.gap='8px';const addC=document.createElement('button');addC.type='button';addC.className='btn-primary';addC.style.flex='1';addC.textContent='🛒 Ku Dar Dambiisha';addC.onclick=addToCart;
    btn.style.flex='1';btn.style.width='auto';btn.textContent='⚡ Iibi Keligii';sc.insertBefore(brow,btn);brow.appendChild(addC);brow.appendChild(btn);
    const cb=document.createElement('div');cb.id='cart-box';cb.className='card hidden';cb.style.border='2px solid #1d4ed8';cb.style.background='#f8fafc';sc.parentNode.insertBefore(cb,sc.nextSibling);
    const ss=document.getElementById('sales-search');if(ss)ss.placeholder='🔍 Raadi alaab, JML, magac ama lambar...';
  }
  const nav=document.querySelector('.nav-bar'),nu=document.getElementById('nav-users'),rep=document.getElementById('view-reports');
  if(nav)nav.style.overflowX='auto';
  if(!document.getElementById('view-debts')){
    const sec=document.createElement('section');sec.id='view-debts';sec.className='hidden';
    sec.innerHTML=`<div class="card"><div style="font-size:13px;font-weight:800;margin-bottom:6px;">🔍 Raadi Magaca ama Lambarka Qofka</div><div class="row" style="gap:6px;margin-bottom:8px;"><input id="debt-search" type="text" placeholder="🔍 Magac u eg ama lambar u eg (sida Nuur, 7947)..." oninput="renderDebts()" style="flex:1;border:2px solid #93c5fd;" /><button type="button" class="btn-light btn-sm" onclick="document.getElementById('debt-search').value='';renderDebts();">×</button></div><div class="row"><button class="btn-primary btn-sm" id="df-all" onclick="setDebtFilter('all')">Dhammaan</button><button class="btn-light btn-sm" id="df-unpaid" onclick="setDebtFilter('unpaid')">❌ Hartay</button><button class="btn-light btn-sm" id="df-paid" onclick="setDebtFilter('paid')">✅ Bixiyey</button></div></div><div id="debt-form-card" class="card"><h3 style="margin:0 0 8px;">📒 Qor Deyn Cusub (Kaydka Way Ka Go'aysaa)</h3><div id="debt-active-msg" class="hidden"></div><div id="debt-owner-wrap" class="row"></div><label>🔍 Raadi & Ka Dooro Alaabta Kaydka</label><input id="debt-prod-search" type="text" placeholder="🔍 Qor magaca alaabta ama JML..." oninput="populateDebtGroups()" style="border:2px solid #93c5fd;" /><select id="debt-group-sel" onchange="onDebtGroupSelect()" style="margin-top:6px;"></select><div id="debt-group-prev" style="margin-top:6px;"></div><div class="grid"><div><label>Magaca Qofka (Raadi Magac/Lambar)</label><input id="debt-cust" list="debt-cust-list" type="text" placeholder="🔍 Magac ama lambar..." oninput="autoFillPhone('debt-cust','debt-phone','customer');renderPeoplePicker('debt-pp-box','debt-cust','debt-phone',this.value);" /><datalist id="debt-cust-list"></datalist></div><div><label>Lambarka (Ikhtiyaari)</label><input id="debt-phone" type="tel" placeholder="🔍 090... (ama raadi)" oninput="renderPeoplePicker('debt-pp-box','debt-cust','debt-phone',this.value)" /></div></div><div id="debt-pp-box" class="hidden" style="border:1px solid #93c5fd;border-radius:10px;background:#fff;margin-top:4px;max-height:180px;overflow-y:auto;"></div><div class="grid"><div><label>Alaabta uu Qaatay</label><input id="debt-prod" type="text" placeholder="Magaca alaabta" /></div><div><label>Tirada</label><input id="debt-qty" type="number" min="1" value="1" oninput="calcDebtPreview()" /></div></div><div class="grid"><div><label>Rasamaalka (1 Xabbo)</label><input id="debt-cost" type="number" step="0.01" oninput="calcDebtPreview()" /></div><div><label>Inta Laga Siiyey (1 Xabbo)</label><input id="debt-sell" type="number" step="0.01" oninput="calcDebtPreview()" /></div></div><div class="grid"><div><label>Inta uu Hadda Bixiyey</label><input id="debt-paid" type="number" step="0.01" value="0" oninput="calcDebtPreview()" /></div><div><label>Taariikhda</label><input id="debt-date" type="date" value="${today}" /></div></div><label>Faahfaahin (Ikhtiyaari)</label><input id="debt-note" type="text" placeholder="Ballan bixin..." /><div id="debt-calc-info" style="margin:10px 0;font-size:12px;"></div><div class="row" style="gap:8px;"><button type="button" class="btn-primary" style="flex:1;" onclick="addToDebtCart()">🛒 Ku Dar Dambiisha</button><button type="button" class="btn-amber" style="flex:1;" onclick="submitDebt()">⚡ Qor Keligii</button></div></div><div id="dcart-box" class="card hidden" style="border:2px solid #d97706;background:#fffbeb;"></div><div id="debt-summary"></div><div id="debt-list"></div>`;
    rep.parentNode.insertBefore(sec,rep);const db=document.createElement('button');db.className='nav-btn';db.dataset.tab='debts';db.onclick=()=>switchTab('debts');db.innerHTML='<span>📒</span><span>Deynta</span>';nav.insertBefore(db,nu);
  }
  if(!document.getElementById('view-msgs')){
    const sec=document.createElement('section');sec.id='view-msgs';sec.className='hidden';
    sec.innerHTML=`<div class="card"><h3 style="margin:0 0 8px;">💬 Fariimaha Lacagta (Meelna lama gayn ❌ / Meel la geeyey ✅)</h3><label>Paste ku dheh fariinta lacagta (Helid ama Dirid — Magac, Lambar & Lacag waa otomaatig)</label><textarea id="msg-text" rows="3" placeholder="Tusaale: [SAHAL] Tix: ..., Waxaad $1 ka heshay NUUR LIGHT (252907947938)..." oninput="onMsgTextInput()" style="width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:10px;font-size:15px;"></textarea><div class="grid" style="margin-top:6px;"><div><label>Magaca (Raadi Magac/Lambar)</label><input id="msg-name" type="text" placeholder="🔍 Magaca diraha/qaataha" oninput="renderPeoplePicker('msg-pp-box','msg-name','msg-phone',this.value)" /></div><div><label>Lambarka</label><input id="msg-phone" type="tel" placeholder="🔍 090... (ama raadi)" oninput="renderPeoplePicker('msg-pp-box','msg-name','msg-phone',this.value)" /></div><div><label>Lacagta ($)</label><input id="msg-amt" type="number" step="0.01" placeholder="0.00" /></div></div><div id="msg-pp-box" class="hidden" style="border:1px solid #93c5fd;border-radius:10px;background:#fff;margin-top:4px;max-height:180px;overflow-y:auto;"></div><div class="row" style="margin-top:10px;"><button class="btn-red" style="flex:1;" onclick="saveMoneyMsg(false)">❌ Kaydi (Meelna Lama Gayn)</button><button class="btn-light" style="flex:1;" onclick="saveMoneyMsg(true)">✅ Kaydi (Horay Loo Xareeyey)</button></div></div><div id="msg-summary"></div><div class="card"><div class="row" style="gap:6px;margin-bottom:8px;"><input id="msg-search" type="text" placeholder="🔍 Raadi magac u eg, lambar u eg (sida 7947), ama qoraal..." oninput="renderMoneyMsgs()" style="flex:1;border:2px solid #93c5fd;" /><button type="button" class="btn-light btn-sm" onclick="document.getElementById('msg-search').value='';renderMoneyMsgs();">×</button></div><div class="row"><button class="btn-primary btn-sm" id="mf-all" onclick="setMsgFilter('all')">Dhammaan</button><button class="btn-light btn-sm" id="mf-no" onclick="setMsgFilter('no')">❌ Meelna lama gayn</button><button class="btn-light btn-sm" id="mf-nolink" onclick="setMsgFilter('nolink')">⚠️ Meel lama xirin</button><button class="btn-light btn-sm" id="mf-yes" onclick="setMsgFilter('yes')">✅ Meel la geeyey</button></div></div><div id="msg-list" class="card"></div><div id="msg-hook-wrap" class="card hidden"><button type="button" class="btn-light btn-sm" onclick="document.getElementById('msg-hook-box').classList.toggle('hidden')">⚙️ Xirista iPhone Shortcut (Ikhtiyaari)</button><div id="msg-hook-box" class="hidden" style="margin-top:10px;"><label>Samee Fure Sir ah (12+ xaraf)</label><div class="row"><input id="msg-hook-sec" type="text" placeholder="Tusaale: nuur_sahal_2026_sir" style="flex:1;" /><button class="btn-primary btn-sm" onclick="saveSmsSecret()">Kaydi</button></div><div id="msg-hook-info" style="margin-top:8px;font-size:12px;"></div></div></div>`;
    rep.parentNode.insertBefore(sec,rep);const mb=document.createElement('button');mb.className='nav-btn';mb.dataset.tab='msgs';mb.onclick=()=>switchTab('msgs');mb.innerHTML='<span>💬</span><span>Fariimo</span>';nav.insertBefore(mb,nu);
  }
  if(!document.getElementById('view-contacts')){
    const sec=document.createElement('section');sec.id='view-contacts';sec.className='hidden';
    sec.innerHTML=`<div class="card"><div style="font-size:13px;font-weight:800;margin-bottom:6px;">🔍 Raadi Magac ama Lambar (Kuwa U Eg Oo Dhan Way Soo Baxayaan)</div><div class="row" style="gap:6px;margin-bottom:8px;"><input id="ct-search" type="text" placeholder="🔍 Qor magac (sida Nuur Cali) ama lambar (7947)..." oninput="renderContacts()" style="flex:1;border:2px solid #93c5fd;" /><button type="button" class="btn-light btn-sm" onclick="document.getElementById('ct-search').value='';renderContacts();">×</button></div><div class="row"><button class="btn-primary btn-sm" id="cf-all" onclick="setContactFilter('all')">Dhammaan</button><button class="btn-light btn-sm" id="cf-customer" onclick="setContactFilter('customer')">🛒 Macaamiil</button><button class="btn-light btn-sm" id="cf-supplier" onclick="setContactFilter('supplier')">📦 Ganacsato</button></div></div><div id="ct-form-card" class="card"><h3 style="margin:0 0 8px;">📇 Ku Dar Qof (Macmiil ama Ganacsade)</h3><input type="hidden" id="ct-id" /><div class="grid"><div><label>Nooca Qofka</label><select id="ct-type"><option value="customer">🛒 Macmiil (Wax baan ka iibiyaa)</option><option value="supplier">📦 Ganacsade (Wax baan ka iibsadaa)</option><option value="both">🔄 Labadaba</option></select></div><div><label>Magaca Qofka</label><input id="ct-name" type="text" placeholder="Magaca oo buuxa" /></div></div><div class="grid"><div><label>Lambarka Telefoonka</label><input id="ct-phone" type="tel" placeholder="090..." /></div><div><label>Goobta / Faahfaahin (Ikhtiyaari)</label><input id="ct-note" type="text" placeholder="Suuqa, dukaanka..." /></div></div><div class="row" style="margin-top:10px;"><button id="ct-save-btn" class="btn-primary" style="flex:1;" onclick="saveContact()">Kaydi Qofka</button><button id="ct-cancel-btn" class="btn-light hidden" onclick="cancelEditContact()">Jooji</button></div></div><div id="ct-summary"></div><div id="ct-list"></div>`;
    rep.parentNode.insertBefore(sec,rep);const cb=document.createElement('button');cb.className='nav-btn';cb.dataset.tab='contacts';cb.onclick=()=>switchTab('contacts');cb.innerHTML='<span>📇</span><span>Dadka</span>';nav.insertBefore(cb,nu);
  }
  if(!document.getElementById('view-customers')){
    const sec=document.createElement('section');sec.id='view-customers';sec.className='hidden';
    sec.innerHTML=`<div class="card"><h3 style="margin:0 0 8px;">🏆 Macaamiisha Iibka (Automatic)</h3><div class="row" style="gap:6px;margin-bottom:8px;"><input id="cust-search" type="text" placeholder="🔍 Raadi magac, lambar, ama alaab..." oninput="renderCustomers()" style="flex:1;border:2px solid #93c5fd;" /><button type="button" class="btn-light btn-sm" onclick="document.getElementById('cust-search').value='';renderCustomers();">×</button></div><div class="row" style="margin-bottom:8px;"><select id="cust-period" onchange="document.getElementById('cust-date-range').classList.toggle('hidden',this.value!=='custom');renderCustomers();" style="flex:1;"><option value="all">Dhammaan Wakhtiga</option><option value="today">Maanta</option><option value="week">Toddobaadkan</option><option value="month">Bishan</option><option value="custom">📅 Dooro Taariikh</option></select></div><div id="cust-date-range" class="grid hidden" style="margin-bottom:8px;"><div><label>Laga bilaabo</label><input id="cust-from" type="date" value="${today}" onchange="renderCustomers()" /></div><div><label>Ilaa</label><input id="cust-to" type="date" value="${today}" onchange="renderCustomers()" /></div></div><div class="row"><button class="btn-primary btn-sm" id="cs-sales" onclick="setCustSort('sales')">💰 Iibsi Badan</button><button class="btn-light btn-sm" id="cs-profit" onclick="setCustSort('profit')">📈 Faa'iido Badan</button><button class="btn-light btn-sm" id="cs-count" onclick="setCustSort('count')">📦 Tiro Badan</button></div></div><div id="cust-summary"></div><div id="cust-list"></div>`;
    rep.parentNode.insertBefore(sec,rep);const ctb=document.createElement('button');ctb.className='nav-btn';ctb.dataset.tab='customers';ctb.onclick=()=>switchTab('customers');ctb.innerHTML='<span>🏆</span><span>Macaamiil</span>';nav.insertBefore(ctb,nu);
  }
  if(!document.getElementById('view-nuur')){
    const sec=document.createElement('section');sec.id='view-nuur';sec.className='hidden';
    const bulkRows=NUUR_FOLDERS.map((f,i)=>`<div style="border-bottom:1px solid #f1f5f9;padding:7px 0;"><div style="font-size:13px;font-weight:700;margin-bottom:4px;">${i+1}. 📁 ${f}</div><div class="row"><input id="exp-b-${i}" type="number" step="0.01" placeholder="Lacagta $" oninput="calcBulkExp()" style="flex:1;min-width:110px;padding:8px;" /><input id="exp-n-${i}" type="text" placeholder="Faahfaahin (ikhtiyaari)" style="flex:2;min-width:140px;padding:8px;" /></div></div>`).join('');
    sec.innerHTML=`<div id="exp-edit-card" class="card hidden" style="border:2px solid #d97706;"><h3 style="margin:0 0 8px;">Wax Ka Beddel Kharashka</h3><input type="hidden" id="ee-id" /><div class="grid"><div><label>Folder</label><select id="ee-folder">${NUUR_FOLDERS.map((f,i)=>`<option value="${f}">${i+1}. ${f}</option>`).join('')}</select></div><div><label>Lacagta</label><input id="ee-amt" type="number" step="0.01" /></div></div><div class="grid"><div><label>Faahfaahin</label><input id="ee-note" type="text" /></div><div><label>Taariikhda</label><input id="ee-date" type="date" /></div></div><div class="row" style="margin-top:10px;"><button class="btn-amber" style="flex:1;" onclick="updateExpense()">Cusbooneysii</button><button class="btn-light" onclick="cancelEditExp()">Jooji</button></div></div><div class="card"><div class="row between"><h3 style="margin:0;">📁 Nuur — Gali 10-ka Hal Mar</h3><input id="exp-bulk-date" type="date" value="${today}" style="width:auto;padding:6px 8px;font-size:13px;" /></div><div id="nuur-active-msg" class="hidden"></div>${bulkRows}<div id="exp-bulk-tot" style="margin:10px 0;font-size:14px;font-weight:800;color:#dc2626;">Wadarta Hadda: $0.00</div><button id="exp-bulk-btn" class="btn-primary" style="width:100%;" onclick="saveBulkExpenses()">Kaydi Dhammaan (Hal Mar)</button></div><div id="nuur-summary"></div><div class="card"><div class="row between" style="margin-bottom:8px;"><h3 style="margin:0;">Taariikhda Kharashaadka</h3><select id="exp-period" onchange="document.getElementById('exp-date-range').classList.toggle('hidden',this.value!=='custom');renderNuur();" style="width:auto;padding:7px 10px;font-size:13px;"><option value="all">Dhammaan</option><option value="today">Maanta</option><option value="week">Toddobaadkan</option><option value="month">Bishan</option><option value="custom">📅 Dooro Taariikh</option></select></div><div id="exp-date-range" class="grid hidden" style="margin-bottom:8px;"><div><label>Laga bilaabo</label><input id="exp-from" type="date" value="${today}" onchange="renderNuur()" /></div><div><label>Ilaa</label><input id="exp-to" type="date" value="${today}" onchange="renderNuur()" /></div></div><div id="nuur-list"></div></div>`;
    rep.parentNode.insertBefore(sec,rep);const nb=document.createElement('button');nb.id='nav-nuur';nb.className='nav-btn hidden';nb.dataset.tab='nuur';nb.onclick=()=>switchTab('nuur');nb.innerHTML='<span>📁</span><span>Nuur</span>';nav.insertBefore(nb,nu);
  }
  document.querySelectorAll('.nav-btn').forEach(b=>{b.style.fontSize='10px';b.style.padding='6px 3px';b.style.flex='1 0 auto';b.style.minWidth='50px';});
  if(!document.getElementById('nuur-lightbox')){const lb=document.createElement('div');lb.id='nuur-lightbox';lb.className='modal-bg hidden';lb.onclick=()=>lb.classList.add('hidden');lb.innerHTML=`<div style="position:relative;max-width:95vw;max-height:90vh;"><img id="nuur-lb-img" style="max-width:95vw;max-height:85vh;border-radius:12px;" /><button type="button" style="position:absolute;top:8px;right:8px;background:#dc2626;color:#fff;border-radius:50%;width:34px;height:34px;padding:0;">X</button></div>`;document.body.appendChild(lb);}
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(unlockedNow&&!bioBusy&&!pickingFile)lockApp();}else if(pickingFile){setTimeout(()=>{pickingFile=false;},1500);}});
  window.addEventListener('focus',()=>{if(pickingFile)setTimeout(()=>{pickingFile=false;},1000);});
  window.addEventListener('pagehide',()=>{if(unlockedNow&&!bioBusy&&!pickingFile)lockApp();});
  window.addEventListener('online',()=>{updateNetUI();syncOfflineQueue();});window.addEventListener('offline',updateNetUI);
  document.getElementById('currency-sel').value=currency;const k=getSavedKey();if(k)startSupabase(k);else document.getElementById('setup-screen').classList.remove('hidden');
}
