# NexOne — Runbook de migration sécurité

Ce document liste **les seules étapes qui nécessitent tes accès** (console Supabase,
VPS n8n, Netlify, Google Cloud). Tout le code est déjà prêt dans le dépôt.

> ⚠️ **L'ordre compte.** Tant que tu n'as pas fait les étapes 1→4, **ne redéploie pas**
> le dashboard ni le formulaire : ils dépendent du backend ci-dessous. Modifier les
> fichiers en local ne casse rien tant que tu ne déploies pas sur Netlify.

---

## Pourquoi (résumé)

Aujourd'hui, dashboard + formulaire + n8n parlent à Supabase avec la clé **anon** publique,
**sans RLS et sans authentification**. N'importe qui peut lire/écrire toutes les réservations
(noms + téléphones = données personnelles, RGPD). Le code a été modifié pour :

- **Dashboard** → exige une connexion Supabase Auth (le JWT du restaurateur débloque ses données).
- **Formulaire** → lit les dispos via une RPC agrégée (zéro PII) et insère via une Edge Function.
- **n8n** (serveur) → doit utiliser la clé **service_role** (qui contourne le RLS, et ne sort jamais du VPS).
- **RLS activé** sur `restaurants` et `reservations` → `anon` ne peut plus rien lire/écrire directement.

---

## État d'avancement (29 juin 2026)

- [x] Étape 1 — compte Supabase Auth créé + UID rattaché
- [x] Étape 2 — migration SQL exécutée (RLS + RPC + `owner_id`)
- [x] Étape 3 — n8n basculé sur `service_role`
- [x] 4 sites déployés sur Netlify + auth dashboard testée OK
- [ ] **Étape 4 — déployer l'Edge Function `create-reservation` ← prochaine action**
- [ ] Étapes 5-6 — redéployer dashboard + formulaire
- [ ] Étape 7 — régénérer le secret Google OAuth
- [ ] Étape 8 — domaine définitif + soumettre les sitemaps (Search Console)
- ⚠️ À part : faire passer **n8n / l'IA vocale par la RPC `book_reservation`**, sinon le plafond de capacité ne s'applique pas aux réservations par appel.

---

## Étape 1 — Créer le compte restaurateur (Supabase Auth)

1. Console Supabase → **Authentication → Users → Add user**.
2. Email + mot de passe (ce seront tes identifiants de connexion au dashboard).
3. Copie l'**UID** de l'utilisateur créé (colonne `UID`).

## Étape 2 — Exécuter la migration SQL

1. Console Supabase → **SQL Editor**.
2. Ouvre `supabase/migrations/0001_security_rls.sql`, exécute-le **section par section**.
3. À la **section 1**, décommente et exécute le `UPDATE` en remplaçant `<OWNER_UID>` par l'UID de l'étape 1 :
   ```sql
   update public.restaurants set owner_id = '<OWNER_UID>'
   where id = '3f0ddb1c-29bb-42fb-9cc3-87b5a76fdb3e';
   ```
4. Vérifie que ta table `reservations` a bien les colonnes attendues (`nb_personnes` en `int`,
   `date_resa` en `date`, `heure_resa` en `time`). Sinon, adapte les types dans `book_reservation`.

## Étape 3 — Donner la clé service_role à n8n (VPS)

Les workflows qui **lisent/écrivent `reservations`** (`save-supabase`, `check-dispo-supabase`,
`sms-feedback`, `sms-response`) utilisent aujourd'hui `$env.SUPABASE_ANON_KEY`. Après le RLS,
la clé anon ne passe plus → ils doivent utiliser la clé **service_role**.

