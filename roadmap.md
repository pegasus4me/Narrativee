# Roadmap Narrativee : novembre 2026 → février 2027

Mise à jour du **25 octobre 2026**.

> La cible, le problème et la promesse actuels sont dans [VISION.md](VISION.md). En cas de contradiction, VISION.md a raison ; le calendrier ci-dessous est antérieur au gel du code.

## La thèse

Narrativee devient incontournable s'il est **le seul outil qui sait ce qui marche pour une marque précise, et pourquoi**, et si cette connaissance grandit à chaque campagne.

Ni la taille d'une bibliothèque d'ads, ni le modèle d'image, ni le nombre de fonctionnalités ne créent ça. Les concurrents ont déjà les deux premiers et tout le monde aura le troisième. Trois piliers le créent :

1. **Une qualité fiable à chaque run.** C'est le prérequis : la confiance vient avant la dépendance.
2. **Une mémoire qui s'accumule.** Chaque run, chaque décision et chaque résultat enrichit le Brand Brain. Partir, c'est perdre cette mémoire.
3. **Une boucle fermée sur les résultats.** « Tu as testé cet angle, il a fait tel CPA, voici le prochain à tester. »

**Le test.** Demander à un client : *« si Narrativee disparaissait demain, qu'est-ce que tu perdrais ? »*. Le but est qu'il réponde : *« tout ce qu'on a appris sur ce qui fait vendre notre produit »*.

## La règle de décision

Avant de coder quoi que ce soit, se demander à quel pilier ça sert. **Si la réponse est « aucun », on ne le fait pas**, sauf un bug bloquant pour un client.

L'objectif de **1 000 $ de MRR au 1er janvier** reste valable. Mais un client ne compte vraiment que s'il **lance de vraies campagnes à partir des angles de Narrativee**. Ce sont ces clients qui produisent les données dont la boucle a besoin.

---

## Pilier 1 : qualité fiable (novembre, priorité absolue)

**Constat.** L'exécution du harness est solide (lease, checkpoints, budgets, reprise). La qualité des sorties, elle, n'est mesurée nulle part : les tests mockent le modèle et les providers. Chaque mauvais run a donné une règle de plus dans [docs/creative-harness.md](docs/creative-harness.md), sans aucune garantie que les règles précédentes tiennent encore.

| Chantier | Contenu | Fait quand |
| --- | --- | --- |
| **Jeu d'évaluation** | 10 à 15 vrais produits de catégories variées, dont les cas qui ont déjà piégé le harness : marque homonyme, catégorie avec peu d'ads, description réduite à un slogan, produit hors catégorie. | Une commande lance tout le jeu et sort un rapport. |
| **Scoring par run** | Coverage score déterministe (existant), concurrents pertinents, citations valides, plus un juge LLM sur les angles : spécifiques au produit ? ancrés dans une vraie ad ? distincts entre eux ? | Chaque run a une note comparable. |
| **Non-régression** | Le jeu tourne avant chaque changement de prompt, de règle ou de modèle. Un changement qui fait baisser la moyenne ne part pas en prod. | Réflexe systématique. |
| **Simplifier les règles** | Une fois le jeu en place, retirer les règles qui ne changent pas le score et regrouper les autres. | La doc du harness redevient lisible. |

**KPI :** score moyen du jeu d'évaluation et part des runs sans concurrent hors sujet. Cible : plus de 90 % de runs « bons » sur le jeu.

## Pilier 2 : mémoire qui s'accumule (novembre → décembre)

**Ce qui existe déjà.** Les décisions de sélection/rejet et les retours survivent aux rafraîchissements et entrent dans le contexte du run suivant. Le Brand Brain stocke la marque, les produits et le contexte business.

| Chantier | Contenu |
| --- | --- |
| **Rendre la mémoire visible** | Une section « Ce que Narrativee a appris » dans le Brand Brain : angles gagnants et rejetés, raisons des rejets, concurrents suivis. Si le client ne la voit pas, elle ne crée pas de coût de sortie. |
| **Bibliothèque d'ads qui grossit seule** | Chaque ad récupérée par un run va dans une table `ad_library` dédoublonnée, avec ses médias téléchargés (les URLs Meta expirent). On suit la durée de diffusion : une ad active depuis 60 jours est un signal de performance. |
| **Veille des niches actives** | Un job Trigger hebdomadaire relance les recherches sur les concurrents et catégories de chaque client actif. Chaque client a ainsi une profondeur réelle dans *sa* niche, sans chercher le million d'ads. |
| **Mémoire entre produits** | Ce qui a été appris sur un produit nourrit les runs des autres produits de la même marque. |

