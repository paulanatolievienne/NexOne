// ─── Liste de toutes les réservations ───────────────────────────────────────
let allServiceFilter = 'all';

function setServiceFilter(s) {
  allServiceFilter = s;
  renderServiceFilterToggle();
  renderAll();
}

function renderAll() {
  const statusFilter = document.getElementById('filter-status')?.value || 'all';
  const search       = (document.getElementById('filter-search')?.value || '').toLowerCase();
  const dateFilter   = document.getElementById('filter-date')?.value || '';

  let filtered = reservations
    .filter(r => statusFilter === 'all' || r.status === statusFilter)
    .filter(r => (r.name || '').toLowerCase().includes(search))
    .filter(r => !dateFilter || r.date === dateFilter)
    .filter(r => allServiceFilter === 'all' || getServiceName(r.time) === allServiceFilter)
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));

  const container = document.getElementById('reservations-by-service');
  if (!container) return;

  if (filtered.length === 0) {
    container.innerHTML = `<div class="text-center py-16 text-gray-400">
      <svg class="w-10 h-10 mx-auto mb-3 text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
      </svg>
      <p class="text-sm">Aucune réservation pour ce filtre</p>
    </div>`;
    return;
  }

  const groups = {};
  filtered.forEach(r => {
    const svc = getServiceName(r.time);
    const key = r.date + '|' + svc;
    if (!groups[key]) groups[key] = { date: r.date, svc, items: [] };
    groups[key].items.push(r);
  });

  const sortedKeys = Object.keys(groups).sort((a, b) => b.localeCompare(a));

  container.innerHTML = sortedKeys.map(key => {
    const g       = groups[key];
    const covers  = g.items.filter(r => r.status !== 'cancelled').reduce((s, r) => s + parseInt(r.covers || 0), 0);
    const isToday  = g.date === todayStr();
    const isFuture = g.date > todayStr();

    return `
    <div>
      <div class="flex items-center gap-3 mb-3">
        <div class="flex items-center gap-2">
          <span class="text-sm font-semibold text-gray-900">${formatDate(g.date)}</span>
          ${isToday  ? '<span class="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-medium">Aujourd\'hui</span>' : ''}
          ${isFuture ? '<span class="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">À venir</span>'      : ''}
        </div>
        <span class="text-xs font-medium px-2.5 py-1 rounded-full ${g.svc === 'Déjeuner' ? 'bg-sky-100 text-sky-700' : 'bg-purple-100 text-purple-700'}">${g.svc}</span>
        <span class="text-xs text-gray-400">${g.items.length} résa · ${covers} couverts</span>
        <div class="flex-1 h-px bg-gray-100"></div>
      </div>
      <div class="space-y-2">
        ${g.items.map(r => reservationRowCard(r)).join('')}
      </div>
    </div>`;
  }).join('');
}

function reservationRowCard(r) {
  const svc = getServiceName(r.time);
  const assignedTable = tables.find(t => t.assignments && String(t.assignments[svc]) === String(r.id));
  const _tbzRow = {};
  tables.filter(t => t.status !== 'closed').forEach(t => {
    const z = t.zone || 'salle';
    if (!_tbzRow[z]) _tbzRow[z] = [];
    _tbzRow[z].push(t);
  });
  const tableOptions = Object.entries(_tbzRow).map(([zone, zt]) => {
    const opts = zt.map(t => {
      const tooSmall = parseInt(t.capacity) < parseInt(r.covers);
      return `<option value="${escapeHtml(t.id)}" ${assignedTable?.id === t.id ? 'selected' : ''}>${escapeHtml(t.name)} (${escapeHtml(t.capacity)}p)${tooSmall ? ' ⚠' : ''}</option>`;
    }).join('');
    return `<optgroup label="${ZONE_LABELS[zone] || escapeHtml(zone)}">${opts}</optgroup>`;
  }).join('');

  return `
  <div class="bg-white rounded-xl border border-gray-100 px-5 py-4 flex items-center gap-4 card-hover ${r.status === 'cancelled' ? 'opacity-50' : ''}">
    <div class="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center text-orange-600 font-bold text-sm flex-shrink-0">
      ${escapeHtml((r.name || '?').charAt(0).toUpperCase())}
    </div>
    <div class="flex-1 min-w-0">
      <div class="flex items-center gap-2 mb-0.5">
        <p class="font-semibold text-gray-900 text-sm">${escapeHtml(r.name)}</p>
        ${sourceTag(r.source)}
        ${statusBadge(r.status)}
      </div>
      <div class="flex items-center gap-3 text-xs text-gray-400">
        <span class="font-medium text-gray-600">${escapeHtml(r.time)}</span>
        <span>·</span><span>${escapeHtml(r.covers)} couvert${parseInt(r.covers) > 1 ? 's' : ''}</span>
        <span>·</span><span>${escapeHtml(r.phone)}</span>
        ${r.notes ? `<span>·</span><span class="truncate max-w-xs">${escapeHtml(r.notes)}</span>` : ''}
      </div>
    </div>
    <div class="flex-shrink-0">
      <select onchange="assignTableFromList('${r.id}', this.value)"
        class="border border-gray-200 rounded-lg px-2 py-1.5 text-xs bg-white text-gray-600 max-w-32">
        <option value="">Table...</option>
        ${tableOptions}
      </select>
    </div>
    <div class="flex items-center gap-1 flex-shrink-0">
      ${r.status === 'pending' ? `
        <button onclick="updateStatus('${r.id}', 'confirmed')" title="Confirmer"
          class="w-8 h-8 rounded-lg bg-green-50 hover:bg-green-100 flex items-center justify-center text-green-600 transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
        </button>` : ''}
      <button onclick="openEditModal('${r.id}')" title="Modifier"
        class="w-8 h-8 rounded-lg bg-gray-50 hover:bg-gray-100 flex items-center justify-center text-gray-500 transition-colors">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
      </button>
      ${r.status !== 'cancelled' ? `
        <button onclick="updateStatus('${r.id}', 'cancelled')" title="Annuler"
          class="w-8 h-8 rounded-lg bg-red-50 hover:bg-red-100 flex items-center justify-center text-red-400 transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>` : ''}
    </div>
  </div>`;
}

function assignTableFromList(resaId, tableId) {
  const r = reservations.find(x => String(x.id) === String(resaId));
  if (!r) return;
  const svc = getServiceName(r.time);
  let tooSmall = false;
  tables.forEach(t => { if (t.assignments && String(t.assignments[svc]) === String(resaId)) delete t.assignments[svc]; });
  if (tableId) {
    const t = tables.find(x => x.id === tableId);
    if (t) {
      if (!t.assignments) t.assignments = {};
      tooSmall = parseInt(t.capacity) < parseInt(r.covers);
      t.assignments[svc] = resaId; t.status = 'reserved';
    }
  }
  saveTables(); renderAll();
  toast(!tableId ? 'Attribution retirée' : (tooSmall ? 'Attribuée (table plus petite que le groupe)' : 'Table attribuée'));
}

function updateStatus(id, status) {
  const r = reservations.find(x => String(x.id) === String(id));
  if (!r) return;
  r.status = status;
  saveData(); renderToday(); renderAll();
  const msg = { confirmed:'Réservation confirmée', cancelled:'Réservation annulée', pending:'Mise en attente' };
  toast(msg[status] || 'Mis à jour');
}
