// ─── Modal Nouvelle / Modifier réservation ───────────────────────────────────
function openAddModal() {
  editingId = null;
  document.getElementById('modal-title').textContent  = 'Nouvelle réservation';
  document.getElementById('modal-id').value           = '';
  document.getElementById('modal-name').value         = '';
  document.getElementById('modal-date').value         = todayStr();
  document.getElementById('modal-time').value         = '12:00';
  document.getElementById('modal-covers').value       = '2';
  document.getElementById('modal-phone').value        = '';
  document.getElementById('modal-status').value       = 'confirmed';
  document.getElementById('modal-notes').value        = '';
  document.getElementById('modal').classList.remove('hidden');
  document.getElementById('modal-name').focus();
}

function openEditModal(id) {
  const r = reservations.find(x => String(x.id) === String(id));
  if (!r) return;
  editingId = id;
  document.getElementById('modal-title').textContent  = 'Modifier la réservation';
  document.getElementById('modal-name').value         = r.name;
  document.getElementById('modal-date').value         = r.date;
  document.getElementById('modal-time').value         = r.time;
  document.getElementById('modal-covers').value       = r.covers;
  document.getElementById('modal-phone').value        = r.phone;
  document.getElementById('modal-status').value       = r.status;
  document.getElementById('modal-notes').value        = r.notes || '';
  document.getElementById('modal').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal').classList.add('hidden');
  editingId = null;
}

function saveReservation() {
  const name   = document.getElementById('modal-name').value.trim();
  const date   = document.getElementById('modal-date').value;
  const time   = document.getElementById('modal-time').value;
  const covers = parseInt(document.getElementById('modal-covers').value) || 1;
  const phone  = document.getElementById('modal-phone').value.trim();
  const status = document.getElementById('modal-status').value;
  const notes  = document.getElementById('modal-notes').value.trim();

  if (!name || !date || !time) {
    toast('Remplissez au moins le nom, la date et l\'heure', 'error');
    return;
  }

  if (status !== 'cancelled') {
    const service = getServiceName(time);
    const used = reservations
      .filter(r => r.date === date && r.status !== 'cancelled' && String(r.id) !== String(editingId))
      .filter(r => getServiceName(r.time) === service)
      .reduce((s, r) => s + parseInt(r.covers || 0), 0);
    if (used + covers > config.maxCovers) {
      toast(`Capacité dépassée ! Il reste ${config.maxCovers - used} couverts sur ce service.`, 'error');
      return;
    }
  }

  if (editingId) {
    const r = reservations.find(x => String(x.id) === String(editingId));
    if (!r) { toast('Réservation introuvable', 'error'); return; }
    Object.assign(r, { name, date, time, covers, phone, status, notes });
  } else {
    reservations.push({ id: Date.now(), name, date, time, covers, phone, status, notes, source: 'manual' });
  }

  saveData(); closeModal(); renderToday(); renderAll();
  toast(editingId ? 'Réservation modifiée' : 'Réservation ajoutée');
}
