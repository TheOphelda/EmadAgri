# EMAD AGRI — Plan technique Frontend et Backend

Planning sur quatre semaines et livrables du pilote

Version documentaire 1.0. Périodes relatives J1 à J20, à dater lors du lancement.

Objectif : réaliser un pilote mobile permettant de déclarer un lot, le vérifier, le publier, le commander et suivre son règlement. Les maquettes sont disponibles ; le travail porte sur leur intégration et sur les fonctions associées.

Le plan répartit les responsabilités entre les périmètres Frontend et Backend. Les résultats hebdomadaires doivent fonctionner de bout en bout. Une fonctionnalité isolée de son API ou de son interface ne constitue pas une livraison terminée.

## 1 Cadre de réalisation

Le mois correspond à 20 jours ouvrés. La disponibilité des deux périmètres, les réponses métier, les accès techniques et les ressources graphiques conditionnent le calendrier. Conserver environ un quart de la capacité pour intégration, recette et corrections ; les tâches journalières sont des objectifs de séquencement à ajuster après estimation.

Le cahier développeur V1.1 comprend un périmètre plus large et un planning indicatif de 16 semaines. Le présent plan accéléré vise un pilote contrôlé. Tout report d’une exigence P0 nécessite une dérogation explicite de la Direction, enregistrée avant clôture du périmètre. Référence : Cahier des charges Développeur EMAD AGRI V1.1, sections 3, 17, 19 et 21.

| Semaine | Objectif | Livraison attendue |
| --- | --- | --- |
| S1 | Fondations et premier lot | Créer un producteur, déclarer deux tonnes d’oignons et retrouver le lot enregistré. Rejouer la saisie locale après redémarrage. |
| S2 | Vérification stock et catalogue | Déclarer un lot hors connexion, synchroniser, vérifier le lot, le retrouver dans le catalogue et créer une demande B2B. |
| S3 | Commandes règlements et commissions | Réserver 500 kg sur 2 000 kg, constater un acompte et afficher le solde. Tester une réservation concurrente puis une annulation. |
| S4 | Recette corrections et préparation du pilote | Exécuter un parcours complet du producteur au règlement, y compris coupure réseau, refus d’accès et annulation. |

## 2 Stack et responsabilités

| Périmètre | Responsabilité principale |
| --- | --- |
| Frontend | Next.js, React et TypeScript pour la base web validée ; charte, parcours mobiles, client API et stockage local. |
| Backend | NestJS, PostgreSQL et Prisma ; permissions, données, règles métier, transactions et exploitation serveur. |
| Commun | Contrats OpenAPI, conventions, intégration, scénarios de recette, suivi des anomalies et décision de livraison. |
| Direction et métier | Règles commerciales, périmètre, moyens, utilisateurs pilotes, contenus audio et validation du service. |

Architecture de référence : un dépôt EMAD contenant apps/web, apps/api, packages/shared et docs. Les données et contrats communs ne doivent pas exposer les modèles privés du serveur au frontend.

Base technique : Tailwind CSS et composants shadcn/ui personnalisés selon la charte ; Dexie/IndexedDB et service worker pour la PWA ; OpenAPI/Swagger ; Jest et Playwright pour la cible web ; Docker et Docker Compose pour les environnements reproductibles. Les versions exactes sont figées à l’initialisation.

Décision mobile : Next.js correspond à la cible PWA installable actuellement retenue comme base de stack. Une application Android/iOS native demande une adaptation du frontend, du stockage local et des tests. Confirmer le mode de livraison avant J1 ; conserver les contrats de l’API dans les deux cas.

## 3 Décisions et entrées nécessaires avant J1

| ID | Décision ou entrée | Validation attendue |
| --- | --- | --- |
| D01 | Cible PWA installable ou application native | Direction et responsable technique |
| D02 | Accès dépôt, hébergement, test et base ; responsables des secrets | Responsable technique |
| D03 | Méthode de connexion et récupération ; cookies web ou jetons mobile | Frontend et Backend |
| D04 | Règle de publication d’un lot déclaré non vérifié | Responsable métier |
| D05 | Durée, confirmation, expiration et annulation de réservation | Responsable métier |
| D06 | Commission pilote, base, arrondis et traitement des annulations | Direction et métier ; 3 % reste une proposition |
| D07 | Qui constate et qui rapproche les règlements | Responsable métier |
| D08 | Maquettes, logos, polices, images et audio linguistiquement validé | Responsable produit |
| D09 | Zone, produits, agents, producteurs et acheteurs pilotes | Direction et commercial |
| D10 | Périmètre administratif, livraisons partielles, retours et litiges | Métier ; couvrir ou reporter explicitement |

