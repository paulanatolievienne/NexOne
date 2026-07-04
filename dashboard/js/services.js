// ─── Helpers services (doit être chargé avant tables.js) ────────────────────
function getServices() {
  return (config.services && config.services.length) ? config.services : CONFIG_DEFAULTS.services;
}

function getServiceForTime(timeStr) {
  const [h, m] = (timeStr || '12:00').split(':').map(Number);
  const t = h * 60 + (m || 0);
  const svcs = getServices();
  return svcs.find(s => {
    const [sh, sm] = s.start.split(':').map(Number);
    const [eh, em] = s.end.split(':').map(Number);
    return t >= sh * 60 + sm && t <= eh * 60 + em;
  }) || null;
}

function getServiceName(timeStr) {
  // null si l'heure ne tombe dans aucun service défini → étiquette « Hors service »
  // (évite de compter à tort une résa de 16h dans le Déjeuner).
  return getServiceForTime(timeStr)?.name || 'Hors service';
}
