// ─── Vue Aujourd'hui ─────────────────────────────────────────────────────────
function renderToday() {
  const today     = todayStr();
  const todayRes  = reservations.filter(r => r.date === today && r.status !== 'cancelled');
  const totalCovers = todayRes.reduce((s, r) => s + parseInt(r.covers || 0), 0);
  const pending   = reservations.filter(r => r.date === today && r.status === 'pending').length;
  const maxCovers = (config.maxCovers * getServices().length) || 1;
  const rate      = Math.min(100, Math.round(totalCovers / maxCovers * 100));

  document.getElementById('stat-total').textContent     = todayRes.length;
  document.getElementById('stat-covers').textContent    = totalCovers;
  document.getElementById('stat-max-covers').textContent = maxCovers;
  document.getElementById('stat-pending').textContent   = pending;
  document.getElementById('stat-rate').textContent      = rate + '%';
  document.getElementById('bar-used').textContent       = totalCovers;
  document.getElementById('bar-max').textContent        = maxCovers;
  document.getElementById('capacity-bar').style.width   = rate + '%';
  document.getElementById('capacity-bar').className     = `capacity-bar h-3 rounded-full ${rate >= 90 ? 'bg-red-400' : rate >= 70 ? 'bg-orange-400' : 'bg-green-400'}`;
  document.getElementById('today-date').textContent     = formatDate(today);

  const slots    = {};
  const todayAll = reservations.filter(r => r.date === today);
  todayAll.forEach(r => {
    const key = getServiceName(r.time);
    if (!slots[key]) slots[key] = { reservations: [] };
    slots[key].reservations.push(r);
  });

  const container = document.getElementById('slots-container');
  container.innerHTML = '';

  if (Object.keys(slots).length === 0) {
    container.innerHTML = `<div class="text-center py-16 text-gray-400">
      <svg class="w-12 h-12 mx-auto mb-3 text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
      </svg>
      <p class="text-sm">Aucune réservation pour aujourd'hui</p>
      <button onclick="openAddModal()" class="mt-3 text-orange-500 text-sm hover:underline">Ajouter une réservation</button>
    </div>`;
    return;
  }

  Object.entries(slots).forEach(([label, data]) => {
    const covers = data.reservations.filter(r => r.status !== 'cancelled').reduce((s, r) => s + parseInt(r.covers || 0), 0);
    const maxS   = config.maxCovers || 1;
    const pct    = Math.min(100, Math.round(covers / maxS * 100));
    const slotEl = document.createElement('div');
    slotEl.innerHTML = `
      <div class="flex items-center gap-4 mb-3">
        <h2 class="text-base font-semibold text-gray-900">${label}</h2>
        <div class="flex-1 h-px bg-gray-100"></div>
        <span class="text-sm text-gray-400">${covers}/${maxS} couverts</span>
        <div class="w-24 bg-gray-100 rounded-full h-1.5">
          <div class="h-1.5 rounded-full ${pct >= 90 ? 'bg-red-400' : 'bg-orange-400'}" style="width:${pct}%"></div>
        </div>
      </div>
      <div class="space-y-2">
        ${data.reservations.map(r => reservationCard(r)).join('')}
      </div>`;
    container.appendChild(slotEl);
  });
}

