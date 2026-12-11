var SUPABASE_URL = 'https://azgzqkmxghswncytlibx.supabase.co';
var sb = sb || null, authBound = authBound || false, authMode = authMode || 'login';
var currentUser = currentUser || null, profile = profile || null;
var profiles = profiles || [], invites = invites || [], batches = batches || [], sales = sales || [], auditLogs = auditLogs || [];
var mbPhotos = mbPhotos || [], salePhotos = salePhotos || [];
var currency = localStorage.getItem('nuur_curr') || '$';

function esc(s) { return String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
function fmt(n) { return currency + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function uid() { return (crypto.randomUUID ? crypto.randomUUID() : 'off_' + Date.now() + '_' + Math.random().toString(36).slice(2)); }
function queueKey() { return 'nuur_offline_q_' + (currentUser ? currentUser.id : 'anon'); }
function cacheKey() { return 'nuur_cache_' + (currentUser ? currentUser.id : 'anon'); }

function parsePhotos(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.filter(Boolean);
  const s = String(val).trim();
  if (s.startsWith('[')) { try { return JSON.parse(s).filter(Boolean); } catch { return []; } }
  return s ? [s] : [];
}

function packPhotos(urls) {
  const clean = [...new Set(urls.filter(Boolean))];
  if (!clean.length) return null;
  return clean.length === 1 ? clean[0] : JSON.stringify(clean);
}

function viewPhoto(url) {
  const lb = document.getElementById('nuur-lightbox');
  if (!lb) return;
  document.getElementById('nuur-lb-img').src = url;
  lb.classList.remove('hidden');
}

function showAlert(msg, type = 'ok', target = 'global-alert') {
  const el = document.getElementById(target);
  if (!el) return;
  el.innerHTML = `<div class="alert ${type === 'err' ? 'a-err' : type === 'warn' ? 'a-warn' : 'a-ok'}">${esc(msg)}</div>`;
  if (target === 'global-alert') setTimeout(() => { el.innerHTML = ''; }, 4500);
}

function getSavedKey() {
  if (location.hash && location.hash.startsWith('#k=')) {
    const k = decodeURIComponent(location.hash.slice(3)).trim().replace(/^['"]|['"]$/g, '');
    if (k.startsWith('sb_publishable_') || k.startsWith('eyJ')) {
      localStorage.setItem('nuur_sb_key', k);
      history.replaceState(null, '', location.pathname + location.search);
    }
  }
  return localStorage.getItem('nuur_sb_key') || '';
}

function saveSetupKey() {
  const k = document.getElementById('setup-key').value.trim().replace(/^['"]|['"]$/g, '');
  if (!k) return showAlert('Fadlan geli Publishable key.', 'err', 'setup-msg');
  if (k.startsWith('sb_secret_')) return showAlert('Ha gelin Secret key! Geli Publishable key (sb_publishable_...).', 'err', 'setup-msg');
  localStorage.setItem('nuur_sb_key', k);
  startSupabase(k);
}

function resetSetupKey() { localStorage.removeItem('nuur_sb_key'); location.reload(); }

function copyStaffLink() {
  const url = location.origin + location.pathname + '#k=' + encodeURIComponent(getSavedKey());
  navigator.clipboard.writeText(url)
    .then(() => showAlert('Link-ga shaqaalaha waa la koobiyeyey! U dir WhatsApp-ka Shaqaale 1 & 2.', 'ok'))
    .catch(() => prompt('Koobiyeey link-gan:', url));
}

function startSupabase(key) {
  sb = window.supabase.createClient(SUPABASE_URL, key);
  document.getElementById('setup-screen').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
  if (!authBound) {
    authBound = true;
    sb.auth.onAuthStateChange((_ev, session) => {
      if (!session) {
        currentUser = null;
        document.getElementById('auth-screen').classList.remove('hidden');
        document.getElementById('app-shell').classList.add('hidden');
        document.getElementById('pending-screen').classList.add('hidden');
        return;
      }
      if (currentUser && currentUser.id === session.user.id && !document.getElementById('app-shell').classList.contains('hidden')) return;
      currentUser = session.user;
      setTimeout(() => { initApp(); }, 0);
    });
  }
}

function changeCurrency(val) { currency = val; localStorage.setItem('nuur_curr', val); renderAll(); }

function updateNetUI() {
  const online = navigator.onLine;
  const b = document.getElementById('net-badge');
  b.textContent = online ? 'Online' : 'Offline';
  b.className = 'badge ' + (online ? 'b-green' : 'b-amber');
  const q = JSON.parse(localStorage.getItem(queueKey()) || '[]');
  document.getElementById('sync-cnt').textContent = q.length;
  document.getElementById('sync-btn').classList.toggle('hidden', q.length === 0);
}

function setAuthMode(m) {
  authMode = m;
  document.getElementById('signup-name-wrap').classList.toggle('hidden', m === 'login');
  document.getElementById('tab-login').className = m === 'login' ? 'btn-primary' : 'btn-light';
  document.getElementById('tab-signup').className = m === 'signup' ? 'btn-primary' : 'btn-light';
  document.getElementById('auth-submit').textContent = m === 'login' ? 'Soo Gal' : 'Is-diiwaangeli';
  document.getElementById('auth-msg').innerHTML = '';
}

async function handleAuth() {
  const email = document.getElementById('auth-email').value.trim().toLowerCase();
  const password = document.getElementById('auth-pass').value;
  const fullName = document.getElementById('auth-name').value.trim();
  if (!email || !password) return showAlert('Fadlan geli Gmail iyo Password.', 'err', 'auth-msg');
  if (authMode === 'login') {
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return showAlert('Khalad: ' + error.message, 'err', 'auth-msg');
  } else {
    if (!fullName) return showAlert('Fadlan qor magacaaga buuxa.', 'err', 'auth-msg');
    const { data, error } = await sb.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
    if (error) return showAlert('Khalad: ' + error.message, 'err', 'auth-msg');
    if (!data.session) showAlert('Akoonka waa la abuuray! Fur Gmail-kaaga oo xaqiiji link-ga, kadibna soo gal.', 'ok', 'auth-msg');
  }
}

async function logout() { if (sb) await sb.auth.signOut(); location.reload(); }

async function initApp() {
  try {
    showAlert('Fadlan sug, xogta waa la furayaa...', 'warn', 'auth-msg');
    const pRes = await sb.from('profiles').select('*').eq('id', currentUser.id).single();
    if (pRes.error || !pRes.data) {
      const cached = JSON.parse(localStorage.getItem(cacheKey()) || 'null');
      if (!cached) {
        document.getElementById('auth-screen').classList.remove('hidden');
        return showAlert('Khalad: ' + (pRes.error ? pRes.error.message : 'Xogta akoonka lama helin'), 'err', 'auth-msg');
      }
      profile = cached.profile; profiles = cached.profiles || []; batches = cached.batches || []; sales = cached.sales || [];
    } else {
      profile = pRes.data;
    }
    document.getElementById('auth-screen').classList.add('hidden');
    if (!profile.is_active) {
      document.getElementById('pending-screen').classList.remove('hidden');
      document.getElementById('pending-email').textContent = profile.email;
      return;
    }
    document.getElementById('pending-screen').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    document.getElementById('hdr-role').textContent = profile.role === 'admin' ? 'Admin' : profile.staff_slot;
    document.getElementById('hdr-user').textContent = `${profile.full_name} (${profile.email})`;
    document.getElementById('nav-users').classList.toggle('hidden', profile.role !== 'admin');
    document.getElementById('btn-add-batch').classList.toggle('hidden', profile.role !== 'admin' && !profile.can_manage_inventory);
    document.getElementById('sale-form-card').classList.toggle('hidden', profile.role !== 'admin' && !profile.can_sell);
    await refreshData();
    updateNetUI();
    if (navigator.onLine) await syncOfflineQueue();
  } catch (err) {
    document.getElementById('auth-screen').classList.remove('hidden');
    showAlert('Khalad farsamo: ' + (err.message || err), 'err', 'auth-msg');
  }
}

async function refreshData() {
  if (!navigator.onLine) {
    const cached = JSON.parse(localStorage.getItem(cacheKey()) || 'null');
    if (cached) { profiles = cached.profiles; batches = cached.batches; sales = cached.sales; }
    applyOfflineQueueToMemory();
    return renderAll();
  }
  const [pr, br, sr] = await Promise.all([
    sb.from('profiles').select('*').order('created_at'),
    sb.from('inventory_batches').select('*').order('batch_date', { ascending: true }),
    sb.from('sales').select('*').order('sale_time', { ascending: false }).limit(1000)
  ]);
  if (pr.data) profiles = pr.data;
  if (br.data) batches = br.data;
  if (sr.data) sales = sr.data;
  if (profile.role === 'admin') {
    const [ir, ar] = await Promise.all([
      sb.from('user_invites').select('*').order('created_at', { ascending: false }),
      sb.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100)
    ]);
    if (ir.data) invites = ir.data;
    if (ar.data) auditLogs = ar.data;
  }
  localStorage.setItem(cacheKey(), JSON.stringify({ profile, profiles, batches, sales }));
  applyOfflineQueueToMemory();
  populateFilters();
  renderAll();
}

function applyOfflineQueueToMemory() {
  const q = JSON.parse(localStorage.getItem(queueKey()) || '[]');
  q.forEach(item => {
    if (!sales.some(s => s.offline_id === item.p_offline_id)) {
      sales.unshift({
        id: item.p_offline_id, offline_id: item.p_offline_id,
        owner_id: item.p_owner_id, created_by: currentUser.id,
        product_name: item.p_product_name, purchase_price_group: item.p_purchase_price,
        jml_summary: 'Offline (Sugitaan)', allocations: [],
        quantity: item.p_qty, unit_price: item.p_unit_price,
        total_amount: item.p_qty * item.p_unit_price, amount_paid: item.p_amount_paid,
        profit: (item.p_unit_price - item.p_purchase_price) * item.p_qty,
        status: 'completed', sale_time: item.p_sale_time, photo_url: item.p_photo_url || null, _pending: true
      });
    }
  });
}

async function syncOfflineQueue() {
  const q = JSON.parse(localStorage.getItem(queueKey()) || '[]');
  if (!q.length || !navigator.onLine) return;
  const rem = [];
  for (const item of q) {
    const { error } = await sb.rpc('record_sale_rpc', item);
    if (error) rem.push(item);
  }
  localStorage.setItem(queueKey(), JSON.stringify(rem));
  updateNetUI();
  if (rem.length < q.length) { showAlert('Iibkii Offline-ka si ammaan ah ayaa loo kaydiyey!', 'ok'); await refreshData(); }
}

function getProductGroups(list = batches) {
  const map = {};
  list.forEach(b => {
    const key = `${b.owner_id}__${b.name.trim().toLowerCase()}__${Number(b.purchase_price).toFixed(2)}`;
    if (!map[key]) map[key] = { key, owner_id: b.owner_id, name: b.name.trim(), purchase_price: Number(b.purchase_price), selling_price: Number(b.selling_price), totalQty: 0, photos: [], batches: [] };
    map[key].totalQty += Number(b.remaining_qty);
    map[key].selling_price = Number(b.selling_price);
    parsePhotos(b.photo_url).forEach(u => { if (!map[key].photos.includes(u)) map[key].photos.push(u); });
    map[key].batches.push(b);
  });
  return Object.values(map);
}

function ownerName(id) {
  const p = profiles.find(x => x.id === id);
  return p ? `${p.full_name} (${p.role === 'admin' ? 'Admin' : p.staff_slot})` : 'Milkiile';
}

function populateFilters() {
  const canAll = profile.role === 'admin' || profile.can_view_other_staff;
  const opts = `<option value="all">Dhammaan Isticmaalayaasha</option>` + profiles.map(p => `<option value="${p.id}">${esc(p.full_name)} (${esc(p.staff_slot)})</option>`).join('');
  const invF = document.getElementById('inv-owner-filter'), repS = document.getElementById('rep-staff'), mbO = document.getElementById('mb-owner');
  invF.innerHTML = opts; repS.innerHTML = opts;
  invF.classList.toggle('hidden', !canAll);
  repS.classList.toggle('hidden', profile.role !== 'admin');
  mbO.innerHTML = profiles.map(p => `<option value="${p.id}">${esc(p.full_name)} (${esc(p.staff_slot)})</option>`).join('');
  document.getElementById('mb-owner-wrap').classList.toggle('hidden', profile.role !== 'admin');
  const sow = document.getElementById('sale-owner-wrap');
  sow.innerHTML = profile.role === 'admin'
    ? `<div style="width:100%"><label>Alaabta laga iibinayo</label><select id="sale-owner-sel" onchange="populateSaleGroups()">${profiles.map(p => `<option value="${p.id}" ${p.id===currentUser.id?'selected':''}>${esc(p.full_name)} (${esc(p.staff_slot)})</option>`).join('')}</select></div>`
    : '';
  populateSaleGroups();
}

function switchTab(tab) {
  ['dash','inv','sales','reports','users'].forEach(t => document.getElementById('view-' + t).classList.toggle('hidden', t !== tab));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  renderAll();
}

function renderAll() {
  renderDashboard(); renderInventory(); populateSaleGroups(); renderSalesList(); renderReports();
  if (profile && profile.role === 'admin') renderUsers();
}

function inPeriod(dateStr, period) {
  const d = new Date(dateStr), now = new Date(), st = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === 'today') return d >= st;
  if (period === 'week') { const w = new Date(st); w.setDate(w.getDate() - 7); return d >= w; }
  if (period === 'month') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  return true;
}

function renderDashboard() {
  const isAdmin = profile.role === 'admin';
  const mySales = isAdmin ? sales : sales.filter(s => s.owner_id === currentUser.id || s.created_by === currentUser.id);
  const myBatches = isAdmin ? batches : batches.filter(b => b.owner_id === currentUser.id);
  const active = mySales.filter(s => s.status === 'completed');
  const sum = (arr, k) => arr.reduce((a, x) => a + Number(x[k]), 0);
  const low = getProductGroups(myBatches).filter(g => g.totalQty <= 5);
  let staffHtml = '';
  if (isAdmin) {
    staffHtml = `<div class="card"><h3 style="margin:0 0 10px;">Iibka Shaqaalaha & Milkiilaha</h3><div class="grid">` + profiles.map(p => {
      const ps = active.filter(s => s.owner_id === p.id || s.created_by === p.id);
      return `<div class="kpi"><div class="lbl">${esc(p.staff_slot)}: ${esc(p.full_name)}</div><div class="val">${fmt(sum(ps,'total_amount'))}</div><div class="lbl">Faa'iido: ${fmt(sum(ps,'profit'))}</div></div>`;
    }).join('') + `</div></div>`;
  }
  document.getElementById('view-dash').innerHTML = `
    <div class="card"><h3 style="margin:0 0 10px;">${isAdmin ? 'Dashboard-ka Guud (Admin)' : 'Dashboard-kaaga (' + esc(profile.staff_slot) + ')'}</h3>
      <div class="grid">
        <div class="kpi"><div class="lbl">Wadarta Iibka</div><div class="val" style="color:#1d4ed8;">${fmt(sum(active,'total_amount'))}</div></div>
        <div class="kpi"><div class="lbl">Wadarta Faa'iidada</div><div class="val" style="color:#059669;">${fmt(sum(active,'profit'))}</div></div>
        <div class="kpi"><div class="lbl">Qiimaha Kaydka Taal</div><div class="val">${fmt(myBatches.reduce((a,b)=>a+b.remaining_qty*b.purchase_price,0))}</div></div>
        <div class="kpi"><div class="lbl">Iibka Maanta</div><div class="val">${fmt(sum(active.filter(s=>inPeriod(s.sale_time,'today')),'total_amount'))}</div></div>
        <div class="kpi"><div class="lbl">Toddobaadkan</div><div class="val">${fmt(sum(active.filter(s=>inPeriod(s.sale_time,'week')),'total_amount'))}</div></div>
        <div class="kpi"><div class="lbl">Bishan</div><div class="val">${fmt(sum(active.filter(s=>inPeriod(s.sale_time,'month')),'total_amount'))}</div></div>
      </div>
    </div>${staffHtml}
    <div class="card"><h3 style="margin:0 0 8px;">Alaabta Dhammaanaysa (Kayd <= 5)</h3>
      ${low.length ? low.map(g => `<div class="row between" style="padding:6px 0;border-bottom:1px solid #f1f5f9;"><span><b>${esc(g.name)}</b> (${fmt(g.purchase_price)})</span><span class="badge b-red">Haray: ${g.totalQty}</span></div>`).join('') : '<div style="color:#64748b;font-size:13px;">Ma jirto alaab hadda dhammaanaysa.</div>'}
    </div>`;
}

function renderThumbsHtml(urls) {
  if (!urls.length) return '';
  return `<div class="row" style="margin-top:6px;">` + urls.map(u => `<img class="thumb" src="${esc(u)}" onclick="viewPhoto('${esc(u)}')" style="cursor:pointer;" />`).join('') + `</div>`;
}

function renderInventory() {
  const q = (document.getElementById('inv-search').value || '').trim().toLowerCase();
  const sort = document.getElementById('inv-sort').value, ownerF = document.getElementById('inv-owner-filter').value || 'all';
  const canManage = profile.role === 'admin' || profile.can_manage_inventory;
  const filtered = batches.filter(b => {
    if (profile.role !== 'admin' && !profile.can_view_other_staff && b.owner_id !== currentUser.id) return false;
    if (ownerF !== 'all' && b.owner_id !== ownerF) return false;
    return !q || b.name.toLowerCase().includes(q) || b.jml_code.toLowerCase().includes(q);
  });
  const groups = getProductGroups(filtered);
  if (sort === 'az') groups.sort((a, b) => a.name.localeCompare(b.name, 'so'));
  else if (sort === 'low') groups.sort((a, b) => a.totalQty - b.totalQty);
  else groups.sort((a, b) => new Date(b.batches[0].created_at) - new Date(a.batches[0].created_at));
  const el = document.getElementById('inv-list');
  if (!groups.length) { el.innerHTML = '<div class="card" style="color:#64748b;">Alaab lama helin.</div>'; return; }
  el.innerHTML = groups.map(g => `
    <div class="card">
      <div class="row between">
        <div style="flex:1;">
          <div style="font-weight:800;font-size:16px;">${esc(g.name)}</div>
          <div style="font-size:12px;color:#64748b;">Iibsi: <b>${fmt(g.purchase_price)}</b> | Iib: <b>${fmt(g.selling_price)}</b></div>
          <div style="font-size:11px;color:#475569;">Leh: ${esc(ownerName(g.owner_id))}</div>
        </div>
        <span class="badge ${g.totalQty<=5?'b-red':'b-green'}" style="font-size:13px;">Wadar: ${g.totalQty}</span>
      </div>
      ${renderThumbsHtml(g.photos)}
      <div style="margin-top:10px;border-top:1px solid #f1f5f9;padding-top:8px;">
        ${g.batches.map(b => `<div class="row between" style="padding:5px 0;font-size:13px;"><div><span class="badge b-blue">${esc(b.jml_code)}</span> <span style="color:#64748b;">${esc(b.batch_date)}</span> — Haray: <b>${b.remaining_qty}</b> / ${b.initial_qty} (${parsePhotos(b.photo_url).length} sawir)</div>${canManage&&(profile.role==='admin'||b.owner_id===currentUser.id)?`<div class="row"><button class="btn-light btn-sm" onclick="openBatchModal('${b.id}')">Beddel</button><button class="btn-red btn-sm" onclick="deleteBatch('${b.id}')">Tirtir</button></div>`:''}</div>`).join('')}
      </div>
    </div>`).join('');
}

function updateBatchNote() {
  const qty = parseInt(document.getElementById('mb-qty').value, 10) || 0;
  const buy = Number(document.getElementById('mb-buy').value) || 0;
  const note = document.getElementById('mb-calc-note');
  if (note) note.textContent = (qty > 0 && buy > 0) ? `1 xabbo = ${fmt(buy)} | Wadar ${qty} xabbo = ${fmt(buy * qty)}` : '';
}

function onTotalBuyOrQtyInput(fromTotal) {
  const qty = parseInt(document.getElementById('mb-qty').value, 10) || 0;
  const totEl = document.getElementById('mb-total-buy'), buyEl = document.getElementById('mb-buy');
  const tot = Number(totEl.value);
  if (qty > 0 && totEl && totEl.value !== '' && !isNaN(tot) && tot >= 0) buyEl.value = (tot / qty).toFixed(2);
  else if (!fromTotal && qty > 0 && buyEl.value !== '' && totEl) totEl.value = (Number(buyEl.value) * qty).toFixed(2);
  updateBatchNote();
}

function onUnitBuyInput() {
  const qty = parseInt(document.getElementById('mb-qty').value, 10) || 0;
  const buyEl = document.getElementById('mb-buy'), totEl = document.getElementById('mb-total-buy');
  if (qty > 0 && buyEl.value !== '' && !isNaN(Number(buyEl.value)) && totEl) totEl.value = (Number(buyEl.value) * qty).toFixed(2);
  updateBatchNote();
}

function renderPhotoPreviewBox(containerId, list, removeFn) {
  const box = document.getElementById(containerId);
  if (!box) return;
  box.innerHTML = list.map((item, i) => `
    <div style="position:relative;display:inline-block;">
      <img class="thumb" src="${esc(item.preview || item.url)}" onclick="viewPhoto('${esc(item.preview || item.url)}')" />
      <button type="button" onclick="${removeFn}(${i})" style="position:absolute;top:-5px;right:-5px;width:20px;height:20px;padding:0;border-radius:50%;background:#dc2626;color:#fff;font-size:11px;">×</button>
    </div>`).join('');
}

function removeMbPhoto(i) { mbPhotos.splice(i, 1); renderPhotoPreviewBox('mb-photo-previews', mbPhotos, 'removeMbPhoto'); }
function removeSalePhoto(i) { salePhotos.splice(i, 1); renderPhotoPreviewBox('sale-photo-previews', salePhotos, 'removeSalePhoto'); }

async function handlePhotoPick(input, list, containerId, removeFn) {
  const files = Array.from(input.files || []);
  for (const f of files) {
    const blob = await compressImage(f);
    list.push({ blob, preview: URL.createObjectURL(blob) });
  }
  input.value = '';
  renderPhotoPreviewBox(containerId, list, removeFn);
}

function openBatchModal(id = null) {
  document.getElementById('mb-id').value = id || '';
  document.getElementById('mb-photo').value = '';
  const b = id ? batches.find(x => x.id === id) : null;
  document.getElementById('mb-title').textContent = b ? 'Wax Ka Beddel Alaabta' : 'Ku Dar Alaab Cusub';
  document.getElementById('mb-owner').value = b ? b.owner_id : currentUser.id;
  document.getElementById('mb-name').value = b ? b.name : '';
  document.getElementById('mb-jml').value = b ? b.jml_code : 'JML-' + Math.floor(100 + Math.random() * 900);
  document.getElementById('mb-date').value = b ? b.batch_date : new Date().toISOString().slice(0, 10);
  document.getElementById('mb-buy').value = b ? b.purchase_price : '';
  document.getElementById('mb-sell').value = b ? b.selling_price : '';
  document.getElementById('mb-qty').value = b ? b.remaining_qty : '';
  mbPhotos = b ? parsePhotos(b.photo_url).map(u => ({ url: u, preview: u })) : [];
  renderPhotoPreviewBox('mb-photo-previews', mbPhotos, 'removeMbPhoto');
  const totEl = document.getElementById('mb-total-buy');
  if (totEl) totEl.value = b ? (Number(b.purchase_price) * Number(b.remaining_qty)).toFixed(2) : '';
  updateBatchNote();
  document.getElementById('modal-batch').classList.remove('hidden');
}
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

function compressImage(file) {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      let w = img.width, h = img.height, max = 800;
      if (w > max || h > max) { if (w > h) { h = Math.round(h * max / w); w = max; } else { w = Math.round(w * max / h); h = max; } }
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      c.toBlob(blob => res(blob), 'image/jpeg', 0.72);
    };
    img.src = URL.createObjectURL(file);
  });
}

async function uploadPhotoList(list, folder) {
  const urls = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (item.url) { urls.push(item.url); continue; }
    const path = `${folder}/${Date.now()}_${i}_${Math.random().toString(36).slice(2,6)}.jpg`;
    const { error } = await sb.storage.from('product-photos').upload(path, item.blob, { contentType: 'image/jpeg' });
    if (error) throw new Error('Sawirka lama soo gelin karin: ' + error.message);
    urls.push(sb.storage.from('product-photos').getPublicUrl(path).data.publicUrl);
  }
  return packPhotos(urls);
}