Les tâches indépendantes peuvent avancer pendant un arbitrage, mais une règle commerciale ouverte ne doit pas devenir une hypothèse cachée dans le code. Les livraisons partielles, retours et litiges doivent être décrits dans la matrice de périmètre, même si le pilote en limite l’usage.

## 4 Planning détaillé et livrables hebdomadaires

### Semaine 1 Fondations et premier lot

Relier une première interface mobile à une API persistante, puis démontrer le stockage local.

| Jour | Frontend | Backend | Preuve commune |
| --- | --- | --- | --- |
| J1 | Projet, charte et composants de base | API, base, migrations et contrats initiaux | Installation commune et environnement de test |
| J2 | Connexion, déconnexion et navigation | Authentification et permissions initiales | Connexion producteur et agent |
| J3 | Profil et référentiels dans les formulaires | Profils, produits, unités et zones | Profil enregistré depuis le frontend |
| J4 | Déclaration et consultation de lot | API lots, contrôles et photos | Lot créé et relu de bout en bout |
| J5 | Prototype de file locale et états | Prototype de synchronisation idempotente | Saisie conservée après redémarrage |

Livrables de fin de semaine

- Frontend connecté : accès, profil, déclaration et consultation de lot.
- Backend documenté : migrations, référentiels, lots, comptes de test et permissions initiales.
- Prototype hors connexion avec preuve de conservation locale et réémission contrôlée.
Démonstration : Créer un producteur, déclarer deux tonnes d’oignons et retrouver le lot enregistré. Rejouer la saisie locale après redémarrage.

Condition de passage : Ne pas passer aux réservations tant que le modèle des quantités, les propriétaires et les contrats API ne sont pas cohérents.

### Semaine 2 Vérification stock et catalogue

Rendre les disponibilités vérifiables, visibles et consultables, puis stabiliser la synchronisation.

| Jour | Frontend | Backend | Preuve commune |
| --- | --- | --- | --- |
| J6 | Espace agent et producteur accompagné | Assistance et périmètres agent | Auteur et propriétaire distincts |
| J7 | Vérification, correction et pertes | Vérifications, mouvements et conflits | Stock vérifié ou corrigé avec historique |
| J8 | Catalogue et fiche produit | Données du catalogue et publication | Lot autorisé visible par un acheteur |
| J9 | Recherche, filtres et pagination | Recherche, pagination et exclusions | Lot bloqué ou épuisé exclu des commandes |
| J10 | Demande B2B, notifications et aide audio | Demandes B2B et notifications internes | Besoin professionnel transmis au commercial |

Livrables de fin de semaine

- Espace agent avec vérification, correction et pertes tracées.
- Catalogue mobile, recherche et filtres essentiels.
- Demande B2B simple et traitement commercial manuel.
- Notifications internes et synchronisation testée sur les opérations autorisées.
Démonstration : Déclarer un lot hors connexion, synchroniser, vérifier le lot, le retrouver dans le catalogue et créer une demande B2B.

Condition de passage : Toute opération en conflit reste explicite. Un lot déclaré ne reçoit jamais automatiquement le statut vérifié.

### Semaine 3 Commandes règlements et commissions

Livrer un parcours commercial complet avec réservation transactionnelle et suivi des montants.

| Jour | Frontend | Backend | Preuve commune |
| --- | --- | --- | --- |
| J11 | Commande et réservation dans le parcours acheteur | Création atomique et protection contre la concurrence | Disponible réduit une seule fois |
| J12 | Suivi et annulation | Transitions, annulation et expiration | Libération exacte du reliquat réservé |
| J13 | Règlements et historique | Paiements partiels et rapprochement manuel | Reste dû correct |
| J14 | Brut, commission, frais et net | Commission configurable et historique figé | Anciennes transactions inchangées |
| J15 | Retrait, livraison, indicateurs et administration minimale | Transport, agrégats et paramètres prioritaires | Parcours complet démontrable |

Livrables de fin de semaine

