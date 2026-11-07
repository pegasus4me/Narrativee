# Pipeline GTM : marques de bijoux françaises

Écrit le 2 novembre 2026. Remplace le ciblage « toutes catégories » de [first-10-clients-us-2026-10-23.md](first-10-clients-us-2026-10-23.md) : les batches 1 à 3 mélangeaient plus de 60 catégories (café, laine, drapeaux, matelas…), 2 envois, 0 réponse. On garde la méthode ads-first de [distribution-playbook.md](distribution-playbook.md), on change la cible.

## Niche (hypothèse à valider en 3 semaines)

**Marques françaises de bijoux et accessoires DTC, 1–10 M€ de CA, qui dépensent 10–80 k€/mois sur Meta et passent par une agence ou un freelance pour les créas.**

| Critère | Pourquoi les bijoux |
| --- | --- |
| Le static marche | Une photo produit porte la pub : c'est ce que Narrativee fait de mieux aujourd'hui |
| Meta est le canal principal | Achat impulsif et cadeau, découverte sur Instagram |
| Fort besoin de volume | Collections, drops, et pics cadeaux (Noël, Saint-Valentin, Fête des mères) qui usent les créas vite |
| Marges élevées | Elles peuvent payer plus qu'un outil à 19 $ |
| Peu de claims réglementés | Contrairement aux compléments ou au skincare, l'IA risque peu de générer une allégation interdite |
| Atteignable | Scène DNVB française soudée (événements, newsletters, Slack), et tu es francophone |

**Le problème, formulé côté client :**
> « Nos pubs s'essoufflent en 2–3 semaines, et l'agence met 10 jours à nous livrer 5 nouvelles créas. À Noël, on n'en a jamais assez. »

**Pourquoi maintenant :** nous sommes le 2 novembre. Black Friday et Noël sont le pic de l'année pour les bijoux. L'accroche « créas de Noël prêtes cette semaine » a une urgence réelle.

**Niche de secours** si les bijoux ne passent pas le test : mode femme DNVB française (déjà 9 marques dans [dtc-brands-fr-eu-us-batch-3.csv](dtc-brands-fr-eu-us-batch-3.csv)).

**À exclure :** marques vidéo/UGC uniquement, marketplaces (Etsy seul), marques sans pub Meta active, grandes maisons avec un studio en interne.

## Étapes du pipeline

