# Blog NexOne — guide de publication & stratégie de trafic

Site statique (4ᵉ site Netlify, comme landing/dashboard/form). Auteur : Paul-Anatolie Vienne.

## Publier un article en 5 étapes

1. **Copie** `_TEMPLATE-article.html` → renomme en `<slug>.html` (slug = mots-clés, ex. `agents-ia-restauration-2026.html`).
2. **Remplis** les 5 valeurs `{{ }}` : titre, description (~150 car.), slug, catégorie, minutes de lecture. Mets aussi la date (`datePublished`/byline).
3. **Écris** le corps dans `<div class="article-body">` (800-1500 mots, un `<h1>`, plusieurs `<h2>`).
4. **Ajoute une carte** dans `index.html` (copie un bloc `<a class="post-card">`).
5. **Ajoute une ligne** `<url>` dans `sitemap.xml`.

⚠️ Remplace partout le domaine placeholder `https://blog-nexone.netlify.app` par ton vrai domaine.
Après chaque publication : redéploie le dossier `blog/` sur Netlify, et (1×/mois) resoumets le sitemap dans Google Search Console.

## Règles SEO par article (rappel)

- Le mot-clé visé dans : le `<title>` (< 60 car.), le 1ᵉʳ paragraphe, 1-2 `<h2>`, le slug, la meta description.
- 1 seul `<h1>`. Liens internes vers 2-3 autres articles. Au moins 1 lien vers `https://nexone-landing.netlify.app/` quand c'est pertinent.
- Pas de bourrage de mots-clés. Pas de stats inventées : sourcer ou présenter comme estimation.

## Stratégie de trafic — la vérité

Tu veux du trafic via des « actualités brûlantes ». À cadrer honnêtement :

- **Un domaine neuf ne rankera PAS vite sur l'actu chaude.** Le SEO d'actualité (Google News, Discover) favorise les sites établis, rapides et faisant autorité. Au début, ton trafic viendra surtout du **partage social** (LinkedIn, X, groupes) et de la **longue traîne evergreen**.
- **Le moteur réel = la régularité.** Publier 1 bon article/semaine pendant 6 mois bat 7 articles en une semaine puis plus rien. La constance construit l'autorité qui, ensuite, permet de capter l'actu.
- **Mix gagnant** : 70 % evergreen (guides, comparatifs, « X expliqué ») + 30 % actu/tendance (analyse à chaud d'une sortie de modèle, d'une loi, d'un outil). L'evergreen rapporte sur la durée ; l'actu fait des pics + des partages.

## Formats qui captent du trafic (banque de formats)

- **Comparatif** : « X vs Y » (ex. « GPT-5 vs Gemini vs Mistral »).
- **Guide / How-to** : « Comment faire X » (ex. « Comment ajouter un agent vocal à son commerce »).
- **Explication** : « X expliqué simplement ».
- **Liste** : « Top N outils IA pour … ».
- **Analyse d'actu** : « [Annonce du jour] : ce que ça change pour [ta cible] ».
- **Retour d'expérience** : « J'ai testé X, voici ce que j'ai appris ».

## Idées de sujets (à brancher sur l'actu du moment)

- Sorties / mises à jour de modèles (OpenAI, Mistral, Google, Anthropic) → angle « ce que ça change pour les TPE/restaurants ».
- Réglementation IA (AI Act européen, RGPD + IA) → angle « ce que les commerçants doivent savoir ».
- IA + restauration / commerce de proximité (le cœur de cible NexOne).
- Automatisation, agents IA, voix, no-code.
- Souveraineté / IA française (Mistral) — sujet qui marche bien en France.

> Toujours relier, quand c'est naturel, au thème NexOne (IA + restauration + voix) : c'est ce qui sert à la fois le trafic ET la reconnaissance d'entité par les moteurs et les IA.

## Mesurer

- Google Search Console : impressions, clics, requêtes, pages indexées.
- Un outil d'analytics respectueux (Plausible/Umami) plutôt que Google Analytics (RGPD).
- Tester la visibilité IA : demander à Perplexity / ChatGPT un sujet que tu as traité et voir s'il te cite.
