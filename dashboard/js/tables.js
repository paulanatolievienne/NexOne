// ─── Plan de salle — état & rendu ───────────────────────────────────────────
const TABLE_COLORS = {
  libre:    { bg:'#DCFAF0', border:'#72C4A6', text:'#1B6B4A' },
  reserved: { bg:'#FFF3E0', border:'#F5A623', text:'#7C4700' },
  occupied: { bg:'#FFEBEE', border:'#E57373', text:'#8B1A1A' },
  closed:   { bg:'#F5F5F5', border:'#BDBDBD', text:'#777'    },
};

const ZONE_LABELS = { salle:'Salle principale', terrasse:'Terrasse', bar:'Bar', salon:'Salon privé' };

const ZONE_COLOR_PALETTE = [
  { bg:'#f0fdf4', border:'#16a34a', text:'#166534' },
  { bg:'#fef9c3', border:'#ca8a04', text:'#854d0e' },
  { bg:'#eff6ff', border:'#2563eb', text:'#1e40af' },
  { bg:'#fdf2f8', border:'#c026d3', text:'#86198f' },
  { bg:'#fff7ed', border:'#ea580c', text:'#9a3412' },
  { bg:'#f5f3ff', border:'#7c3aed', text:'#5b21b6' },
];

let zoneAreas = JSON.parse(localStorage.getItem('nexone-zones') || 'null');
if (!zoneAreas) {
  zoneAreas = [
    { id:'za1', label:'Salle principale', x:20,  y:20, w:480, h:320, colorIndex:0 },
    { id:'za2', label:'Terrasse',         x:520, y:20, w:260, h:200, colorIndex:1 },
  ];
  localStorage.setItem('nexone-zones', JSON.stringify(zoneAreas));
}
function saveZones() { localStorage.setItem('nexone-zones', JSON.stringify(zoneAreas)); }

let tables = JSON.parse(localStorage.getItem('nexone-tables2') || 'null');
if (!tables) {
  tables = [
    {id:'t1', name:'01', shape:'square',    capacity:2, x:40,  y:40,  zone:'salle',    status:'libre', assignments:{}},
    {id:'t2', name:'02', shape:'square',    capacity:2, x:40,  y:155, zone:'salle',    status:'libre', assignments:{}},
    {id:'t3', name:'03', shape:'square',    capacity:4, x:165, y:40,  zone:'salle',    status:'libre', assignments:{}},
    {id:'t4', name:'04', shape:'square',    capacity:4, x:165, y:175, zone:'salle',    status:'libre', assignments:{}},
    {id:'t5', name:'05', shape:'circle',    capacity:2, x:305, y:50,  zone:'salle',    status:'libre', assignments:{}},
    {id:'t6', name:'06', shape:'circle',    capacity:4, x:300, y:170, zone:'salle',    status:'libre', assignments:{}},
    {id:'t7', name:'07', shape:'rectangle', capacity:6, x:430, y:40,  zone:'salle',    status:'libre', assignments:{}},
    {id:'t8', name:'08', shape:'rectangle', capacity:8, x:430, y:170, zone:'salle',    status:'libre', assignments:{}},
    {id:'tt1',name:'T1', shape:'circle',    capacity:2, x:40,  y:50,  zone:'terrasse', status:'libre', assignments:{}},
    {id:'tt2',name:'T2', shape:'circle',    capacity:2, x:160, y:50,  zone:'terrasse', status:'libre', assignments:{}},
    {id:'tt3',name:'T3', shape:'square',    capacity:4, x:280, y:40,  zone:'terrasse', status:'libre', assignments:{}},
  ];
  saveTables();
}

// Migration vers l'attribution par service (table.assignments = { service: resaId })
// et nettoyage de l'ancien champ resaId (un seul créneau par table = bug midi/soir).
tables.forEach(t => { if (!t.assignments || typeof t.assignments !== 'object') t.assignments = {}; if ('resaId' in t) delete t.resaId; });

let tableService     = getServices()[0].name;
let editMode         = false;
let selectedTableId  = null;
let newTableShape    = 'square';
let dragging         = null;
let dragStart        = {};
let svcTableId       = null;

function saveTables() { localStorage.setItem('nexone-tables2', JSON.stringify(tables)); }

