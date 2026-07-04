# Déroulé démo — La Puce (visio, début juillet 2026)

Objectif : montrer en 10-12 min que NexOne **répond au téléphone à leur place et ne surbooke jamais**.
Angle différenciateur vs ZenChef : *ZenChef prend les résas en ligne mais ne décroche pas le téléphone.*

---

## 0. Checklist AVANT de lancer la visio (à faire dans l'ordre)

- [ ] **Seed exécuté** (`supabase/seed_la_puce_demo.sql`) → dashboard = « La Puce », 30 couverts, résas 07/06→01/09.
- [ ] **Le 15/07/2026 au soir affiché COMPLET** sur le dashboard (30/30) — c'est ton scénario de refus.
- [ ] **3 workflows réimportés** dans n8n (`principal`, `check-dispo`, `save-supabase`).
- [ ] 🔴 **Clé `service_role` vérifiée sur le VPS** — SANS ça, l'IA n'oppose aucun refus (voir test go/no-go ci-dessous). C'est LE point qui casse la démo en silence.
- [ ] **Test go/no-go fait toi-même la veille** (pas en live) :
  - Appel 1 — créneau libre → réservation confirmée, visible au dashboard. ✅
  - Appel 2 — table le **15/07 au soir** → l'IA dit « complet » et propose un autre jour. ✅
  - Si l'appel 2 accepte → la clé est encore l'anon, retour checklist point 4.
- [ ] Twilio + n8n + OpenAI actifs (crédits OK), micro/haut-parleur testés, ligne au calme.
- [ ] Numéro Twilio noté sous les yeux : **+33 1 59 16 88 57**.

---

## 1. Ouverture (1 min) — cadrer, ne pas vendre

> « Merci de me prendre 10 minutes. Je ne suis pas là pour vous vendre quoi que ce soit aujourd'hui —
> je veux vous montrer un truc et avoir votre avis de pro. Vous me direz franchement si c'est utile ou pas. »

Puis la question filtre (même si Paul a déjà brisé la glace) :
> « Quand vous êtes en plein coup de feu, ça vous arrive de ne pas pouvoir décrocher le téléphone ? »

→ Laisse-les répondre. Leur « oui » est le point de départ de tout le reste.

## 2. Le problème en une phrase (30 s)

> « ZenChef gère très bien vos résas en ligne. Mais le téléphone qui sonne pendant le service,
> personne ne le prend — et chaque appel manqué, c'est une table vide. NexOne répond à ce téléphone-là. »

## 3. Démo dashboard (2 min) — leur restaurant, leurs données

Partage l'écran sur le dashboard La Puce (leurs vraies infos, 30 couverts, leurs horaires).
- Montre la vue **Aujourd'hui** : réservations groupées par service, barre de capacité.
- Montre le **plan de salle** (attribution auto des tables).
- Ouvre le **15/07 au soir** → « regardez, ce soir-là est complet : 30 couverts sur 30 ».

Message : *« tout ce que vous voyez s'est rempli tout seul, y compris par téléphone. »*

## 4. Appel live n°1 — une réservation qui marche (3 min)

Préviens-les AVANT de composer (learning La Suite) :
> « Je vais appeler le numéro du resto en haut-parleur. Quand l'assistante répond, je parle
> normalement, comme un client qui veut réserver. Écoutez. »

Compose le **+33 1 59 16 88 57**. Scénario simple : *« Bonjour, je voudrais réserver une table pour
2 personnes vendredi soir à 20h. »* → laisse l'IA collecter (date, heure, personnes, placement, nom, tél)
→ récap → confirmation.

Puis **rafraîchis le dashboard** → la réservation apparaît en direct. Effet « waouh » = ici.

## 5. Appel live n°2 — le refus quand c'est plein (2 min) ⭐ le vrai argument

> « Et le piège classique d'un répondeur bête, c'est qu'il accepte tout et vous vous retrouvez à 200
> couverts dans une salle de 30. Regardez ce qui se passe quand c'est plein. »

Compose à nouveau. Demande **une table le 15/07 au soir** (le service complet).
→ L'IA doit répondre qu'**elle ne peut pas, ce service est complet, et proposer un autre jour**.

C'est LE moment qui vend : *« elle ne surbooke jamais, elle protège votre salle. »*

## 6. Close (1-2 min)

> « Voilà. Ça tourne sur votre resto, avec vos horaires, vos 30 couverts. Deux questions :
> est-ce que ça répond à un vrai problème chez vous ? Et qu'est-ce qui vous manquerait pour l'utiliser ? »

Prix seulement s'ils le demandent : **Starter 30 €/mois, Pro 50 €/mois**. Pas de commission par couvert.
Prochaine étape concrète : essai / installation (renvoi conditionnel depuis leur ligne, ils gardent leur numéro).

---

## Objections fréquentes → réponses

| Objection | Réponse |
|---|---|
| « On a déjà ZenChef » | « Parfait, NexOne ne le remplace pas : il décroche le téléphone que ZenChef ne prend pas. Complémentaire. » |
| « L'IA va faire fuir mes clients » | « Écoutez l'appel — voix naturelle, une question à la fois. Et si c'est trop complexe, on peut router vers vous. » |
| « Et si elle se trompe ? » | « Le plafond de couverts est verrouillé côté serveur : elle ne peut pas surbooker, vous venez de le voir. » |
| « C'est cher ? » | « 30 à 50 €/mois, zéro commission. Un seul couvert récupéré par mois et c'est rentabilisé. » |
| « Les données de mes clients ? » | « Hébergées en base sécurisée, jamais revendues, conformes RGPD. » |

---

## Plan B (si un appel live foire)

- **L'IA plante / silence** : ne pas insister en live. « Le réseau fait des siennes, je vous envoie
  l'enregistrement d'un appel juste après. » → avoir **une vidéo d'un appel réussi** prête sur le bureau.
- **Elle accepte alors que c'est plein** : NE PAS improviser — c'est la clé service_role (à corriger après).
  Enchaîne sur le dashboard, ne rejoue pas l'appel de refus.
- Garde toujours l'appel n°1 (réussite) comme filet : c'est le minimum qui impressionne.

---

## Bonus RGPD — disclaimer d'appel (optionnel, à décider)

Les appels passent par une IA (ASR + traitement). Pour être carré, tu peux ajouter une phrase d'info
dans le message d'accueil (nœud « Réponse Bienvenue » du workflow `principal`). Snippet prêt à coller,
à insérer juste après le `<Say>` de bienvenue :

```xml
<Say voice="Google.fr-FR-Neural2-B" language="fr-FR">Pour votre information, cet appel est traité par un assistant vocal automatique.</Say>
```

⚠️ Ça rallonge l'accueil : pour une démo « waouh » tu peux le garder pour la mise en prod réelle.
À trancher selon si l'appel est réellement enregistré (si oui : mention obligatoire).
