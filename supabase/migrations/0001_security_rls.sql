-- =============================================================================
-- NexOne — Migration sécurité : ownership + RLS + RPC dispos + booking transactionnel
-- =============================================================================
-- À exécuter dans Supabase Studio > SQL Editor, section par section, dans l'ordre.
-- Hypothèses sur le schéma actuel (vérifie si besoin) :
--   restaurants(id uuid pk, nom text, max_couverts int, context_ia text, ...)
--   reservations(id uuid pk, restaurant_id uuid, nom_client text, telephone text,
--                nb_personnes int, date_resa date, heure_resa time, details text,
--                statut text, source text)
--
-- ⚠ ORDRE GLOBAL DU CHANTIER (voir SECURITE_MIGRATION.md à la racine) :
--   1) Créer le compte restaurateur (Auth > Users) AVANT d'exécuter ce script
--   2) Exécuter ce script
--   3) Donner la clé service_role à n8n + déployer l'Edge Function
--   4) Redéployer dashboard + formulaire SEULEMENT après 1→3
-- =============================================================================


-- -----------------------------------------------------------------------------
-- SECTION 1 — Ownership : rattacher chaque restaurant à un compte Auth
-- -----------------------------------------------------------------------------
alter table public.restaurants
  add column if not exists owner_id uuid references auth.users(id);

-- Rattache le restaurant existant au compte restaurateur que tu viens de créer.
-- Remplace <OWNER_UID> par l'UID visible dans Authentication > Users.
-- update public.restaurants
--   set owner_id = '<OWNER_UID>'
--   where id = '3f0ddb1c-29bb-42fb-9cc3-87b5a76fdb3e';


-- -----------------------------------------------------------------------------
-- SECTION 2 — Activer Row Level Security
-- (Sans policy, RLS = tout refusé par défaut. C'est volontaire pour `anon`.)
-- -----------------------------------------------------------------------------
alter table public.restaurants  enable row level security;
alter table public.reservations enable row level security;


-- -----------------------------------------------------------------------------
-- SECTION 3 — Policies RESTAURANTS
--   • Lecture publique : OK (nom, horaires, capacité = infos non sensibles,
--     nécessaires au formulaire de réservation).
--   • Écriture : réservée au propriétaire authentifié.
-- -----------------------------------------------------------------------------
drop policy if exists "public lit restaurants" on public.restaurants;
create policy "public lit restaurants"
  on public.restaurants
  for select
  to anon, authenticated
  using (true);

drop policy if exists "proprio gere son restaurant" on public.restaurants;
create policy "proprio gere son restaurant"
  on public.restaurants
  for all
  to authenticated
  using      (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));


-- -----------------------------------------------------------------------------
-- SECTION 4 — Policies RESERVATIONS
--   • anon : AUCUNE policy → aucun accès direct (ni lecture des PII, ni écriture).
--     Les dispos publiques passent par la RPC get_creneaux_dispo (section 5).
--     Les écritures publiques passent par l'Edge Function / n8n (service_role).
--   • Propriétaire authentifié (dashboard) : accès complet à SES réservations.
-- -----------------------------------------------------------------------------
drop policy if exists "proprio gere ses reservations" on public.reservations;
create policy "proprio gere ses reservations"
  on public.reservations
  for all
  to authenticated
  using (
    restaurant_id in (
      select id from public.restaurants where owner_id = (select auth.uid())
    )
  )
  with check (
    restaurant_id in (
      select id from public.restaurants where owner_id = (select auth.uid())
    )
  );


-- -----------------------------------------------------------------------------
-- SECTION 5 — RPC publique : disponibilités agrégées (ZÉRO donnée personnelle)
--   Le formulaire appelle cette fonction au lieu de lire la table reservations.
--   Elle ne renvoie que le nombre de couverts par créneau, jamais de nom/téléphone.
-- -----------------------------------------------------------------------------
create or replace function public.get_creneaux_dispo(p_restaurant_id uuid, p_date date)
returns table(heure_resa time, couverts_total bigint)
language sql
security definer
set search_path = public
as $$
  select r.heure_resa, sum(r.nb_personnes)::bigint
  from public.reservations r
  where r.restaurant_id = p_restaurant_id
    and r.date_resa = p_date
    and r.statut <> 'annulé'
  group by r.heure_resa;