- Commande directe, réservation, suivi, annulation et gestion de l’expiration.
- Paiements constatés, historique et solde.
- Commission paramétrable et conditions historiques conservées.
- Retrait ou transport renseigné manuellement, indicateurs et administration essentiels.
Démonstration : Réserver 500 kg sur 2 000 kg, constater un acompte et afficher le solde. Tester une réservation concurrente puis une annulation.

Condition de passage : Aucun stock négatif dans les tests concurrents. Un paiement ne provoque aucun mouvement supplémentaire de produit.

### Semaine 4 Recette corrections et préparation du pilote

Réserver la dernière semaine à la fiabilité, à l’exploitation et à la décision de mise en service.

| Jour | Frontend | Backend | Preuve commune |
| --- | --- | --- | --- |
| J16 | Tests complets sur téléphone et classement des anomalies | Tests métier, permissions et transitions | Liste commune de défauts avec criticité |
| J17 | Coupures, reprise, appareils partagés et mise à jour | Concurrence, doublons, sessions et compatibilité | Preuves sur stock, accès et synchronisation |
| J18 | Guide et vérification du déploiement | Sauvegarde, restauration, migrations et exploitation | Version restaurable et documentée |
| J19 | Recette accompagnée et retours utilisateurs | Supervision et corrections prioritaires | Essais du parcours sur le terrain |
| J20 | Démonstration et bilan fonctionnel | Rapport technique et limites restantes | Décision documentée d’ouverture ou de correction |

Livrables de fin de semaine

- Version candidate au pilote identifiée et démontrée sur téléphone.
- Tests, corrections et preuves de restauration.
- Guides utilisateur, API, installation et exploitation.
- Code et migrations remis, anomalies restantes et reports explicités.
Démonstration : Exécuter un parcours complet du producteur au règlement, y compris coupure réseau, refus d’accès et annulation.

Condition de passage : Un défaut bloquant sur stock, permissions ou synchronisation interdit l’ouverture. La Direction et le responsable métier prononcent la décision.

## 5 Liste de tâches Frontend

Chaque ticket reçoit une estimation, un statut, les dépendances API et une preuve de validation. Statuts conseillés : À faire, En cours, En revue, À corriger et Terminé. L’ordre des tickets suit le séquencement du planning, sans imposer une exécution strictement successive.

### Frontend semaine 1

- [ ] **FRONT-01 — Initialisation.** Créer le projet TypeScript, les commandes de démarrage, le lint et le formatage. Validation : Installation reproductible et compilation réussie.
- [ ] **FRONT-02 — Charte graphique.** Définir couleurs, typographies, logos, espacements et styles réutilisables depuis les maquettes validées. Validation : Deux écrans de référence validés sur téléphone.
- [ ] **FRONT-03 — Composants communs.** Préparer boutons, champs, sélections, confirmations, chargements, erreurs et listes vides. Validation : États courants disponibles sans duplication de composants.
- [ ] **FRONT-04 — Navigation et rôles.** Organiser les espaces producteur, acheteur, agent et administration. Validation : Menus adaptés au rôle et parcours de refus compréhensible.
- [ ] **FRONT-05 — Client API.** Centraliser URL, authentification, requêtes, réponses et erreurs. Validation : Requêtes exécutées avec les contrats OpenAPI retenus.
- [ ] **FRONT-06 — Authentification.** Intégrer inscription selon les règles retenues, connexion, déconnexion, récupération et expiration de session. Validation : Session expirée traitée sans perte silencieuse des brouillons.
- [ ] **FRONT-07 — Profil producteur.** Développer consultation et modification des informations autorisées. Validation : Profil enregistré et relu depuis le backend.
- [ ] **FRONT-08 — Déclaration de lot.** Intégrer produit, quantité, unité, zone, prix, photos et récapitulatif. Validation : Lot créé avec les données confirmées par le serveur.
- [ ] **FRONT-09 — Liste et détail des lots.** Afficher les lots du producteur, quantités et statuts de vérification. Validation : Aucune confusion entre vérification et disponibilité.
- [ ] **FRONT-10 — Prototype hors connexion.** Conserver une déclaration et son identifiant dans le stockage local retenu. Validation : Brouillon retrouvé après fermeture et redémarrage sur appareil intact.
### Frontend semaine 2

