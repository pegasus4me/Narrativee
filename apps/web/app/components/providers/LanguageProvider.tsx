"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";

import { LanguageContext, type AppLanguage } from "./language-context";

const french: Record<string, string> = {
  "Pet ad examples": "Exemples de pubs pour animaux",
  "Meta ad sizes": "Formats des pubs Meta",
  "Competitor ad check": "Pubs de vos concurrents",
  Main: "Principal",
  "Where will you run this campaign?":
    "Où souhaitez-vous diffuser cette campagne ?",
  "Select one platform.": "Sélectionnez une plateforme.",
  "Creative format": "Format créatif",
  Platforms: "Plateformes",
  "Coming soon": "Bientôt disponible",
  Image: "Image",
  "Video (not available yet)": "Vidéo (pas encore disponible)",
  "Campaign details (optional)": "Détails de la campagne (facultatif)",
  "Campaign settings": "Paramètres de la campagne",
  "Edit campaign settings": "Modifier les paramètres de la campagne",
  "Save campaign settings": "Enregistrer les paramètres",
  "Target market": "Marché cible",
  "Use brand context": "Utiliser le contexte de marque",
  "Add a country": "Ajouter un pays",
  Remove: "Retirer",
  "Start date": "Date de début",
  "End date": "Date de fin",
  Offer: "Offre",
  "Not specified": "Non précisé",
  "Regular price": "Prix habituel",
  Promotion: "Promotion",
  "Discount percentage (optional)": "Réduction en pourcentage (facultatif)",
  "Campaign period": "Période de la campagne",

  "Your creative team": "Votre équipe créative",
  "Your creative specialist": "Votre spécialiste créatif",
  Working: "Au travail",
  "Elapsed time": "Temps écoulé",
  "Waiting for Milo": "En attente de Milo",
  Sleeping: "Au repos",
  "Atlas studies the Meta ads of the competitors saved in Brand Brain. Milo develops creative angles when Atlas briefs them.":
    "Atlas étudie les publicités Meta des concurrents enregistrés dans Brand Brain. Milo développe les angles créatifs lorsque Atlas lui confie le brief.",
  "Your creative strategist": "Votre stratège créatif",
  "I research your product and competitors, then develop creative angles for your review.":
    "J’étudie votre produit et vos concurrents, puis je vous propose des angles créatifs à valider.",
  "Campaign objective": "Objectif de la campagne",
  "What should this campaign achieve?":
    "Quel est l’objectif de cette campagne ?",
  "Sell more": "Vendre plus",
  "Launch a product": "Lancer un produit",
  "Get leads": "Obtenir des prospects",
  "Build brand awareness": "Faire connaître la marque",
  "Find creative angles that encourage purchases.":
    "Trouver des angles créatifs qui encouragent les achats.",
  "Introduce a product and give people a reason to try it.":
    "Présenter un produit et donner envie de l’essayer.",
  "Encourage people to enquire, sign up or book.":
    "Inciter les personnes à vous contacter, s’inscrire ou réserver.",
  "Help new audiences discover and remember your brand.":
    "Faire découvrir votre marque à de nouvelles audiences.",
  "Step 1 of 2 · Name your campaign": "Étape 1 sur 2 · Nommez votre campagne",
  "Step 2 of 2 · One objective shared by every creative in this folder":
    "Étape 2 sur 2 · Un objectif commun à toutes les créas du dossier",
  "Every creative in this folder works towards this objective.":
    "Toutes les créas de ce dossier contribuent à cet objectif.",
  "Change objective": "Modifier l’objectif",
  "Save objective": "Enregistrer l’objectif",
  "Choose an objective in the campaign folder":
    "Choisir un objectif dans le dossier campagne",
  "Could not save the campaign objective":
    "Impossible d’enregistrer l’objectif de la campagne",
  "Not set": "Non défini",

  Home: "Accueil",
  "Welcome back": "Bon retour",
  "Your Meta results will show here": "Vos résultats Meta s’afficheront ici",
  "Your Meta connection expired": "Votre connexion Meta a expiré",
  "Reconnect Meta to keep your results up to date.":
    "Reconnectez Meta pour garder vos résultats à jour.",
  "Reconnect Meta": "Reconnecter Meta",
  "Meta is connected": "Meta est connecté",
  "Choose the ad account to read your results from.":
    "Choisissez le compte publicitaire dont lire les résultats.",
  "Choose ad account": "Choisir un compte publicitaire",
  "Connected to {account}": "Connecté à {account}",
  "Results appear here once your ads have spent and the daily sync has run.":
    "Les résultats s’afficheront ici dès que vos publicités auront dépensé et que la synchronisation quotidienne aura tourné.",
  "Connect Meta Ads and run a campaign to see spend and revenue across all your campaigns.":
    "Connectez Meta Ads et lancez une campagne pour voir les dépenses et le chiffre d’affaires de toutes vos campagnes.",
  Spend: "Dépenses",
  Revenue: "Chiffre d’affaires",
  "Cost / purchase": "Coût / achat",
  "Get started with Narrativee": "Bien démarrer avec Narrativee",
  "steps done": "étapes terminées",
  "Hide checklist": "Masquer la checklist",
  "Setup progress": "Progression de la configuration",
  "Review your Brand Brain": "Vérifiez votre Brand Brain",
  "Check the products and audience Narrativee learned from your website.":
    "Vérifiez les produits et l’audience que Narrativee a appris de votre site.",
  "Pick a goal and let your creative team plan the ads.":
    "Choisissez un objectif et laissez votre équipe créative planifier les publicités.",
  "New campaign": "Nouvelle campagne",
  "Generate your first creative": "Générez votre première création",
  "Open your campaign and create an ad in the Studio.":
    "Ouvrez votre campagne et créez une publicité dans le Studio.",
  "Create a creative": "Créer une création",
  "Choose your Meta ad account": "Choisissez votre compte publicitaire Meta",
  "Connect Meta Ads": "Connectez Meta Ads",
  "See which creatives bring in sales, synced every day.":
    "Voyez quelles créations génèrent des ventes, synchronisé chaque jour.",
  "Choose account": "Choisir le compte",
  "Connect Meta": "Connecter Meta",
  "All campaigns": "Toutes les campagnes",
  "Last 30 days": "30 derniers jours",
  campaigns: "campagnes",
  campaign: "campagne",
  Upgrade: "Passer à l’offre supérieure",
  Studio: "Studio",
  "Open Studio": "Ouvrir le Studio",
  "Send a direction to start the research.":
    "Envoyez une consigne pour lancer la recherche.",
  "Send a direction to continue.": "Envoyez une consigne pour continuer.",
  "Atlas is working…": "Atlas travaille…",
  "Milo is working…": "Milo travaille…",
  "Generated creatives": "Créations générées",
  "Hide research steps": "Masquer les étapes de recherche",
  "What we found": "Ce que nous avons trouvé",
  "Key points": "Points clés",
  "Atlas is working on your direction": "Atlas travaille sur votre consigne",
  "Retouching, this takes a few minutes…":
    "Retouche en cours, cela prend quelques minutes…",
  "Back to steering the research": "Revenir au pilotage de la recherche",
  "Formats generated for each selected angle":
    "Formats générés pour chaque angle sélectionné",
  "Queued, starts after the current creatives":
    "En file, démarre après les créations en cours",
  "{ads} live image ads from {brands} competitors studied":
    "{ads} publicités image actives de {brands} concurrents étudiées",
  "What competitors keep running": "Ce que les concurrents diffusent",
  "Where they invest most": "Où ils investissent le plus",
  "Openings for you": "Vos opportunités",
  "people reached in the EU": "personnes touchées dans l'UE",
  "days running": "jours de diffusion",
  "live versions": "versions actives",
  "Show research steps": "Afficher les étapes de recherche",
  "Send a direction below or launch research to see the agent activity here.":
    "Envoyez une consigne ci-dessous ou lancez la recherche pour voir l'activité des agents ici.",
  "Close Studio": "Fermer le Studio",
  "Direction for the agents": "Consigne pour les agents",
  "Send direction": "Envoyer la consigne",
  "Sending…": "Envoi…",
  "Could not send your direction": "Impossible d'envoyer votre consigne",
  Ads: "Publicités",
  Overview: "Vue d’ensemble",
  "Upgrade now": "Passer à l’offre supérieure",
  "spying competitors": "espionnage des concurrents",
  Spy: "Espionnage",
  "Loading competitor ads…": "Chargement des publicités concurrentes…",
  "Select or create a brand to see what its competitors launch.":
    "Sélectionnez ou créez une marque pour voir ce que lancent ses concurrents.",
  "No competitor ads found yet. While spying is on, your agent checks the Meta ads of the competitors saved in Brand Brain twice a day and lists each new one here. Competitors need a Meta page ID.":
    "Aucune publicité concurrente trouvée pour l’instant. Tant que l’espionnage est activé, votre agent vérifie deux fois par jour les publicités Meta des concurrents enregistrés dans Brand Brain et liste ici chaque nouvelle publicité. Les concurrents ont besoin d’un ID de page Meta.",
  Spotted: "Repérée le",
  "Running since": "Active depuis",
  "View in Ad Library": "Voir dans la bibliothèque publicitaire",
  "No ad text": "Pas de texte",
  "Ad by": "Publicité de",
  "Let your agent watch what competitors are doing":
    "Laissez votre agent surveiller ce que font vos concurrents",
  "View credits and plans": "Voir les crédits et les offres",
  "Brand brain": "Identité de marque",
  "New Project": "Nouveau projet",
  "New creative": "Nouvelle création",
  "Creating creative…": "Création en cours…",
  "Could not create the creative": "Impossible de créer ce fichier créatif",
  "Describe the campaign goal, audience, market, offer and creative direction…":
    "Décrivez l’objectif, l’audience, le marché, l’offre et la direction créative de la campagne…",
  "Collapse sidebar": "Réduire la barre latérale",
  "New Campaign": "Nouvelle campagne",
  Campaign: "Campagne",
  Campaigns: "Campagnes",
  "Campaign folders": "Dossiers de campagne",
  "Start workflow": "Lancer le workflow",
  "Stop workflow": "Arrêter le workflow",
  "Workflow active": "Workflow actif",
  "Could not update workflow": "Impossible de modifier le workflow",
  "Campaign name": "Nom de la campagne",
  "Create campaign": "Créer la campagne",
  "Create your first campaign": "Créer votre première campagne",
  "Keep related projects together in a campaign folder.":
    "Regroupez vos projets dans un dossier de campagne.",
  "e.g. Summer launch": "Ex. : Lancement d’été",
  "Search campaigns": "Rechercher des campagnes",
  "Search campaigns and projects": "Rechercher des campagnes et des projets",
  "No campaigns found": "Aucune campagne trouvée",
  "No campaigns yet": "Aucune campagne pour le moment",
  "Loading campaigns…": "Chargement des campagnes…",
  "No campaigns yet. Start your first one from the bar above.":
    "Aucune campagne pour l’instant. Lancez la première depuis la barre ci-dessus.",
  "What campaign should your strategist start?":
    "Quelle campagne votre stratège doit-il lancer ?",
  "Brief your strategist": "Briefez votre stratège",
  "Campaign brief": "Brief de campagne",
  "Could not start the campaign": "Impossible de lancer la campagne",
  "Could not load campaigns": "Impossible de charger les campagnes",
  "Could not create the campaign": "Impossible de créer la campagne",
  "Delete campaign": "Supprimer la campagne",
  "Delete project": "Supprimer le projet",
  "Campaign deleted": "Campagne supprimée",
  "Project deleted": "Projet supprimé",
  "Could not delete the campaign": "Impossible de supprimer la campagne",
  "Could not delete the project": "Impossible de supprimer le projet",
  "projects will be moved to Unfiled projects; their work will be kept.":
    "projets seront déplacés dans les projets non classés ; leur contenu sera conservé.",
  "This campaign folder will be permanently deleted.":
    "Ce dossier de campagne sera supprimé définitivement.",
  "creatives and all project data will be permanently deleted.":
    "créations et toutes les données du projet seront supprimées définitivement.",
  "All project conversations, canvases, images, and creatives will be permanently deleted.":
    "Toutes les conversations, toiles, images et créations du projet seront supprimées définitivement.",
  "Project deleted, but some stored images could not be removed. They are no longer accessible through Narrativee.":
    "Projet supprimé, mais certaines images stockées n’ont pas pu être effacées. Elles ne sont plus accessibles dans Narrativee.",
  "Wait for this project’s current generation to finish first":
    "Attendez la fin de la génération en cours avant de supprimer ce projet.",
  "Could not move the project": "Impossible de déplacer le projet",
  "Campaign not found": "Campagne introuvable",
  Projects: "Projets",
  projects: "projets",
  "No projects yet": "Aucun projet pour le moment",
  "Back to campaign": "Retour à la campagne",
  "Rename creative": "Renommer la création",
  "Creative name": "Nom de la création",
  "Save name": "Enregistrer le nom",
  Cancel: "Annuler",
  "Could not rename the project": "Impossible de renommer le projet",
  "Open creative": "Ouvrir la création",
  "Campaign creative": "Création de campagne",
  Creative: "Créative",
  "Campaign performance": "Performances de la campagne",
  "Could not load campaign creative": "Impossible de charger la création",
  "Could not save the product": "Impossible d’enregistrer le produit",
  "Creative not found": "Création introuvable",
  "One product, explored through creative angles and variations.":
    "Un produit, exploré à travers plusieurs angles et variantes créatives.",
  "Choose the Brand Brain product this creative is about.":
    "Choisissez le produit du Brand Brain associé à cette création.",
  "Choose a product": "Choisir un produit",
  "Meta performance": "Performances Meta",
  "Checking Meta connection…": "Vérification de la connexion Meta…",
  "Could not check Meta connection.":
    "Impossible de vérifier la connexion Meta.",
  "Meta connected": "Meta connecté",
  "Meta not connected": "Meta non connecté",
  "Meta connection expired": "Connexion Meta expirée",
  "Meta connection is not configured.":
    "La connexion Meta n’est pas configurée.",
  "Reconnect Meta in Integrations.": "Reconnectez Meta dans les intégrations.",
  "Connect Meta in Integrations.": "Connectez Meta dans les intégrations.",
  "Choose an ad account in Integrations.":
    "Choisissez un compte publicitaire dans les intégrations.",
  "Performance reports are not available yet.":
    "Les rapports de performance ne sont pas encore disponibles.",
  "Manage Meta": "Gérer Meta",
  "Creative variations": "Variantes créatives",
  "No visual variations yet. They will appear here when produced in Studio.":
    "Aucune variante visuelle pour le moment. Elles apparaîtront ici après leur création dans Studio.",
  "Could not load Studio visuals": "Impossible de charger les visuels Studio",
  "Loading visuals…": "Chargement des visuels…",
  "Back to creative": "Retour à la création",
  "No visuals yet": "Aucun visuel pour le moment",
  "Back to campaigns": "Retour aux campagnes",
  "Campaign for": "Campagne pour",
  "All projects and creatives for this campaign.":
    "Tous les projets et les créations de cette campagne.",
  "Organize your projects into campaigns.":
    "Organisez vos projets par campagne.",
  "Create a project to start working on this campaign.":
    "Créez un projet pour commencer cette campagne.",
  "Create a project in this campaign to start generating creatives.":
    "Créez un projet dans cette campagne pour générer des créations.",
  "Create a campaign, add projects, and keep your creatives organized.":
    "Créez une campagne, ajoutez des projets et organisez vos créations.",
  "Creating…": "Création…",
  "Search chats": "Rechercher des conversations",
  "No chats found": "Aucune conversation trouvée",
  "Log out": "Déconnexion",
  "Logging out…": "Déconnexion…",
  Account: "Compte",
  "Generate creatives": "Générer les créas",
  "Generating creatives…": "Création des créas en cours…",
  "Creatives ready in your library": "Créas prêtes dans la bibliothèque",
  variants: "variantes",
  Sponsored: "Sponsorisé",
  "Add to favorites": "Ajouter aux favoris",
  "Favorites only": "Favoris uniquement",
  "No favorites yet": "Aucun favori pour l’instant",
  "Remove from favorites": "Retirer des favoris",
  Copy: "Copier",
  "Primary text": "le texte principal",
  Headline: "le titre",
  "Shop now": "Acheter",
  "Learn more": "En savoir plus",
  "Order now": "Commander",
  "Sign Up": "S’inscrire",
  "Get offer": "Profiter de l’offre",
  Subscribe: "S’abonner",
  "Add a photo of this product in Brand Brain before generating creatives.":
    "Ajoute une photo de ce produit dans le Brand Brain avant de générer les créas.",
  "Open profile menu": "Ouvrir le menu du profil",
  "Manage plan": "Gérer l’abonnement",
  "Could not log out. Please try again.":
    "Impossible de vous déconnecter. Veuillez réessayer.",
  "Loading business…": "Chargement de l’entreprise…",
  "Your business": "Votre entreprise",
  "Legacy preview. Set up your business to save new work.":
    "Aperçu hérité. Configurez votre entreprise pour enregistrer vos créations.",
  "Business name": "Nom de l’entreprise",
  "Customers & expectations": "Clients et attentes",
  "Customer profile": "Profil client",
  "Customer category": "Catégorie de clients",
  "Age range": "Tranche d’âge",
  "Age ranges": "Tranches d’âge",
  "Choose one or more age ranges.":
    "Choisissez une ou plusieurs tranches d’âge.",
  Done: "Terminé",
  "All ages": "Tous les âges",
  "Under 18": "Moins de 18 ans",
  "Target segment": "Segment ciblé",
  "Who do you want to reach?": "Qui souhaitez-vous atteindre ?",
  "Suggested from your website:": "Suggéré à partir de votre site :",
  "Describe a type of customer and what they need. A short sentence is enough.":
    "Décrivez un type de client et ce qu’il recherche. Une courte phrase suffit.",
  "For example:": "Par exemple :",
  "Type a customer group…": "Décrivez un groupe de clients…",
  "Press Enter or + to add another group. Use × to remove one.":
    "Appuyez sur Entrée ou + pour ajouter un autre groupe. Utilisez × pour en retirer un.",
  "Busy parents looking for quick meals on weekdays":
    "Parents occupés cherchant des repas rapides en semaine",
  "Students furnishing their first apartment on a budget":
    "Étudiants qui aménagent leur premier appartement avec un petit budget",
  "Office workers looking for easy lunches to take to work":
    "Employés de bureau cherchant des déjeuners faciles à emporter",
  "Small business owners creating their first online ads":
    "Dirigeants de petites entreprises qui créent leurs premières publicités en ligne",
  "Beginners looking for short workouts at home":
    "Débutants cherchant des séances de sport courtes à la maison",
  "People starting their first skincare routine":
    "Personnes qui commencent leur première routine de soins de la peau",
  "Professionals looking for comfortable clothes for work":
    "Actifs cherchant des vêtements confortables pour le travail",
  "Busy households looking for quick weeknight meals":
    "Foyers occupés cherchant des repas rapides les soirs de semaine",
  "Renters decorating a small apartment":
    "Locataires qui décorent un petit appartement",
  "Remote workers choosing equipment for a home office":
    "Télétravailleurs qui choisissent du matériel pour leur bureau à domicile",
  "First-time hikers planning easy weekend trips":
    "Randonneurs débutants qui préparent des sorties faciles le week-end",
  "First-time buyers comparing quality and price":
    "Nouveaux acheteurs qui comparent la qualité et le prix",
  "People travelling for work who need compact luggage":
    "Personnes en déplacement professionnel cherchant des bagages compacts",
  "First-time customers who need help choosing the right product":
    "Nouveaux clients qui ont besoin d’aide pour choisir le bon produit",
  "Selected target segments": "Segments ciblés sélectionnés",
  "Remove segment": "Retirer le segment",
  "Add segment": "Ajouter le segment",
  "Select a customer category": "Sélectionnez une catégorie de clients",
  "Choose the audience group you want to reach, then describe your specific segment below.":
    "Choisissez le groupe de clients à atteindre, puis décrivez votre segment précis ci-dessous.",
  "Which people within this category do you want to reach? Describe their situation, needs, motivations or buying barriers. Add age or location if relevant.":
    "Quelles personnes souhaitez-vous atteindre dans cette catégorie ? Décrivez leur situation, leurs besoins, leurs motivations ou leurs freins à l’achat. Ajoutez l’âge ou la localisation si nécessaire.",
  Demographics: "Démographie",
  Interests: "Centres d’intérêt",
  Behaviours: "Comportements",
  "Broad audience": "Audience large",
  "Parents & families": "Parents et familles",
  "Pet owners": "Propriétaires d’animaux",
  "Dog owners": "Propriétaires de chiens",
  "Cat owners": "Propriétaires de chats",
  "Dog and cat owners": "Propriétaires de chiens et de chats",
  "New puppy or kitten owners":
    "Nouveaux propriétaires de chiots ou de chatons",
  "Owners of senior pets": "Propriétaires d’animaux âgés",
  "Health-focused pet parents":
    "Propriétaires attentifs à la santé de leur animal",
  Students: "Étudiants",
  "Working professionals": "Actifs et professionnels",
  "Business owners & entrepreneurs": "Dirigeants et entrepreneurs",
  "Fitness & wellness": "Sport et bien-être",
  "Beauty & skincare": "Beauté et soins de la peau",
  "Fashion & style": "Mode et style",
  "Food & drink": "Alimentation et boissons",
  "Home & garden": "Maison et jardin",
  "Technology & gaming": "Technologie et jeux vidéo",
  "Travel & outdoor": "Voyages et plein air",
  "Online shoppers": "Acheteurs en ligne",
  "Frequent travellers": "Voyageurs fréquents",
  "Other / custom audience": "Autre audience / sur mesure",
  Expectations: "Attentes",
  "Save context": "Enregistrer le contexte",
  "Saved in Brand Brain so your agents understand who you serve and what you want to achieve. You can update this anytime.":
    "Ces informations sont enregistrées dans Brand Brain pour que vos agents comprennent vos clients et vos objectifs. Vous pouvez les modifier à tout moment.",
  "Who are your customers? Describe their situation, needs, motivations and what might stop them from buying.":
    "Qui sont vos clients ? Décrivez leur situation, leurs besoins, leurs motivations et leurs freins à l’achat.",
  "What do you want Narrativee to help you achieve? Share your goals, the messages that matter and what a good result looks like.":
    "Que souhaitez-vous accomplir avec Narrativee ? Précisez vos objectifs, vos messages essentiels et ce que vous attendez d’un bon résultat.",
  "e.g. Busy parents who want to exercise at home but struggle to find time and stick to a routine.":
    "Ex. : Des parents occupés qui souhaitent faire du sport à la maison mais peinent à trouver du temps et à garder une routine.",
  "e.g. Create clear, reassuring ads that show how our short workouts fit into everyday life. Avoid guilt and unrealistic promises.":
    "Ex. : Créer des publicités claires et rassurantes qui montrent comment nos séances courtes s’intègrent au quotidien. Éviter la culpabilisation et les promesses irréalistes.",
  "Loading customer context…": "Chargement du contexte client…",
  "Context saved in Brand Brain.": "Contexte enregistré dans Brand Brain.",
  "Could not load your customer profile and expectations.":
    "Impossible de charger votre profil client et vos attentes.",
  "Could not save your context. Your answers are still here; please retry.":
    "Impossible d’enregistrer votre contexte. Vos réponses sont conservées ; veuillez réessayer.",
  "What are you setting up?": "Que souhaitez-vous configurer ?",
  "Onboarding progress": "Progression de la configuration",
  "Your work": "Votre activité",
  Workspace: "Votre espace",
  "Your brand": "Votre marque",
  "Your products": "Vos produits",
  "Extract up to 10 products from your website, including their titles, descriptions and photos. Review or edit them before continuing.":
    "Extrayez jusqu’à 10 produits de votre site, avec leurs titres, descriptions et photos. Vérifiez ou modifiez-les avant de continuer.",
  "Add your product titles, descriptions and photos so your designer can use them.":
    "Ajoutez les titres, descriptions et photos de vos produits pour que votre designer puisse les utiliser.",
  "Extract products": "Extraire les produits",
  "Extracting products…": "Extraction des produits…",
  "Reading product pages and saving their photos. This may take a minute.":
    "Lecture des fiches produits et enregistrement des photos. Cela peut prendre une minute.",
  "Products and photos are saved in Brand Brain.":
    "Les produits et leurs photos sont enregistrés dans Brand Brain.",
  "Product descriptions were updated from their product pages.":
    "Les descriptions des produits ont été mises à jour depuis leurs fiches produits.",
  "No new products were found. You can add a product manually below.":
    "Aucun nouveau produit trouvé. Vous pouvez ajouter un produit manuellement ci-dessous.",
  "Could not extract products. Please try again.":
    "Impossible d’extraire les produits. Veuillez réessayer.",
  "Could not refresh your products. Please retry.":
    "Impossible d’actualiser vos produits. Veuillez réessayer.",
  "Loading products…": "Chargement des produits…",
  "Your goals": "Vos objectifs",
  "Your audience": "Vos clients",
  "What do you want to achieve with Narrativee?":
    "Que souhaitez-vous accomplir avec Narrativee ?",
  "Select one or more goals. We’ll use them to guide your designer.":
    "Sélectionnez un ou plusieurs objectifs pour guider votre designer.",
  "Create ads that convert": "Créer des publicités qui convertissent",
  "Grow my brand": "Développer ma marque",
  "Save time creating content": "Gagner du temps sur la création de contenu",
  "Keep a consistent brand identity": "Garder une identité de marque cohérente",
  "Explore fresh creative ideas": "Trouver de nouvelles idées créatives",
  "Create content for my clients": "Créer du contenu pour mes clients",
  "Tell your designer about the people you want to reach.":
    "Présentez à votre designer les personnes que vous souhaitez toucher.",
  "Anything else your designer should know? (optional)":
    "Autre chose à préciser à votre designer ? (facultatif)",
  "Additional goals and notes": "Objectifs et précisions supplémentaires",
  Completed: "Terminé",
  Back: "Retour",
  "What best describes your work?": "Quelle est votre activité ?",
  "Let’s shape Narrativee around the way you create.":
    "Adaptons Narrativee à votre façon de créer.",
  "A brand or business": "Une marque ou une entreprise",
  "I create content and ads for my own business.":
    "Je crée du contenu et des publicités pour mon entreprise.",
  "An agency or freelancer": "Une agence ou un indépendant",
  "I create content and ads for my clients.":
    "Je crée du contenu et des publicités pour mes clients.",
  "Give your workspace a name": "Donnez un nom à votre espace",
  "A home for your brand, your team and your next ideas.":
    "Un espace pour votre marque, votre équipe et vos prochaines idées.",
  "Agency name": "Nom de l’agence",
  "e.g. North Studio": "Ex. : Studio Nord",
  "How many people are on your team?":
    "Combien de personnes compte votre équipe ?",
  "Let’s get to know your brand": "Faisons connaissance avec votre marque",
  "I have a website": "J’ai un site web",
  "No website yet": "Pas encore de site web",
  "Adding your brand…": "Ajout de votre marque…",
  "Who are you creating for?": "Pour qui créez-vous ?",
  "Tell your designer about your customers and what you want to achieve.":
    "Présentez vos clients et vos objectifs à votre designer.",
  "Your brand research is running. You can fill in your answers while we work.":
    "L’analyse de votre marque est en cours. Vous pouvez remplir vos réponses en attendant.",
  "Preparing your workspace…": "Préparation de votre espace…",
  "You can continue to Studio and finish setting up this brand there.":
    "Vous pouvez accéder au Studio et y terminer la configuration de cette marque.",
  "We’ll shape your workspace around the way you manage marketing.":
    "Nous adapterons votre espace à votre façon de gérer le marketing.",
  Continue: "Continuer",
  "Saving…": "Enregistrement…",
  "Add your business website or name. We’ll research its brand as soon as you continue.":
    "Ajoutez le site ou le nom de votre entreprise. Nous analyserons sa marque dès que vous continuerez.",
  Website: "Site web",
  "Name only": "Nom uniquement",
  "Add brand": "Ajouter une marque",
  "e.g. Liquid Death": "Ex. : Liquid Death",
  "brand.com": "marque.fr",
  "Brand name": "Nom de la marque",
  "Brand website": "Site web de la marque",
  "Which brands are you working on?": "Sur quelles marques travaillez-vous ?",
  "Add the brands for your workspace. We’ll research each website as soon as you add it.":
    "Ajoutez les marques de votre espace. Nous analyserons chaque site dès son ajout.",
  "Access Studio": "Accéder au Studio",
  "Research in progress…": "Recherche en cours…",
  "Preparing Studio…": "Préparation du Studio…",
  Researching: "Recherche en cours",
  Ready: "Prêt",
  "Scan needs a retry": "L’analyse doit être relancée",
  "Scan status unavailable": "Statut de l’analyse indisponible",
  "Scan starting": "Analyse en cours de démarrage",
  "Ready to set up manually": "Prêt à configurer manuellement",
  Language: "Langue",
  English: "Anglais",
  French: "Français",
  Explore: "Découvrir",
  Solution: "Solution",
  Pricing: "Tarifs",
  Login: "Connexion",
  "Get started": "Commencer",
  "Ads made with Narrativee": "Publicités créées avec Narrativee",
  "Ad made with Narrativee": "Publicité créée avec Narrativee",
  "Story ad": "Publicité en story",
  "Story video": "Vidéo en story",
  "Square ad": "Publicité carrée",
  "How it works": "Comment ça marche",
  "From the first competitor ad to the last ROAS number, in one place.":
    "De la première publicité concurrente au dernier chiffre de ROAS, au même endroit.",
  "Your brand, learned in seconds":
    "Votre marque, apprise en quelques secondes",
  "Screenshot: Brand Brain": "Capture : Brand Brain",
  "Screenshot: competitor research": "Capture : recherche concurrentielle",
  "Get angles with a reason to work":
    "Des angles qui ont une raison de marcher",
  "See which ads actually sell": "Voyez quelles publicités vendent vraiment",
  "Connect your Meta ad account in read-only mode. Spend, purchases and ROAS come back for every ad, and your next campaign starts from the winners.":
    "Connectez votre compte publicitaire Meta en lecture seule. Dépenses, achats et ROAS remontent pour chaque publicité, et votre prochaine campagne part des gagnantes.",
  "Screenshot: proposed angles": "Capture : angles proposés",
  "Screenshot: generated ads": "Capture : publicités générées",
  "Screenshot: performance dashboard": "Capture : tableau de performance",
  "Every ad has a source": "Chaque publicité a une source",
  "The ad Narrativee made from it": "La publicité que Narrativee en a tirée",
  Angle: "Angle",
  "Your brand, with the ad copy": "Votre marque, avec le texte de la publicité",
  Footer: "Pied de page",
  Privacy: "Confidentialité",
  "Amplify my brand →": "Amplifier ma marque →",
  "Dinner shouldn't need a kitchen reset":
    "Le dîner ne devrait pas exiger un grand ménage de cuisine",
  "Small bites for small dogs": "De petites bouchées pour les petits chiens",
  "The 91% beef proof": "La preuve des 91 % de bœuf",
  "From 3 competitor ads": "Issu de 3 pubs concurrentes",
  "From 5 competitor ads": "Issu de 5 pubs concurrentes",
  "From 2 competitor ads": "Issu de 2 pubs concurrentes",
  Approve: "Approuver",
  "Ads built on what already works, made by AI agents.":
    "Des pubs construites sur ce qui marche déjà, créées par des agents IA.",
  "See it in action": "Voyez-le en action",
  "Set the goal. Your agents do the rest.":
    "Fixez l’objectif. Vos agents font le reste.",
  "Create a campaign, then launch your agents to research, plan and make the ads.":
    "Créez une campagne, puis lancez vos agents pour rechercher, planifier et créer les pubs.",
  "Walkthrough: creating a campaign and launching your agents":
    "Démonstration : créer une campagne et lancer vos agents",
  "Reading yourbrand.com": "Lecture de yourbrand.com",
  "Found 12 products, from bestsellers to new launches":
    "12 produits trouvés, des best-sellers aux nouveautés",
  "Learned your logo, colors and fonts": "Logo, couleurs et polices appris",
  "Learned your tone: warm, playful, expert":
    "Ton appris : chaleureux, ludique, expert",
  "Found 4 competing brands": "4 marques concurrentes trouvées",
  "Read 38 customer reviews": "38 avis clients lus",
  "Your Brand Brain is ready, every ad will follow it":
    "Votre Brand Brain est prêt, chaque pub le suivra",
  "Beef inspector": "Inspecteur de bœuf",
  "Small bites": "Petites bouchées",
  "Kitchen reset": "Ménage de cuisine",
  Winner: "Gagnante",
  "Beef inspector is your winner at 3.4x ROAS":
    "Inspecteur de bœuf est votre gagnante à 3,4x de ROAS",
  "Suggesting to pause Kitchen reset at 1.2x ROAS":
    "Suggestion de mettre Ménage de cuisine en pause à 1,2x de ROAS",
  "Drafting 3 new variants of your winner":
    "Rédaction de 3 nouvelles variantes de votre gagnante",
  "Your next angles will build on what worked":
    "Vos prochains angles s’appuieront sur ce qui a marché",
  "Searching Meta ads from the brands in your category":
    "Recherche de pubs Meta des marques de votre catégorie",
  "Verified 8 relevant competitor ads from 3 advertisers":
    "8 pubs concurrentes pertinentes vérifiées chez 3 annonceurs",
  "Condensing research to fit the model's context":
    "Synthèse de la recherche pour tenir dans le contexte du modèle",
  "Example output for Sundays for Dogs. Narrativee is not affiliated with Sundays for Dogs.":
    "Exemple de résultat pour Sundays for Dogs. Narrativee n’est pas affilié à Sundays for Dogs.",
  "No products yet": "Aucun produit pour l’instant",
  "Pull your products and photos from your website, or add one by hand. Your agents use them to make ads of your real products.":
    "Récupérez vos produits et photos depuis votre site, ou ajoutez-en un à la main. Vos agents s’en servent pour créer des publicités de vos vrais produits.",
  "Add a name, description, and photos so your agents can create with your actual product.":
    "Ajoutez un nom, une description et des photos pour que vos agents créent avec votre vrai produit.",
  "Show more": "Voir plus",
  "Needs a photo": "Photo manquante",
  "1 photo": "1 photo",
  "{count} photos": "{count} photos",
  "Remove {file} from {product}": "Retirer {file} de {product}",
  "Edit or add photos": "Modifier ou ajouter des photos",
  "Add photos": "Ajouter des photos",
  "Confirm removal": "Confirmer la suppression",
  "Remove product": "Supprimer le produit",
  "Your products, photos, and the details your agents should use.":
    "Vos produits, photos et les détails que vos agents doivent utiliser.",
  "Add product": "Ajouter un produit",
  "Your competitors": "Vos concurrents",
  "Add competitor": "Ajouter un concurrent",
  "Add a competitor": "Ajouter un concurrent",
  "Edit competitor": "Modifier le concurrent",
  "Save competitor": "Enregistrer le concurrent",
  Type: "Type",
  "Direct: sells the same product": "Direct : vend le même produit",
  "Substitute: meets the same need differently":
    "Substitut : répond au même besoin autrement",
  "Website domain": "Domaine du site web",
  "Meta page ID": "ID de page Meta",
  "TikTok handle": "Compte TikTok",
  Direct: "Direct",
  Substitute: "Substitut",
  "Meta ads": "Publicités Meta",
  "not found": "introuvable",
  Keep: "Garder",
  "Edit {name}": "Modifier {name}",
  "Remove {name}": "Retirer {name}",
  "Check the domain, the page ID (digits only) and the TikTok handle.":
    "Vérifiez le domaine, l'ID de page (chiffres uniquement) et le compte TikTok.",
  "The brands your agents study. Their Meta page pulls exactly their ads.":
    "Les marques que vos agents étudient. Leur page Meta récupère exactement leurs publicités.",
  "No competitors yet. They are found when your website is scanned, or add them yourself.":
    "Aucun concurrent pour l'instant. Ils sont trouvés lors de l'analyse de votre site, ou ajoutez-les vous-même.",
  "Finding the brands you compete with and their Meta pages…":
    "Recherche des marques concurrentes et de leurs pages Meta…",
  "Remove any that are not real competitors. You can add more in Brand Brain.":
    "Retirez ceux qui ne sont pas de vrais concurrents. Vous pourrez en ajouter dans Brand Brain.",
  "Add your first product": "Ajouter votre premier produit",
  Audience: "Audience",
  "Reading {site}… colors, fonts and tone appear here as we find them.":
    "Lecture de {site}… les couleurs, polices et le ton apparaissent ici au fur et à mesure.",
  "Reading your website… colors, fonts and tone appear here as we find them.":
    "Lecture de votre site… les couleurs, polices et le ton apparaissent ici au fur et à mesure.",
  "1 finding from your website to review": "1 élément de votre site à vérifier",
  "{count} findings from your website to review":
    "{count} éléments de votre site à vérifier",
  "{done} of {total} confirmed. Your choices always win.":
    "{done} sur {total} confirmés. Vos choix passent toujours en premier.",
  "Review one by one": "Vérifier un par un",
  "Confirm all": "Tout confirmer",
  "Confirm all {count} findings? They become brand rules your agents follow. Website findings can be wrong.":
    "Confirmer les {count} éléments ? Ils deviennent des règles de marque que vos agents suivent. Ce qui vient du site peut être faux.",
  "Confirming…": "Confirmation…",
  "Yes, confirm all": "Oui, tout confirmer",
  "Your brand at a glance": "Votre marque en un coup d’œil",
  "{done} of 4 set up": "{done} sur 4 renseignés",
  Logo: "Logo",
  Palette: "Palette",
  Voice: "Ton",
  "Add a logo": "Ajouter un logo",
  "Add your colors": "Ajouter vos couleurs",
  "Pick your fonts": "Choisir vos polices",
  "Add your tone": "Décrire votre ton",
  Missing: "Manquant",
  "{count} to review": "{count} à vérifier",
  "Website findings are a starting point, not approved identity. Confirm useful rules, or archive and replace anything incorrect. Your choices take priority.":
    "Ce qui vient de votre site est un point de départ, pas une identité validée. Confirmez les règles utiles, ou archivez et remplacez ce qui est faux. Vos choix passent en priorité.",
  "Logos & images": "Logos et images",
  "Your brand assets, website references, and photography.":
    "Vos éléments de marque, références du site et photos.",
  "Color palette": "Palette de couleurs",
  "Your primary, accent, and background colors.":
    "Vos couleurs principale, d’accent et de fond.",
  Typography: "Typographie",
  "Google Fonts for headings, body text, and accents.":
    "Google Fonts pour les titres, le texte et les accents.",
  "Brand context & directives": "Contexte et règles de marque",
  "Website understanding, voice, and the rules you want to keep consistent.":
    "Compréhension du site, ton et règles à garder constantes.",
  "e.g. Keep compositions spacious and the tone warm.":
    "ex. Des compositions aérées et un ton chaleureux.",
  "Save directive": "Enregistrer la règle",
  "Enter your email address": "Entrez votre adresse e-mail",
  "Enter your name": "Entrez votre nom",
  "Privacy Policy": "Politique de confidentialité",
  "Hide password": "Masquer le mot de passe",
  "Show password": "Afficher le mot de passe",
  "By signing in to Narrativee, you agree to our":
    "En vous connectant à Narrativee, vous acceptez notre",
  "By creating an account, you agree to our":
    "En créant un compte, vous acceptez notre",
  "Stop guessing which ads will work":
    "Arrêtez de deviner quelles pubs vont marcher",
  "Most ad tests lose money. Narrativee finds the ads your competitors keep running, shows why they work, and builds your version around your brand.":
    "La plupart des tests de pubs perdent de l’argent. Narrativee trouve les pubs que vos concurrents gardent, montre pourquoi elles marchent et construit votre version autour de votre marque.",
  "Narrativee keeps watching your competitors’ Meta ads, spots the ones that stay live the longest, and makes your version of them, each with the evidence behind it.":
    "Narrativee surveille en continu les pubs Meta de vos concurrents, repère celles qui restent actives le plus longtemps, et crée votre version de chacune, avec les preuves qui la justifient.",
  "Your brand's ad workflow, run by AI agents":
    "Tout le workflow publicitaire de votre marque, géré par des agents IA",
  "Drop your website. Your agents learn your products, from bestsellers to new launches, plus your packshots, colors, fonts and tone, in a Brand Brain every ad follows.":
    "Entrez votre site. Vos agents apprennent vos produits, des best-sellers aux nouveautés, ainsi que vos packshots, couleurs, polices et ton, dans un Brand Brain que chaque publicité respecte.",
  "Know which ads already sell in your market":
    "Sachez quelles pubs vendent déjà dans votre marché",
  "Your agents study the brands you compete with in the Meta Ad Library: the ads that reach the most people and run the longest, so you start from what already works.":
    "Vos agents étudient vos concurrents dans la Meta Ad Library : les pubs qui touchent le plus de monde et tournent le plus longtemps, pour partir de ce qui marche déjà.",
  "Your agents turn that research into 3 to 5 angles for your products, each linked to the competitor ads it came from. Approve the ones you like in one tap.":
    "Vos agents transforment cette recherche en 3 à 5 angles pour vos produits, chacun relié aux pubs concurrentes dont il vient. Validez ceux qui vous plaisent en un clic.",
  "Ads in your brand, ready to launch":
    "Des pubs à votre image, prêtes à lancer",
  "Every approved angle becomes static ads in your colors, fonts and tone, in every Meta format, with the ad copy written.":
    "Chaque angle validé devient des publicités statiques à vos couleurs, avec vos polices et votre ton, dans tous les formats Meta, avec le texte rédigé.",
  "Built on the pet ads already winning":
    "Construites sur les pubs pour animaux qui gagnent déjà",
  "Each angle traces back to real pet ads in your category, so you know why an ad should work before you spend on it.":
    "Chaque angle remonte à de vraies pubs pour animaux de votre catégorie : vous savez pourquoi une publicité devrait marcher avant d’y mettre un euro.",
  "Competitor pet ad from the research":
    "Pub concurrente pour animaux issue de la recherche",
  "Social platforms": "Réseaux sociaux",
  "Narrativee reads a website into a Brand Brain, studies the competitor ads with the most reach, proposes angles you select, turns them into Meta ads and tracks their results.":
    "Narrativee lit un site pour construire un Brand Brain, étudie les publicités concurrentes qui touchent le plus de monde, propose des angles que vous sélectionnez, les transforme en publicités Meta et suit leurs résultats.",
  "Product steps": "Étapes du produit",
  Research: "Recherche",
  Angles: "Angles",
  Results: "Résultats",
  "Reading glowskin.co": "Lecture de glowskin.co",
  "Objective and product": "Objectif et produit",
  "Ranking competitor ads from the Meta Ad Library":
    "Classement des publicités concurrentes de la bibliothèque Meta",
  "You keep the angles worth running":
    "Vous gardez les angles qui valent le coup",
  "Ads and Meta copy, in your brand":
    "Publicités et textes Meta, à votre image",
  "Meta results per creative": "Résultats Meta par création",
  Colors: "Couleurs",
  Fonts: "Typographies",
  Tone: "Ton",
  Warm: "Chaleureux",
  Honest: "Sincère",
  "No filter": "Sans filtre",
  "Vitamin C serum": "Sérum vitamine C",
  "Gentle cleanser": "Nettoyant doux",
  "Starter kit": "Kit de départ",
  "What is this campaign for?": "À quoi sert cette campagne ?",
  "Product to advertise": "Produit à promouvoir",
  Sales: "Ventes",
  "Product launch": "Lancement de produit",
  Leads: "Prospects",
  Awareness: "Notoriété",
  "United States": "États-Unis",
  "−20% offer": "Offre −20 %",
  Reach: "Portée",
  Days: "Jours",
  Variants: "Variantes",
  "Ingredient science": "Science des ingrédients",
  "Show 28 days of real skin, no filter.":
    "Montrer 28 jours de vraie peau, sans filtre.",
  "The whole routine in under 2 minutes.":
    "Toute la routine en moins de 2 minutes.",
  "15% vitamin C, explained by a chemist.":
    "15 % de vitamine C, expliqués par un chimiste.",
  "Based on": "Inspiré de",
  Selected: "Sélectionné",
  Rejected: "Rejeté",
  "Your whole routine in under 2 minutes. 20% off this week.":
    "Toute votre routine en moins de 2 minutes. −20 % cette semaine.",
  "Best ROAS": "Meilleur ROAS",
  "Angle: {angle}": "Angle : {angle}",
  "Before / after": "Avant / après",
  "Routine in 3 steps": "Routine en 3 étapes",
  "28 days. Same mirror.": "28 jours. Même miroir.",
  "Cleanse. Serum. Glow.": "Nettoyer. Sérum. Éclat.",
  "Real skin, no filter. See what 4 weeks of Glowskin does.":
    "Vraie peau, sans filtre. Voyez ce que 4 semaines de Glowskin changent.",
  "Your website in. Ads ready to launch out.":
    "Votre site en entrée. Des publicités prêtes à lancer en sortie.",
  "Drop your website": "Déposez votre site",
  "Narrativee reads your site and builds your Brand Brain: products, colors, fonts and tone.":
    "Narrativee lit votre site et construit votre Brand Brain : produits, couleurs, typographies et ton.",
  "Say what the campaign is for": "Dites à quoi sert la campagne",
  "Pick an objective and a product. That is the whole brief.":
    "Choisissez un objectif et un produit. C’est tout le brief.",
  "Study what wins in your market": "On étudie ce qui marche sur votre marché",
  "Competitor ads from the Meta Ad Library, ranked by reach, run time and variants, become 3 to 5 proposed angles.":
    "Les publicités concurrentes de la bibliothèque Meta, classées par portée, durée et variantes, deviennent 3 à 5 angles proposés.",
  "Keep the angles worth running": "Gardez les angles qui valent le coup",
  "Select or reject each angle. Your choices shape the next run.":
    "Sélectionnez ou rejetez chaque angle. Vos choix guident la prochaine recherche.",
  "Get ads ready to launch": "Recevez des publicités prêtes à lancer",
  "Ads in your brand, in every Meta format, with their ad copy.":
    "Des publicités à votre image, dans chaque format Meta, avec leurs textes.",
  "An ad that keeps running for months is an ad a competitor keeps paying for. Narrativee starts from those ads, not from a blank page.":
    "Une publicité qui tourne depuis des mois est une publicité qu’un concurrent continue de payer. Narrativee part de ces publicités, pas d’une page blanche.",
  "The usual way": "La méthode habituelle",
  "With Narrativee": "Avec Narrativee",
  "A blank prompt": "Un prompt vide",
  "Competitor ads ranked by reach and run time":
    "Les publicités concurrentes classées par portée et durée",
  "An angle you guess": "Un angle deviné",
  "3 to 5 angles, each with its source": "3 à 5 angles, chacun avec sa source",
  "A brief to write": "Un brief à rédiger",
  "An objective and a product": "Un objectif et un produit",
  "Copy written after the visual": "Un texte écrit après le visuel",
  "Meta ad copy with every ad": "Le texte d’annonce Meta avec chaque publicité",
  "Connect your Meta ad account in read-only mode. Narrativee matches each ad to the creative it made.":
    "Connectez votre compte publicitaire Meta en lecture seule. Narrativee relie chaque publicité à la création dont elle vient.",
  "Launch.": "Lancez.",
  "Measure.": "Mesurez.",
  "Keep.": "Gardez.",
  "Run your ads on Meta as usual.":
    "Diffusez vos publicités sur Meta comme d’habitude.",
  "Spend, purchases and ROAS come back for every creative, every day.":
    "Dépenses, achats et ROAS remontent pour chaque création, chaque jour.",
  "Your next campaign starts from the angles that sold.":
    "Votre prochaine campagne part des angles qui ont vendu.",
  "Your next campaign, ready to launch.":
    "Votre prochaine campagne, prête à lancer.",
  "Bring your website. Leave with ads built on what your market already responds to.":
    "Apportez votre site. Repartez avec des publicités construites sur ce à quoi votre marché réagit déjà.",
  Purchases: "Achats",
  "Research progress": "Progression de la recherche",
  "Understand the product": "Comprendre le produit",
  "Find competitors": "Trouver les concurrents",
  "Analyze the market": "Analyser le marché",
  "Develop angles": "Développer les angles",
  "Your review": "Votre validation",
  done: "terminé",
  current: "en cours",
  blocked: "en pause",
  pending: "à venir",
  "What Atlas found": "Ce qu’Atlas a trouvé",
  "Atlas is still researching. The findings will appear here once the competitive review is ready.":
    "Atlas poursuit sa recherche. Les conclusions apparaîtront ici dès que l’analyse concurrentielle sera prête.",
  "No competitive review yet.": "Pas encore d’analyse concurrentielle.",
  "Brands checked": "Marques étudiées",
  "Competitor ads": "Publicités concurrentes",
  "Advertisers with ads": "Annonceurs actifs",
  "Sources read": "Sources lues",
  Competitors: "Concurrents",
  direct: "direct",
  adjacent: "proche",
  substitute: "substitut",
  ad: "publicité",
  ads: "publicités",
  "Also checked, no current Meta ads found":
    "Également étudiées, sans publicité Meta en cours",
  "Ranked by reach and run time": "Classées par portée et durée de diffusion",
  "Use as reference": "Utiliser comme référence",
  "Reference selected": "Référence choisie",
  "Creative references": "Références créatives",
  "Creatives will follow your references": "Les créas suivront vos références",
  "No reference picked: creatives follow the top-ranked competitor ad.":
    "Aucune référence choisie : les créas suivent la pub concurrente la mieux classée.",
  "Remove reference": "Retirer la référence",
  "A reference ad's image is no longer available. Pick another ad or re-run the research.":
    "L'image d'une pub de référence n'est plus disponible. Choisissez une autre pub ou relancez la recherche.",
  reach: "de portée",
  days: "jours",
  "est.": "est.",
  "What it means for your ads": "Ce que cela change pour vos publicités",
  selected: "sélectionnés",
  "Research activity": "Activité de recherche",
  "Searched the web": "Recherche web :",
  "Checked Meta ads of": "Publicités Meta de",
  "Looked for another research source": "Recherche d’une autre source",
  "Corrected a step that did not pass the evidence checks":
    "Correction d’une étape qui ne passait pas la vérification des preuves",
  "Developing angle proposals": "Développement des propositions d’angles",
  "Understanding the product and planning research":
    "Compréhension du produit et préparation de la recherche",
  "Creative angles are ready for your review":
    "Les angles créatifs sont prêts pour votre validation",
  "Show less": "Afficher moins",
  "Show full activity log": "Afficher toute l’activité",
  Evidence: "Preuves",
  low: "faible",
  partial: "partielle",
  strong: "solide",
  "Competitor diversity": "Diversité des concurrents",
  "Ad sample": "Échantillon de publicités",
  "Delivery evidence": "Preuves de diffusion",
  "Visual evidence": "Preuves visuelles",
  "Market scope": "Périmètre du marché",
  "Source depth": "Profondeur des sources",
  Sources: "Sources",
  "Show all sources": "Afficher toutes les sources",
  "Research and creatives": "Recherche et créations",
  "Your creatives": "Vos créations",
  "Research team": "Équipe de recherche",
  "Read more": "Lire la suite",
  "Checked so far": "Étudiées jusqu’ici",
  "Ads with a reason to work":
    "Des publicités qui ont une raison de fonctionner",
  "See which ads actually work":
    "Voyez quelles publicités fonctionnent vraiment",
  "Frequently asked": "Questions fréquentes",
  "What is Narrativee?": "Qu’est-ce que Narrativee ?",
  "Narrativee turns your website into Meta ads built on what already works in your market. A research team studies your competitors' ads and proposes angles; a creative team turns the ones you pick into ads and their copy.":
    "Narrativee transforme votre site en publicités Meta construites sur ce qui fonctionne déjà sur votre marché. Une équipe de recherche étudie les publicités de vos concurrents et propose des angles ; une équipe créative transforme ceux que vous choisissez en publicités, avec leurs textes.",
  "How is it different from an image generator?":
    "En quoi est-ce différent d’un générateur d’images ?",
  "A generator turns a prompt into an image. Narrativee first finds the competitor ads that reach the most people and run the longest in your market, proposes angles from them, and only builds ads on the angles you approve.":
    "Un générateur transforme un prompt en image. Narrativee trouve d’abord les publicités concurrentes qui touchent le plus de monde et tournent le plus longtemps sur votre marché, en tire des angles, et ne crée des publicités que sur les angles que vous validez.",
  "Does it track my ad results?": "Suit-il les résultats de mes publicités ?",
  "Yes. Connect your Meta ad account in read-only mode and Narrativee shows the results of each creative it made, so you know which angles to keep.":
    "Oui. Connectez votre compte publicitaire Meta en lecture seule et Narrativee affiche les résultats de chaque création qu’il a produite : vous savez quels angles garder.",
  "Can I try it today?": "Puis-je l’essayer dès aujourd’hui ?",
  "Create an account to try the beta: enter your website, create a campaign, pick the angles you like and get your first ads. Meta ads come first; other platforms will follow.":
    "Créez un compte pour essayer la bêta : entrez votre site, créez une campagne, choisissez les angles qui vous plaisent et recevez vos premières publicités. Meta en premier, les autres plateformes suivront.",
  "Designed to keep creating.": "Conçu pour continuer à créer.",
  "Good creative. Simple pricing.": "De belles créations. Des tarifs simples.",
  "A little spark for your brand. A plan for wherever it goes.":
    "Une étincelle pour votre marque. Une offre pour la faire grandir.",
  "We’re in beta. New accounts get 400 credits for a {days}-day free trial, cancel anytime.":
    "Nous sommes en bêta. Les nouveaux comptes reçoivent 400 crédits pour un essai gratuit de {days} jours, résiliable à tout moment.",
  "Have a question?": "Une question ?",
  Product: "Produit",
  "Explore Narrativee": "Découvrir Narrativee",
  "Your brand designer": "Votre designer de marque",
  "Let’s talk": "Parlons-en",
  "Contact us": "Nous contacter",
  "Main navigation": "Navigation principale",
  "Narrativee plans": "Offres Narrativee",
  "Pay monthly": "Paiement mensuel",
  "Pay yearly": "Paiement annuel",
  "Save 20%": "Économisez 20 %",
  starter: "Découverte",
  pro: "Pro",
  Custom: "Sur mesure",
  "For your brand’s next chapter.": "Pour la prochaine étape de votre marque.",
  "For brands finding their rhythm.":
    "Pour les marques qui trouvent leur rythme.",
  "For a whole world of brands.": "Pour un portefeuille de marques.",
  "Custom plan": "Offre sur mesure",
  "Custom pricing, made for your team": "Un tarif adapté à votre équipe",
  "billed yearly · per month": "facturés par an · par mois",
  "per month": "par mois",
  day: "jour",
  "per business": "par entreprise",
  "Get in touch": "Nous contacter",
  credits: "crédits",
  "every month": "par mois",
  "2,000 credits every month": "2 000 crédits par mois",
  "7,000 credits every month": "7 000 crédits par mois",
  "1 seat included": "1 siège inclus",
  "4 seats included": "4 sièges inclus",
  "Editable text and graphics": "Textes et éléments graphiques modifiables",
  "Export ready-to-share PNGs": "Export PNG prêt à partager",
  "A Brand Brain built from your website":
    "Un Brand Brain construit à partir de votre site",
  "AI creative team in the Studio": "Une équipe créative IA dans le Studio",
  "Competitor ad research from the Meta Ad Library":
    "Recherche des publicités concurrentes dans la bibliothèque Meta",
  "Learns from the top-performing ads in your market":
    "Apprend des publicités les plus performantes de votre marché",
  "Meta ad results tracked per creative":
    "Résultats Meta suivis pour chaque création",
  "3.5× the credits for recurring campaigns":
    "3,5× plus de crédits pour vos campagnes récurrentes",
  "Early access to new features":
    "Accès anticipé aux nouvelles fonctionnalités",
  "Everything in Starter, plus…": "Tout ce qui est inclus dans Découverte, et…",
  "Priority support": "Assistance prioritaire",
  "Access to new features": "Accès aux nouvelles fonctionnalités",
  "A plan built around your business": "Une offre adaptée à votre entreprise",
  "15 seats included": "15 sièges inclus",
  "Creative workflows for your team":
    "Des processus créatifs pour votre équipe",
  "Brand context for every brief": "Le contexte de marque pour chaque brief",
  "Help getting your team started": "Un accompagnement pour démarrer",
  "A direct line to our team": "Un contact direct avec notre équipe",
  "Let’s shape what you need together":
    "Construisons ensemble l’offre qu’il vous faut",
  "How Narrativee compares": "Narrativee face aux alternatives",
  Agency: "Agence",
  Freelancer: "Freelance",
  "Figures for the alternatives are estimates from public sources, not quotes.":
    "Les chiffres des alternatives sont des estimations issues de sources publiques, pas des devis.",
  "Monthly cost": "Coût mensuel",
  "$2,000 to $5,000+": "2 000 à 5 000 $ et plus",
  "$500 to $2,000": "500 à 2 000 $",
  "From ${price}": "À partir de {price} $",
  "Time to your first ads": "Délai pour vos premières pubs",
  "2 to 4 weeks": "2 à 4 semaines",
  "1 to 2 weeks": "1 à 2 semaines",
  "The same day": "Le jour même",
  "Competitor ad research": "Analyse des pubs concurrentes",
  "Depends on the retainer": "Selon le forfait",
  "Rarely included": "Rarement incluse",
  "Included, from the Meta Ad Library":
    "Incluse, depuis la bibliothèque publicitaire Meta",
  "Learns from your ad results": "Apprend de vos résultats",
  "Monthly reports": "Rapports mensuels",
  "Only if you share the numbers": "Seulement si vous partagez les chiffres",
  "Tracks results per creative": "Suit les résultats de chaque visuel",
  "New ads when you need them": "De nouvelles pubs quand il vous en faut",
  "Limited by the retainer": "Limité par le forfait",
  "Limited by their schedule": "Limité par son planning",
  "Any time, within your credits":
    "À tout moment, dans la limite de vos crédits",
  Commitment: "Engagement",
  "3 to 6 month contracts": "Contrats de 3 à 6 mois",
  "Per project": "Au projet",
  "Monthly, cancel anytime": "Mensuel, résiliable à tout moment",
  "$5,000 to $15,000+": "5 000 à 15 000 $ et plus",
  "$600 to $1,700": "600 à 1 700 $",
  "A few days after onboarding": "Quelques jours après l’onboarding",
  "1 to 4 days": "1 à 4 jours",
  "On request, with strategy services":
    "Sur demande, avec les services de stratégie",
  "No, you write the brief": "Non, vous rédigez le brief",
  "Within your plan’s hours": "Dans la limite des heures de votre forfait",
  "A few requests at a time": "Quelques demandes à la fois",
  "Annual contract": "Contrat annuel",
  Monthly: "Mensuel",
  "Start your 14 day trial": "Commencer l’essai gratuit de 14 jours",
  "Opening billing…": "Ouverture du paiement…",
  "Please retry.": "Veuillez réessayer.",
  "Sign in": "Se connecter",
  "Welcome to Narrativee!": "Bienvenue sur Narrativee !",
  "Welcome back to Narrativee": "Ravi de vous revoir sur Narrativee",
  "Continue with Google": "Continuer avec Google",
  Or: "Ou",
  Email: "E-mail",
  Password: "Mot de passe",
  Forgot: "Oublié ?",
  "Enter your password": "Saisissez votre mot de passe",
  "Sign up": "Créer un compte",
  "Get started for free. No credit card required.":
    "Commencez gratuitement. Aucune carte bancaire requise.",
  Name: "Nom",
  "Create a strong password": "Créez un mot de passe sécurisé",
  "Create Account": "Créer un compte",
  "Already have an account?": "Vous avez déjà un compte ?",
  "Failed to sign in": "Échec de la connexion",
  "Failed to sign up": "Échec de la création du compte",
  "Your business website": "Site web de votre entreprise",
  "Opening…": "Ouverture…",
  "Enter a valid website.": "Saisissez une adresse web valide.",
  "Open Brand Brain": "Ouvrir l’identité de marque",
  "Brand Brain": "Identité de marque",
  "Invite collaborators": "Inviter des collaborateurs",
  "Invites coming soon": "Invitations bientôt disponibles",
  Invite: "Inviter",
  "Share canvas link": "Partager le lien du canevas",
  "Link copied!": "Lien copié !",
  Share: "Partager",
  "Brand kit": "Kit de marque",
  Products: "Produits",
  References: "Références",
  Feedback: "Retours",
  "Everything your designer should remember, in one place.":
    "Tout ce que votre designer doit retenir, au même endroit.",
  "Brand Brain views": "Sections de l’identité de marque",
  "Loading brand memory…": "Chargement de l’identité de marque…",
  "References to explore with your designer.":
    "Des références à explorer avec votre designer.",
  "What worked well? What should change next time?":
    "Qu’est-ce qui a bien fonctionné ? Que faudrait-il changer la prochaine fois ?",
  "Save feedback": "Enregistrer les retours",
  "Brand research": "Recherche de marque",
  "Preparing the brand scan…": "Préparation de l’analyse de marque…",
  "Reading the website and collecting brand signals…":
    "Analyse du site et collecte des éléments de marque…",
  "Building an evidence-based brand diagnosis…":
    "Élaboration d’un diagnostic de marque fondé sur des éléments concrets…",
  "Finding relevant competitors…": "Recherche de concurrents pertinents…",
  "Reading the selected competitor websites…":
    "Analyse des sites des concurrents sélectionnés…",
  "Comparing positioning and visual patterns…":
    "Comparaison des positionnements et des codes visuels…",
  "Exploring the brand…": "Exploration de la marque…",
  "Scan the website to understand the brand before exploring directions.":
    "Analysez le site pour comprendre la marque avant d’explorer des pistes créatives.",
  "Brand website URL": "Adresse du site de la marque",
  "Starting…": "Démarrage…",
  "Retry scan": "Relancer l’analyse",
  Scan: "Analyser",
  "Review findings and questions": "Consulter les résultats et les questions",
  "Compare competitors (optional)": "Comparer des concurrents (facultatif)",
  "Competitor landscape ready": "Analyse concurrentielle prête",
  "Open project conversation": "Ouvrir la conversation du projet",
  "Project conversation": "Conversation du projet",
  "Back to projects": "Retour aux projets",
  "Image settings": "Paramètres de l’image",
  "New creative project": "Nouveau projet créatif",
  "Restore sidebar width": "Rétablir la largeur du panneau",
  "Expand sidebar": "Agrandir le panneau",
  "Collapse conversation": "Réduire la conversation",
  "Opening project…": "Ouverture du projet…",
  Retry: "Réessayer",
  "Start with your website": "Commencer avec votre site web",
  "Loading studio workspace…": "Chargement de l’espace Studio…",
  "Try again": "Réessayer",
  "Select a brand to view studio creatives":
    "Sélectionnez une marque pour voir les créations Studio",
  "Choose a brand from the sidebar or create a new one to access your creatives and generate new campaign imagery.":
    "Choisissez une marque dans la barre latérale pour accéder à vos créations et générer de nouveaux visuels de campagne.",
  "Created Creatives": "Créations réalisées",
  "Explore all creative variations generated so far on Studio for":
    "Explorez toutes les créations réalisées dans Studio pour",
  "Open Canvas": "Ouvrir le canevas",
  "New Creative": "Nouvelle création",
  "Opening Studio…": "Ouverture de Studio…",
  "Recent Chats & Work": "Conversations et projets récents",
  "New chat": "Nouvelle conversation",
  creative: "création",
  creatives: "créations",
  "Creatives Board": "Galerie de créations",
  "All creatives": "Toutes les créas",
  All: "Tout",
  Square: "Carré",
  Portrait: "Portrait",
  Landscape: "Paysage",
  "Search creatives…": "Rechercher des créations…",
  "Search creatives": "Rechercher des créations",
  "Clear search": "Effacer la recherche",
  Clear: "Effacer",
  "No creatives created yet": "Aucune création pour le moment",
  "Create your first campaign creative with Milo. Describe your scene, pick formats, and your rendered creatives will automatically appear here in this gallery.":
    "Créez votre premier visuel de campagne avec Milo. Décrivez la scène, choisissez les formats et vos créations apparaîtront ici.",
  "Create my first creative": "Créer ma première création",
  "No creatives match your filter": "Aucune création ne correspond au filtre",
  "Try adjusting your search terms or clearing format filters.":
    "Modifiez votre recherche ou effacez les filtres de format.",
  "Reset filters": "Réinitialiser les filtres",
  "Your brief is still here.": "Votre brief est toujours là.",
  "Attach a photo of this product before generating.":
    "Ajoutez une photo de ce produit avant de générer.",
  "Selected creative": "Création sélectionnée",
  "Retouching:": "Retouche :",
  "Create a new image instead of retouching":
    "Créer une nouvelle image au lieu de retoucher",
  "Apply changes": "Appliquer les modifications",
  Generate: "Générer",
  "Describe what to change. Everything else stays the same…":
    "Décrivez les changements souhaités. Le reste ne changera pas…",
  "Describe the image you want to create…":
    "Décrivez l’image que vous souhaitez créer…",
  "Creative brief": "Brief créatif",
  "Checking generation cost…": "Vérification du coût de génération…",
  "Your creative project": "Votre projet créatif",
  "Choose your product and describe the image you want. Your results and changes stay here.":
    "Choisissez votre produit et décrivez l’image souhaitée. Vos résultats et modifications resteront ici.",
  "Agent work details": "Détails du travail de l’agent",
  "Creation details": "Détails de la création",
  Thinking: "Réflexion",
  "Preparing your creative…": "Préparation de votre création…",
  "yourbrand.com": "votremarque.fr",
  "yourstore.com": "votreboutique.fr",
  "yourbusiness.com": "votreentreprise.fr",
  "Share campaign": "Partager la campagne",
  "Anyone with the link can view this campaign's creatives and research without logging in. They cannot edit anything.":
    "Toute personne disposant du lien peut voir les créas et la recherche de cette campagne sans se connecter. Elle ne peut rien modifier.",
  "Share link": "Lien de partage",
  "Copy link": "Copier le lien",
  "Turn off link": "Désactiver le lien",
  "Create link": "Créer le lien",
  "Link turned off": "Lien désactivé",
  "Could not create the link": "Impossible de créer le lien",
  "Could not turn off the link": "Impossible de désactiver le lien",
  "Loading campaign…": "Chargement de la campagne…",
  "This link is not available": "Ce lien n'est pas disponible",
  "Could not open the campaign": "Impossible d'ouvrir la campagne",
  "The owner may have turned off sharing for this campaign.":
    "Le propriétaire a peut-être désactivé le partage de cette campagne.",
  "Try again in a moment.": "Réessayez dans un instant.",
  "Shared campaign": "Campagne partagée",
  "Why it works": "Pourquoi ça marche",
  "Made with": "Réalisé avec",
  Close: "Fermer",
  Untitled: "Sans titre",
};

const STORAGE_KEY = "narrativee-language";

// Keep this module component-only so Fast Refresh preserves Studio drafts and focus.
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "fr" || saved === "en") setLanguageState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((next: AppLanguage) => {
    window.localStorage.setItem(STORAGE_KEY, next);
    setLanguageState(next);
  }, []);

  const t = useCallback(
    (text: string) => (language === "fr" ? (french[text] ?? text) : text),
    [language],
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}