| Étape | Définition | Outil |
| --- | --- | --- |
| 1. Repérée | Marque qui correspond à la niche, pubs Meta actives vues | Meta Ad Library (pays FR, mots-clés « bijoux », « collier », « bague », « boucles d'oreilles ») |
| 2. Qualifiée | ≥ 5 pubs actives, signe d'agence ou de freelance, ou mêmes créas qui tournent depuis > 30 jours | Ad Library (dates de début), LinkedIn, mentions d'agence |
| 3. Contactée | 3 pubs Narrativee envoyées avec le premier message | DM Instagram, puis email, puis LinkedIn |
| 4. Réponse | Toute réponse, même « non merci » | — |
| 5. Call de découverte | 15 min, questions sur le passé, pas de démo forcée | Script plus bas |
| 6. Pilote | Une campagne de Noël faite avec Narrativee | Onboarding fait par toi |
| 7. Payant | Abonnement après le pilote | Stripe |

Le suivi se fait dans un nouveau CSV `bijoux-fr-batch-1.csv`, avec les colonnes de [first-10-clients-us-batch-1.csv](first-10-clients-us-batch-1.csv) plus `agency_signal` et `stage`.

## Signaux de qualification

- **Volume :** 5 à 40 pubs actives. Moins de 5, pas assez de budget. Plus de 40, il y a déjà une machine créative.
- **Fatigue :** les mêmes visuels tournent depuis plus de 30 jours, ou les variations sont très proches.
- **Agence :** une agence citée sur LinkedIn, dans les crédits, ou un compte publicitaire au nom d'une agence.
- **Taille :** 3 à 30 personnes, avec un·e responsable marketing ou acquisition identifiable.

## Message (ads-first)

Pour chaque marque, tu génères 3 pubs de Noël dans Narrativee à partir de son site et des angles qui marchent chez ses concurrents, et tu les joins.

**DM Instagram**

> Bonjour {prénom}, j'adore {produit} chez {marque}. J'ai vu que {observation, ex. « votre visuel du collier X tourne depuis septembre »}. Je développe Narrativee, une équipe créative IA pour les pubs Meta, et je vous ai fait 3 visuels de Noël pour {produit}, basés sur les angles qui marchent dans les bijoux en ce moment (en pièce jointe). Je vous en prépare 10 pour Black Friday ? Gratuit, sans engagement.

**Email** (depuis un domaine secondaire, pas narrativee.com)

> Objet : 3 visuels de Noël pour {produit}
>
> Bonjour {prénom},
>
> En regardant les pubs de {marque} dans la bibliothèque Meta, j'ai remarqué {observation}. Je vous ai préparé 3 visuels de Noël pour {produit}, construits sur les angles que vos concurrents poussent en ce moment. Ils sont en pièce jointe.
>
> Narrativee apprend votre marque à partir de votre site, analyse ce qui tourne dans votre marché et produit des pubs prêtes à lancer, en continu, sans brief.
>
> 15 minutes cette semaine pour voir si ça peut compléter ce que fait votre agence ?

**Relances :** J+3 (« ça vous parle ? »), J+7 (un nouveau visuel sur un nouvel angle), puis stop.

## Script du call de découverte

Pose des questions sur ce qui s'est passé, pas sur ce qu'ils feraient. Note leurs mots exacts : ils serviront pour le site.

1. « Combien de nouvelles créas avez-vous lancées sur Meta le mois dernier ? »
2. « Qui les a faites, et combien de temps entre le brief et la mise en ligne ? »
3. « Combien vous coûte l'agence ou le freelance par mois ? » (c'est ton ancrage de prix)
4. « Que se passe-t-il quand une pub s'essouffle ? Combien de temps avant d'avoir la suivante ? »
5. « Comment préparez-vous Noël côté créas ? »
6. « Si vous aviez 20 créas de plus par mois, qu'est-ce que ça changerait ? »

Fin du call : propose un pilote gratuit sur une campagne de Noël.

## Prix : une question à trancher

Le prix actuel (19–49 $/mois) a été fixé pour des fondateurs qui gèrent leurs pubs seuls. Une marque qui paie une agence 2–5 k€/mois ne prend pas au sérieux un outil à 19 $, et à ce prix tu ne peux pas te permettre des calls de vente. **Avant le premier pilote, décide d'une offre « fondateur » au-dessus**, et utilise les réponses à la question 3 du script pour la valider. C'est ta décision ; le doc ne la fixe pas.

## Cadence (3 semaines)

| Semaine | Travail | Objectif |
| --- | --- | --- |
| S1 (2–8 nov.) | Repérer 60 marques, en qualifier 30, contacter 20 avec 3 pubs chacune | 20 envois |
| S2 (9–15 nov.) | 20 nouveaux envois, relances, calls | 40 envois cumulés, 5 calls |
| S3 (16–22 nov.) | Pilotes Black Friday / Noël, encore 20 envois | 2–3 pilotes lancés |

Chaque jour : ~1 h de repérage et génération, 30 min d'envois et relances.

## Critères de décision (au 22 novembre)

| Résultat | Décision |
| --- | --- |
| ≥ 10 % de réponses et ≥ 2 pilotes | On garde les bijoux. On passe à 100 envois/mois et on lance le contenu « teardown » sur la niche |
| Des réponses, mais pas de douleur dans les calls | Le problème est mal formulé : on change l'accroche, pas encore la niche |
| < 5 % de réponses sur 60 envois | On teste la niche de secours (mode femme) avec la même méthode |

Les chiffres réels remplacent ces seuils dès la fin de S1.
