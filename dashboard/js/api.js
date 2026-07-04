// ─── API Supabase ────────────────────────────────────────────────────────────
async function fetchFromSupabase() {
  const url = config.supabaseUrl  || 'https://wltymzapsfwlaiqqmkmc.supabase.co';
  const key = config.supabaseKey  || '';
  const rid = config.restaurantId || '3f0ddb1c-29bb-42fb-9cc3-87b5a76fdb3e';

  if (!key) { toast('Clé Supabase non configurée dans les Paramètres', 'error'); return; }

  const endpoint = `${url}/rest/v1/reservations?restaurant_id=eq.${rid}&order=date_resa.desc,heure_resa.asc&select=*`;

  try {
    // authHeaders() (auth.js) utilise le JWT du restaurateur connecté si présent,
    // sinon la clé anon. Avec le RLS activé, seul le JWT du propriétaire renvoie ses données.
    const resp = await fetch(endpoint, {
      headers: { ...(typeof authHeaders === 'function' ? authHeaders() : { apikey: key, Authorization: 'Bearer ' + key }), 'Accept': 'application/json' }
    });
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      toast('Erreur Supabase : ' + (err.message || resp.status), 'error');
      return;
    }
    const rows = await resp.json();

    const manuals     = reservations.filter(r => r.source === 'manual');
    const supabaseRes = rows.map(r => ({
      id:     r.id,
      name:   r.nom_client || '—',
      phone:  r.telephone || '',
      covers: parseInt(r.nb_personnes) || 1,
      date:   r.date_resa || '',
      time:   (r.heure_resa || '12:00:00').substring(0, 5),
      notes:  r.details || '',
      status: normalizeStatus(r.statut || 'confirmé'),
      source: r.source || 'ia',
    }));

    reservations = [...manuals, ...supabaseRes];
    saveData(); renderToday(); renderAll();
    toast(`${supabaseRes.length} réservation(s) chargée(s) depuis Supabase`);
  } catch(e) {
    toast('Impossible de contacter Supabase', 'error');
    console.error(e);
  }
}

// ─── API Google Sheets ───────────────────────────────────────────────────────
function parseResaDate(str) {
  if (!str) return '';
  str = str.trim();
  const ddmm = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (ddmm) return `${ddmm[3]}-${ddmm[2].padStart(2,'0')}-${ddmm[1].padStart(2,'0')}`;
  const iso = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (iso) return iso[1];
  return str;
}

function parseTime(str) {
  if (!str) return '12:00';
  return str.trim().substring(0, 5);
}

function rowToReservation(row, index) {
  const statut = (row[8] || '').trim().toLowerCase();
  let status = 'pending';
  if (statut === 'confirmé' || statut === 'confirme' || statut === 'confirmed') status = 'confirmed';
  if (statut === 'annulé'   || statut === 'annule'   || statut === 'cancelled') status = 'cancelled';
  return {
    id:         row[7] || ('sheet-' + index),
    name:       row[1] || '—',
    phone:      String(row[2] || ''),
    covers:     parseInt(row[3]) || 1,
    date:       parseResaDate(row[4]),
    time:       parseTime(row[5]),
    notes:      row[6] || '',
    status,
    table:      row[9] || '',
    source:     'ia',
    dateAppel:  row[0] || ''
  };
}

async function fetchFromSheets() {
  const key = config.apiKey;
  const id  = config.sheetId;
  if (!key || !id) { toast('Entrez l\'ID du sheet et la clé API dans Paramètres', 'error'); return; }

  const url = `https://sheets.googleapis.com/v4/spreadsheets/${id}/values/A2:J1000?key=${key}`;
  try {
    const resp = await fetch(url);
    if (!resp.ok) {
      const err = await resp.json();
      toast('Erreur Sheets : ' + (err.error?.message || resp.status), 'error');
      return;
    }
    const data = await resp.json();
    const rows = data.values || [];

    const manuals  = reservations.filter(r => r.source !== 'ia');
    const sheetRes = rows.filter(r => r[1]).map((r, i) => rowToReservation(r, i));

    reservations = [...manuals, ...sheetRes];
    saveData(); renderToday(); renderAll(); updateSheetStatus();
    toast(`${sheetRes.length} réservations chargées depuis Google Sheets`);
  } catch(e) {
    toast('Impossible de contacter l\'API Google Sheets', 'error');
    console.error(e);
  }
}

function updateSheetStatus() {
  const el  = document.querySelector('.sheet-status-dot');
  const txt = document.querySelector('.sheet-status-text');
  if (!el || !txt) return;
  if (config.apiKey && config.sheetId) {
    el.className  = 'sheet-status-dot w-2 h-2 rounded-full bg-green-400';
    txt.textContent = 'Connecté — données Google Sheets actives';
  } else {
    el.className  = 'sheet-status-dot w-2 h-2 rounded-full bg-yellow-400';
    txt.textContent = 'Non connecté — données de démo';
  }
}

function connectSheet() {
  const id  = document.getElementById('set-sheet-id').value.trim();
  const key = document.getElementById('set-api-key').value.trim();
  if (!id || !key) { toast('Remplissez l\'ID du sheet ET la clé API', 'error'); return; }
  config.sheetId = id;
  config.apiKey  = key;
  saveData();
  fetchFromSheets();
}
