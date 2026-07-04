-- =============================================================================
-- NexOne — Seed démo « La Puce » (Saint-Ouen)
-- À exécuter dans Supabase Studio > SQL Editor.
-- Configure le restaurant + insère des réservations crédibles du 07/06 au 01/09/2026.
-- Ré-exécutable : la section RÉSERVATIONS purge d'abord la plage de dates concernée.
-- =============================================================================

-- 0. S'assure que la colonne context_ia existe
alter table public.restaurants add column if not exists context_ia text;

-- 1. Configuration du restaurant (on réutilise l'enregistrement existant pour la démo)
update public.restaurants
set
  nom          = 'La Puce',
  max_couverts = 30,
  context_ia   =
'Restaurant La Puce — 17 rue Ernest Renan, 93400 Saint-Ouen-sur-Seine.
Cuisine gastronomique de saison, carte renouvelée chaque mois. Formule unique entrée + plat + dessert à 45 €. Chefs : Valérie et Loig Gicquel.
Horaires : déjeuner du mardi au vendredi de 12h00 à 14h00 ; dîner du mardi au samedi de 19h30 à 22h00. Fermé le dimanche, le lundi et le samedi midi.
Capacité : 30 couverts par service.
Tu prends les réservations par téléphone : demande la date, l''heure, le nombre de personnes, le nom, et toute demande particulière (allergie, occasion). Ne propose jamais de créneau en dehors des horaires ci-dessus. Pour une privatisation ou un groupe de plus de 8 personnes, propose de transmettre la demande à l''équipe. Ton chaleureux, professionnel et concis.'
where id = '3f0ddb1c-29bb-42fb-9cc3-87b5a76fdb3e';

-- 2. Réservations de démonstration (07/06 → 01/09/2026)
do $$
declare
  v_rid uuid := '3f0ddb1c-29bb-42fb-9cc3-87b5a76fdb3e';
  v_date date;
  v_dow  int;
  noms        text[] := array['Martin','Bernard','Dubois','Robert','Petit','Durand','Leroy','Moreau','Simon','Laurent','Lefebvre','Michel','Garcia','David','Bertrand','Roux','Vincent','Fournier','Morel','Girard','Mercier','Blanc','Boyer','Garnier','Chevalier','Legrand','Gauthier','Perrin','Clément','Morin'];
  prenoms     text[] := array['Camille','Julien','Sophie','Thomas','Léa','Nicolas','Manon','Hugo','Chloé','Lucas','Emma','Antoine','Sarah','Maxime','Inès','Paul','Clara','Alexandre','Juliette','Théo'];
  details_opts text[] := array[null,'Allergie aux fruits de mer',null,'Anniversaire',null,'Table au calme si possible',null,'Sans gluten',null,null,'Repas d''affaires',null];
  sources     text[] := array['ia','ia','ia','formulaire','formulaire','manual'];
  lunch_times  time[] := array['12:00','12:15','12:30','12:45','13:00','13:15','13:30'];
  dinner_times time[] := array['19:30','19:45','20:00','20:15','20:30','20:45','21:00','21:15'];
  n int; i int; cap_used int; cov int;
begin
  -- Purge des données de démo sur la plage (ne touche pas d'autres dates)
  delete from public.reservations
  where restaurant_id = v_rid and date_resa between date '2026-06-07' and date '2026-09-01';

  for v_date in select generate_series(date '2026-06-07', date '2026-09-01', interval '1 day')::date loop
    v_dow := extract(isodow from v_date)::int;  -- 1 = lundi … 7 = dimanche

    -- DÉJEUNER : mardi (2) à vendredi (5), 12h–14h
    if v_dow between 2 and 5 then
      n := 3 + floor(random() * 3)::int;          -- 3 à 5 réservations
      cap_used := 0;
      for i in 1..n loop
        cov := 2 + floor(random() * 3)::int;       -- 2 à 4 couverts
        exit when cap_used + cov > 30;
        cap_used := cap_used + cov;
        insert into public.reservations
          (restaurant_id, nom_client, telephone, nb_personnes, date_resa, heure_resa, details, statut, source)
        values (
          v_rid,
          prenoms[1 + floor(random() * array_length(prenoms,1))::int] || ' ' || noms[1 + floor(random() * array_length(noms,1))::int],
          '06' || lpad(floor(random() * 100000000)::bigint::text, 8, '0'),
          cov, v_date,
          lunch_times[1 + floor(random() * array_length(lunch_times,1))::int],
          details_opts[1 + floor(random() * array_length(details_opts,1))::int],
          'confirmé',
          sources[1 + floor(random() * array_length(sources,1))::int]
        );
      end loop;
    end if;

    -- DÎNER : mardi (2) à samedi (6), 19h30–22h
    if v_dow between 2 and 6 then
      n := 5 + floor(random() * 3)::int;          -- 5 à 7 réservations
      cap_used := 0;
      for i in 1..n loop
        cov := 2 + floor(random() * 4)::int;       -- 2 à 5 couverts
        exit when cap_used + cov > 30;
        cap_used := cap_used + cov;
        insert into public.reservations
          (restaurant_id, nom_client, telephone, nb_personnes, date_resa, heure_resa, details, statut, source)
        values (
          v_rid,
          prenoms[1 + floor(random() * array_length(prenoms,1))::int] || ' ' || noms[1 + floor(random() * array_length(noms,1))::int],
          '06' || lpad(floor(random() * 100000000)::bigint::text, 8, '0'),
          cov, v_date,
          dinner_times[1 + floor(random() * array_length(dinner_times,1))::int],
          details_opts[1 + floor(random() * array_length(details_opts,1))::int],
          'confirmé',
          sources[1 + floor(random() * array_length(sources,1))::int]
        );
      end loop;
    end if;
  end loop;
end $$;

-- 2b. Journée DÉTERMINISTE complète au dîner (démo « refus quand c'est plein »)
--     Le dîner du 2026-07-15 est forcé à EXACTEMENT 30 couverts (= max_couverts).
--     Un appel test demandant une table ce soir-là DOIT être refusé par l'IA (COMPLET).
--     Change v_full si besoin (garder un jour d'ouverture dîner : mardi→samedi).
do $$
declare
  v_rid  uuid := '3f0ddb1c-29bb-42fb-9cc3-87b5a76fdb3e';
  v_full date := date '2026-07-15';
begin
  -- Repart propre sur le dîner de ce jour précis
  delete from public.reservations
  where restaurant_id = v_rid and date_resa = v_full
    and extract(hour from heure_resa) >= 16;

  insert into public.reservations
    (restaurant_id, nom_client, telephone, nb_personnes, date_resa, heure_resa, details, statut, source)
  values
    (v_rid, 'Camille Martin',  '0600000001', 4, v_full, '19:30', null,                'confirmé', 'ia'),
    (v_rid, 'Julien Bernard',  '0600000002', 2, v_full, '19:45', 'Anniversaire',      'confirmé', 'formulaire'),
    (v_rid, 'Sophie Dubois',   '0600000003', 4, v_full, '20:00', null,                'confirmé', 'ia'),
    (v_rid, 'Thomas Robert',   '0600000004', 6, v_full, '20:15', 'Table au calme',    'confirmé', 'manual'),
    (v_rid, 'Léa Petit',       '0600000005', 5, v_full, '20:30', null,                'confirmé', 'ia'),
    (v_rid, 'Nicolas Durand',  '0600000006', 4, v_full, '20:45', 'Sans gluten',       'confirmé', 'formulaire'),
    (v_rid, 'Manon Leroy',     '0600000007', 3, v_full, '21:00', null,                'confirmé', 'ia'),
    (v_rid, 'Hugo Moreau',     '0600000008', 2, v_full, '21:15', 'Repas d''affaires', 'confirmé', 'manual');
  -- Total = 4+2+4+6+5+4+3+2 = 30 couverts → plafond atteint pile.
end $$;

-- 3. Vérification
select count(*) as reservations_demo
from public.reservations
where restaurant_id = '3f0ddb1c-29bb-42fb-9cc3-87b5a76fdb3e'
  and date_resa between date '2026-06-07' and date '2026-09-01';

-- Pour TOUT nettoyer après la démo :
-- delete from public.reservations
-- where restaurant_id = '3f0ddb1c-29bb-42fb-9cc3-87b5a76fdb3e'
--   and date_resa between date '2026-06-07' and date '2026-09-01';