// Purge les attributions de tables devenues orphelines : après un fetch Supabase,
// les réservations reçoivent de nouveaux ids (UUID) et les anciens `resaId` stockés
// sur les tables ne pointent plus vers rien → la table resterait "réservée" à vide.
function reconcileTables() {
  if (typeof tables === 'undefined' || !Array.isArray(tables)) return;
  let changed = false;
  tables.forEach(t => {
    if (!t.assignments) return;
    Object.keys(t.assignments).forEach(svc => {
      const id = t.assignments[svc];
      if (id && !reservations.some(r => String(r.id) === String(id))) { delete t.assignments[svc]; changed = true; }
    });
    if (t.status === 'reserved' && Object.keys(t.assignments).length === 0) t.status = 'libre';
  });
  if (changed) saveTables();
}

function tableSize(t) {
  const base = { 2:68, 3:76, 4:84, 6:96, 8:108, 10:120 }[t.capacity] || 84;
  return t.shape === 'rectangle' ? { w: Math.round(base * 1.7), h: base } : { w: base, h: base };
}

// ── Zones ──────────────────────────────────────────────────────────────────
function renderZoneAreas() {
  const canvas = document.getElementById('floor-canvas');
  canvas.querySelectorAll('.zone-area').forEach(e => e.remove());
  zoneAreas.forEach(z => {
    const pal = ZONE_COLOR_PALETTE[z.colorIndex] || ZONE_COLOR_PALETTE[0];
    const el  = document.createElement('div');
    el.className  = 'zone-area';
    el.dataset.zid = z.id;
    el.style.cssText = `position:absolute;left:${z.x}px;top:${z.y}px;width:${z.w}px;height:${z.h}px;background:${pal.bg};border:2px dashed ${pal.border};border-radius:14px;z-index:0;box-sizing:border-box;`;

    const lbl = document.createElement('div');
    lbl.style.cssText = `position:absolute;top:8px;left:12px;font-size:10px;font-weight:700;color:${pal.text};text-transform:uppercase;letter-spacing:0.6px;user-select:none;`;
    lbl.textContent = z.label;
    el.appendChild(lbl);

    if (editMode) {
      el.style.cursor = 'move';
      el.addEventListener('mousedown', ev => {
        if (ev.target !== el && ev.target !== lbl) return;
        ev.stopPropagation();
        const sx = ev.clientX, sy = ev.clientY, ox = z.x, oy = z.y;
        const mv = e => { z.x = Math.max(0, ox + e.clientX - sx); z.y = Math.max(0, oy + e.clientY - sy); el.style.left = z.x + 'px'; el.style.top = z.y + 'px'; };
        const up = () => { saveZones(); document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); };
        document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
      });
      lbl.style.cursor = 'text';
      lbl.addEventListener('dblclick', ev => {
        ev.stopPropagation();
        const name = prompt('Nom de la zone :', z.label);
        if (name !== null && name.trim()) { z.label = name.trim(); saveZones(); renderTables(); }
      });
      const rsz = document.createElement('div');
      rsz.title = 'Redimensionner';
      rsz.style.cssText = `position:absolute;bottom:5px;right:5px;width:14px;height:14px;background:${pal.border};border-radius:3px;cursor:se-resize;opacity:0.5;`;
      rsz.addEventListener('mousedown', ev => {
        ev.stopPropagation();
        const sx = ev.clientX, sy = ev.clientY, ow = z.w, oh = z.h;
        const mv = e => { z.w = Math.max(80, ow + e.clientX - sx); z.h = Math.max(60, oh + e.clientY - sy); el.style.width = z.w + 'px'; el.style.height = z.h + 'px'; };
        const up = () => { saveZones(); document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); };
        document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
      });
      el.appendChild(rsz);
      const del = document.createElement('button');
      del.innerHTML = '×';
      del.style.cssText = `position:absolute;top:4px;right:8px;background:none;border:none;cursor:pointer;font-size:16px;color:${pal.text};opacity:0.5;line-height:1;padding:0;`;
      del.onclick = ev => { ev.stopPropagation(); zoneAreas = zoneAreas.filter(za => za.id !== z.id); saveZones(); renderTables(); };
      el.appendChild(del);
    }
    canvas.appendChild(el);
  });
}

