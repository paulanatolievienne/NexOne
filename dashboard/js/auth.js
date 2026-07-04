// ─── Authentification Supabase (GoTrue REST, sans SDK) ───────────────────────
// Le dashboard expose des données clients (noms + téléphones). Une fois le RLS
// activé côté Supabase, c'est le JWT du restaurateur connecté qui débloque SES
// données ; la clé anon seule ne renvoie rien. Le login ci-dessous est l'UX ;
// la VRAIE sécurité est le RLS (voir supabase/migrations/0001_security_rls.sql).

const SUPA_URL  = (typeof config !== 'undefined' && config.supabaseUrl) || CONFIG_DEFAULTS.supabaseUrl;
const SUPA_ANON = (typeof config !== 'undefined' && config.supabaseKey) || CONFIG_DEFAULTS.supabaseKey;

let session = JSON.parse(localStorage.getItem('nexone-session') || 'null');

// En-têtes pour PostgREST : apikey = clé anon (gateway), Authorization = JWT user
// si connecté, sinon clé anon. Avec le RLS, seul le JWT user accède aux réservations.
function authHeaders(withJson) {
  const token = (session && session.access_token) ? session.access_token : SUPA_ANON;
  const h = { apikey: SUPA_ANON, Authorization: 'Bearer ' + token };
  if (withJson) h['Content-Type'] = 'application/json';
  return h;
}

function isAuthed() {
  return !!(session && session.access_token && session.expires_at && session.expires_at * 1000 > Date.now());
}

function persistSession(s) {
  if (s && !s.expires_at && s.expires_in) s.expires_at = Math.floor(Date.now() / 1000) + s.expires_in;
  session = s;
  localStorage.setItem('nexone-session', JSON.stringify(session));
}

async function authLogin(email, password) {
  const r = await fetch(`${SUPA_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: SUPA_ANON, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    throw new Error(e.error_description || e.msg || e.message || 'Identifiants invalides');
  }
  persistSession(await r.json());
  return session;
}

async function authRefresh() {
  if (!session || !session.refresh_token) return false;
  try {
    const r = await fetch(`${SUPA_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: { apikey: SUPA_ANON, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refresh_token })
    });
    if (!r.ok) { authLogout(); return false; }
    persistSession(await r.json());
    return true;
  } catch (_) { return false; }
}

function authLogout() {
  session = null;
  localStorage.removeItem('nexone-session');
  showLoginOverlay();
}

function showLoginOverlay() { const o = document.getElementById('auth-overlay'); if (o) o.classList.remove('hidden'); }
function hideLoginOverlay() { const o = document.getElementById('auth-overlay'); if (o) o.classList.add('hidden'); }

async function handleLoginSubmit(e) {
  if (e) e.preventDefault();
  const email = document.getElementById('auth-email').value.trim();
  const pwd   = document.getElementById('auth-password').value;
  const errEl = document.getElementById('auth-error');
  const btn   = document.getElementById('auth-submit');
  errEl.classList.add('hidden');
  btn.disabled = true;
  btn.textContent = 'Connexion…';
  try {
    await authLogin(email, pwd);
    hideLoginOverlay();
    if (typeof onAuthenticated === 'function') onAuthenticated();
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Se connecter';
  }
  return false;
}

// Décide au démarrage : montrer l'app (authentifié) ou l'écran de connexion.
// Échappatoire : config.requireAuth = false réutilise l'ancien comportement (clé anon).
async function authGate() {
  if (config.requireAuth === false) return true;
  if (isAuthed()) return true;
  if (session && session.refresh_token && await authRefresh()) return true;
  showLoginOverlay();
  return false;
}