- Récupère la clé `service_role` : Console Supabase → **Settings → API → service_role** (secret).
- Sur le VPS, dans le `docker-compose.yml` de n8n, **mets cette clé** dans la variable lue par
  ces workflows. Deux options :
  - **Rapide** : remplace la *valeur* de `SUPABASE_ANON_KEY` par la clé service_role (nom trompeur mais fonctionne).
  - **Propre (recommandé)** : crée `SUPABASE_SERVICE_KEY=...` et remplace, dans les nœuds HTTP des
    workflows concernés, `$env.SUPABASE_ANON_KEY` par `$env.SUPABASE_SERVICE_KEY`, puis réimporte les workflows.
- 🔒 **La clé service_role ne doit JAMAIS apparaître dans le navigateur** (ni dashboard, ni formulaire,
  ni un dossier déployé sur Netlify). Uniquement sur le VPS et dans les secrets de l'Edge Function.
- Réimporte aussi `nexone-workflow-sms-response.json` (j'ai corrigé un bug de syntaxe sur le champ `To`).

## Étape 4 — Déployer l'Edge Function `create-reservation`

Depuis ton poste (Supabase CLI installé, projet lié) :
```bash
supabase secrets set SUPABASE_URL="https://wltymzapsfwlaiqqmkmc.supabase.co"
supabase secrets set SUPABASE_SERVICE_ROLE_KEY="<ta clé service_role>"
# optionnel : restreindre l'origine du formulaire
supabase secrets set FORM_ORIGIN="https://<domaine-du-formulaire>"

supabase functions deploy create-reservation --no-verify-jwt
```
`--no-verify-jwt` : l'endpoint est public (le formulaire n'a pas de JWT utilisateur) ; la sécurité
est dans la validation + le rate-limit de la fonction et la RPC transactionnelle.

## Étape 5 — Redéployer le dashboard (Netlify)

> À faire **après** l'étape 1 (sinon tu ne pourras pas te connecter).

- Déploie le dossier `dashboard/`.
- Au chargement, l'écran de connexion s'affiche. Connecte-toi avec le compte de l'étape 1.
- Échappatoire si besoin : `requireAuth: false` dans `dashboard/js/config.js` réactive l'ancien
  comportement (clé anon) — à n'utiliser **que** si le RLS n'est pas encore activé.

## Étape 6 — Redéployer le formulaire (Netlify)

> À faire **après** l'étape 4 (l'Edge Function doit exister).

- Déploie le dossier `form/`.
- Teste une réservation de bout en bout (doit passer par l'Edge Function).

## Étape 7 — Sécuriser le secret Google OAuth

- Le fichier `client_secret_953918715599-….apps.googleusercontent.com.json` est un **secret OAuth**.
- Sors-le du dossier projet (il est déjà dans `.gitignore`, mais ne le déploie nulle part).
- Si tu n'es pas certain qu'il n'a jamais fuité : **régénère-le** dans Google Cloud Console
  (APIs & Services → Identifiants). Il datait de l'ancienne intégration Google Sheets (abandonnée).

## Étape 8 — SEO : remplacer le domaine

J'ai mis le placeholder `https://nexone-landing.netlify.app` dans `landing/index.html` (canonical, OG, JSON-LD),
`landing/robots.txt` et `landing/sitemap.xml`. **Remplace-le par ton vrai domaine** partout,
puis soumets le sitemap dans Google Search Console.

---

## Tests de vérification (preuve que ce n'est pas du théâtre)

1. **anon ne lit pas les réservations** : avec la clé anon, un `GET /rest/v1/reservations?select=*`
   doit renvoyer **0 ligne** (et non la liste).
2. **Dashboard** : sans connexion → écran de login ; connecté → tes réservations s'affichent.
3. **Formulaire** : une réservation aboutit ; un créneau plein renvoie « Ce créneau est complet ».
4. **n8n** : un appel test crée bien une réservation (service_role OK).

## En cas de blocage du dashboard

`requireAuth: false` dans `dashboard/js/config.js` + redéploiement = retour au mode anon
(uniquement comme dépannage temporaire ; les données ne sont alors plus protégées si le RLS est actif).
