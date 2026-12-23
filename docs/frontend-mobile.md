# Frontend mobile — premier incrément

Branche : `feat/frontend-mobile`.

## Références et direction graphique

La charte graphique EMAD AGRI est la référence : palette page 17, typographie page 21, imagerie page 23 et mockups applicatifs pages 36 à 41. L’interface reprend l’en-tête de marque, les cartes claires, les accents orange, les surfaces vert pétrole, les photographies agricoles et la navigation inférieure.

Les mockups représentent une vision large incluant production, transformation et IA. Le premier incrément applique leur langage visuel aux parcours lots et marché du pilote décrit dans le cahier développeur V1.1. Il ne constitue pas une reproduction de toutes les fonctions illustrées dans la charte.

- Vert pétrole : `#006B6C`.
- Orange solaire : `#FF6500`.
- Anthracite : `#252629`.
- Crème : `#F4EBE0`.
- DM Sans est servie localement ; aucune requête vers une police distante.
- Le logo est extrait de la charte, sans recomposition de son lettrage Fredoka.

L’orange utilise du texte anthracite pour préserver la lisibilité. La taille de texte, les contrastes, les états explicites et les cibles tactiles priment sur les détails illisibles des mockups.

## Organisation

```text
apps/web/
  public/brand/            Logo et icônes de marque
  public/images/           Visuels extraits de la charte
  public/sw.js             Cache du prototype PWA
  src/app/                 Routes et métadonnées Next.js
  src/components/          Navigation, catalogue, formulaires et composants UI
  src/components/ui/       Base de composants personnalisables, conventions shadcn/ui
  src/lib/demo/            Fixtures fictives explicitement séparées
  src/lib/api/client.ts    Client HTTP réservé au raccordement
  src/lib/drafts.ts        Stockage local Dexie, schéma versionné
  tests/                   Parcours Playwright mobile et ordinateur
docs/                      Planning et documentation de livraison
```

Le backend n’est pas initialisé dans cet incrément. `apps/api` et les contrats partagés seront ajoutés avec le périmètre Backend. Les versions exactes sont fixées dans les manifestes et `package-lock.json` ; utiliser `npm ci` pour une installation reproductible.

## Comportements livrés

L’[espace agent](espace-agent.md) ajoute une simulation persistante de vérification, correction et perte. Le catalogue et les vues producteur relisent le même état local pour éviter les écarts entre écrans. Les profils et événements restent fictifs ; les autorisations et mouvements réels attendent les API.

Les écrans de connexion, d’inscription et de récupération sont également disponibles ; voir [le document des écrans d’accès](ecrans-acces.md). Leurs formulaires sont exclus du cache de navigation PWA et ne stockent pas les identifiants.

| Parcours                | Comportement                                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Accueil                 | Profil producteur fictif, accès rapides, activité et aperçu des lots                                                                 |
| Marché                  | Seulement les fixtures vérifiées avec disponibilité positive ; recherche insensible aux accents et filtres combinés                  |
| Fiche                   | Stock vérifié, quantités réservées et disponibilité nette distincts                                                                  |
| Déclaration             | Contrôles de saisie, conversion explicite tonnes/kg, sauvegarde locale volontaire                                                    |
| Brouillons              | Conservation après rechargement, édition, erreur de stockage explicite, suppression confirmée                                        |
| Profil et notifications | Profil de démonstration ; notifications internes issues des événements, lecture séparée par espace ; aucune authentification simulée |
| PWA                     | Manifeste, icônes, service worker de production et écran de repli hors connexion                                                     |

Exemple : 2 000 kg vérifiés et 500 kg réservés donnent 1 500 kg disponibles. Un lot seulement déclaré n’est pas publié au marché. Le calcul dans l’interface est illustratif ; le serveur sera l’autorité métier et transactionnelle.

Un brouillon de deux tonnes est conservé avec l’unité saisie ; l’interface indique 2 000 kg. Le contrat serveur devra fixer les précisions décimales et les limites métier. Les maxima du formulaire sont des limites techniques du prototype, à valider avec ce contrat.

## Hors connexion et données locales

La saisie et l’enregistrement d’un formulaire déjà chargé fonctionnent sans réseau. Les brouillons restent sur l’appareil et dans le navigateur utilisés ; aucun envoi automatique, aucune file de synchronisation et aucun statut serveur ne sont simulés. En cas d’échec IndexedDB, un message empêche d’annoncer un enregistrement réussi.

Le service worker ne fonctionne pas en développement. Pour le vérifier, utiliser `npm run build` puis `npm run start`, sur localhost ou HTTPS. Il conserve les ressources statiques et les navigations complètes réussies vers une liste fermée d’écrans publics de démonstration. Les requêtes API, les requêtes RSC et les URL avec paramètres ne sont pas mises en cache. Un parcours jamais chargé peut donc nécessiter une connexion. Les pages de détail ne sont pas couvertes par le cache de navigation de ce premier incrément.

Les brouillons ne sont pas chiffrés ni isolés par compte : ne pas saisir de données réelles sur un appareil partagé. Avant d’ajouter l’authentification, remplacer le cache des pages de démonstration par une coque hors connexion indépendante des comptes, puis prévoir séparation des brouillons, nettoyage à la déconnexion et politique de conservation. La suppression des données du navigateur supprime les brouillons.

## Raccordement Backend

