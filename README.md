# EmadAgri

Application mobile web EMAD AGRI, construite avec Next.js, React et TypeScript. Ce premier incrément est un prototype de démonstration : les API métier et l’authentification restent à raccorder.

## Démarrage du frontend

Prérequis : Node.js 22.17 ou supérieur, npm 10 ou supérieur.

```sh
npm ci
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000). Le frontend se trouve dans `apps/web`.

```sh
npm run typecheck
npm run lint
npm run format:check
npm run build
npm run start
```

Pour les tests de parcours, installer Chromium une fois puis lancer Playwright :

```sh
npx playwright install chromium
npm run test:e2e
```

Les tests utilisent le build de production sur le port 3100. Un navigateur Chrome déjà installé peut être utilisé avec la variable `PLAYWRIGHT_CHANNEL=chrome`.

## Premiers écrans

- Accueil producteur, activité et accès rapides.
- Marché, recherche, filtres produit/région et fiche de lot vérifié.
- Mes lots : stocks fictifs, brouillons locaux, reprise et suppression confirmée.
- Déclaration : quantité en kg ou tonnes, prix en FCFA, région, localité et précisions.
- Profils et préférences locaux producteur et acheteur, centres de notifications internes et écran hors connexion.
- Connexion (`/connexion`), inscription en deux étapes (`/inscription`) et récupération d’accès (`/mot-de-passe-oublie`), accessibles depuis le profil.
- Espace agent (`/agent`) : contrôles terrain, corrections et pertes de stock, avec récapitulatif, historique et données partagées avec le catalogue de démonstration.

Les écrans d’accès valident la saisie sans envoyer d’identifiants ni créer de compte. Le téléphone sénégalais et le mot de passe constituent une proposition d’interface à confirmer avec le Backend. Voir [le détail des écrans d’accès](docs/ecrans-acces.md).

Les brouillons sont stockés avec Dexie/IndexedDB dans le navigateur. Ils ne sont ni transmis ni publiés. Les commandes et le suivi des règlements sont des simulations locales ; aucun paiement réel n’est activé.

Le parcours acheteur part d’une fiche du catalogue : quantité, récupération des produits, récapitulatif puis réservation de démonstration. Les commandes se retrouvent dans `/commandes`. Leur annulation restitue uniquement la quantité concernée. Voir [les règles du parcours acheteur](docs/parcours-acheteur.md).

Le producteur retrouve ses commandes dans `/producteur/commandes` et peut les confirmer, démarrer leur préparation, les marquer prêtes ou refuser une demande avant acceptation. Le suivi acheteur reflète les mêmes états. Voir [les règles des commandes producteur](docs/commandes-producteur.md).

Les commandes prêtes disposent du retrait et de la livraison : proposition de transport et de frais, accord acheteur, remise ou départ avec sortie de stock unique, puis confirmation de réception. Voir [les règles du retrait et de la livraison](docs/retrait-livraison.md). Le règlement reste séparé.

Le suivi des paiements permet de déclarer un versement, vérifier un encaissement, conserver les refus motivés et suivre les acomptes et le solde. Les vues `/commandes/paiements` et `/producteur/commandes/paiements` regroupent les règlements de démonstration. Voir [les règles des paiements et règlements](docs/paiements-reglements.md). Aucun prestataire de paiement n’est intégré.

La base PWA comprend un manifeste, des icônes et un service worker actif en production. L’installation sur téléphone nécessite HTTPS ; `localhost` permet les essais sur ordinateur. Un écran doit avoir été chargé avant de pouvoir être relu hors connexion. Les disponibilités du prototype sont fictives.

Voir [les choix techniques et les points de raccordement](docs/frontend-mobile.md).

Voir [les règles et limites de la simulation agent](docs/espace-agent.md). Ses opérations sont enregistrées sur l’appareil uniquement et ne modifient aucun stock réel.

## Documentation du développement

Le [contrat d’intégration Backend V1](docs/contrat-integration-backend-v1.md) décrit les API attendues, les formats et l’ordre de raccordement. Il est aussi disponible en [document Word](docs/EMAD_AGRI_Contrat_Integration_Backend_V1.docx). Il s’agit d’une proposition à valider ; le front reste inchangé.

Voir [l’audit transversal du Frontend et les corrections d’ergonomie](docs/audit-frontend.md). La suite de tests comprend les parcours métier et les contrôles d’accessibilité, de clavier et de formats mobiles.

L’accueil producteur regroupe les ventes réceptionnées, les encaissements, les stocks et les soldes, avec filtres de période et accès aux commandes à traiter. Voir [les définitions du tableau de bord](docs/tableau-de-bord-producteur.md).

L’accueil acheteur `/acheteur` suit les commandes, réservations et paiements avec accès aux prochaines étapes. Voir [les règles du tableau de bord acheteur](docs/tableau-de-bord-acheteur.md).

Les centres `/notifications` et `/acheteur/notifications` suivent les événements des commandes et paiements, avec compteur non lu, filtres, lecture persistante et accès aux fiches. Voir [les règles des notifications](docs/notifications.md). Aucun message externe n’est envoyé.

Les profils `/profil` et `/acheteur/profil` permettent de modifier les informations locales et d’accéder aux paramètres de chaque espace. Voir [les règles des profils et paramètres](docs/profils-parametres.md). Les opérations existantes sont conservées ; les comptes authentifiés restent à raccorder.

Le planning technique répartit les tâches Frontend et Backend sur quatre semaines, avec les contrats API et les livrables hebdomadaires.

- [Consulter le planning et les listes de tâches](docs/planning-technique-front-backend-1-mois.md)
- [Télécharger le document Word](docs/EMAD_AGRI_Planning_Technique_Frontend_Backend_1_Mois.docx)