- [ ] **FRONT-11 — Espace agent.** Sélectionner le producteur accompagné et consulter les lots autorisés. Validation : Le propriétaire du lot reste clairement affiché.
- [ ] **FRONT-12 — Vérification du lot.** Intégrer contrôle, commentaire, preuve éventuelle et confirmation. Validation : Résultat de vérification visible après réponse serveur.
- [ ] **FRONT-13 — Corrections et pertes.** Saisir quantité et motif, puis consulter l’historique. Validation : Refus et résultat des corrections affichés correctement.
- [ ] **FRONT-14 — Catalogue acheteur.** Intégrer cartes produit, photos, zone, disponibilité et vérification. Validation : Affichage relié au catalogue autorisé du backend.
- [ ] **FRONT-15 — Recherche et filtres.** Ajouter produit, zone, disponibilité et pagination. Validation : Recherche, absence de résultat et erreurs réseau testées.
- [ ] **FRONT-16 — Fiche produit.** Présenter les informations nécessaires à la commande et la fraîcheur des données. Validation : Aucun lot indisponible présenté comme immédiatement réservable.
- [ ] **FRONT-17 — Demande B2B.** Intégrer produit, volume, qualité, destination et date souhaitée. Validation : Demande créée et consultable par les rôles autorisés.
- [ ] **FRONT-18 — Notifications internes.** Afficher la liste, la lecture et l’accès à l’objet concerné. Validation : Notification reliée à une action ou un objet accessible.
- [ ] **FRONT-19 — Synchronisation.** Afficher attente, confirmation, erreur et conflit, avec reprise explicite. Validation : Réémission conservant le même identifiant et aucun écrasement silencieux.
- [ ] **FRONT-20 — Aide audio.** Intégrer les enregistrements linguistiques validés sur les parcours critiques. Validation : Lecture, arrêt et alternative textuelle testés.
### Frontend semaine 3

- [ ] **FRONT-21 — Commande et réservation.** Saisir la quantité et confirmer la commande via une requête unique. Validation : Création et réservation cohérentes avec POST /v1/orders.
- [ ] **FRONT-22 — Erreurs métier de commande.** Traiter stock insuffisant, lot bloqué, expiration et accès refusé. Validation : Message utile et possibilité de reprise sans double commande.
- [ ] **FRONT-23 — Suivi de commande.** Afficher états, détail et actions autorisées selon le rôle. Validation : Parcours acheteur et producteur testés sur la même commande.
- [ ] **FRONT-24 — Annulation.** Intégrer confirmation et résultat serveur. Validation : Double appui ou reprise réseau sans double annulation.
- [ ] **FRONT-25 — Règlements.** Intégrer montant, mode, référence et historique pour les rôles habilités. Validation : Paiement partiel et solde affichés depuis le backend.
- [ ] **FRONT-26 — Montants commerciaux.** Afficher brut, commission, frais, net et reste dû fournis par le serveur. Validation : Présentation conforme aux montants officiels et aux arrondis.
- [ ] **FRONT-27 — Retrait et livraison.** Afficher ou renseigner mode, coordonnées utiles, frais et statut. Validation : Frais de transport distincts du prix produit.
- [ ] **FRONT-28 — Tableaux de bord.** Intégrer les indicateurs essentiels par rôle avec date de mise à jour. Validation : Données filtrées et états vides disponibles.
- [ ] **FRONT-29 — Administration prioritaire.** Intégrer les comptes, référentiels et paramètres retenus au périmètre. Validation : Actions sensibles confirmées et erreurs serveur traitées.
### Frontend semaine 4

- [ ] **FRONT-30 — Tests des parcours.** Automatiser les parcours critiques, avec Playwright pour la cible web. Validation : Résultats reproductibles dans l’environnement de test.
- [ ] **FRONT-31 — Petits écrans.** Vérifier clavier, défilement, zones tactiles et lisibilité. Validation : Recette sur les téléphones de référence.
- [ ] **FRONT-32 — Coupures réseau.** Tester saisie, téléversement et synchronisation interrompus. Validation : Aucune disparition silencieuse dans les essais contrôlés.
- [ ] **FRONT-33 — Sessions et appareils partagés.** Tester expiration, déconnexion et changement d’utilisateur. Validation : Aucune exposition des données du compte précédent.
- [ ] **FRONT-34 — Mise à jour applicative.** Tester une mise à jour avec opérations locales encore en attente. Validation : File conservée et ancien format traité ou erreur récupérable.
- [ ] **FRONT-35 — Chargements et images.** Optimiser poids des images, pagination et ressources chargées. Validation : Parcours mesurés sur connexion mobile représentative.
- [ ] **FRONT-36 — Corrections et non régression.** Résoudre les anomalies bloquantes et rejouer les scénarios concernés. Validation : Absence de défaut bloquant connu sur les parcours du pilote.
- [ ] **FRONT-37 — Guide et démonstration.** Préparer un guide court et un scénario utilisant des données de test identifiées. Validation : Installation et opérations essentielles expliquées.
- [ ] **FRONT-38 — Recette de la version déployée.** Vérifier les parcours sur la version candidate au pilote. Validation : Version identifiée et procès-verbal de recette renseigné.
## 6 Liste de tâches Backend