async function saveBatch() {
  if (!navigator.onLine) return alert('Ku darista alaabtu waxay u baahan tahay internet.');
  const id = document.getElementById('mb-id').value;
  const owner_id = profile.role === 'admin' ? document.getElementById('mb-owner').value : currentUser.id;
  const name = document.getElementById('mb-name').value.trim(), jml_code = document.getElementById('mb-jml').value.trim(), batch_date = document.getElementById('mb-date').value;
  const purchase_price = Number(document.getElementById('mb-buy').value), selling_price = Number(document.getElementById('mb-sell').value), qty = parseInt(document.getElementById('mb-qty').value, 10);
  if (!name || !jml_code || isNaN(purchase_price) || isNaN(selling_price) || isNaN(qty)) return alert('Fadlan buuxi dhammaan meelaha muhiimka ah.');
  let photo_url = null;
  try { photo_url = await uploadPhotoList(mbPhotos, owner_id); } catch (e) { return alert(e.message); }
  if (id) {
    const { error } = await sb.from('inventory_batches').update({ owner_id, name, jml_code, batch_date, purchase_price, selling_price, remaining_qty: qty, photo_url, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return alert(error.message);
    await sb.from('audit_logs').insert({ actor_id: currentUser.id, actor_email: profile.email, action: 'EDIT_BATCH', entity_type: 'inventory_batches', entity_id: id, details: { name, jml_code, qty } });
  } else {
    const { data, error } = await sb.from('inventory_batches').insert({ owner_id, name, jml_code, batch_date, purchase_price, selling_price, initial_qty: qty, remaining_qty: qty, photo_url }).select().single();
    if (error) return alert(error.message);
    await sb.from('audit_logs').insert({ actor_id: currentUser.id, actor_email: profile.email, action: 'ADD_BATCH', entity_type: 'inventory_batches', entity_id: data.id, details: { name, jml_code, qty } });
  }
  closeModal('modal-batch'); showAlert('Alaabta iyo sawirrada waa la kaydiyey!', 'ok'); await refreshData();
}

async function deleteBatch(id) {
  if (!confirm('Ma hubtaa inaad tirtirto JML-kan?')) return;
  const b = batches.find(x => x.id === id);
  const { error } = await sb.from('inventory_batches').delete().eq('id', id);
  if (error) return alert(error.message);
  await sb.from('audit_logs').insert({ actor_id: currentUser.id, actor_email: profile.email, action: 'DELETE_BATCH', entity_type: 'inventory_batches', entity_id: id, details: { name: b?.name, jml: b?.jml_code } });
  showAlert('JML-ka waa la tirtiray.', 'ok'); await refreshData();
}

function populateSaleGroups() {
  const selOwner = document.getElementById('sale-owner-sel');
  const ownerId = selOwner ? selOwner.value : currentUser.id;
  const groups = getProductGroups(batches.filter(b => b.owner_id === ownerId && b.remaining_qty > 0)).sort((a, b) => a.name.localeCompare(b.name, 'so'));
  const sel = document.getElementById('sale-group-sel');
  sel.innerHTML = groups.length ? groups.map(g => `<option value="${esc(g.key)}">${esc(g.name)} — Iibsi: ${fmt(g.purchase_price)} (Kayd: ${g.totalQty})</option>`).join('') : '<option value="">Kayd bannaan ma jiro</option>';
  onSaleGroupSelect();
}

function onSaleGroupSelect() {
  const g = getProductGroups(batches).find(x => x.key === document.getElementById('sale-group-sel').value);
  const prev = document.getElementById('sale-group-preview');
  if (!g) { prev.innerHTML = ''; document.getElementById('sale-calc-info').innerHTML = ''; return; }
  document.getElementById('sale-price').value = g.selling_price;
  const jmls = g.batches.filter(b => b.remaining_qty > 0).map(b => `${b.jml_code}: ${b.remaining_qty}`).join(' | ');
  prev.innerHTML = `<div style="width:100%">${renderThumbsHtml(g.photos)}<div style="font-size:12px;color:#475569;margin-top:4px;"><div><b>Kaydka Guud:</b> ${g.totalQty} xabbo</div><div><b>JML-yada:</b> ${esc(jmls)}</div></div></div>`;
  calcSalePreview();
}

function calcSalePreview() {
  const g = getProductGroups(batches).find(x => x.key === document.getElementById('sale-group-sel').value);
  if (!g) return;
  const qty = parseInt(document.getElementById('sale-qty').value, 10) || 0, price = Number(document.getElementById('sale-price').value) || 0;
  const total = qty * price, profit = (price - g.purchase_price) * qty;
  document.getElementById('sale-paid').value = total.toFixed(2);
  document.getElementById('sale-calc-info').innerHTML = `Wadar: <span style="color:#1d4ed8;">${fmt(total)}</span> | Faa'iido: <span style="color:#059669;">${fmt(profit)}</span>`;
}

async function submitSale() {
  const g = getProductGroups(batches).find(x => x.key === document.getElementById('sale-group-sel').value);
  if (!g) return alert('Fadlan dooro alaab.');
  const qty = parseInt(document.getElementById('sale-qty').value, 10), unitPrice = Number(document.getElementById('sale-price').value), paid = Number(document.getElementById('sale-paid').value);
  if (!qty || qty <= 0) return alert('Tiradu waa inay ka badnaataa eber.');
  if (qty > g.totalQty) return alert(`Kaydka guud (${g.totalQty}) kuma filna ${qty}!`);
  let p_photo_url = null;
  if (salePhotos.length && navigator.onLine) {
    try { p_photo_url = await uploadPhotoList(salePhotos, `sales/${g.owner_id}`); } catch (e) { return alert(e.message); }
  }
  const payload = { p_owner_id: g.owner_id, p_product_name: g.name, p_purchase_price: g.purchase_price, p_qty: qty, p_unit_price: unitPrice, p_amount_paid: paid, p_sale_time: new Date().toISOString(), p_offline_id: uid(), p_photo_url };
  if (!navigator.onLine) {
    const q = JSON.parse(localStorage.getItem(queueKey()) || '[]'); q.push(payload); localStorage.setItem(queueKey(), JSON.stringify(q));
    updateNetUI(); applyOfflineQueueToMemory(); renderAll();
    return showAlert('Internet ma jiro: Iibka waxaa lagu kaydiyey Offline (sawirradu internet bay u baahan yihiin).', 'warn');
  }
  const { error } = await sb.rpc('record_sale_rpc', payload);
  if (error) return alert('Khalad: ' + error.message);
  salePhotos = [];
  renderPhotoPreviewBox('sale-photo-previews', salePhotos, 'removeSalePhoto');
  showAlert('Iibka si sax ah ayaa loo diiwaangeliyey!', 'ok'); await refreshData();
}

function renderSalesList() {
  const q = (document.getElementById('sales-search').value || '').trim().toLowerCase();
  const list = sales.filter(s => (profile.role === 'admin' || profile.can_view_other_staff || s.owner_id === currentUser.id || s.created_by === currentUser.id) && (!q || s.product_name.toLowerCase().includes(q) || s.jml_summary.toLowerCase().includes(q)));
  const el = document.getElementById('sales-list');
  if (!list.length) { el.innerHTML = '<div style="color:#64748b;font-size:13px;">Weli iib lama samayn.</div>'; return; }
  el.innerHTML = list.slice(0, 80).map(s => {
    const canEdit = s.status === 'completed' && !s._pending && (profile.role === 'admin' || ((s.owner_id === currentUser.id || s.created_by === currentUser.id) && profile.can_edit_own_sales));
    return `<div style="border-bottom:1px solid #f1f5f9;padding:10px 0;"><div class="row between"><div><b>${esc(s.product_name)}</b> × ${s.quantity} <span class="badge ${s.status==='completed'?'b-green':'b-red'}">${s.status==='completed'?'La iibiyey':'La celiyey'}</span>${s._pending?' <span class="badge b-amber">Sugitaan Offline</span>':''}</div><div style="font-weight:800;">${fmt(s.total_amount)}</div></div><div style="font-size:12px;color:#64748b;margin-top:3px;">JML: ${esc(s.jml_summary)} | Faa'iido: ${fmt(s.profit)} | ${new Date(s.sale_time).toLocaleString()} | ${esc(ownerName(s.created_by))}</div>${renderThumbsHtml(parsePhotos(s.photo_url))}${canEdit?`<div class="row" style="margin-top:6px;"><button class="btn-amber btn-sm" onclick="openEditSale('${s.id}')">Beddel</button><button class="btn-red btn-sm" onclick="returnSale('${s.id}')">Undo / Celi</button></div>`:''}</div>`;
  }).join('');
}

function openEditSale(id) {
  const s = sales.find(x => x.id === id);
  document.getElementById('es-id').value = id;
  document.getElementById('es-info').textContent = `${s.product_name} (JML: ${s.jml_summary})`;
  document.getElementById('es-qty').value = s.quantity;
  document.getElementById('es-price').value = s.unit_price;
  document.getElementById('es-paid').value = s.amount_paid;
  document.getElementById('modal-edit-sale').classList.remove('hidden');
}

async function saveEditSale() {
  const { error } = await sb.rpc('edit_sale_rpc', { p_sale_id: document.getElementById('es-id').value, p_new_qty: parseInt(document.getElementById('es-qty').value, 10), p_new_unit_price: Number(document.getElementById('es-price').value), p_new_amount_paid: Number(document.getElementById('es-paid').value) });
  if (error) return alert('Khalad: ' + error.message);
  closeModal('modal-edit-sale'); showAlert('Iibka iyo kaydka waa la saxay!', 'ok'); await refreshData();
}

async function returnSale(p_sale_id) {
  if (!confirm('Ma hubtaa inaad celiso iibkan oo tirada dib loogu daro kaydka?')) return;
  const { error } = await sb.rpc('return_sale_rpc', { p_sale_id });
  if (error) return alert('Khalad: ' + error.message);
  showAlert('Iibka waa la celiyey, kaydka & faa\'iidada waa la saxay!', 'ok'); await refreshData();
}

function renderReports() {
  const period = document.getElementById('rep-period').value, staffF = document.getElementById('rep-staff').value || 'all';
  const fs = sales.filter(s => s.status === 'completed' && inPeriod(s.sale_time, period) && (profile.role === 'admin' ? (staffF === 'all' || s.owner_id === staffF || s.created_by === staffF) : (s.owner_id === currentUser.id || s.created_by === currentUser.id)));
  const rev = fs.reduce((a, s) => a + Number(s.total_amount), 0), prf = fs.reduce((a, s) => a + Number(s.profit), 0);
  const auditHtml = profile.role === 'admin' ? `<div class="card"><h3 style="margin:0 0 8px;">Raadraaca Isbeddellada</h3><div class="table-wrap"><table><tr><th>Wakhtiga</th><th>Qofka</th><th>Falka</th><th>Faahfaahin</th></tr>${auditLogs.slice(0,30).map(a=>`<tr><td>${new Date(a.created_at).toLocaleString()}</td><td>${esc(a.actor_email)}</td><td><span class="badge b-blue">${esc(a.action)}</span></td><td>${esc(JSON.stringify(a.details))}</td></tr>`).join('')}</table></div></div>` : '';
  document.getElementById('rep-content').innerHTML = `
    <div class="card"><h3 style="margin:0 0 10px;">Warbixinta Faa'iidada & Khasaaraha</h3><div class="grid"><div class="kpi"><div class="lbl">Iibka</div><div class="val">${fmt(rev)}</div></div><div class="kpi"><div class="lbl">Qiimaha Asalka</div><div class="val">${fmt(rev-prf)}</div></div><div class="kpi"><div class="lbl">Faa'iidada</div><div class="val" style="color:${prf>=0?'#059669':'#dc2626'};">${fmt(prf)}</div></div></div></div>
    <div class="card"><h3 style="margin:0 0 8px;">Liiska Iibka (${fs.length})</h3><div class="table-wrap"><table><tr><th>Taariikh</th><th>Alaabta</th><th>JML</th><th>Tiro</th><th>Wadar</th><th>Faa'iido</th></tr>${fs.map(s=>`<tr><td>${new Date(s.sale_time).toLocaleDateString()}</td><td>${esc(s.product_name)}</td><td>${esc(s.jml_summary)}</td><td>${s.quantity}</td><td>${fmt(s.total_amount)}</td><td>${fmt(s.profit)}</td></tr>`).join('')}</table></div></div>${auditHtml}`;
}

function exportCSV() {
  const rows = [['Taariikh','Alaabta','JML','Tirada','Qiime','Wadar','Faa\'iido','Xaaladda','Shaqaalaha']];
  sales.forEach(s => rows.push([new Date(s.sale_time).toISOString(), s.product_name, s.jml_summary, s.quantity, s.unit_price, s.total_amount, s.profit, s.status, ownerName(s.created_by)]));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' }));
  a.download = `NUUR_Warbixin_${new Date().toISOString().slice(0,10)}.csv`; a.click();
}

function exportJSON() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ exported_at: new Date().toISOString(), profiles, batches, sales }, null, 2)], { type: 'application/json' }));
  a.download = `NUUR_Backup_${new Date().toISOString().slice(0,10)}.json`; a.click();
}