**KPI :** nombre moyen de runs par marque et part des marques avec 3 runs ou plus.

## Pilier 3 : boucle fermée sur les résultats (décembre → février)

**Ce qui existe déjà.** La connexion Meta en lecture seule (`apps/backend/src/meta/`), le sync des insights (`meta-insights-sync`) et la mise en correspondance créas/ads (`creative-match.ts`). Il reste à brancher tout ça dans le harness.

| Chantier | Contenu |
| --- | --- |
| **Accès avancé Meta (à lancer maintenant)** | Pour lire les comptes publicitaires de vrais clients, l'app Meta a besoin de l'Advanced Access sur `ads_read`, donc d'une app review. Cela prend du temps et ne dépend pas du code : **c'est le chemin critique du pilier**. |
| **Relier chaque ad à son angle** | Chaque créa produite garde l'angle, le hook, l'audience et le run d'origine. Une fois diffusée et reliée à une ad Meta, ses résultats sont attachés à l'angle, pas seulement à l'image. |
| **Le harness lit les résultats** | Sur les dates de campagne, l'agent lit impressions, CTR, coût par résultat et ROAS. Il identifie les angles gagnants et perdants, explique pourquoi et s'en sert pour les nouvelles propositions. |
| **« Prochain test à lancer »** | La sortie finale de la boucle : chaque semaine, Narrativee recommande le prochain angle à tester, justifié par les chiffres de la marque. |

**Déclencheur réaliste :** des marques avec une vraie dépense et 20 créas ou plus. Avant ça, la comparaison n'a pas de valeur statistique. Il faut donc viser ce type de client dès l'acquisition.

**KPI :** part des clients avec Meta connecté et au moins une créa Narrativee diffusée, puis part des propositions qui citent un résultat réel de la marque.

---

## Acquisition, au service des piliers

L'outbound reste le moteur jusqu'en janvier. Ce qui change, c'est **qui** on cible et **ce qu'on mesure** :

- **Cible prioritaire :** marques e-commerce qui dépensent déjà en Meta Ads, idéalement multi-marques (offre 149 $/mois pour 5 Brand Brains). Ce sont elles qui peuvent fermer la boucle.
- **Onboarding concierge :** pendant l'appel, on fait le premier run *et* on connecte le compte Meta. Le client repart avec des angles à tester cette semaine.
- **Suivi à 14 jours :** qu'est-ce qui a été lancé ? qu'est-ce qui a marché ? Ces retours manuels sont la première version de la boucle, avant même qu'elle soit automatisée.

## Ce qu'on repousse

- Une bibliothèque d'ads exhaustive à la TrendTrack : c'est une commodité.
- Les comparatifs de modèles d'image en contenu : ça vend l'outil, pas la thèse.
- Le SEO programmatique, le free tool, l'export Shopify, MCP/API : seulement après que la boucle tourne chez de vrais clients.

## Calendrier

| Période | Produit | Business |
| --- | --- | --- |
| **26 oct → 15 nov** | Jeu d'évaluation et scoring. Dossier d'app review Meta déposé. | 5 à 10 clients qui lancent de vraies campagnes. |
| **16 nov → 15 déc** | Non-régression en place. Mémoire visible. Bibliothèque `ad_library`. | Black Friday / Noël : suivi à 14 jours de chaque campagne lancée. 1 000 $ de MRR. |
| **16 déc → 31 jan** | Résultats Meta dans le harness. Veille hebdomadaire des niches. | Premiers clients avec Meta connecté et des créas diffusées. |
| **Février** | « Prochain test à lancer » chaque semaine. | Mesurer la rétention des clients qui ont la boucle par rapport aux autres. |

## Cette semaine

1. Choisir les 10 à 15 produits du jeu d'évaluation, à partir des runs déjà faits.
2. Préparer et déposer la demande d'Advanced Access Meta.
3. Ajouter à chaque message outbound la question : *« vous dépensez combien par mois en Meta Ads ? »*.