Chaque opération sensible contrôle les permissions côté serveur. Les tests des transactions et de concurrence utilisent PostgreSQL ; des réponses simulées seules ne prouvent pas la protection contre la survente.

### Backend semaine 1

- [ ] **BACK-01 — Initialisation NestJS.** Structurer modules, configuration, validation et erreurs centralisées. Validation : API compilable et contrôles de requêtes actifs.
- [ ] **BACK-02 — PostgreSQL et Prisma.** Configurer connexion, migrations et données de test. Validation : Base vide recréée depuis les migrations versionnées.
- [ ] **BACK-03 — Modèle de données.** Définir utilisateurs, rôles, profils, produits, unités, zones, lots et mouvements. Validation : Contraintes de propriété, unités et identifiants documentées.
- [ ] **BACK-04 — Authentification.** Mettre en place connexion, récupération, expiration et révocation avec des mécanismes éprouvés. Validation : Scénarios autorisés et refusés testés sans secrets exposés.
- [ ] **BACK-05 — Permissions serveur.** Contrôler rôle, propriétaire et périmètre sur chaque opération sensible. Validation : Accès au lot d’un autre producteur refusé.
- [ ] **BACK-06 — Profils.** Développer profils producteur et acheteur et leurs champs modifiables. Validation : Un compte ne peut pas s’attribuer un rôle privilégié.
- [ ] **BACK-07 — Référentiels.** Développer produits, unités, conversions validées, qualités et zones. Validation : Conversion non autorisée refusée explicitement.
- [ ] **BACK-08 — Lots.** Créer et consulter les lots avec propriété et historique initial. Validation : Exemple de deux tonnes enregistré à 2 000 kg si conversion autorisée.
- [ ] **BACK-09 — Photos et pièces.** Contrôler taille, type, accès et association à un objet autorisé. Validation : Téléversement invalide et consultation non autorisée refusés.
- [ ] **BACK-10 — Prototype idempotent.** Traiter une opération locale identifiée de façon unique. Validation : Même opération reçue deux fois, un seul effet métier.
### Backend semaine 2

- [ ] **BACK-11 — Assistance agent.** Définir les producteurs accessibles et l’action pour compte d’un producteur. Validation : Agent auteur et producteur propriétaire conservés séparément.
- [ ] **BACK-12 — Vérification.** Enregistrer résultat, méthode, preuve, commentaire et auteur. Validation : Statut vérifié obtenu uniquement par action habilitée.
- [ ] **BACK-13 — Mouvements de stock.** Développer pertes et corrections motivées avec historique. Validation : Valeurs et motifs traçables, aucun solde validé négatif.
- [ ] **BACK-14 — Publication.** Appliquer règles de disponibilité, blocage, expiration et vérification. Validation : Aucun lot bloqué ou épuisé commandable.
- [ ] **BACK-15 — Catalogue.** Développer recherche, filtres, pagination et champs publiables. Validation : Aucune donnée privée divulguée par la fiche publique.
- [ ] **BACK-16 — Demandes B2B.** Créer, lister et traiter les besoins professionnels. Validation : Traitement commercial et rapprochement manuel traçables sans réservation implicite.
- [ ] **BACK-17 — Notifications internes.** Enregistrer événements et état de lecture par destinataire. Validation : Un compte ne consulte que ses notifications autorisées.
- [ ] **BACK-18 — Synchronisation.** Développer accusés individuels, curseur, doublons, dépendances et conflits. Validation : Réémission et reprise sans doublon dans les essais contrôlés.
### Backend semaine 3