async function inviteUser() {
  const email = document.getElementById('inv-email').value.trim().toLowerCase(), full_name = document.getElementById('inv-fname').value.trim();
  if (!email || !full_name) return alert('Geli Gmail iyo Magac.');
  const { error } = await sb.from('user_invites').upsert({ email, full_name, role: document.getElementById('inv-role').value, staff_slot: document.getElementById('inv-slot').value, can_sell: document.getElementById('inv-p-sell').checked, can_manage_inventory: document.getElementById('inv-p-inv').checked, can_edit_own_sales: document.getElementById('inv-p-edit').checked, can_view_other_staff: document.getElementById('inv-p-other').checked, invited_by: currentUser.id });
  if (error) return alert(error.message);
  showAlert(`Gmail-ka ${email} waa la diiwaangeliyey!`, 'ok'); document.getElementById('inv-email').value = ''; document.getElementById('inv-fname').value = ''; await refreshData();
}

async function toggleUserProp(id, field, val) {
  const { error } = await sb.from('profiles').update({ [field]: val }).eq('id', id);
  if (error) return alert(error.message); await refreshData();
}

function renderUsers() {
  const pHtml = profiles.map(p => `<div style="border-bottom:1px solid #f1f5f9;padding:10px 0;"><div class="row between"><div><b>${esc(p.full_name)}</b> (${esc(p.email)}) — <span class="badge b-blue">${esc(p.staff_slot)}</span></div><span class="badge ${p.is_active?'b-green':'b-red'}">${p.is_active?'Firfircoon':'Xiran'}</span></div>${p.id!==currentUser.id?`<div class="row" style="margin-top:8px;font-size:12px;"><button class="btn-sm ${p.is_active?'btn-red':'btn-green'}" onclick="toggleUserProp('${p.id}','is_active',${!p.is_active})">${p.is_active?'Xir Akoonka':'Furo Akoonka'}</button><label><input type="checkbox" ${p.can_sell?'checked':''} onchange="toggleUserProp('${p.id}','can_sell',this.checked)" style="width:auto;" /> Iib</label><label><input type="checkbox" ${p.can_manage_inventory?'checked':''} onchange="toggleUserProp('${p.id}','can_manage_inventory',this.checked)" style="width:auto;" /> Alaab</label><label><input type="checkbox" ${p.can_edit_own_sales?'checked':''} onchange="toggleUserProp('${p.id}','can_edit_own_sales',this.checked)" style="width:auto;" /> Beddel/Celin</label><label><input type="checkbox" ${p.can_view_other_staff?'checked':''} onchange="toggleUserProp('${p.id}','can_view_other_staff',this.checked)" style="width:auto;" /> Arko Kale</label></div>`:''}</div>`).join('');
  const iHtml = invites.map(i => `<div style="font-size:13px;padding:4px 0;">📩 <b>${esc(i.email)}</b> — ${esc(i.full_name)} (${esc(i.staff_slot)})</div>`).join('');
  document.getElementById('users-list').innerHTML = pHtml + '<hr style="margin:12px 0;border-color:#e2e8f0;" /><h4>Casuumaadaha La Diray</h4>' + (iHtml || '<div style="font-size:13px;color:#64748b;">Weli casuumaad ma jirto.</div>');
}

