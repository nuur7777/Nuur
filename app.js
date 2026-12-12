var SUPABASE_URL='https://azgzqkmxghswncytlibx.supabase.co';
var sb=sb||null,authBound=authBound||false,authMode=authMode||'login',currentUser=currentUser||null,profile=profile||null,storageInfo=storageInfo||null,expFolderFilter=expFolderFilter||'all';
var profiles=profiles||[],invites=invites||[],batches=batches||[],sales=sales||[],auditLogs=auditLogs||[],expenses=expenses||[],mbPhotos=mbPhotos||[],salePhotos=salePhotos||[];
var currency=localStorage.getItem('nuur_curr')||'$';
var NUUR_FOLDERS=['Nuur','Reerka','Qaaran','Cashuurta','Sadaqo','Wll','Ayuuto','Kiro','Meel la dhisayo','Shaqaale'];

const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fmt=n=>currency+Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const uid=()=>crypto.randomUUID?crypto.randomUUID():'off_'+Date.now()+'_'+Math.random().toString(36).slice(2);
const qKey=()=>'nuur_offline_q_'+(currentUser?currentUser.id:'anon');
const cKey=()=>'nuur_cache_'+(currentUser?currentUser.id:'anon');
const parseP=v=>!v?[]:Array.isArray(v)?v.filter(Boolean):String(v).trim().startsWith('[')?(()=>{try{return JSON.parse(v).filter(Boolean)}catch{return[]}})():[v];
const packP=u=>{const c=[...new Set(u.filter(Boolean))];return !c.length?null:c.length===1?c[0]:JSON.stringify(c);};
function viewPhoto(u){const l=document.getElementById('nuur-lightbox');if(!l)return;document.getElementById('nuur-lb-img').src=u;l.classList.remove('hidden');}
function showAlert(m,t='ok',id='global-alert'){const e=document.getElementById(id);if(!e)return;e.innerHTML=`<div class="alert ${t==='err'?'a-err':t==='warn'?'a-warn':'a-ok'}">${esc(m)}</div>`;if(id==='global-alert')setTimeout(()=>e.innerHTML='',4500);}
function getSavedKey(){if(location.hash&&location.hash.startsWith('#k=')){const k=decodeURIComponent(location.hash.slice(3)).trim().replace(/^['"]|['"]$/g,'');if(k.startsWith('sb_publishable_')||k.startsWith('eyJ')){localStorage.setItem('nuur_sb_key',k);history.replaceState(null,'',location.pathname+location.search);}}return localStorage.getItem('nuur_sb_key')||'';}
function saveSetupKey(){const k=document.getElementById('setup-key').value.trim().replace(/^['"]|['"]$/g,'');if(!k)return showAlert('Fadlan geli Publishable key.','err','setup-msg');if(k.startsWith('sb_secret_'))return showAlert('Ha gelin Secret key! Geli Publishable key.','err','setup-msg');localStorage.setItem('nuur_sb_key',k);startSupabase(k);}
function resetSetupKey(){localStorage.removeItem('nuur_sb_key');location.reload();}
function copyStaffLink(){const u=location.origin+location.pathname+'#k='+encodeURIComponent(getSavedKey());navigator.clipboard.writeText(u).then(()=>showAlert('Link-ga shaqaalaha waa la koobiyeyey!','ok')).catch(()=>prompt('Koobiyeey:',u));}

function startSupabase(key){
  sb=window.supabase.createClient(SUPABASE_URL,key);
  document.getElementById('setup-screen').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
  if(!authBound){authBound=true;sb.auth.onAuthStateChange((_e,s)=>{if(!s){currentUser=null;document.getElementById('auth-screen').classList.remove('hidden');document.getElementById('app-shell').classList.add('hidden');document.getElementById('pending-screen').classList.add('hidden');return;}if(currentUser&&currentUser.id===s.user.id&&!document.getElementById('app-shell').classList.contains('hidden'))return;currentUser=s.user;setTimeout(()=>initApp(),0);});}
}
function changeCurrency(v){currency=v;localStorage.setItem('nuur_curr',v);renderAll();}
function updateNetUI(){const on=navigator.onLine,b=document.getElementById('net-badge');b.textContent=on?'Online':'Offline';b.className='badge '+(on?'b-green':'b-amber');const q=JSON.parse(localStorage.getItem(qKey())||'[]');document.getElementById('sync-cnt').textContent=q.length;document.getElementById('sync-btn').classList.toggle('hidden',!q.length);}
function setAuthMode(m){authMode=m;document.getElementById('signup-name-wrap').classList.toggle('hidden',m==='login');document.getElementById('tab-login').className=m==='login'?'btn-primary':'btn-light';document.getElementById('tab-signup').className=m==='signup'?'btn-primary':'btn-light';document.getElementById('auth-submit').textContent=m==='login'?'Soo Gal':'Is-diiwaangeli';document.getElementById('auth-msg').innerHTML='';}

async function handleAuth(){
  const email=document.getElementById('auth-email').value.trim().toLowerCase(),password=document.getElementById('auth-pass').value,fullName=document.getElementById('auth-name').value.trim();
  if(!email||!password)return showAlert('Fadlan geli Gmail iyo Password.','err','auth-msg');
  if(authMode==='login'){const{error}=await sb.auth.signInWithPassword({email,password});if(error)showAlert('Khalad: '+error.message,'err','auth-msg');}
  else{if(!fullName)return showAlert('Fadlan qor magacaaga buuxa.','err','auth-msg');const{data,error}=await sb.auth.signUp({email,password,options:{data:{full_name:fullName}}});if(error)return showAlert('Khalad: '+error.message,'err','auth-msg');if(!data.session)showAlert('Akoonka waa la abuuray! Fur Gmail-kaaga oo xaqiiji link-ga, kadibna soo gal.','ok','auth-msg');}
}
async function logout(){if(sb)await sb.auth.signOut();location.reload();}

async function initApp(){
  try{
    showAlert('Fadlan sug, xogta waa la furayaa...','warn','auth-msg');
    const r=await sb.from('profiles').select('*').eq('id',currentUser.id).single();
    if(r.error||!r.data){const c=JSON.parse(localStorage.getItem(cKey())||'null');if(!c){document.getElementById('auth-screen').classList.remove('hidden');return showAlert('Khalad: '+(r.error?r.error.message:'Lama helin'),'err','auth-msg');}profile=c.profile;profiles=c.profiles||[];batches=c.batches||[];sales=c.sales||[];expenses=c.expenses||[];}else profile=r.data;
    document.getElementById('auth-screen').classList.add('hidden');
    if(!profile.is_active){document.getElementById('pending-screen').classList.remove('hidden');document.getElementById('pending-email').textContent=profile.email;return;}
    document.getElementById('pending-screen').classList.add('hidden');document.getElementById('app-shell').classList.remove('hidden');
    document.getElementById('hdr-role').textContent=profile.role==='admin'?'Admin':profile.staff_slot;
    document.getElementById('hdr-user').textContent=`${profile.full_name} (${profile.email})`;
    const isA=profile.role==='admin';
    document.getElementById('nav-users').classList.toggle('hidden',!isA);
    const nn=document.getElementById('nav-nuur');if(nn)nn.classList.toggle('hidden',!isA);
    document.getElementById('btn-add-batch').classList.toggle('hidden',!isA&&!profile.can_manage_inventory);
    document.getElementById('sale-form-card').classList.toggle('hidden',!isA&&!profile.can_sell);
    await refreshData();updateNetUI();if(navigator.onLine)await syncOfflineQueue();
  }catch(e){document.getElementById('auth-screen').classList.remove('hidden');showAlert('Khalad: '+(e.message||e),'err','auth-msg');}
}

async function refreshData(){
  if(!navigator.onLine){const c=JSON.parse(localStorage.getItem(cKey())||'null');if(c){profiles=c.profiles;batches=c.batches;sales=c.sales;expenses=c.expenses||[];}applyOffline();return renderAll();}
  const[pr,br,sr]=await Promise.all([sb.from('profiles').select('*').order('created_at'),sb.from('inventory_batches').select('*').order('batch_date',{ascending:true}),sb.from('sales').select('*').order('sale_time',{ascending:false}).limit(1000)]);
  if(pr.data)profiles=pr.data;if(br.data)batches=br.data;if(sr.data)sales=sr.data;
  if(profile.role==='admin'){
    const[ir,ar,st,ex]=await Promise.all([sb.from('user_invites').select('*').order('created_at',{ascending:false}),sb.from('audit_logs').select('*').order('created_at',{ascending:false}).limit(100),sb.rpc('get_storage_usage_rpc'),sb.from('expenses').select('*').order('expense_date',{ascending:false}).order('created_at',{ascending:false}).limit(1000)]);
    if(ir.data)invites=ir.data;if(ar.data)auditLogs=ar.data;if(st.data)storageInfo=st.data;if(ex.data)expenses=ex.data;
  }
  localStorage.setItem(cKey(),JSON.stringify({profile,profiles,batches,sales,expenses}));
  applyOffline();populateFilters();renderAll();
}

function applyOffline(){
  JSON.parse(localStorage.getItem(qKey())||'[]').forEach(i=>{
    if(!sales.some(s=>s.offline_id===i.p_offline_id))sales.unshift({id:i.p_offline_id,offline_id:i.p_offline_id,owner_id:i.p_owner_id,created_by:currentUser.id,product_name:i.p_product_name,purchase_price_group:i.p_purchase_price,jml_summary:'Offline (Sugitaan)',allocations:[],quantity:i.p_qty,unit_price:i.p_unit_price,total_amount:i.p_qty*i.p_unit_price,amount_paid:i.p_amount_paid,profit:(i.p_unit_price-i.p_purchase_price)*i.p_qty,status:'completed',sale_time:i.p_sale_time,photo_url:i.p_photo_url||null,_pending:true});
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
  });return Object.values(m);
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
  populateSaleGroups();
}

function switchTab(t){['dash','inv','sales','nuur','reports','users'].forEach(x=>{const el=document.getElementById('view-'+x);if(el)el.classList.toggle('hidden',x!==t);});document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));renderAll();}
function renderAll(){renderDashboard();renderInventory();populateSaleGroups();renderSalesList();renderReports();if(profile&&profile.role==='admin'){renderNuur();renderUsers();}}
function inPeriod(ds,p){const d=new Date(ds),n=new Date(),st=new Date(n.getFullYear(),n.getMonth(),n.getDate());if(p==='today')return d>=st;if(p==='week'){const w=new Date(st);w.setDate(w.getDate()-7);return d>=w;}if(p==='month')return d.getMonth()===n.getMonth()&&d.getFullYear()===n.getFullYear();return true;}

function barHtml(label,usedBytes,limitMB,extra=''){
  const usedMB=usedBytes/1048576,pct=Math.min(100,(usedMB/limitMB)*100),remMB=Math.max(0,limitMB-usedMB),remPct=Math.max(0,100-pct),clr=pct>85?'#dc2626':pct>60?'#d97706':'#059669';
  return `<div style="margin-bottom:10px;"><div class="row between" style="font-size:13px;"><b>${label}</b><span>La isticmaalay: <b>${usedMB.toFixed(2)} MB</b> (${pct.toFixed(2)}%)</span></div><div style="background:#e2e8f0;height:10px;border-radius:99px;overflow:hidden;margin:5px 0;"><div style="width:${Math.max(1,pct)}%;background:${clr};height:100%;"></div></div><div class="row between" style="font-size:12px;color:#64748b;"><span>Kuu haray: <b style="color:#0f172a;">${remMB.toFixed(1)} MB (${remPct.toFixed(2)}%)</b></span><span>${extra}Xadka Free: ${limitMB} MB</span></div></div>`;
}
function renderStorageCard(){
  if(profile.role!=='admin'||!storageInfo)return '';
  return `<div class="card"><h3 style="margin:0 0 10px;">Kaydka Kuu Banaan (100%)</h3>${barHtml('Sawirrada (Storage)',storageInfo.storage_bytes,1024,storageInfo.photo_count+' sawir | ')}${barHtml('Xisaabaadka & Alaabta (DB)',storageInfo.db_bytes,500,'')}</div>`;
}

function renderDashboard(){
  const isA=profile.role==='admin',myS=isA?sales:sales.filter(s=>s.owner_id===currentUser.id||s.created_by===currentUser.id),myB=isA?batches:batches.filter(b=>b.owner_id===currentUser.id),act=myS.filter(s=>s.status==='completed');
  const sum=(a,k)=>a.reduce((t,x)=>t+Number(x[k]),0),stk=calcStock(myB),low=getGroups(myB).filter(g=>g.totalQty<=5),totExp=isA?sum(expenses,'amount'):0;
  const stf=isA?`<div class="card"><h3 style="margin:0 0 10px;">Iibka & Kaydka Shaqaalaha</h3><div class="grid">${profiles.map(p=>{const ps=act.filter(s=>s.owner_id===p.id||s.created_by===p.id),pb=calcStock(batches.filter(b=>b.owner_id===p.id));return `<div class="kpi"><div class="lbl">${esc(p.staff_slot)}: ${esc(p.full_name)}</div><div class="val">${fmt(sum(ps,'total_amount'))}</div><div class="lbl">Faa'iido: ${fmt(sum(ps,'profit'))}</div><div class="lbl">Alaab taal: ${pb.qty} (${fmt(pb.cost)})</div></div>`;}).join('')}</div></div>`:'';
  const expKpi=isA?`<div class="kpi"><div class="lbl">Kharashka Baxay (Nuur)</div><div class="val" style="color:#dc2626;">${fmt(totExp)}</div></div>`:'';
  document.getElementById('view-dash').innerHTML=`<div class="card"><h3 style="margin:0 0 10px;">${isA?'Dashboard-ka Guud (Admin)':'Dashboard-kaaga ('+esc(profile.staff_slot)+')'}</h3><div class="grid"><div class="kpi"><div class="lbl">Wadarta Iibka</div><div class="val" style="color:#1d4ed8;">${fmt(sum(act,'total_amount'))}</div></div><div class="kpi"><div class="lbl">Wadarta Faa'iidada</div><div class="val" style="color:#059669;">${fmt(sum(act,'profit'))}</div></div>${expKpi}<div class="kpi"><div class="lbl">Wadarta Alaabta Taal</div><div class="val">${stk.qty} xabbo</div></div><div class="kpi"><div class="lbl">Lacag Ahaan (Kaydka)</div><div class="val">${fmt(stk.cost)}</div></div><div class="kpi"><div class="lbl">Iibka Maanta</div><div class="val">${fmt(sum(act.filter(s=>inPeriod(s.sale_time,'today')),'total_amount'))}</div></div><div class="kpi"><div class="lbl">Toddobaadkan</div><div class="val">${fmt(sum(act.filter(s=>inPeriod(s.sale_time,'week')),'total_amount'))}</div></div><div class="kpi"><div class="lbl">Bishan</div><div class="val">${fmt(sum(act.filter(s=>inPeriod(s.sale_time,'month')),'total_amount'))}</div></div></div></div>${stf}${renderStorageCard()}<div class="card"><h3 style="margin:0 0 8px;">Alaabta Dhammaanaysa (Kayd <= 5)</h3>${low.length?low.map(g=>`<div class="row between" style="padding:6px 0;border-bottom:1px solid #f1f5f9;"><span><b>${esc(g.name)}</b> (${g.totalQty} × ${fmt(g.purchase_price)} = <b>${fmt(g.totalCost)}</b>)</span><span class="badge b-red">Haray: ${g.totalQty}</span></div>`).join(''):'<div style="color:#64748b;font-size:13px;">Ma jirto alaab hadda dhammaanaysa.</div>'}</div>`;
}

const thumbsHtml=u=>!u.length?'':`<div class="row" style="margin-top:6px;">${u.map(x=>`<img class="thumb" src="${esc(x)}" onclick="viewPhoto('${esc(x)}')" style="cursor:pointer;" />`).join('')}</div>`;

function renderInventory(){
  const q=(document.getElementById('inv-search').value||'').trim().toLowerCase(),sort=document.getElementById('inv-sort').value,ow=document.getElementById('inv-owner-filter').value||'all',canM=profile.role==='admin'||profile.can_manage_inventory;
  const f=batches.filter(b=>(profile.role==='admin'||profile.can_view_other_staff||b.owner_id===currentUser.id)&&(ow==='all'||b.owner_id===ow)&&(!q||b.name.toLowerCase().includes(q)||b.jml_code.toLowerCase().includes(q)||String(b.purchase_price).includes(q)||String(b.selling_price).includes(q)));
  const gs=getGroups(f);
  if(sort==='az')gs.sort((a,b)=>a.name.localeCompare(b.name,'so'));else if(sort==='low')gs.sort((a,b)=>a.totalQty-b.totalQty);else gs.sort((a,b)=>new Date(b.batches[0].created_at)-new Date(a.batches[0].created_at));
  const stk=calcStock(f),el=document.getElementById('inv-list');
  const sumH=`<div class="card" style="background:#f8fafc;"><div style="font-size:13px;font-weight:800;margin-bottom:8px;">${q?'🔍 Natiijada Raadinta: '+gs.length+' nooc':'Alaabta Kuu Taal (Tiro Ahaan & Lacag Ahaan)'}</div><div class="grid"><div class="kpi" style="background:#fff;"><div class="lbl">Wadarta Alaabta</div><div class="val">${stk.qty} xabbo</div><div class="lbl">${gs.length} nooc</div></div><div class="kpi" style="background:#fff;"><div class="lbl">Lacag Ahaan</div><div class="val" style="color:#1d4ed8;">${fmt(stk.cost)}</div></div></div></div>`;
  if(!gs.length){el.innerHTML=sumH+'<div class="card" style="color:#64748b;">Alaab lama helin.</div>';return;}
  el.innerHTML=sumH+gs.map(g=>`<div class="card"><div class="row between"><div style="flex:1;"><div style="font-weight:800;font-size:16px;">${esc(g.name)}</div><div style="font-size:13px;margin-top:2px;"><b>${g.totalQty} × ${fmt(g.purchase_price)} = ${fmt(g.totalCost)}</b></div><div style="font-size:12px;color:#64748b;">Qiimaha iibka (1 xabbo): ${fmt(g.selling_price)} | ${esc(ownerName(g.owner_id))}</div></div><span class="badge ${g.totalQty<=5?'b-red':'b-green'}" style="font-size:13px;">${g.totalQty} xabbo | ${fmt(g.totalCost)}</span></div>${thumbsHtml(g.photos)}<div style="margin-top:10px;border-top:1px solid #f1f5f9;padding-top:8px;">${g.batches.map(b=>`<div class="row between" style="padding:5px 0;font-size:13px;"><div><span class="badge b-blue">${esc(b.jml_code)}</span> <span style="color:#64748b;">${esc(b.batch_date)}</span> — <b>${b.remaining_qty}</b>/${b.initial_qty} × ${fmt(b.purchase_price)} = <b>${fmt(b.remaining_qty*b.purchase_price)}</b></div>${canM&&(profile.role==='admin'||b.owner_id===currentUser.id)?`<div class="row"><button class="btn-light btn-sm" onclick="openBatchModal('${b.id}')">Beddel</button><button class="btn-red btn-sm" onclick="deleteBatch('${b.id}')">Tirtir</button></div>`:''}</div>`).join('')}</div></div>`).join('');
}

function updateBatchNote(){const q=parseInt(document.getElementById('mb-qty').value,10)||0,b=Number(document.getElementById('mb-buy').value)||0,n=document.getElementById('mb-calc-note');if(n)n.textContent=(q>0&&b>0)?`1 xabbo = ${fmt(b)} | Wadar ${q} xabbo = ${fmt(b*q)}`:'';}
function onTotalOrQty(fromT){const q=parseInt(document.getElementById('mb-qty').value,10)||0,te=document.getElementById('mb-total-buy'),be=document.getElementById('mb-buy'),t=Number(te.value);if(q>0&&te&&te.value!==''&&!isNaN(t)&&t>=0)be.value=(t/q).toFixed(2);else if(!fromT&&q>0&&be.value!==''&&te)te.value=(Number(be.value)*q).toFixed(2);updateBatchNote();}
function onUnitBuy(){const q=parseInt(document.getElementById('mb-qty').value,10)||0,be=document.getElementById('mb-buy'),te=document.getElementById('mb-total-buy');if(q>0&&be.value!==''&&!isNaN(Number(be.value))&&te)te.value=(Number(be.value)*q).toFixed(2);updateBatchNote();}
function renderPrev(id,list,fn){const b=document.getElementById(id);if(b)b.innerHTML=list.map((x,i)=>`<div style="position:relative;display:inline-block;"><img class="thumb" src="${esc(x.preview||x.url)}" onclick="viewPhoto('${esc(x.preview||x.url)}')" /><button type="button" onclick="${fn}(${i})" style="position:absolute;top:-5px;right:-5px;width:20px;height:20px;padding:0;border-radius:50%;background:#dc2626;color:#fff;font-size:11px;">×</button></div>`).join('');}
function removeMbPhoto(i){mbPhotos.splice(i,1);renderPrev('mb-photo-previews',mbPhotos,'removeMbPhoto');}
function removeSalePhoto(i){salePhotos.splice(i,1);renderPrev('sale-photo-previews',salePhotos,'removeSalePhoto');}
async function pickPhotos(inp,list,cid,fn){for(const f of Array.from(inp.files||[])){const bl=await compressImg(f);list.push({blob:bl,preview:URL.createObjectURL(bl)});}inp.value='';renderPrev(cid,list,fn);}

function openBatchModal(id=null){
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
  mbPhotos=b?parseP(b.photo_url).map(u=>({url:u,preview:u})):[];renderPrev('mb-photo-previews',mbPhotos,'removeMbPhoto');
  const te=document.getElementById('mb-total-buy');if(te)te.value=b?(Number(b.purchase_price)*Number(b.remaining_qty)).toFixed(2):'';
  updateBatchNote();document.getElementById('modal-batch').classList.remove('hidden');
}
function closeModal(id){document.getElementById(id).classList.add('hidden');}
function compressImg(f){return new Promise(r=>{const img=new Image();img.onload=()=>{let w=img.width,h=img.height,m=800;if(w>m||h>m){if(w>h){h=Math.round(h*m/w);w=m;}else{w=Math.round(w*m/h);h=m;}}const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);c.toBlob(b=>r(b),'image/jpeg',0.72);};img.src=URL.createObjectURL(f);});}

async function uploadList(list,folder){
  const u=[];for(let i=0;i<list.length;i++){if(list[i].url){u.push(list[i].url);continue;}const p=`${folder}/${Date.now()}_${i}_${Math.random().toString(36).slice(2,5)}.jpg`;const{error}=await sb.storage.from('product-photos').upload(p,list[i].blob,{contentType:'image/jpeg'});if(error)throw new Error(error.message);u.push(sb.storage.from('product-photos').getPublicUrl(p).data.publicUrl);}return packP(u);
}

async function saveBatch(){
  if(!navigator.onLine)return alert('Internet ayaa loo baahan yahay.');
  const id=document.getElementById('mb-id').value,owner_id=profile.role==='admin'?document.getElementById('mb-owner').value:currentUser.id;
  const name=document.getElementById('mb-name').value.trim(),jml_code=document.getElementById('mb-jml').value.trim(),batch_date=document.getElementById('mb-date').value;
  const purchase_price=Number(document.getElementById('mb-buy').value),selling_price=Number(document.getElementById('mb-sell').value),qty=parseInt(document.getElementById('mb-qty').value,10);
  if(!name||!jml_code||isNaN(purchase_price)||isNaN(selling_price)||isNaN(qty))return alert('Buuxi dhammaan meelaha muhiimka ah.');
  let photo_url=null;try{photo_url=await uploadList(mbPhotos,owner_id);}catch(e){return alert(e.message);}
  if(id){const{error}=await sb.from('inventory_batches').update({owner_id,name,jml_code,batch_date,purchase_price,selling_price,remaining_qty:qty,photo_url,updated_at:new Date().toISOString()}).eq('id',id);if(error)return alert(error.message);await sb.from('audit_logs').insert({actor_id:currentUser.id,actor_email:profile.email,action:'EDIT_BATCH',entity_type:'inventory_batches',entity_id:id,details:{name,jml_code,qty}});}
  else{const{data,error}=await sb.from('inventory_batches').insert({owner_id,name,jml_code,batch_date,purchase_price,selling_price,initial_qty:qty,remaining_qty:qty,photo_url}).select().single();if(error)return alert(error.message);await sb.from('audit_logs').insert({actor_id:currentUser.id,actor_email:profile.email,action:'ADD_BATCH',entity_type:'inventory_batches',entity_id:data.id,details:{name,jml_code,qty}});}
  closeModal('modal-batch');showAlert('Alaabta waa la kaydiyey!','ok');await refreshData();
}

async function deleteBatch(id){
  if(!confirm('Ma hubtaa inaad tirtirto JML-kan?'))return;
  const b=batches.find(x=>x.id===id),{error}=await sb.from('inventory_batches').delete().eq('id',id);if(error)return alert(error.message);
  await sb.from('audit_logs').insert({actor_id:currentUser.id,actor_email:profile.email,action:'DELETE_BATCH',entity_type:'inventory_batches',entity_id:id,details:{name:b?.name,jml:b?.jml_code}});
  showAlert('JML-ka waa la tirtiray.','ok');await refreshData();
}

function populateSaleGroups(){
  const so=document.getElementById('sale-owner-sel'),oid=so?so.value:currentUser.id;
  const q=(document.getElementById('sale-search')?.value||'').trim().toLowerCase();
  const gs=getGroups(batches.filter(b=>b.owner_id===oid&&b.remaining_qty>0)).filter(g=>!q||g.name.toLowerCase().includes(q)||g.batches.some(b=>b.jml_code.toLowerCase().includes(q))).sort((a,b)=>a.name.localeCompare(b.name,'so'));
  document.getElementById('sale-group-sel').innerHTML=gs.length?gs.map(g=>`<option value="${esc(g.key)}">${esc(g.name)} — Iibsi: ${fmt(g.purchase_price)} (Kayd: ${g.totalQty})</option>`).join(''):`<option value="">${q?'🔍 Alaabtaas lama helin':'Kayd bannaan ma jiro'}</option>`;
  onSaleGroupSelect();
}
function onSaleGroupSelect(){
  const g=getGroups(batches).find(x=>x.key===document.getElementById('sale-group-sel').value),p=document.getElementById('sale-group-preview');
  if(!g){p.innerHTML='';document.getElementById('sale-calc-info').innerHTML='';return;}
  document.getElementById('sale-price').value=g.selling_price;
  p.innerHTML=`<div style="width:100%">${thumbsHtml(g.photos)}<div style="font-size:12px;color:#475569;margin-top:4px;"><div><b>Kaydka Guud:</b> ${g.totalQty} xabbo</div><div><b>JML:</b> ${esc(g.batches.filter(b=>b.remaining_qty>0).map(b=>b.jml_code+': '+b.remaining_qty).join(' | '))}</div></div></div>`;
  calcSalePreview();
}
function calcSalePreview(){
  const g=getGroups(batches).find(x=>x.key===document.getElementById('sale-group-sel').value);if(!g)return;
  const q=parseInt(document.getElementById('sale-qty').value,10)||0,pr=Number(document.getElementById('sale-price').value)||0,tot=q*pr;
  document.getElementById('sale-paid').value=tot.toFixed(2);
  document.getElementById('sale-calc-info').innerHTML=`Wadar: <span style="color:#1d4ed8;">${fmt(tot)}</span> | Faa'iido: <span style="color:#059669;">${fmt((pr-g.purchase_price)*q)}</span>`;
}
async function submitSale(){
  const g=getGroups(batches).find(x=>x.key===document.getElementById('sale-group-sel').value);if(!g)return alert('Dooro alaab.');
  const q=parseInt(document.getElementById('sale-qty').value,10),up=Number(document.getElementById('sale-price').value),pd=Number(document.getElementById('sale-paid').value);
  if(!q||q<=0)return alert('Tiradu waa inay ka badnaataa 0.');if(q>g.totalQty)return alert(`Kaydka (${g.totalQty}) kuma filna ${q}!`);
  let p_photo_url=null;if(salePhotos.length&&navigator.onLine){try{p_photo_url=await uploadList(salePhotos,'sales/'+g.owner_id);}catch(e){return alert(e.message);}}
  const pay={p_owner_id:g.owner_id,p_product_name:g.name,p_purchase_price:g.purchase_price,p_qty:q,p_unit_price:up,p_amount_paid:pd,p_sale_time:new Date().toISOString(),p_offline_id:uid(),p_photo_url};
  if(!navigator.onLine){const ar=JSON.parse(localStorage.getItem(qKey())||'[]');ar.push(pay);localStorage.setItem(qKey(),JSON.stringify(ar));updateNetUI();applyOffline();renderAll();return showAlert('Offline baa lagu kaydiyey!','warn');}
  const{error}=await sb.rpc('record_sale_rpc',pay);if(error)return alert('Khalad: '+error.message);
  salePhotos=[];renderPrev('sale-photo-previews',salePhotos,'removeSalePhoto');const ss=document.getElementById('sale-search');if(ss)ss.value='';showAlert('Iibka waa la diiwaangeliyey!','ok');await refreshData();
}

function renderSalesList(){
  const q=(document.getElementById('sales-search').value||'').trim().toLowerCase();
  const list=sales.filter(s=>(profile.role==='admin'||profile.can_view_other_staff||s.owner_id===currentUser.id||s.created_by===currentUser.id)&&(!q||s.product_name.toLowerCase().includes(q)||s.jml_summary.toLowerCase().includes(q)));
  const el=document.getElementById('sales-list');if(!list.length){el.innerHTML='<div style="color:#64748b;font-size:13px;">Weli iib lama samayn.</div>';return;}
  el.innerHTML=list.slice(0,80).map(s=>{const canE=s.status==='completed'&&!s._pending&&(profile.role==='admin'||((s.owner_id===currentUser.id||s.created_by===currentUser.id)&&profile.can_edit_own_sales));return `<div style="border-bottom:1px solid #f1f5f9;padding:10px 0;"><div class="row between"><div><b>${esc(s.product_name)}</b> × ${s.quantity} <span class="badge ${s.status==='completed'?'b-green':'b-red'}">${s.status==='completed'?'La iibiyey':'La celiyey'}</span>${s._pending?' <span class="badge b-amber">Offline</span>':''}</div><b>${fmt(s.total_amount)}</b></div><div style="font-size:12px;color:#64748b;margin-top:3px;">JML: ${esc(s.jml_summary)} | Faa'iido: ${fmt(s.profit)} | ${new Date(s.sale_time).toLocaleString()} | ${esc(ownerName(s.created_by))}</div>${thumbsHtml(parseP(s.photo_url))}${canE?`<div class="row" style="margin-top:6px;"><button class="btn-amber btn-sm" onclick="openEditSale('${s.id}')">Beddel</button><button class="btn-red btn-sm" onclick="returnSale('${s.id}')">Undo / Celi</button></div>`:''}</div>`;}).join('');
}
function openEditSale(id){const s=sales.find(x=>x.id===id);document.getElementById('es-id').value=id;document.getElementById('es-info').textContent=`${s.product_name} (${s.jml_summary})`;document.getElementById('es-qty').value=s.quantity;document.getElementById('es-price').value=s.unit_price;document.getElementById('es-paid').value=s.amount_paid;document.getElementById('modal-edit-sale').classList.remove('hidden');}
async function saveEditSale(){const{error}=await sb.rpc('edit_sale_rpc',{p_sale_id:document.getElementById('es-id').value,p_new_qty:parseInt(document.getElementById('es-qty').value,10),p_new_unit_price:Number(document.getElementById('es-price').value),p_new_amount_paid:Number(document.getElementById('es-paid').value)});if(error)return alert(error.message);closeModal('modal-edit-sale');showAlert('Iibka waa la saxay!','ok');await refreshData();}
async function returnSale(p_sale_id){if(!confirm('Ma hubtaa inaad celiso iibkan?'))return;const{error}=await sb.rpc('return_sale_rpc',{p_sale_id});if(error)return alert(error.message);showAlert('Iibka waa la celiyey!','ok');await refreshData();}

function setExpFolder(f){expFolderFilter=f;renderNuur();}
function calcBulkExp(){
  let t=0;NUUR_FOLDERS.forEach((_,i)=>{const v=Number(document.getElementById('exp-b-'+i)?.value);if(v>0)t+=v;});
  const el=document.getElementById('exp-bulk-tot');if(el)el.textContent='Wadarta Hadda: '+fmt(t);
}
async function saveBulkExpenses(){
  if(!navigator.onLine)return alert('Internet ayaa loo baahan yahay.');
  const dt=document.getElementById('exp-bulk-date').value||new Date().toISOString().slice(0,10),rows=[];
  NUUR_FOLDERS.forEach((f,i)=>{
    const amt=Number(document.getElementById('exp-b-'+i).value),note=(document.getElementById('exp-n-'+i).value||'').trim();
    if(amt>0)rows.push({owner_id:currentUser.id,folder:f,amount:amt,note:note||null,expense_date:dt});
  });
  if(!rows.length)return alert('Fadlan geli ugu yaraan hal lacag.');
  const btn=document.getElementById('exp-bulk-btn');btn.disabled=true;
  const{error}=await sb.from('expenses').insert(rows);btn.disabled=false;
  if(error)return alert(error.message);
  await sb.from('audit_logs').insert({actor_id:currentUser.id,actor_email:profile.email,action:'ADD_BULK_EXPENSES',entity_type:'expenses',details:{count:rows.length,total:rows.reduce((a,r)=>a+r.amount,0)}});
  NUUR_FOLDERS.forEach((_,i)=>{document.getElementById('exp-b-'+i).value='';document.getElementById('exp-n-'+i).value='';});
  calcBulkExp();showAlert(rows.length+' kharash waa la wada kaydiyey!','ok');await refreshData();
}
function editExpense(id){
  const e=expenses.find(x=>x.id===id);if(!e)return;
  document.getElementById('ee-id').value=e.id;document.getElementById('ee-folder').value=e.folder;
  document.getElementById('ee-amt').value=e.amount;document.getElementById('ee-note').value=e.note||'';document.getElementById('ee-date').value=e.expense_date;
  document.getElementById('exp-edit-card').classList.remove('hidden');window.scrollTo({top:0,behavior:'smooth'});
}
function cancelEditExp(){document.getElementById('exp-edit-card').classList.add('hidden');}
async function updateExpense(){
  const id=document.getElementById('ee-id').value,folder=document.getElementById('ee-folder').value,amount=Number(document.getElementById('ee-amt').value),note=(document.getElementById('ee-note').value||'').trim(),expense_date=document.getElementById('ee-date').value;
  if(!amount||amount<=0)return alert('Geli lacag sax ah.');
  const{error}=await sb.from('expenses').update({folder,amount,note,expense_date}).eq('id',id);if(error)return alert(error.message);
  await sb.from('audit_logs').insert({actor_id:currentUser.id,actor_email:profile.email,action:'EDIT_EXPENSE',entity_type:'expenses',entity_id:id,details:{folder,amount}});
  cancelEditExp();showAlert('Kharashka waa la saxay!','ok');await refreshData();
}
async function deleteExpense(id){
  if(!confirm('Ma tirtirtaa kharashkan?'))return;
  const e=expenses.find(x=>x.id===id),{error}=await sb.from('expenses').delete().eq('id',id);if(error)return alert(error.message);
  await sb.from('audit_logs').insert({actor_id:currentUser.id,actor_email:profile.email,action:'DELETE_EXPENSE',entity_type:'expenses',entity_id:id,details:{folder:e?.folder,amount:e?.amount}});
  await refreshData();
}
function renderNuur(){
  const sumEl=document.getElementById('nuur-summary'),listEl=document.getElementById('nuur-list');if(!sumEl||!listEl)return;
  const per=document.getElementById('exp-period')?.value||'all',filtered=expenses.filter(e=>inPeriod(e.expense_date+'T12:00:00',per)),grand=filtered.reduce((a,e)=>a+Number(e.amount),0);
  const totals=NUUR_FOLDERS.map((f,idx)=>{const items=filtered.filter(e=>e.folder===f);return{idx:idx+1,folder:f,tot:items.reduce((a,e)=>a+Number(e.amount),0),cnt:items.length};});
  const top=[...totals].sort((a,b)=>b.tot-a.tot)[0];
  sumEl.innerHTML=`<div class="card" style="background:#f8fafc;"><div class="grid" style="margin-bottom:10px;"><div class="kpi" style="background:#fff;"><div class="lbl">Wadarta Lacagta Baxday</div><div class="val" style="color:#dc2626;">${fmt(grand)}</div></div><div class="kpi" style="background:#fff;"><div class="lbl">Meesha Ugu Badan</div><div class="val" style="font-size:17px;color:#d97706;">${top&&top.tot>0?esc(top.folder)+' ('+fmt(top.tot)+')':'Weli ma jirto'}</div><div class="lbl">${top&&grand>0?((top.tot/grand)*100).toFixed(1)+'% wadarta':''}</div></div></div><div class="grid">${totals.map(t=>{const pct=grand>0?(t.tot/grand)*100:0,act=expFolderFilter===t.folder;return `<div class="kpi" onclick="setExpFolder('${esc(t.folder)}')" style="cursor:pointer;background:#fff;border:2px solid ${act?'#1d4ed8':'#e2e8f0'};"><div class="lbl">${t.idx}. 📁 ${esc(t.folder)}</div><div class="val" style="font-size:18px;">${fmt(t.tot)}</div><div class="lbl">${t.cnt} jeer • ${pct.toFixed(0)}%</div></div>`;}).join('')}</div>${expFolderFilter!=='all'?`<button class="btn-light btn-sm" style="margin-top:8px;" onclick="setExpFolder('all')">Tus Dhammaan (10-ka Folder)</button>`:''}</div>`;
  const shown=filtered.filter(e=>expFolderFilter==='all'||e.folder===expFolderFilter);
  if(!shown.length){listEl.innerHTML='<div style="color:#64748b;font-size:13px;">Weli kharash laguma qorin.</div>';return;}
  listEl.innerHTML=shown.map(e=>`<div style="border-bottom:1px solid #f1f5f9;padding:9px 0;"><div class="row between"><div><span class="badge b-amber">${esc(e.folder)}</span> <span style="font-size:12px;color:#64748b;">${esc(e.expense_date)}</span></div><b style="color:#dc2626;">${fmt(e.amount)}</b></div>${e.note?`<div style="font-size:13px;margin-top:3px;color:#334155;">${esc(e.note)}</div>`:''}<div class="row" style="margin-top:5px;"><button class="btn-light btn-sm" onclick="editExpense('${e.id}')">Beddel</button><button class="btn-red btn-sm" onclick="deleteExpense('${e.id}')">Tirtir</button></div></div>`).join('');
}

function renderReports(){
  const per=document.getElementById('rep-period').value,stf=document.getElementById('rep-staff').value||'all';
  const fs=sales.filter(s=>s.status==='completed'&&inPeriod(s.sale_time,per)&&(profile.role==='admin'?(stf==='all'||s.owner_id===stf||s.created_by===stf):(s.owner_id===currentUser.id||s.created_by===currentUser.id)));
  const fb=batches.filter(b=>b.remaining_qty>0&&(profile.role==='admin'?(stf==='all'||b.owner_id===stf):b.owner_id===currentUser.id));
  const fg=getGroups(fb).sort((a,b)=>a.name.localeCompare(b.name,'so')),stk=calcStock(fb),rev=fs.reduce((a,s)=>a+Number(s.total_amount),0),prf=fs.reduce((a,s)=>a+Number(s.profit),0);
  const fExp=expenses.filter(e=>inPeriod(e.expense_date+'T12:00:00',per)),totExp=fExp.reduce((a,e)=>a+Number(e.amount),0);
  const expRep=profile.role==='admin'?`<div class="card"><h3 style="margin:0 0 8px;">Kharashaadka Nuur (${fmt(totExp)})</h3><div class="table-wrap"><table><tr><th>Folder</th><th>Tiro</th><th>Wadar</th></tr>${NUUR_FOLDERS.map(f=>{const x=fExp.filter(e=>e.folder===f);return `<tr><td>${esc(f)}</td><td>${x.length}</td><td><b>${fmt(x.reduce((a,e)=>a+Number(e.amount),0))}</b></td></tr>`;}).join('')}</table></div></div>`:'';
  const aud=profile.role==='admin'?`<div class="card"><h3 style="margin:0 0 8px;">Raadraaca Isbeddellada</h3><div class="table-wrap"><table><tr><th>Wakhti</th><th>Qofka</th><th>Falka</th><th>Faahfaahin</th></tr>${auditLogs.slice(0,30).map(a=>`<tr><td>${new Date(a.created_at).toLocaleString()}</td><td>${esc(a.actor_email)}</td><td><span class="badge b-blue">${esc(a.action)}</span></td><td>${esc(JSON.stringify(a.details))}</td></tr>`).join('')}</table></div></div>`:'';
  document.getElementById('rep-content').innerHTML=`<div class="card"><h3 style="margin:0 0 10px;">Warbixinta Iibka</h3><div class="grid"><div class="kpi"><div class="lbl">Iibka</div><div class="val">${fmt(rev)}</div></div><div class="kpi"><div class="lbl">Asalka</div><div class="val">${fmt(rev-prf)}</div></div><div class="kpi"><div class="lbl">Faa'iidada</div><div class="val" style="color:${prf>=0?'#059669':'#dc2626'};">${fmt(prf)}</div></div></div></div>${expRep}<div class="card"><h3 style="margin:0 0 10px;">Alaabta Taal (Tiro & Lacag)</h3><div class="grid" style="margin-bottom:10px;"><div class="kpi"><div class="lbl">Wadarta Alaabta</div><div class="val">${stk.qty} xabbo</div></div><div class="kpi"><div class="lbl">Lacag Ahaan</div><div class="val" style="color:#1d4ed8;">${fmt(stk.cost)}</div></div></div><div class="table-wrap"><table><tr><th>Alaabta</th><th>Tiro</th><th>Qiime</th><th>Lacag Ahaan</th></tr>${fg.map(g=>`<tr><td>${esc(g.name)}</td><td>${g.totalQty}</td><td>${fmt(g.purchase_price)}</td><td><b>${fmt(g.totalCost)}</b></td></tr>`).join('')}</table></div></div><div class="card"><h3 style="margin:0 0 8px;">Liiska Iibka (${fs.length})</h3><div class="table-wrap"><table><tr><th>Taariikh</th><th>Alaabta</th><th>JML</th><th>Tiro</th><th>Wadar</th><th>Faa'iido</th></tr>${fs.map(s=>`<tr><td>${new Date(s.sale_time).toLocaleDateString()}</td><td>${esc(s.product_name)}</td><td>${esc(s.jml_summary)}</td><td>${s.quantity}</td><td>${fmt(s.total_amount)}</td><td>${fmt(s.profit)}</td></tr>`).join('')}</table></div></div>${aud}`;
}

function exportCSV(){const r=[['Taariikh','Alaabta','JML','Tiro','Qiime','Wadar','Faa\'iido','Xaaladda','Shaqaalaha']];sales.forEach(s=>r.push([new Date(s.sale_time).toISOString(),s.product_name,s.jml_summary,s.quantity,s.unit_price,s.total_amount,s.profit,s.status,ownerName(s.created_by)]));const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+r.map(x=>x.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n')],{type:'text/csv;charset=utf-8;'}));a.download=`NUUR_${new Date().toISOString().slice(0,10)}.csv`;a.click();}
function exportJSON(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({exported_at:new Date().toISOString(),profiles,batches,sales,expenses},null,2)],{type:'application/json'}));a.download=`NUUR_Backup_${new Date().toISOString().slice(0,10)}.json`;a.click();}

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
  ['setup-screen','auth-screen','pending-screen','app-shell','modal-batch','modal-edit-sale'].forEach(id=>{const e=document.querySelectorAll('#'+id);for(let i=1;i<e.length;i++)e[i].remove();});
  const invS=document.getElementById('inv-search');
  if(invS&&!document.getElementById('inv-search-clr')){invS.placeholder='🔍 Raadi alaab (Magac, JML, Qiime)...';invS.style.border='2px solid #93c5fd';const clr=document.createElement('button');clr.id='inv-search-clr';clr.type='button';clr.className='btn-light btn-sm';clr.textContent='×';clr.onclick=()=>{invS.value='';renderInventory();};invS.parentNode.insertBefore(clr,invS.nextSibling);}
  const sgs=document.getElementById('sale-group-sel');
  if(sgs&&!document.getElementById('sale-search')){const sw=document.createElement('div');sw.innerHTML=`<label>🔍 Raadi Alaabta Aad Iibinayso</label><div class="row" style="gap:6px;"><input id="sale-search" type="text" placeholder="🔍 Qor magaca alaabta ama JML..." oninput="populateSaleGroups()" style="flex:1;border:2px solid #93c5fd;" /><button type="button" class="btn-light btn-sm" onclick="document.getElementById('sale-search').value='';populateSaleGroups();">×</button></div>`;sgs.parentNode.insertBefore(sw,sgs.previousElementSibling);}
  const be=document.getElementById('mb-buy');
  if(be&&!document.getElementById('mb-total-buy')){
    const w=document.createElement('div');w.innerHTML=`<label>Wadarta Lacagta Jumlada (Isagaa xabbadda u qaybinaya)</label><input id="mb-total-buy" type="number" step="0.01" placeholder="Tusaale: 2 (oo 12 xabbo ah)" /><div id="mb-calc-note" style="font-size:12px;color:#059669;font-weight:700;margin-top:4px;"></div>`;
    const g=be.closest('.grid');g.parentNode.insertBefore(w,g);if(be.previousElementSibling)be.previousElementSibling.textContent='Qiimaha Iibsiga (1 Xabbo)';
    document.getElementById('mb-total-buy').oninput=()=>onTotalOrQty(true);document.getElementById('mb-qty').oninput=()=>onTotalOrQty(false);be.oninput=onUnitBuy;
  }
  const mp=document.getElementById('mb-photo');
  if(mp&&!document.getElementById('mb-photo-previews')){mp.multiple=true;const p=document.createElement('div');p.id='mb-photo-previews';p.className='row';p.style.marginTop='8px';mp.parentNode.insertBefore(p,mp.nextSibling);mp.onchange=()=>pickPhotos(mp,mbPhotos,'mb-photo-previews','removeMbPhoto');}
  const sc=document.getElementById('sale-form-card');
  if(sc&&!document.getElementById('sale-photo')){const btn=sc.querySelector('button.btn-green'),d=document.createElement('div');d.style.marginBottom='10px';d.innerHTML=`<label>Sawirrada Iibka (Ikhtiyaari - Sawirro badan)</label><input id="sale-photo" type="file" accept="image/*" multiple /><div id="sale-photo-previews" class="row" style="margin-top:8px;"></div>`;sc.insertBefore(d,btn);document.getElementById('sale-photo').onchange=()=>pickPhotos(document.getElementById('sale-photo'),salePhotos,'sale-photo-previews','removeSalePhoto');}
  if(!document.getElementById('view-nuur')){
    const rep=document.getElementById('view-reports'),sec=document.createElement('section');sec.id='view-nuur';sec.className='hidden';
    const today=new Date().toISOString().slice(0,10);
    const bulkRows=NUUR_FOLDERS.map((f,i)=>`<div style="border-bottom:1px solid #f1f5f9;padding:7px 0;"><div style="font-size:13px;font-weight:700;margin-bottom:4px;">${i+1}. 📁 ${f}</div><div class="row"><input id="exp-b-${i}" type="number" step="0.01" placeholder="Lacagta $" oninput="calcBulkExp()" style="flex:1;min-width:110px;padding:8px;" /><input id="exp-n-${i}" type="text" placeholder="Faahfaahin (ikhtiyaari)" style="flex:2;min-width:140px;padding:8px;" /></div></div>`).join('');
    sec.innerHTML=`<div id="exp-edit-card" class="card hidden" style="border:2px solid #d97706;"><h3 style="margin:0 0 8px;">Wax Ka Beddel Kharashka</h3><input type="hidden" id="ee-id" /><div class="grid"><div><label>Folder</label><select id="ee-folder">${NUUR_FOLDERS.map((f,i)=>`<option value="${f}">${i+1}. ${f}</option>`).join('')}</select></div><div><label>Lacagta</label><input id="ee-amt" type="number" step="0.01" /></div></div><div class="grid"><div><label>Faahfaahin</label><input id="ee-note" type="text" /></div><div><label>Taariikhda</label><input id="ee-date" type="date" /></div></div><div class="row" style="margin-top:10px;"><button class="btn-amber" style="flex:1;" onclick="updateExpense()">Cusbooneysii</button><button class="btn-light" onclick="cancelEditExp()">Jooji</button></div></div><div class="card"><div class="row between"><h3 style="margin:0;">📁 Nuur — Gali 10-ka Hal Mar</h3><input id="exp-bulk-date" type="date" value="${today}" style="width:auto;padding:6px 8px;font-size:13px;" /></div>${bulkRows}<div id="exp-bulk-tot" style="margin:10px 0;font-size:14px;font-weight:800;color:#dc2626;">Wadarta Hadda: $0.00</div><button id="exp-bulk-btn" class="btn-primary" style="width:100%;" onclick="saveBulkExpenses()">Kaydi Dhammaan (Hal Mar)</button></div><div id="nuur-summary"></div><div class="card"><div class="row between" style="margin-bottom:8px;"><h3 style="margin:0;">Taariikhda Kharashaadka</h3><select id="exp-period" onchange="renderNuur()" style="width:auto;padding:7px 10px;font-size:13px;"><option value="all">Dhammaan</option><option value="today">Maanta</option><option value="week">Toddobaadkan</option><option value="month">Bishan</option></select></div><div id="nuur-list"></div></div>`;
    rep.parentNode.insertBefore(sec,rep);
    const nav=document.querySelector('.nav-bar'),nu=document.getElementById('nav-users'),nb=document.createElement('button');
    nb.id='nav-nuur';nb.className='nav-btn hidden';nb.dataset.tab='nuur';nb.onclick=()=>switchTab('nuur');nb.innerHTML='<span>📁</span><span>Nuur</span>';
    nav.insertBefore(nb,nu);
    document.querySelectorAll('.nav-btn').forEach(b=>{b.style.fontSize='10px';b.style.padding='6px 4px';});
  }
  if(!document.getElementById('nuur-lightbox')){const lb=document.createElement('div');lb.id='nuur-lightbox';lb.className='modal-bg hidden';lb.onclick=()=>lb.classList.add('hidden');lb.innerHTML=`<div style="position:relative;max-width:95vw;max-height:90vh;"><img id="nuur-lb-img" style="max-width:95vw;max-height:85vh;border-radius:12px;" /><button type="button" style="position:absolute;top:8px;right:8px;background:#dc2626;color:#fff;border-radius:50%;width:34px;height:34px;padding:0;">X</button></div>`;document.body.appendChild(lb);}
  window.addEventListener('online',()=>{updateNetUI();syncOfflineQueue();});window.addEventListener('offline',updateNetUI);
  document.getElementById('currency-sel').value=currency;const k=getSavedKey();if(k)startSupabase(k);else document.getElementById('setup-screen').classList.remove('hidden');
}
