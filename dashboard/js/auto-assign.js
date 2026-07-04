// ─── Auto-assignation des tables ─────────────────────────────────────────────
function autoAssignTables() {
  const today    = todayStr();
  const services = getServices().map(s => s.name);
  let assigned   = 0, failed = [];

  services.forEach(svc => {
    const svcRes = reservations.filter(r =>
      r.date === today && r.status !== 'cancelled' && getServiceName(r.time) === svc
    );
    const svcTables = tables.filter(t => t.status !== 'closed');

    const usedTableIds = new Set(
      svcTables.filter(t => t.assignments && t.assignments[svc] != null).map(t => t.id)
    );

    const unassigned = svcRes
      .filter(r => !tables.some(t => t.assignments && String(t.assignments[svc]) === String(r.id)))
      .sort((a, b) => parseInt(b.covers) - parseInt(a.covers));

    unassigned.forEach(r => {
      const notes         = (r.notes || '').toLowerCase();
      const wantsTerrace  = /terrasse|ext[eé]rieur|dehors|jardin/.test(notes);
      const wantsWindow   = /fen[eê]tre|vitre|vue/.test(notes);

      let candidates = svcTables.filter(t =>
        parseInt(t.capacity) >= parseInt(r.covers) && !usedTableIds.has(t.id)
      );
      if (candidates.length === 0) { failed.push(r.name); return; }

      candidates = candidates.map(t => {
        const zone = (t.zone || '').toLowerCase();
        let score = 0;
        if (wantsTerrace && /terrasse/.test(zone))             score += 100;
        if (wantsWindow  && /fen[eê]tre|vitre|vue/.test(zone)) score += 60;
        if (!wantsTerrace && /salle/.test(zone))               score += 20;
        score -= (parseInt(t.capacity) - parseInt(r.covers)) * 5;
        return { ...t, score };
      }).sort((a, b) => b.score - a.score);

      const best = candidates[0];
      const tbl  = tables.find(x => x.id === best.id);
      if (!tbl) return;

      if (!tbl.assignments) tbl.assignments = {};
      tbl.assignments[svc] = r.id; tbl.status = 'reserved';
      usedTableIds.add(tbl.id);
      assigned++;
    });
  });

  saveTables(); renderTables(); renderToday();

  if (failed.length > 0) {
    toast(`${assigned} table${assigned > 1 ? 's' : ''} attribuée${assigned > 1 ? 's' : ''} — ${failed.length} sans table disponible : ${failed.join(', ')}`, 'error');
  } else if (assigned > 0) {
    toast(`${assigned} table${assigned > 1 ? 's' : ''} attribuée${assigned > 1 ? 's' : ''} automatiquement`);
  } else {
    toast('Toutes les réservations ont déjà une table');
  }
}

function resetTableAssignments() {
  if (!confirm('Réinitialiser toutes les attributions de tables du jour ?')) return;
  tables.forEach(t => { t.assignments = {}; t.status = 'libre'; });
  saveTables(); renderTables(); renderToday();
  toast('Attributions réinitialisées');
}

// Stubs de compatibilité (anciens handlers HTML)
function openAddTableModal() {}
function closeAddTableModal() {}
function saveNewTable() {}