$$;

revoke all     on function public.get_creneaux_dispo(uuid, date) from public;
grant  execute on function public.get_creneaux_dispo(uuid, date) to anon, authenticated;


-- -----------------------------------------------------------------------------
-- SECTION 6 — RPC booking transactionnel (plafond + anti-doublon + verrou)
--   Appelée UNIQUEMENT côté serveur (Edge Function ou n8n, via service_role).
--   Applique la capacité maximale de façon atomique → règle le surbooking et la
--   race condition « deux clients réservent le dernier créneau en même temps ».
--   Lève une exception explicite que l'Edge Function traduit en message clair.
-- -----------------------------------------------------------------------------
create or replace function public.book_reservation(
  p_restaurant_id uuid,
  p_nom           text,
  p_tel           text,
  p_covers        int,
  p_date          date,
  p_time          time,
  p_details       text default null,
  p_source        text default 'formulaire'
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_max     int;
  v_used    int;
  v_is_midi boolean := extract(hour from p_time) < 16;
  v_id      uuid;
begin
  -- Validations serveur (ne jamais faire confiance au client)
  if p_covers is null or p_covers < 1 or p_covers > 20 then
    raise exception 'INVALID_COVERS';
  end if;
  if length(coalesce(p_nom, '')) < 1 or length(p_nom) > 80 then
    raise exception 'INVALID_NAME';
  end if;
  if p_date < current_date then
    raise exception 'PAST_DATE';
  end if;

  select coalesce(max_couverts, 60) into v_max
  from public.restaurants
  where id = p_restaurant_id;

  if not found then
    raise exception 'UNKNOWN_RESTAURANT';
  end if;

  -- Sérialise les réservations concurrentes du même service (midi/soir) pour ce
  -- restaurant et cette date → empêche deux inserts simultanés de dépasser le plafond.
  perform pg_advisory_xact_lock(
    hashtextextended(
      p_restaurant_id::text || p_date::text || (case when v_is_midi then 'midi' else 'soir' end),
      0
    )
  );

  select coalesce(sum(nb_personnes), 0) into v_used
  from public.reservations
  where restaurant_id = p_restaurant_id
    and date_resa = p_date
    and statut <> 'annulé'
    and (extract(hour from heure_resa) < 16) = v_is_midi;

  if v_used + p_covers > v_max then
    raise exception 'CAPACITY_EXCEEDED';
  end if;

  -- Anti-doublon évident (même numéro, même créneau)
  if exists (
    select 1 from public.reservations
    where restaurant_id = p_restaurant_id
      and date_resa = p_date
      and heure_resa = p_time
      and telephone = p_tel
      and statut <> 'annulé'
  ) then
    raise exception 'DUPLICATE';
  end if;

  insert into public.reservations
    (restaurant_id, nom_client, telephone, nb_personnes, date_resa, heure_resa, details, statut, source)
  values
    (p_restaurant_id, p_nom, p_tel, p_covers, p_date, p_time, p_details, 'confirmé', p_source)
  returning id into v_id;

  return v_id;
end;
$$;

-- Réservée au service_role (qui bypasse RLS et les grants). On ne grante à personne d'autre.
revoke all on function public.book_reservation(uuid, text, text, int, date, time, text, text)
  from public, anon, authenticated;


-- -----------------------------------------------------------------------------
-- SECTION 7 — Vérification post-migration (à lancer pour contrôler)
-- -----------------------------------------------------------------------------
-- a) RLS bien activé sur les deux tables :
--    select relname, relrowsecurity from pg_class
--    where relname in ('restaurants','reservations');
--
-- b) Test « anon ne lit pas les réservations » :
--    Depuis un client anon (clé anon), un GET sur /rest/v1/reservations?select=*
--    doit renvoyer 0 ligne (et non la liste). C'est LE test qui prouve que ce
--    n'est pas du théâtre de sécurité.
-- =============================================================================