Le fichier `.env.example` fournit `NEXT_PUBLIC_API_URL` comme point de configuration. Les écrans n’appellent pas encore ce client. Ne pas y placer de secret et ne pas traiter ce paramètre comme une activation du mode connecté. Le client HTTP remonte les erreurs, sans remplacer une réponse en échec par des données fictives.

Ordre recommandé de raccordement, après validation du contrat OpenAPI :

1. Authentification et session réelle : `POST /v1/auth/...`, `GET /v1/me`, profils et permissions. Définir cookies/jetons et CSRF avant implémentation.
2. Référentiels serveur : `GET /v1/reference-data`, produits, régions, unités et conditionnements.
3. Lots : `POST /v1/lots`, `GET /v1/lots`, `GET /v1/lots/{id}`. Ne jamais publier un brouillon local sans réponse serveur confirmée.
4. Catalogue : `GET /v1/catalog/lots`, filtres et pagination. Définir le chemin de détail dans le contrat.
5. Photos et synchronisation : contrats d’upload, clés d’idempotence, gestion des doublons et conflits explicites.
6. Commande : création et réservation atomiques côté serveur, contrôles de disponibilité, expiration et annulation.

Les chemins ci-dessus sont proposés dans le planning, pas des API disponibles. Les types de fixtures ne sont pas un contrat OpenAPI et ne doivent pas devenir les modèles privés du serveur.

## Vérification et limites

Les parcours Playwright couvrent navigation responsive, filtrage combiné, exclusion d’un lot non vérifié, disponibilité nette, brouillon de deux tonnes, reprise après rechargement, modification sans réseau, suppression, quantité négative et erreur de stockage. Un test vérifie le manifeste, l’activation du service worker et l’absence de requêtes API dans son cache.

La validation sur navigateur desktop avec viewport mobile ne remplace pas une recette sur téléphone Android d’entrée de gamme, réseau mobile lent et appareils partagés. L’installation Android/iOS, la mise à jour entre deux versions et l’accessibilité avec lecteur d’écran restent à tester sur appareils réels.

Recette de ce premier incrément : build de production, contrôle TypeScript et ESLint réussis ; 16 parcours Playwright réussis avec Chrome installé, aux formats 390 × 844 et 1 440 × 1 000, avec contrôles complémentaires de débordement à 320 px. Le formulaire déjà visité a également été rechargé et enregistré sans réseau. Les captures de contrôle sont locales et exclues du suivi Git.

Le [parcours acheteur](parcours-acheteur.md) permet de préparer une commande directe par lot, de réserver dans la simulation, de consulter la commande et de l’annuler. Les quantités réservées sont partagées avec le catalogue et les vues agent et producteur.

Les [commandes reçues côté producteur](commandes-producteur.md) ajoutent la confirmation, la préparation et le statut Prête, avec refus avant acceptation et historique partagé. Le [retrait et la livraison](retrait-livraison.md) prolongent ce suivi : accord sur les frais de transport, sortie de stock unique à la remise ou au départ, puis réception acheteur distincte du règlement.

Le [suivi des paiements et règlements](paiements-reglements.md) ajoute la déclaration de versements, leur constat ou refus motivé, les acomptes et le solde, avec des vues dédiées dans les deux espaces. Les règlements restent des données de démonstration indépendantes du stock et de la réception.

Le [tableau de bord producteur](tableau-de-bord-producteur.md), sur `/`, synthétise les ventes réceptionnées et encaissements par période, les soldes actuels, les tâches et les stocks vérifiés. Ses chiffres proviennent des parcours partagés ; les réservations ne sont pas présentées comme des ventes.

Le [tableau de bord acheteur](tableau-de-bord-acheteur.md), sur `/acheteur`, regroupe commandes en cours, quantités encore réservées, paiements et prochaines étapes. La navigation acheteur comporte quatre entrées et le tableau de bord reste distinct du marché.

Les [centres de notifications](notifications.md) ajoutent le suivi des événements de commandes et paiements, les compteurs et les statuts de lecture. La base passe à la version logique 3, avec conservation des données métier ; les pages et cloches utilisent un fournisseur de données commun dans chaque onglet.

Les [profils et paramètres](profils-parametres.md) ajoutent les informations de contact et préférences locales séparées pour les deux espaces. La base passe à la version logique 4 pour stocker ces profils, sans modifier les données métier ou les lectures de notifications. La gestion des identifiants et sessions réels reste à raccorder au Backend.

Restent à développer : authentification serveur et vérification de possession du téléphone, profils persistants, photos de lots, API réelles pour les contrôles agent, les commandes et les règlements, synchronisation, commissions, rapprochement financier habilité, organisation réelle des livraisons, notifications serveur, audio Wolof validé et administration. Les fonctions IA restent hors de ce premier incrément.

## Provenance des ressources

`public/brand/logo.png` et les icônes sont issus du logo fourni dans la charte, page 13. Les images de `public/images` sont des recadrages d’illustrations de la page 23. Les photos sont décoratives ou illustratives et ne représentent pas les producteurs et lots fictifs affichés. L’oignon est une illustration vectorielle interne au composant. Les fichiers sources PDF ne sont pas ajoutés au dépôt.

La police est distribuée via `@fontsource-variable/dm-sans` avec sa licence incluse dans la dépendance. Conserver les licences des dépendances et vérifier les droits de diffusion des ressources fournies avant publication commerciale.
