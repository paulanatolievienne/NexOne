# NexOne — Kit de lancement prospection

Opérationnel, à exécuter tel quel. Complète le mail-type déjà validé (voir wiki `nexone-prospection.md`)
et le CRM `nexone_crm.csv`. Trois canaux : **Email de masse (Brevo)**, **LinkedIn**, **Terrain**.

> Principe directeur (ne jamais l'oublier) : tu ne vends pas, tu demandes un avis.
> Étudiant ingénieur local de 19 ans qui mène une petite étude. Cet angle désarme la méfiance
> et t'a déjà valu une validation marché forte (La Suite). Reste dessus sur TOUS les canaux.

---

## CANAL 1 — Email de masse via Brevo (le volume)

### 1.1 Pourquoi Brevo et pas Gmail
Envoyer 100 mails quasi identiques depuis une adresse perso = spam + risque de blacklist de ton domaine.
Brevo (ex-Sendinblue, français, gratuit jusqu'à 300 mails/jour) gère l'authentification et la
désinscription proprement. **Ne saute pas cette étape.**

### 1.2 Setup (une seule fois, ~30 min)
1. Crée un compte Brevo avec une adresse sur **ton propre domaine** si tu en as un (ex. `paul@nexone.fr`).
   Pas de domaine encore → utilise une adresse Gmail dédiée, mais la délivrabilité sera moindre.
2. **Authentifie le domaine** dans Brevo → *Senders, Domains & IPs* → ajoute les enregistrements
   **SPF + DKIM** (Brevo te donne les lignes DNS à coller chez ton registrar). C'est ce qui t'évite
   les spams. Attends la validation (verte) avant d'envoyer.
3. Active le **lien de désinscription automatique** (obligatoire, Brevo l'ajoute par défaut).
4. ⚠️ Ne mets **jamais** ta clé API Brevo dans un fichier du projet ou sur Netlify. Tu passes par
   l'interface Brevo, pas par du code — donc aucune clé à manipuler ici.

### 1.3 Importer la liste
1. Nettoie `nexone_crm.csv` : garde uniquement les lignes avec **email professionnel valide**
   (contact@, reservation@, bonjour@…). Un email douteux = bounce qui dégrade ta réputation.
2. Brevo → *Contacts → Import* → CSV. Mappe la colonne `Email` et **`Restaurant`** (servira à la perso).
3. Crée une liste « Restos – Vague 1 ».

### 1.4 La campagne
- Objet (A/B test, court, jamais de majuscule/`!`/« gratuit ») :
  - A : `{Restaurant} — une question rapide`
  - B : `Étudiant à Versailles, 2 min pour votre avis ?`
- Corps : reprends le **mail-type validé** (wiki `nexone-prospection.md`). Insère la variable
  Brevo `{{ contact.RESTAURANT }}` pour personnaliser au moins le nom du resto.
- **Un seul CTA** : le lien du Google Form. Pas de pièce jointe.
- Signature nominative (pas de no-reply) + ligne « Répondez stop pour ne plus être recontacté ».

### 1.5 Cadence (délivrabilité)
- **20 à 30 mails/jour maximum** les premiers jours (montée en réputation d'un domaine neuf).
- Jours/horaires : **mardi → jeudi, 9h30-11h ou 15h-16h** (hors service, taux d'ouverture max).
- Programme la campagne en « envoi échelonné » si Brevo le propose.
- **Relance J+4** aux non-répondants (souvent +50 % de réponses) : version courte déjà rédigée dans le wiki.

### 1.6 Après l'envoi
- Chaque réponse au Form → mets à jour la ligne CRM : `Statut = A répondu`, puis `Priorité` selon le
  scoring (🔥 Chaud / 🟡 Tiède / ❄️ Écarter) et surtout une **Prochaine_action datée**.
- Un 🔥 Chaud = appel/visio sous 48 h tant que c'est frais.

---

## CANAL 2 — LinkedIn (le qualitatif)

Complémentaire de l'email : plus lent, mais plus personnel et crédible pour les restaurateurs présents
sur LinkedIn (souvent les gérants de plusieurs établissements, les groupes, les gastronomiques).

### 2.1 Trouver les cibles
- Recherche LinkedIn : `restaurateur` / `gérant restaurant` / `chef propriétaire` + filtre **zone**
  (Versailles, Yvelines, Paris).
- Priorité : ceux qui **postent** (ils sont actifs → ils répondent). Regarde leurs posts avant de contacter.

### 2.2 Demande de connexion (note ≤ 200 caractères)
> Bonjour {Prénom}, étudiant ingénieur à Versailles, je mène une petite étude sur les appels manqués
> en restauration. J'aimerais beaucoup votre regard de pro. Au plaisir d'échanger !

### 2.3 Séquence après acceptation
**Message 1 (J+0, dès l'acceptation) — pas de vente :**
> Merci d'avoir accepté ! Je bosse sur un sujet tout bête mais coûteux : les appels qu'un resto rate
> en plein service. Est-ce que ça vous parle, ou chez vous le téléphone n'est jamais un souci ?

→ S'il répond « oui ça arrive » = ta cible. S'il dit « on est full en ligne » = ❄️, remercie et passe.

**Message 2 (seulement s'il a mordu) — la valeur :**
> Justement je développe un assistant qui décroche à votre place quand vous êtes débordé et prend la
> résa, sans jamais surbooker. Je peux vous montrer en 5 min sur un cas réel si ça vous dit ?

**Message 3 (relance J+5 si silence, une seule fois) :**
> Je me permets un petit rappel — je sais que le service ne laisse pas une minute. Toujours partant
> pour un avis de 2 min ? Sinon aucun souci, je n'insiste pas.

### 2.4 S'il poste du contenu
Commente utilement ses posts (pas de pitch) une ou deux fois avant de relancer : tu deviens un visage
familier, la réponse vient plus facilement.

---

## CANAL 3 — Terrain (le taux de conversion le plus élevé)

Déjà cadré dans le wiki (`nexone-prospection.md`). Rappel express :
- Créneau **14h30-17h** (cuisine fermée, patron dispo), **5 restos/session** minimum.
- Accroche « je veux un avis, pas vous vendre » → question filtre « vous ratez des appels en service ? »
- Brief démo **avant** de tendre le téléphone : « parlez normalement, comme si vous réserviez ».
- Cibles chaudes = les 9 restos Versailles listés dans le wiki + Montesson.

---

## Routine hebdomadaire (ce qui fait qu'un pipeline vit)

| Jour | Action |
|------|--------|
| Lundi | Trier le CRM par `Date_action`, traiter les retards. Préparer la vague email de la semaine. |
| Mar-Jeu | Envois Brevo (20-30/j) + 5-10 connexions LinkedIn/j. Relances J+4. |
| Mer ou Ven aprem | 1 session terrain (5 restos). |
| Vendredi | Bilan : nb réponses Form, nb 🔥, nb démos calées. Mettre à jour les stats du wiki. |

**Règle d'or CRM** : toute ligne active a une **prochaine action datée**. Sans ça, le lead meurt.

---

## Erreurs à éviter (chacune t'a un coût réel)
- ❌ Envoyer d'un coup 100 mails depuis Gmail → spam + domaine grillé.
- ❌ Envoyer à des emails inventés par Gemini → bounces → réputation détruite. Vérifie un échantillon.
- ❌ Pitcher le produit dès le premier contact → tue l'angle « demande d'avis ».
- ❌ Oublier le lien de désinscription → non conforme RGPD (obligatoire même en B2B).
- ❌ Relancer plus d'une fois → tu passes de sympathique à lourd.
- ❌ Laisser un 🔥 Chaud refroidir → recontact sous 48 h tant que c'est frais.

---

## RGPD (rappel, non négociable)
Base légale = **intérêt légitime B2B** (email professionnel + objet lié à l'activité + désinscription
dans chaque message). Le CRM contient des données de contact pro : **ne jamais le publier** ni le
déposer sur Netlify/GitHub public. Suppression sur simple demande.
