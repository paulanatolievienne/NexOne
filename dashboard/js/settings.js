// ─── Paramètres ──────────────────────────────────────────────────────────────
function loadSettings() {
  document.getElementById('set-name').value          = config.restaurantName;
  document.getElementById('set-twilio').value        = config.twilioPhone;
  document.getElementById('set-original-phone').value = config.originalPhone || '';
  document.getElementById('set-max-covers').value    = config.maxCovers;
  document.getElementById('set-lunch-start').value   = config.lunchStart;
  document.getElementById('set-lunch-end').value     = config.lunchEnd;
  document.getElementById('set-dinner-start').value  = config.dinnerStart;
  document.getElementById('set-dinner-end').value    = config.dinnerEnd;
  document.getElementById('set-sheet-id').value      = config.sheetId || '15qHzFlSQoLq_fRPqjqBfLRP7YOhJhV4jFZbRYxObYuU';
  document.getElementById('set-api-key').value       = config.apiKey || '';
  document.getElementById('sidebar-restaurant-name').textContent = config.restaurantName;
  const ctxEl = document.getElementById('set-context-ia');
  if (ctxEl) ctxEl.value = config.contextIA || '';
  renderServicesList();
  updateSheetStatus();
}

function renderServicesList() {
  const c = document.getElementById('services-list');
  if (!c) return;
  const svcs = getServices();
  c.innerHTML = svcs.map((s, i) => `
    <div class="flex items-center gap-2">
      <input type="text" value="${escapeHtml(s.name)}" oninput="updateService(${i},'name',this.value)"
        class="flex-1 border border-gray-200 rounded-lg px-2 py-1.5 text-sm" placeholder="Nom du service" />
      <input type="time" value="${s.start}" oninput="updateService(${i},'start',this.value)"
        class="w-24 border border-gray-200 rounded-lg px-2 py-1.5 text-sm" />
      <span class="text-gray-300 text-xs">→</span>
      <input type="time" value="${s.end}" oninput="updateService(${i},'end',this.value)"
        class="w-24 border border-gray-200 rounded-lg px-2 py-1.5 text-sm" />
      ${svcs.length > 1
        ? `<button onclick="deleteService(${i})" class="w-7 h-7 flex items-center justify-center text-red-300 hover:text-red-500 text-lg leading-none">×</button>`
        : '<div class="w-7"></div>'}
    </div>`).join('');
}

function updateService(i, field, value) {
  if (!config.services) config.services = getServices().map(s => ({...s}));
  config.services[i][field] = value;
  tableService = config.services[0].name;
  renderServiceToggle();
  renderServiceFilterToggle();
}

function addService() {
  if (!config.services) config.services = getServices().map(s => ({...s}));
  config.services.push({ id: 's' + Date.now(), name: 'Service', start: '15:00', end: '18:00' });
  renderServicesList(); renderServiceToggle(); renderServiceFilterToggle();
}

function deleteService(i) {
  if (!config.services || config.services.length <= 1) return;
  config.services.splice(i, 1);
  tableService = config.services[0].name;
  renderServicesList(); renderServiceToggle(); renderServiceFilterToggle(); renderTables();
}

function saveSettings() {
  config.restaurantName = document.getElementById('set-name').value || 'Mon Restaurant';
  config.twilioPhone    = document.getElementById('set-twilio').value;
  config.originalPhone  = document.getElementById('set-original-phone').value;
  config.maxCovers      = parseInt(document.getElementById('set-max-covers').value) || 60;
  config.lunchStart     = document.getElementById('set-lunch-start').value;
  config.lunchEnd       = document.getElementById('set-lunch-end').value;
  config.dinnerStart    = document.getElementById('set-dinner-start').value;
  config.dinnerEnd      = document.getElementById('set-dinner-end').value;
  config.contextIA      = (document.getElementById('set-context-ia')?.value || '').trim();
  if (!config.services || !config.services.length) config.services = [...CONFIG_DEFAULTS.services];
  tableService = getServices()[0].name;
  renderServiceToggle(); renderServiceFilterToggle();
  saveData();
  document.getElementById('sidebar-restaurant-name').textContent = config.restaurantName;

  if (config.contextIA !== undefined && config.supabaseUrl && config.supabaseKey && config.restaurantId) {
    fetch(`${config.supabaseUrl}/rest/v1/restaurants?id=eq.${config.restaurantId}`, {
      method: 'PATCH',
      // JWT du restaurateur connecté (RLS : seul le propriétaire peut modifier son resto).
      headers: { ...(typeof authHeaders === 'function' ? authHeaders(true) : { 'apikey': config.supabaseKey, 'Authorization': `Bearer ${config.supabaseKey}`, 'Content-Type': 'application/json' }), 'Prefer': 'return=minimal' },
      body: JSON.stringify({ context_ia: config.contextIA })
    }).then(r => {
      if (!r.ok) console.warn('context_ia sync failed');
    }).catch(() => {});
  }
  toast('Paramètres enregistrés');
}

function toggleDay(day) {
  const btn = document.querySelector(`#day-${day} .day-btn`);
  const idx = config.openDays.indexOf(day);
  if (idx === -1) {
    config.openDays.push(day);
    btn.className = 'day-btn px-3 py-1.5 rounded-lg text-sm font-medium bg-orange-100 text-orange-700';
  } else {
    config.openDays.splice(idx, 1);
    btn.className = 'day-btn px-3 py-1.5 rounded-lg text-sm font-medium bg-gray-100 text-gray-400';
  }
}