function addZoneArea(colorIndex) {
  const defaults = ['Salle principale','Terrasse','Bar','Espace VIP','Salle privée','Salon'];
  const used  = zoneAreas.map(z => z.label);
  const label = defaults.find(l => !used.includes(l)) || 'Nouvelle zone';
  zoneAreas.push({ id:'za' + Date.now(), label, x:40, y:40, w:280, h:180, colorIndex });
  saveZones(); renderTables();
}

// ── Rendu tables ───────────────────────────────────────────────────────────
function renderTables() {
  document.getElementById('tables-subtitle').textContent = formatDate(todayStr()) + ' — ' + tableService;

  const canvas = document.getElementById('floor-canvas');
  canvas.querySelectorAll('.tbl-el').forEach(e => e.remove());
  renderZoneAreas();

  document.getElementById('canvas-empty-msg').style.display = tables.length === 0 ? 'flex' : 'none';

  tables.forEach(t => {
    const sz = tableSize(t);
    const assignedId = t.assignments ? t.assignments[tableService] : undefined;
    const resa = assignedId ? reservations.find(r => String(r.id) === String(assignedId)) : null;
    const effectiveStatus = resa ? (t.status === 'occupied' ? 'occupied' : 'reserved')
                                 : (t.status === 'closed' ? 'closed' : 'libre');
    const c          = TABLE_COLORS[effectiveStatus] || TABLE_COLORS.libre;
    const isSelected = editMode && selectedTableId === t.id;
    const rotation   = t.rotation || 0;
    const r          = t.shape === 'circle' ? '50%' : '10px';

    const el = document.createElement('div');
    el.className   = 'tbl-el';
    el.dataset.tid = t.id;
    el.style.cssText = `
      position:absolute; left:${t.x}px; top:${t.y}px;
      width:${sz.w}px; height:${sz.h}px; border-radius:${r};
      background:${c.bg}; border:2.5px solid ${c.border}; color:${c.text};
      display:flex; flex-direction:column; align-items:center; justify-content:center;
      cursor:${editMode ? 'move' : 'pointer'}; user-select:none; transition:box-shadow 0.12s;
      transform:rotate(${rotation}deg);
      box-shadow:${isSelected ? '0 0 0 3px #0071E3, 0 2px 8px rgba(0,0,0,0.1)' : '0 1px 4px rgba(0,0,0,0.07)'};
      z-index:10;
    `;
    el.innerHTML = `
      <div style="font-size:${sz.w > 90 ? 15 : 12}px;font-weight:700;line-height:1.1">${escapeHtml(t.name)}</div>
      <div style="font-size:${sz.w > 90 ? 10 : 9}px;opacity:0.65;margin-top:1px">${escapeHtml(t.capacity)}p</div>
      ${resa ? `<div style="font-size:9px;opacity:0.8;margin-top:2px">${escapeHtml(resa.time)}</div>` : ''}
      ${t.zone ? `<div style="font-size:7px;opacity:0.45;margin-top:2px;text-transform:uppercase;letter-spacing:0.3px;max-width:${sz.w - 8}px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(t.zone)}</div>` : ''}
    `;

    if (editMode) {
      el.addEventListener('mousedown', e => startDrag(e, t.id));
      el.addEventListener('touchstart', e => startDragTouch(e, t.id), { passive:false });
      el.addEventListener('click', e => { e.stopPropagation(); selectTableForEdit(t.id); });
    } else {
      el.addEventListener('click', () => openServiceModal(t.id));
    }
    el.addEventListener('mouseenter', () => { if (!dragging) el.style.transform = `rotate(${rotation}deg) scale(1.04)`; });
    el.addEventListener('mouseleave', () => { el.style.transform = `rotate(${rotation}deg)`; });
    canvas.appendChild(el);
  });
}

// ── Toggles de service ─────────────────────────────────────────────────────
function renderServiceToggle() {
  const c = document.getElementById('service-toggle-container');
  if (!c) return;
  const on  = 'px-3 py-1.5 rounded-md text-xs font-medium bg-white text-gray-800 shadow-sm';
  const off = 'px-3 py-1.5 rounded-md text-xs font-medium text-gray-500';
  c.innerHTML = getServices().map(s =>
    `<button onclick="setTableService('${s.name}')" class="${tableService === s.name ? on : off}">${s.name}</button>`
  ).join('');
}

function renderServiceFilterToggle() {
  const c = document.getElementById('service-filter-container');
  if (!c) return;
  const on  = 'px-3 py-1.5 rounded-md text-xs font-medium bg-white text-gray-800 shadow-sm';
  const off = 'px-3 py-1.5 rounded-md text-xs font-medium text-gray-500';
  const all = `<button onclick="setServiceFilter('all')" class="${allServiceFilter === 'all' ? on : off}">Tous</button>`;
  const svcs = getServices().map(s =>
    `<button onclick="setServiceFilter('${s.name}')" class="${allServiceFilter === s.name ? on : off}">${s.name}</button>`
  ).join('');
  c.innerHTML = all + svcs;
}

function setTableService(s) {
  tableService = s;
  renderServiceToggle();
  renderTables();
}

// ── Mode édition ───────────────────────────────────────────────────────────
function toggleEditMode() {
  editMode = !editMode;
  selectedTableId = null;
  const btn   = document.getElementById('edit-mode-btn');
  const panel = document.getElementById('config-panel');
  if (editMode) {
    btn.className = 'px-3 py-2 rounded-lg text-xs font-semibold border-2 border-green-500 bg-green-50 text-green-700 flex items-center gap-1.5 transition-colors';
    btn.innerHTML = '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/></svg> Terminer';
    panel.classList.remove('hidden');
    document.getElementById('zone-mgmt-section').classList.remove('hidden');
  } else {
    btn.className = 'px-3 py-2 rounded-lg text-xs font-medium border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-1.5';
    btn.innerHTML = '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg> Modifier la salle';
    panel.classList.add('hidden');
    document.getElementById('zone-mgmt-section').classList.add('hidden');
    saveTables();
  }
  renderTables();
}

function hideConfigPanel() {
  document.getElementById('selected-config').classList.add('hidden');
}

// ── Sélecteur de forme ─────────────────────────────────────────────────────
function setNewShape(s) {
  newTableShape = s;
  ['square','circle','rectangle'].forEach(sh => {
    const el = document.getElementById('shape-' + (sh === 'rectangle' ? 'rect' : sh));
    if (el) el.className = sh === s
      ? 'flex-1 h-9 rounded-lg border-2 border-orange-400 bg-orange-50 flex items-center justify-center text-orange-600'
      : 'flex-1 h-9 rounded-lg border-2 border-gray-200 bg-gray-50 flex items-center justify-center text-gray-400';
  });
}

// ── Ajout de table ─────────────────────────────────────────────────────────
function addTableToCanvas() {
  const name = document.getElementById('new-t-name').value.trim() || String(tables.length + 1).padStart(2,'0');
  const cap  = parseInt(document.getElementById('new-t-cap').value) || 4;
  const zone = document.getElementById('new-t-zone').value;
  const id   = 't' + Date.now();
  tables.push({ id, name, shape: newTableShape, capacity: cap, x: 60, y: 60, zone, status:'libre', assignments:{} });
  saveTables(); renderTables(); selectTableForEdit(id);
  document.getElementById('new-t-name').value = '';
  toast(`Table ${name} ajoutée`);
}

// ── Sélection table ─────────────────────────────────────────────────────────
function selectTableForEdit(id) {
  selectedTableId = id;
  const t = tables.find(x => x.id === id);
  if (!t) return;
  const panel = document.getElementById('selected-config');
  panel.classList.remove('hidden');
  document.getElementById('sel-title').textContent = `Table ${t.name}`;
  document.getElementById('sel-name').value  = t.name;
  document.getElementById('sel-cap').value   = String(t.capacity);
  document.getElementById('sel-zone').value  = t.zone;
  const rot    = t.rotation || 0;
  const slider = document.getElementById('sel-rotation');
  const label  = document.getElementById('sel-rotation-val');
  if (slider) slider.value = rot;
  if (label)  label.textContent = rot + '°';
  ['square','circle','rectangle'].forEach(sh => {
    const key = sh === 'rectangle' ? 'rect' : sh;
    const el  = document.getElementById('sel-shape-' + key);
    if (el) el.className = sh === t.shape
      ? 'flex-1 h-8 rounded border-2 border-orange-400 bg-orange-50 text-orange-600 text-xs'
      : 'flex-1 h-8 rounded border-2 border-gray-200 text-gray-400 text-xs';
  });
  renderTables();
}

function updateSelectedTable() {
  const t = tables.find(x => x.id === selectedTableId);
  if (!t) return;
  t.name     = document.getElementById('sel-name').value || t.name;
  t.capacity = parseInt(document.getElementById('sel-cap').value) || t.capacity;
  t.zone     = document.getElementById('sel-zone').value;
  saveTables(); renderTables();
}

function updateRotation(val) {
  val = parseInt(val) || 0;
  const t = tables.find(x => x.id === selectedTableId);
  if (!t) return;
  t.rotation = val;
  const slider = document.getElementById('sel-rotation');
  const label  = document.getElementById('sel-rotation-val');
  if (slider) slider.value = val;
  if (label)  label.textContent = val + '°';
  const el = document.querySelector(`.tbl-el[data-tid="${t.id}"]`);
  if (el) el.style.transform = `rotate(${val}deg)`;
  saveTables();
}

function updateShape(s) {
  const t = tables.find(x => x.id === selectedTableId);
  if (!t) return;
  t.shape = s;
  saveTables(); selectTableForEdit(selectedTableId);
}

function deleteSelectedTable() {
  if (!selectedTableId) return;
  tables = tables.filter(x => x.id !== selectedTableId);
  selectedTableId = null;
  document.getElementById('selected-config').classList.add('hidden');
  saveTables(); renderTables(); toast('Table supprimée');
}

// ── Drag souris ────────────────────────────────────────────────────────────
function startDrag(e, id) {
  if (!editMode) return;
  e.preventDefault(); e.stopPropagation();
  const t = tables.find(x => x.id === id);
  if (!t) return;
  dragging = id;
  const canvas = document.getElementById('floor-canvas');
  const rect = canvas.getBoundingClientRect();
  dragStart = { mx: e.clientX, my: e.clientY, tx: t.x, ty: t.y, cw: rect.width, ch: rect.height };
  selectTableForEdit(id);
}

function onMouseMove(e) {
  if (!dragging) return;
  const t = tables.find(x => x.id === dragging);
  if (!t) return;
  const canvas = document.getElementById('floor-canvas');
  const rect = canvas.getBoundingClientRect();
  const sz = tableSize(t);
  t.x = Math.max(0, Math.min(dragStart.tx + (e.clientX - dragStart.mx), rect.width - sz.w - 4));
  t.y = Math.max(0, Math.min(dragStart.ty + (e.clientY - dragStart.my), rect.height - sz.h - 4));
  const el = document.querySelector(`.tbl-el[data-tid="${dragging}"]`);
  if (el) { el.style.left = t.x + 'px'; el.style.top = t.y + 'px'; }
}

function onMouseUp() {
  if (dragging) { saveTables(); dragging = null; }
}

// ── Drag tactile ───────────────────────────────────────────────────────────
function startDragTouch(e, id) {
  if (!editMode) return;
  e.preventDefault();
  const touch = e.touches[0];
  const t = tables.find(x => x.id === id);
  if (!t) return;
  dragging  = id;
  dragStart = { mx: touch.clientX, my: touch.clientY, tx: t.x, ty: t.y };
  selectTableForEdit(id);
}

document.addEventListener('touchmove', e => {
  if (!dragging) return;
  e.preventDefault();
  const t     = tables.find(x => x.id === dragging);
  if (!t) return;
  const touch  = e.touches[0];
  const canvas = document.getElementById('floor-canvas');
  const rect   = canvas.getBoundingClientRect();
  const sz     = tableSize(t);
  t.x = Math.max(0, Math.min(dragStart.tx + (touch.clientX - dragStart.mx), rect.width - sz.w - 4));
  t.y = Math.max(0, Math.min(dragStart.ty + (touch.clientY - dragStart.my), rect.height - sz.h - 4));
  const el = document.querySelector(`.tbl-el[data-tid="${dragging}"]`);
  if (el) { el.style.left = t.x + 'px'; el.style.top = t.y + 'px'; }
}, { passive:false });

document.addEventListener('touchend', () => { if (dragging) { saveTables(); dragging = null; } });
document.addEventListener('mousemove', onMouseMove);
document.addEventListener('mouseup',   onMouseUp);

document.addEventListener('click', e => {
  if (editMode && !e.target.closest('.tbl-el') && !e.target.closest('#config-panel')) {
    selectedTableId = null;
    document.getElementById('selected-config').classList.add('hidden');
    renderTables();
  }
});

// ── Modal de service (click sur table en mode opérationnel) ────────────────
function openServiceModal(id) {
  svcTableId = id;
  const t = tables.find(x => x.id === id);
  if (!t) return;

  document.getElementById('svc-table-badge').textContent = t.name;
  document.getElementById('svc-table-title').textContent = `Table ${t.name}`;
  document.getElementById('svc-table-cap').textContent   = `${t.capacity} pers. max`;

  const today  = todayStr();
  const svcKey = tableService;

  const assignedId = t.assignments ? t.assignments[svcKey] : undefined;
  const resaForThisService = assignedId ? reservations.find(r => String(r.id) === String(assignedId)) : null;
  const currentResaId = resaForThisService ? assignedId : '';

  const available = reservations.filter(r =>
    r.date === today && r.status !== 'cancelled' && getServiceName(r.time) === svcKey
  );

  const sel = document.getElementById('svc-resa-select');
  sel.innerHTML = '<option value="">— Aucune (table libre) —</option>' +
    available.map(r => `<option value="${escapeHtml(r.id)}" ${String(currentResaId) === String(r.id) ? 'selected' : ''}>${escapeHtml(r.time)} — ${escapeHtml(r.name)} (${escapeHtml(r.covers)}p)</option>`).join('');
  sel.onchange = () => updateSvcResaDetail(sel.value);

  updateSvcResaDetail(currentResaId);

  const effectiveStatus = resaForThisService ? t.status : 'libre';
  document.getElementById('svc-btn-occupied').style.display = effectiveStatus !== 'occupied' ? '' : 'none';
  document.getElementById('svc-btn-free').style.display     = effectiveStatus !== 'libre'    ? '' : 'none';

  document.getElementById('modal-table-service').classList.remove('hidden');
}

function updateSvcResaDetail(resaId) {
  const resa = resaId ? reservations.find(r => String(r.id) === String(resaId)) : null;
  document.getElementById('svc-no-resa').classList.toggle('hidden', !!resa);
  document.getElementById('svc-resa-detail').style.display = resa ? '' : 'none';
  if (resa) {
    document.getElementById('svc-time').textContent   = resa.time;
    document.getElementById('svc-name').textContent   = resa.name;
    document.getElementById('svc-phone').textContent  = resa.phone;
    document.getElementById('svc-covers').textContent = resa.covers;
    const hasNotes = !!resa.notes;
    document.getElementById('svc-notes-wrap').classList.toggle('hidden', !hasNotes);
    if (hasNotes) document.getElementById('svc-notes').textContent = resa.notes;
  }
}

function closeServiceModal() {
  document.getElementById('modal-table-service').classList.add('hidden');
  svcTableId = null;
}

function svcSetOccupied() {
  const t = tables.find(x => x.id === svcTableId); if (!t) return;
  t.status = 'occupied'; saveTables(); closeServiceModal(); renderTables(); toast('Table marquée occupée');
}

function svcSetFree() {
  const t = tables.find(x => x.id === svcTableId); if (!t) return;
  if (t.assignments) delete t.assignments[tableService];
  t.status = 'libre'; saveTables(); closeServiceModal(); renderTables(); toast('Table libérée');
}

function svcSave() {
  const t = tables.find(x => x.id === svcTableId); if (!t) return;
  const svc    = tableService;
  const resaId = document.getElementById('svc-resa-select').value || null;
  if (!t.assignments) t.assignments = {};
  let tooSmall = false;
  if (resaId) {
    const resa = reservations.find(r => String(r.id) === String(resaId));
    tooSmall = !!(resa && parseInt(resa.covers) > parseInt(t.capacity));
    // Retire cette réservation d'une autre table POUR CE SERVICE uniquement (midi ≠ soir).
    tables.forEach(tb => { if (tb.assignments && String(tb.assignments[svc]) === String(resaId) && tb.id !== t.id) delete tb.assignments[svc]; });
    t.assignments[svc] = resaId;
    t.status = 'reserved';
  } else {
    delete t.assignments[svc];
    if (Object.keys(t.assignments).length === 0) t.status = 'libre';
  }
  saveTables(); closeServiceModal(); renderTables();
  toast(tooSmall ? `Table attribuée (plus petite que le groupe : ${t.capacity}p)` : 'Table mise à jour');
}
