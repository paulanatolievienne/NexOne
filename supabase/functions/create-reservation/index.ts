// =============================================================================
// NexOne — Edge Function : create-reservation
// -----------------------------------------------------------------------------
// Point d'entrée PUBLIC pour les réservations (formulaire web, et utilisable par
// n8n / l'IA vocale). Valide les entrées, applique un rate-limit léger, puis
// insère via la RPC transactionnelle `book_reservation` avec la clé service_role
// (qui n'est JAMAIS exposée au navigateur — elle vit uniquement ici, côté serveur).
//
// Déploiement (voir SECURITE_MIGRATION.md) :
//   supabase secrets set SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=...
//   supabase functions deploy create-reservation --no-verify-jwt
//   (--no-verify-jwt : l'endpoint est public ; la sécurité est dans la validation
//    + la RPC, pas dans un JWT utilisateur que le client public n'a pas.)
// =============================================================================

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// ⚠ En production, remplace "*" par le domaine exact du formulaire
// (ex: "https://reservation.nexone.app") pour limiter les appels cross-origin.
const ALLOWED_ORIGIN = Deno.env.get("FORM_ORIGIN") || "*";

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Rate-limit best-effort par IP (en mémoire, par instance). Pour une protection
// robuste contre le spam distribué, ajouter un captcha (Cloudflare Turnstile / hCaptcha).
const hits = new Map<string, number[]>();
function rateLimited(ip: string, max = 5, windowMs = 60_000): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > max;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

// Traduction des exceptions Postgres en messages clients.
const ERROR_MESSAGES: Record<string, [string, number]> = {
  CAPACITY_EXCEEDED:  ["Ce créneau est complet.", 409],
  DUPLICATE:          ["Une réservation identique existe déjà à votre nom.", 409],
  PAST_DATE:          ["La date sélectionnée est passée.", 400],
  INVALID_COVERS:     ["Nombre de couverts invalide.", 400],
  INVALID_NAME:       ["Nom invalide.", 400],
  UNKNOWN_RESTAURANT: ["Restaurant introuvable.", 404],
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST")    return json({ error: "Méthode non autorisée." }, 405);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) {
    return json({ error: "Trop de demandes. Réessayez dans une minute." }, 429);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Requête invalide." }, 400);
  }

  const restaurant_id = String(body.restaurant_id ?? "");
  const nom    = String(body.nom_client ?? body.nom ?? "").trim();
  const tel    = String(body.telephone ?? body.phone ?? "").replace(/\D/g, "");
  const covers = parseInt(String(body.nb_personnes ?? body.covers ?? ""), 10);
  const date   = String(body.date_resa ?? body.date ?? "");
  let   time   = String(body.heure_resa ?? body.time ?? "");
  const details = String(body.details ?? body.notes ?? "").slice(0, 300);

  // Validations (dupliquées avec la RPC : défense en profondeur)
  if (!/^[0-9a-f-]{36}$/i.test(restaurant_id)) return json({ error: "Restaurant invalide." }, 400);
  if (nom.length < 1 || nom.length > 80)        return json({ error: "Nom invalide." }, 400);
  if (tel.length < 9 || tel.length > 15)        return json({ error: "Téléphone invalide." }, 400);
  if (!Number.isInteger(covers) || covers < 1 || covers > 20) return json({ error: "Nombre de couverts invalide." }, 400);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date))        return json({ error: "Date invalide." }, 400);
  if (!/^\d{2}:\d{2}(:\d{2})?$/.test(time))     return json({ error: "Heure invalide." }, 400);
  if (time.length === 5) time += ":00";

  const rpc = await fetch(`${SUPABASE_URL}/rest/v1/rpc/book_reservation`, {
    method: "POST",
    headers: {
      apikey: SERVICE_ROLE,
      Authorization: `Bearer ${SERVICE_ROLE}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      p_restaurant_id: restaurant_id,
      p_nom: nom,
      p_tel: tel,
      p_covers: covers,
      p_date: date,
      p_time: time,
      p_details: details || null,
      p_source: "formulaire",
    }),
  });

  if (!rpc.ok) {
    const txt = await rpc.text();
    const key = Object.keys(ERROR_MESSAGES).find((k) => txt.includes(k));
    if (key) {
      const [msg, status] = ERROR_MESSAGES[key];
      return json({ error: msg }, status);
    }
    console.error("book_reservation a échoué:", txt);
    return json({ error: "Réservation impossible pour le moment." }, 500);
  }

  const id = await rpc.json();
  return json({ ok: true, id });
});