function reservationCard(r) {
  const st      = normalizeStatus(r.status);
  const arrived  = st === 'arrived';
  const cancelled = st === 'cancelled';

  const statusColors = {
    confirmed: 'border-l-orange-400 bg-white',
    pending:   'border-l-amber-400 bg-amber-50/30',
    arrived:   'border-l-teal-400 bg-teal-50/30',
    cancelled: 'border-l-gray-200 bg-gray-50 opacity-50',
  };
  const dotColors = {
    confirmed: 'bg-orange-400', pending: 'bg-amber-400',
    arrived:   'bg-teal-400',   cancelled: 'bg-gray-300'
  };

  const svc = getServiceName(r.time);
  const assignedTable = tables.find(t => t.assignments && String(t.assignments[svc]) === String(r.id));
  const _tbzCard = {};
  tables.filter(t => t.status !== 'closed').forEach(t => {
    const z = t.zone || 'salle';
    if (!_tbzCard[z]) _tbzCard[z] = [];
    _tbzCard[z].push(t);
  });
  const tableOptions = Object.entries(_tbzCard).map(([zone, zt]) => {
    const opts = zt.map(t => {
      const tooSmall = parseInt(t.capacity) < parseInt(r.covers);
      return `<option value="${escapeHtml(t.id)}" ${assignedTable?.id === t.id ? 'selected' : ''}>${escapeHtml(t.name)} (${escapeHtml(t.capacity)}p)${tooSmall ? ' ⚠' : ''}</option>`;
    }).join('');
    return `<optgroup label="${ZONE_LABELS[zone] || escapeHtml(zone)}">${opts}</optgroup>`;
  }).join('');

  return `
  <div class="rounded-xl border border-gray-100 border-l-4 ${statusColors[st] || statusColors.confirmed} p-4 card-hover">
    <div class="flex items-center gap-4">
      <div class="relative flex-shrink-0">
        <div class="w-11 h-11 rounded-full bg-orange-100 flex items-center justify-center text-orange-700 font-bold text-base">
          ${escapeHtml((r.name || '?').charAt(0).toUpperCase())}
        </div>
        <span class="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${dotColors[st] || dotColors.confirmed}"></span>
      </div>
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2 mb-0.5">
          <p class="font-semibold text-gray-900 text-base">${escapeHtml(r.name)}</p>
          ${sourceTag(r.source)}
        </div>
        <div class="flex items-center gap-2 text-sm text-gray-500 flex-wrap">
          <span class="font-semibold text-gray-800">${escapeHtml(r.time)}</span>
          <span class="text-gray-300">·</span>
          <span>${escapeHtml(r.covers)} couvert${parseInt(r.covers) > 1 ? 's' : ''}</span>
          <span class="text-gray-300">·</span>
          <span>${escapeHtml(r.phone)}</span>
          ${r.notes ? `<span class="text-gray-300">·</span><span class="text-gray-400 text-xs italic truncate max-w-xs">${escapeHtml(r.notes)}</span>` : ''}
        </div>
      </div>
      <div class="flex items-center gap-2 flex-shrink-0">
        <select onchange="assignTableFromCard('${r.id}', this.value)"
          class="border border-gray-200 rounded-lg px-2 py-1.5 text-xs bg-white text-gray-600 min-w-36">
          <option value="">${assignedTable ? 'Table ' + escapeHtml(assignedTable.name) : 'Table...'}</option>
          ${tableOptions}
        </select>
        ${!cancelled ? `
        <button onclick="toggleArrived('${r.id}')"
          class="px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5
            ${arrived
              ? 'bg-teal-500 text-white hover:bg-teal-600'
              : 'bg-gray-100 text-gray-600 hover:bg-teal-50 hover:text-teal-700 border border-gray-200'}">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
          </svg>
          ${arrived ? 'Arrivé' : 'Check-in'}
        </button>` : ''}
        <button onclick="openEditModal('${r.id}')" title="Modifier"
          class="w-8 h-8 rounded-lg bg-gray-50 hover:bg-gray-100 flex items-center justify-center text-gray-500 transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
          </svg>
        </button>
        ${!cancelled ? `
        <button onclick="updateStatus('${r.id}', 'cancelled')" title="Annuler"
          class="w-8 h-8 rounded-lg bg-red-50 hover:bg-red-100 flex items-center justify-center text-red-400 transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>` : ''}
      </div>
    </div>
  </div>`;
}

function toggleArrived(id) {
  const r = reservations.find(x => String(x.id) === String(id));
  if (!r) return;
  r.status = normalizeStatus(r.status) === 'arrived' ? 'confirmed' : 'arrived';
  saveData(); renderToday();
  toast(r.status === 'arrived' ? '✓ Check-in effectué' : 'Statut remis à confirmé');
}

function assignTableFromCard(resaId, tableId) {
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
  saveTables(); renderToday();
  toast(!tableId ? 'Attribution retirée' : (tooSmall ? 'Attribuée (table plus petite que le groupe)' : 'Table attribuée'));
}
