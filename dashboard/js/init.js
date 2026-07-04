// ─── Navigation ──────────────────────────────────────────────────────────────
function showTab(name) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
  document.getElementById('tab-' + name).classList.remove('hidden');
  ['today','reservations','tables','stats','settings'].forEach(t => {
    const nav = document.getElementById('nav-' + t);
    if (nav) { nav.classList.remove('active', 'text-white'); nav.classList.add('text-gray-400'); }
  });
  const active = document.getElementById('nav-' + name);
  if (active) { active.classList.add('active', 'text-white'); active.classList.remove('text-gray-400'); }
  if (name === 'today')        renderToday();
  if (name === 'reservations') { setFilterDate(todayStr()); renderAll(); }
  if (name === 'tables')       renderTables();
  if (name === 'settings')     loadSettings();
  return false;
}

// ─── Données de démo ─────────────────────────────────────────────────────────
if (reservations.length === 0) {
  const today = new Date().toISOString().split('T')[0];
  reservations = [
    { id: 1, name: 'Famille Martin',  date: today, time: '12:00', covers: 4, phone: '06 12 34 56 78', status: 'confirmed', notes: 'Table en terrasse', source: 'ia' },
    { id: 2, name: 'Sophie Bernard', date: today, time: '12:30', covers: 2, phone: '07 87 65 43 21', status: 'confirmed', notes: '', source: 'ia' },
    { id: 3, name: 'Karim Nasri',    date: today, time: '13:00', covers: 3, phone: '06 55 44 33 22', status: 'pending',   notes: 'Allergie noix', source: 'ia' },
    { id: 4, name: 'Claire Dumont',  date: today, time: '12:30', covers: 6, phone: '06 11 22 33 44', status: 'confirmed', notes: 'Anniversaire', source: 'ia' },
    { id: 5, name: 'Thomas Lebrun',  date: today, time: '20:00', covers: 2, phone: '07 99 88 77 66', status: 'confirmed', notes: '', source: 'ia' },
    { id: 6, name: 'Entreprise ABC', date: today, time: '20:00', covers: 8, phone: '01 55 66 77 88', status: 'pending',   notes: 'Repas pro', source: 'ia' },
    { id: 7, name: 'Julie Moreau',   date: today, time: '20:30', covers: 2, phone: '06 44 55 66 77', status: 'confirmed', notes: '', source: 'ia' },
    { id: 8, name: 'David Chen',     date: today, time: '19:30', covers: 5, phone: '07 33 44 55 66', status: 'cancelled', notes: '', source: 'ia' },
  ];
  saveData();
}

// ─── Event listeners ──────────────────────────────────────────────────────────
document.getElementById('modal').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

// ─── Initialisation ───────────────────────────────────────────────────────────
document.getElementById('today-date').textContent             = formatDate(todayStr());
document.getElementById('sidebar-restaurant-name').textContent = config.restaurantName;
document.getElementById('sidebar-owner').textContent          = config.ownerName || 'Gérant';
document.getElementById('sidebar-phone').textContent          = config.twilioPhone || 'IA active';

renderServiceToggle();
renderServiceFilterToggle();
renderToday();

// Appelé une fois le restaurateur authentifié (ou si requireAuth=false).
function onAuthenticated() {
  if (config.supabaseKey) fetchFromSupabase();
}

// Porte d'entrée : si non connecté, authGate() affiche l'écran de connexion et
// les données ne sont pas chargées. Sinon on charge le dashboard normalement.
if (typeof authGate === 'function') {
  authGate().then(ok => { if (ok) onAuthenticated(); });
} else {
  onAuthenticated();
}