- [ ] **BACK-19 — Commande transactionnelle.** Créer commande et réservation de stock dans la même transaction. Validation : Échec partiel annulant l’ensemble des écritures concernées.
- [ ] **BACK-20 — Concurrence.** Protéger les quantités contre les réservations simultanées. Validation : Test concurrent exécuté contre PostgreSQL sans survente.
- [ ] **BACK-21 — Transitions.** Définir transitions autorisées et permissions par état de commande. Validation : Confirmation sans deuxième débit de réservation.
- [ ] **BACK-22 — Annulation et expiration.** Libérer uniquement le reliquat encore réservé et traiter l’expiration. Validation : Double annulation ou tâche répétée sans restitution supplémentaire.
- [ ] **BACK-23 — Paiements constatés.** Gérer règlements, affectations, rapprochement et reste dû. Validation : Paiements partiels et double envoi traités correctement.
- [ ] **BACK-24 — Commissions.** Appliquer le taux configurable et figer taux, base et montant selon la règle validée. Validation : Modification du taux global sans effet sur l’historique.
- [ ] **BACK-25 — Retrait et transport.** Gérer mode, origine, destination, coût, statut et preuve prévue. Validation : Transport séparé du prix produit et transitions cohérentes.
- [ ] **BACK-26 — Indicateurs.** Calculer les agrégats essentiels avec filtres de permissions. Validation : Volumes, commandes et montants rapprochés avec les écritures.
- [ ] **BACK-27 — Administration.** Gérer paramètres et comptes selon habilitation avec journal d’audit. Validation : Actions sensibles autorisées, journalisées et testées.
### Backend semaine 4

- [ ] **BACK-28 — Recette du cahier.** Exécuter les scénarios obligatoires et conserver les preuves. Validation : Matrice T01 à T15 renseignée et anomalies référencées.
- [ ] **BACK-29 — Accès interdits.** Tester objets tiers, fichiers, exports éventuels et administration. Validation : Refus serveur pour chaque scénario non autorisé.
- [ ] **BACK-30 — Résilience transactionnelle.** Tester concurrence, réémission, délai réseau et répétition d’annulation. Validation : Pas de doublon ni de stock négatif dans les essais.
- [ ] **BACK-31 — Calculs et unités.** Tester quantités, conversions, arrondis, règlements et commissions historiques. Validation : Résultats attendus documentés et automatisés.
- [ ] **BACK-32 — Durcissement.** Vérifier sessions, fichiers, validations, données exposées et configuration. Validation : Aucun défaut critique connu avant ouverture.
- [ ] **BACK-33 — Sauvegarde et restauration.** Automatiser les sauvegardes et restaurer en environnement isolé. Validation : Restauration réussie, durée et périmètre consignés.
- [ ] **BACK-34 — Migrations et compatibilité.** Tester migrations et opérations mobiles de versions précédentes. Validation : Ancien format accepté ou rejeté de façon récupérable.
- [ ] **BACK-35 — Exploitation.** Configurer journaux, supervision et contrôle de santé sans données sensibles. Validation : Erreur et sauvegarde échouée détectables par le support.
- [ ] **BACK-36 — Documentation et recette terrain.** Finaliser OpenAPI, installation, déploiement et résolution d’incidents. Validation : Transfert des livrables et version candidate identifiée.
## 7 Contrats API à préparer

Les routes suivantes sont une proposition de contrat à figer conjointement. Pour chaque route, préciser schéma de requête et de réponse, permissions, pagination, erreurs, exemple et effets métier. Une route sensible ne devient disponible au frontend qu’avec ces informations et un environnement de test.

Convention commune : préfixe /v1 ; identifiants stables ; horodatages explicites ; quantités décimales maîtrisées ; montants XOF en FCFA avec arrondis définis ; erreurs contenant code, message et identifiant de requête. Le client ne fait jamais autorité sur les rôles, stocks ou commissions.

Les commandes sont créées et réservées par POST /v1/orders dans une transaction unique. Aucune deuxième API de réservation indépendante n’est requise pour le parcours initial. Confirmation, livraison, annulation et règlement ont des effets distincts ; le contrat documente chaque transition.

### API semaine 1