if (!window.__NUUR_BOOTED__) {
  window.__NUUR_BOOTED__ = true;
  ['setup-screen','auth-screen','pending-screen','app-shell','modal-batch','modal-edit-sale'].forEach(id => {
    const els = document.querySelectorAll('#' + id);
    for (let i = 1; i < els.length; i++) els[i].remove();
  });
  const buyEl = document.getElementById('mb-buy');
  if (buyEl && !document.getElementById('mb-total-buy')) {
    const wrap = document.createElement('div');
    wrap.innerHTML = `<label>Wadarta Lacagta Jumlada (Isagaa xabbadda u qaybinaya)</label><input id="mb-total-buy" type="number" step="0.01" placeholder="Tusaale: 2 (oo 12 xabbo ah)" /><div id="mb-calc-note" style="font-size:12px;color:#059669;font-weight:700;margin-top:4px;"></div>`;
    const grid = buyEl.closest('.grid');
    grid.parentNode.insertBefore(wrap, grid);
    if (buyEl.previousElementSibling) buyEl.previousElementSibling.textContent = 'Qiimaha Iibsiga (1 Xabbo)';
    document.getElementById('mb-total-buy').oninput = () => onTotalBuyOrQtyInput(true);
    document.getElementById('mb-qty').oninput = () => onTotalBuyOrQtyInput(false);
    buyEl.oninput = onUnitBuyInput;
  }
  const mbPhoto = document.getElementById('mb-photo');
  if (mbPhoto && !document.getElementById('mb-photo-previews')) {
    mbPhoto.multiple = true;
    const prev = document.createElement('div');
    prev.id = 'mb-photo-previews'; prev.className = 'row'; prev.style.marginTop = '8px';
    mbPhoto.parentNode.insertBefore(prev, mbPhoto.nextSibling);
    mbPhoto.onchange = () => handlePhotoPick(mbPhoto, mbPhotos, 'mb-photo-previews', 'removeMbPhoto');
  }
  const saleCard = document.getElementById('sale-form-card');
  if (saleCard && !document.getElementById('sale-photo')) {
    const btn = saleCard.querySelector('button.btn-green');
    const div = document.createElement('div');
    div.style.marginBottom = '10px';
    div.innerHTML = `<label>Sawirrada Iibka (Ikhtiyaari - Sawirro badan)</label><input id="sale-photo" type="file" accept="image/*" multiple /><div id="sale-photo-previews" class="row" style="margin-top:8px;"></div>`;
    saleCard.insertBefore(div, btn);
    const sp = document.getElementById('sale-photo');
    sp.onchange = () => handlePhotoPick(sp, salePhotos, 'sale-photo-previews', 'removeSalePhoto');
  }
  if (!document.getElementById('nuur-lightbox')) {
    const lb = document.createElement('div');
    lb.id = 'nuur-lightbox'; lb.className = 'modal-bg hidden';
    lb.onclick = () => lb.classList.add('hidden');
    lb.innerHTML = `<div style="position:relative;max-width:95vw;max-height:90vh;"><img id="nuur-lb-img" style="max-width:95vw;max-height:85vh;border-radius:12px;" /><button type="button" style="position:absolute;top:8px;right:8px;background:#dc2626;color:#fff;border-radius:50%;width:34px;height:34px;padding:0;">X</button></div>`;
    document.body.appendChild(lb);
  }
  window.addEventListener('online', () => { updateNetUI(); syncOfflineQueue(); });
  window.addEventListener('offline', updateNetUI);
  document.getElementById('currency-sel').value = currency;
  const k = getSavedKey();
  if (k) startSupabase(k);
  else document.getElementById('setup-screen').classList.remove('hidden');
}
