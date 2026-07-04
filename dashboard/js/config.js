// ─── Configuration & état global ────────────────────────────────────────────
const CONFIG_DEFAULTS = {
  restaurantName: 'La Puce',
  ownerName: 'Valérie & Loig Gicquel',
  twilioPhone: '+33 1 84 80 XX XX',
  originalPhone: '',
  maxCovers: 30,
  lunchStart: '12:00', lunchEnd: '14:00',
  dinnerStart: '19:30', dinnerEnd: '22:00',
  services: [
    { id: 's1', name: 'Déjeuner', start: '12:00', end: '14:00' },
    { id: 's2', name: 'Dîner',    start: '19:30', end: '22:00' }
  ],
  openDays: ['mar','mer','jeu','ven','sam'],
  sheetId: '15qHzFlSQoLq_fRPqjqBfLRP7YOhJhV4jFZbRYxObYuU',
  apiKey: '',
  supabaseUrl:  'https://wltymzapsfwlaiqqmkmc.supabase.co',
  supabaseKey:  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndsdHltemFwc2Z3bGFpcXFta21jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAyMzMwNDQsImV4cCI6MjA5NTgwOTA0NH0.UbGqwbaEMfJItOsgVSfoKi676KWGcWo9wb4q65FQ8RE',
  restaurantId: '3f0ddb1c-29bb-42fb-9cc3-87b5a76fdb3e',
  contextIA: '',
  // Exige la connexion du restaurateur (Supabase Auth) pour ouvrir le dashboard.
  // Mettre à false réactive l'ancien comportement (clé anon, à n'utiliser que si
  // le RLS n'est pas encore activé). Voir SECURITE_MIGRATION.md.
  requireAuth: true
};

let config = { ...CONFIG_DEFAULTS, ...JSON.parse(localStorage.getItem('nexone-config') || '{}') };
if (!config.supabaseKey)    config.supabaseKey    = CONFIG_DEFAULTS.supabaseKey;
if (!config.supabaseUrl)    config.supabaseUrl    = CONFIG_DEFAULTS.supabaseUrl;
if (!config.restaurantId)   config.restaurantId   = CONFIG_DEFAULTS.restaurantId;

let reservations = JSON.parse(localStorage.getItem('nexone-reservations') || '[]');
let editingId    = null;