| Méthode et route | Fonction et contrôle attendu |
| --- | --- |
| POST /v1/auth/register | Inscription selon la stratégie validée |
| POST /v1/auth/login | Connexion |
| POST /v1/auth/logout | Déconnexion et révocation |
| POST /v1/auth/forgot-password | Demande de récupération sans divulgation d’existence de compte |
| POST /v1/auth/reset-password | Réinitialisation sécurisée |
| GET /v1/me | Identité et permissions |
| GET, PATCH /v1/me/profile | Profil autorisé |
| GET /v1/reference-data | Référentiels utiles et version |
| POST /v1/lots | Déclaration de lot |
| GET /v1/lots | Liste des lots autorisés |
| GET /v1/lots/:id | Détail autorisé |
| POST /v1/uploads | Photos et pièces contrôlées |

### API semaine 2

| Méthode et route | Fonction et contrôle attendu |
| --- | --- |
| GET /v1/agent/producers | Producteurs accessibles à l’agent |
| POST /v1/lots/:id/verifications | Vérification habilitée |
| POST /v1/lots/:id/adjustments | Correction motivée |
| POST /v1/lots/:id/losses | Perte motivée |
| GET /v1/lots/:id/movements | Historique autorisé |
| GET /v1/catalog/lots | Recherche et catalogue publiable |
| GET /v1/catalog/lots/:id | Fiche acheteur autorisée |
| POST /v1/b2b-requests | Création d’un besoin professionnel |
| GET /v1/b2b-requests | Liste filtrée par permissions |
| PATCH /v1/b2b-requests/:id | Traitement commercial autorisé |
| GET /v1/notifications | Notifications du destinataire |
| PATCH /v1/notifications/:id/read | Accusé de lecture |
| POST /v1/sync/operations | Opérations locales et accusés individuels |
| GET /v1/sync/changes | Changements paginés par curseur |

### API semaine 3

| Méthode et route | Fonction et contrôle attendu |
| --- | --- |
| POST /v1/orders | Commande et réservation dans une transaction unique |
| GET /v1/orders | Liste selon rôle et propriété |
| GET /v1/orders/:id | Détail autorisé |
| POST /v1/orders/:id/confirm | Confirmation sans deuxième réservation |
| POST /v1/orders/:id/cancel | Annulation et libération du reliquat |
| POST /v1/orders/:id/transitions | Changement d’état autorisé |
| POST /v1/orders/:id/payments | Règlement constaté et affecté |
| GET /v1/orders/:id/payments | Historique des règlements |
| PATCH /v1/orders/:id/transport | Mode, coût, statut et informations de transport |
| GET /v1/dashboard | Indicateurs filtrés |
| GET, PATCH /v1/admin/settings | Paramètres sensibles autorisés |
| GET /v1/admin/users | Comptes accessibles à l’administration |
| PATCH /v1/admin/users/:id | Action administrative autorisée |

### API semaine 4

| Méthode et route | Fonction et contrôle attendu |
| --- | --- |
| GET /health | Contrôle de santé sans données sensibles |
| GET /v1/admin/audit-logs | Journal d’audit à accès restreint |

Les actions supplémentaires nécessaires aux retours, remboursements ou litiges sont ajoutées au contrat après arbitrage D10. La proposition ci-dessus ne constitue pas une couverture implicite de ces flux.

## 8 Règles communes de synchronisation et de sécurité

- Conserver operation_id et device_id, version de schéma, date métier et dépendances. L’acteur et ses droits sont vérifiés par le serveur.
- Une même opération avec le même contenu retrouve son résultat ; le même identifiant avec un contenu différent est refusé.
- Afficher localement la différence entre enregistrement sur appareil et validation serveur. Les conflits ne sont jamais masqués.
- Garder les nouvelles commandes et réservations acheteur en ligne pendant le pilote. Le hors connexion producteur et agent est limité aux opérations validées.
- Stocker seulement les données locales utiles ; vérifier déconnexion, appareils partagés et expiration des droits. Une révocation nécessite une reconnexion pour atteindre un appareil déconnecté.
- Protéger les secrets côté serveur et les documents selon leur visibilité. Les changements d’accès ne sont pas seulement des boutons cachés.
- Une mise à jour conserve les opérations locales en attente et traite les schémas précédents, ou produit une erreur récupérable.
La perte physique d’un appareil ou l’effacement de son stockage avant synchronisation peut perdre des saisies locales. Prévoir synchronisation régulière, justificatifs et procédure de reprise ; les sauvegardes serveur ne couvrent pas ces opérations non envoyées.

## 9 Recette et conditions de livraison

