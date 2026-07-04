// ─── Utilitaires ────────────────────────────────────────────────────────────

// Échappe les données dynamiques avant insertion via innerHTML (anti-XSS).
// Les noms/notes/téléphones viennent d'appels téléphoniques traités par l'IA :
// ce sont des entrées non maîtrisées qui ne doivent jamais être injectées brutes.
function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function saveData() {
  localStorage.setItem('nexone-reservations', JSON.stringify(reservations));
  // On ne persiste pas la clé API Google (secret) en localStorage.
  const { apiKey, ...safeConfig } = config;
  localStorage.setItem('nexone-config', JSON.stringify(safeConfig));
}

function toast(msg, type = 'success') {
  const t    = document.getElementById('toast');
  const icon = document.getElementById('toast-icon');
  document.getElementById('toast-msg').textContent = msg;
  icon.className = `w-4 h-4 ${type === 'success' ? 'text-green-400' : 'text-red-400'}`;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), 3000);
}

// Date du jour en heure LOCALE (toISOString renverrait la date UTC → décalage
// le soir en France : les réservations du dîner « disparaîtraient » après minuit UTC).
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatDate(d) {
  const date = new Date(d + 'T00:00:00');
  return date.toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long' });
}

function normalizeStatus(s) {
  const map = {
    'confirmé':'confirmed', 'confirme':'confirmed', 'confirmed':'confirmed',
    'en attente':'pending', 'pending':'pending',
    'annulé':'cancelled',   'annule':'cancelled',   'cancelled':'cancelled',
    'arrivé':'arrived',     'arrive':'arrived',      'arrived':'arrived'
  };
  return map[(s || '').toLowerCase()] || 'confirmed';
}

function statusBadge(s) {
  s = normalizeStatus(s);
  const map = { confirmed:'Confirmé', pending:'En attente', cancelled:'Annulé', arrived:'Arrivé ✓' };
  const cls = {
    confirmed: 'status-confirmed',
    pending:   'status-pending',
    cancelled: 'status-cancelled',
    arrived:   'bg-teal-100 text-teal-700'
  };
  return `<span class="${cls[s] || ''} text-xs font-medium px-2.5 py-1 rounded-full">${map[s] || s}</span>`;
}

function sourceTag(s) {
  if (s === 'ia')
    return '<span class="text-xs text-orange-500 font-medium bg-orange-50 px-2 py-0.5 rounded-full">IA</span>';
  return '<span class="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">Manuel</span>';
}

function setFilterDate(val) {
  const el = document.getElementById('filter-date');
  if (el) el.value = val;
}

function shiftDay(delta) {
  const el = document.getElementById('filter-date');
  if (!el) return;
  const cur = el.value || todayStr();
  const d = new Date(cur + 'T00:00:00');
  d.setDate(d.getDate() + delta);
  el.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  renderAll();
}