| Cas | Scénario | Résultat attendu |
| --- | --- | --- |
| T01 | Créer un producteur et déclarer 2 tonnes d’oignons | Conversion autorisée et propriété correcte |
| T02 | Vérifier le lot par un agent | Auteur, méthode et date conservés |
| T03 | Réserver une partie du lot | Disponible réduit une seule fois |
| T04 | Réservations simultanées sur la dernière quantité | Aucune survente ni quantité négative |
| T05 | Annuler puis répéter l’annulation | Restitution exacte et unique du reliquat |
| T06 | Créer hors connexion puis redémarrer et synchroniser | Opération conservée et traitée |
| T07 | Réémettre la même opération | Aucun doublon métier |
| T08 | Corriger un stock | Motif et historique complets |
| T09 | Changer le taux global après transaction | Ancienne commission inchangée |
| T10 | Modifier le lot d’un autre producteur | Refus serveur |
| T11 | Commander un lot bloqué ou épuisé | Refus explicite |
| T12 | Rapprocher une demande B2B de plusieurs lots | Traitement manuel traçable |
| T13 | Paiement partiel puis complet | Solde et historique exacts |
| T14 | Restaurer une sauvegarde isolée | Données et pièces nécessaires récupérables |
| T15 | Exécuter les parcours sur petit téléphone Android | Lisibilité et interactions correctes |

Compléter les tests par une mise à jour avec file locale non vide, une session expirée, un changement d’utilisateur et un téléversement refusé. Consigner environnement, version, résultat, preuve et anomalie éventuelle.

Définition de terminé

- Frontend : maquette respectée, API intégrée et états chargement, vide, erreur, accès refusé et hors connexion traités selon le parcours.
- Backend : contrat documenté, permissions et validations actives, effets transactionnels testés et migrations reproductibles.
- Commun : revue de code effectuée, tests passés, démonstration réalisée et documentation mise à jour.
Une ouverture exige tous les scénarios critiques réussis, aucun défaut bloquant connu, restauration testée, accès remis de façon sécurisée et validation Direction/métier. Les objectifs 90 % de saisies sous 24 h, 80 % d’autonomie et écart agrégé cible de 2 % par produit se mesurent pendant le pilote ; ils ne sont pas démontrés par une recette technique de fin de mois.

## 10 Organisation Git et gestion des mises à jour

- Conserver une branche principale livrable et des branches de travail courtes par ticket. Associer chaque demande de fusion aux tickets traités et aux validations réalisées.
- Faire relire avant fusion. Le frontend et le backend publient leurs contrats compatibles avant de changer les échanges.
- Intégrer régulièrement dans un environnement de test commun. Une démonstration hebdomadaire utilise une version identifiée.
- Traiter les anomalies bloquantes avant les évolutions. Chiffrer tout ajout et arbitrer son effet sur périmètre ou délai.
- Versionner code, migrations et documentation ; conserver une note de version. Le numéro du cahier des charges est distinct de celui du logiciel.
- Préparer sauvegarde, migration, contrôles de santé et procédure de reprise avant production. Un retour de code ne restaure pas automatiquement une ancienne structure de données.
Suivi quotidien : objectif de la journée, dépendances et blocages. Revue hebdomadaire : livrables démontrés, tests, anomalies, décisions nécessaires et réévaluation de la capacité. La semaine 4 reste réservée principalement à la recette et aux corrections.

## 11 Préparation métier et périmètre des reports

| Période | Préparation attendue hors développement |
| --- | --- |
| Semaine 1 | Identifier zone, produits, agents et contacts pilotes ; valider les règles et les ressources graphiques. |
| Semaine 2 | Confirmer participants, informations terrain, unités et enregistrements audio validés. |
| Semaine 3 | Fixer conditions commerciales, modalités de support et séance de formation. |
| Semaine 4 | Participer à la recette et à la formation ; décider de l’ouverture du pilote. |

Simplifications proposées : commande directe, rapprochement B2B manuel, règlements constatés et rapprochés manuellement, transport renseigné sans optimisation, notifications internes et tableaux de bord essentiels. Les exigences P0 sont couvertes dans une matrice de périmètre ou font l’objet d’une dérogation signée.

Évolutions à planifier séparément : assistant IA, voix libre, intégration automatique des paiements, notifications externes et fonctions avancées B2B ou logistiques. Une demande de report précise le ticket, le besoin non couvert, la solution temporaire, le risque, la validation et la version cible.

