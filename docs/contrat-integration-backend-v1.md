# EMAD AGRI — Contrat d’intégration Backend V1

Document de travail à partager entre les périmètres Frontend et Backend. Version 1.0, proposition à valider avant implémentation.

## 1. Objet et état du projet

L’objectif est de raccorder les parcours mobiles existants à une API persistante, en conservant leur cohérence entre acheteur, producteur et agent. La première preuve attendue est une réservation créée sur un téléphone, retrouvée depuis le compte producteur sur un autre appareil, avec un stock cohérent.

Le front de référence est la branche `feat/frontend-mobile`, version de code `5b75265`. Il comprend les écrans d’accès, le catalogue, les commandes, la préparation, le retrait et la livraison, le suivi manuel des règlements, les tableaux de bord, les notifications, les profils et paramètres. La recette automatisée de référence compte 232 tests réussis ; elle valide une simulation locale, pas un backend réel.

Les données métier, identités et opérations sont encore simulées dans le navigateur. Aucune URL backend ni documentation d’API n’a été communiquée. Aucun paiement réel ni compte authentifié n’est activé. Le présent document ne modifie ni le front, ni ses simulations, ni sa configuration.

Toutes les routes ci-dessous sont des routes attendues et proposées, non des API existantes. Les noms peuvent être ajustés ensemble avant raccordement. Une API n’est considérée livrée qu’après exécution des tests d’intégration avec la base serveur.

### Références de travail dans le dépôt

- `apps/web/src/lib/buyer/types.ts` : commande, livraison, activités et règlements locaux.
- `apps/web/src/lib/agent/stock.ts` : vérification, correction et perte de stock.
- `apps/web/src/lib/auth/validation.ts` : saisie du téléphone et des comptes publics.
- `apps/web/src/lib/account/types.ts` : profil et préférences.
- `docs/commandes-producteur.md`, `docs/retrait-livraison.md` et `docs/paiements-reglements.md` : règles et limites actuelles des parcours.
- `docs/audit-frontend.md` : dernière revue du front ; `docs/planning-technique-front-backend-1-mois.md` : cadrage général, plus large que les seuls écrans développés.

## 2. Responsabilités et décisions préalables

| Périmètre           | Responsabilité attendue                                                                                                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend             | Identités, permissions, données persistantes, validation, transactions, montants officiels, versions, historique, agrégats et exploitation.                                                    |
| Frontend            | Appels API, adaptation des formats, formulaires, actions autorisées, chargements, erreurs et présentation mobile. Aucun stock ou règlement réel ne doit être confirmé par une écriture locale. |
| Commun              | Contrat OpenAPI, environnement de test, scénarios, suivi des anomalies et preuves de fonctionnement entre appareils.                                                                           |
| Métier et Direction | Validation des règles commerciales, permissions de rapprochement, commissions, réservations et critères d’ouverture du pilote.                                                                 |

À figer avant le raccordement : URL HTTPS de test ; stratégie de session ; inscription et vérification du téléphone ; rôles et périmètres agent ; publication d’un lot ; durée des réservations ; habilitation de validation des règlements ; politique de commission et d’arrondis.

L’administration, les demandes B2B dédiées, les livraisons partielles, retours, remboursements, litiges, aide audio et paiements intégrés doivent être arbitrés séparément. Les écrans actuels ne couvrent pas ces fonctions de bout en bout. Le présent contrat ne remplace pas le cahier des charges global.

## 3. Conventions techniques proposées

### Transport, réponses et pagination

Préfixe : `/v1`. JSON en UTF-8. Les requêtes et réponses utilisent `application/json`. Une réponse de succès porte une enveloppe `data` ; une liste porte aussi `page`. Le code 204 n’a pas de corps. Les contrats seront décrits dans une spécification [OpenAPI](https://spec.openapis.org/oas/v3.1.1.html) avec schémas, exemples, permissions et erreurs par opération.

```json
{ "data": { "id": "lot_01", "version": 3 } }
```

```json
{
  "data": [],
  "page": { "nextCursor": null, "hasMore": false, "limit": 20 },
  "meta": { "requestId": "req_01" }
}
```

Toutes les listes acceptent `cursor` et `limit` ; limite par défaut proposée de 20, maximum de 100. Le curseur est opaque, lié aux filtres et au tri ; aucun doublon ou saut ne doit apparaître avec des dates identiques. Ne pas déduire un total global depuis une seule page. Les tableaux de bord sont calculés côté serveur.

Les identifiants sont des chaînes opaques, stables et non réutilisées ; leur format exact sera fixé dans OpenAPI. Les références commerciales, par exemple `CMD-000125`, sont distinctes des identifiants. Un nom, un numéro de téléphone ou une référence affichée ne sert jamais à déterminer la propriété d’un objet.

### Quantités, montants et dates

| Donnée            | Format API proposé                                      | Affichage et contrôle                                                                       |
| ----------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Masse             | Entier en grammes, champ suffixé `Grams`                | 2 tonnes = 2 000 000 g ; 500 kg = 500 000 g. Le front convertit pour afficher kg ou tonnes. |
| Montant           | Entier en FCFA, champ suffixé `Xof`                     | Devise `XOF`, sans décimales monétaires ; jamais une chaîne contenant « FCFA ».             |
| Prix unitaire     | `pricePerKgXof`, entier positif                         | Prix en FCFA par kilogramme ; le total officiel est calculé par le serveur.                 |
| Horodatage        | Chaîne RFC 3339 UTC, par exemple `2026-11-04T14:30:00Z` | Affichage et périodes métier dans `Africa/Dakar`.                                           |
| Date de versement | `YYYY-MM-DD`                                            | Date civile au Sénégal, non future.                                                         |
| Téléphone         | Chaîne E.164, par exemple `+221771234567`               | Saisie nationale à 9 chiffres ou préfixée ; le serveur normalise et valide.                 |
| Valeur absente    | `null` pour un champ nullable documenté                 | Ne pas confondre absence, valeur zéro et chaîne vide.                                       |
| Version           | Entier positif, obligatoire                             | Toute modification métier vérifie la version attendue et incrémente la version courante.    |

Les nombres exposés restent dans l’intervalle entier exact de JavaScript ; les bornes métier sont fixées par champ dans OpenAPI. Le serveur utilise une arithmétique exacte pour les calculs. Proposition d’arrondi du produit : moitié supérieure au FCFA, une seule fois sur le total. Exemple : 500 kg à 350 FCFA/kg donnent 175 000 FCFA. La règle doit être validée avant les premiers règlements.

### Erreurs et reprise

```json
{
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "La quantité disponible a changé.",
    "fields": { "quantityGrams": "La quantité demandée dépasse le disponible." },
    "requestId": "req_02",
    "details": { "availableGrams": 400000, "currentVersion": 4 }
  }
}
```

| HTTP      | Codes métier proposés                                                                  | Réaction attendue du front                                                               |
| --------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 400 / 422 | `VALIDATION_ERROR`                                                                     | Conserver la saisie et associer les erreurs aux champs concernés.                        |
| 401       | `AUTH_REQUIRED`, `SESSION_EXPIRED`, `INVALID_CREDENTIALS`                              | Demander la connexion ; ne pas confirmer l’action.                                       |
| 403       | `FORBIDDEN`, `CSRF_INVALID`                                                            | Refuser l’opération ; ne pas contourner le rôle ou rejouer automatiquement une écriture. |
| 404       | `NOT_FOUND`                                                                            | Afficher un contenu indisponible, sans révéler les données d’un autre compte.            |
| 409       | `VERSION_CONFLICT`, `INSUFFICIENT_STOCK`, `INVALID_TRANSITION`, `IDEMPOTENCY_CONFLICT` | Relire l’objet, expliquer le conflit et faire confirmer à nouveau si nécessaire.         |
| 429       | `RATE_LIMITED`                                                                         | Respecter `Retry-After` et préserver la saisie.                                          |
| 500 / 503 | `INTERNAL_ERROR`, `SERVICE_UNAVAILABLE`                                                | Afficher un état d’échec réessayable, jamais des données fictives de remplacement.       |

Le message public n’expose ni requête SQL, ni pile d’erreur, ni secret. Si le délai réseau expire après une écriture, son résultat est inconnu : réessayer avec la même clé d’idempotence avant de créer une nouvelle opération.

### Session et permissions

Pour la cible web/PWA actuelle, proposition : session dans un cookie `HttpOnly`, `Secure` en HTTPS et `SameSite` adapté à l’hébergement. Préférer une exposition front et API sur une même origine via le routage de déploiement. Les attributs de cookie et l’envoi des identifiants doivent être cohérents avec cette topologie. [Référence Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie)

Si une session par cookie est retenue, prévoir un jeton CSRF validé sur les écritures et un contrôle d’origine côté serveur. Proposition : `GET /auth/csrf`, puis en-tête `X-CSRF-Token`. Définir expiration, renouvellement, révocation et comportement multi-appareils. Une API sur une origine distincte demande une configuration CORS explicite et les credentials côté client ; aucune origine joker avec les credentials.

Le rôle et l’auteur proviennent de la session. Les corps de commande ne permettent pas de choisir librement `buyerId`, `authorId`, `role`, un nouveau statut de paiement ou un solde. Chaque lecture et mutation vérifie l’accès à l’objet, y compris une requête appelée directement sans l’interface.

## 4. Catalogue des API attendues

Les chemins de cette section sont relatifs à `/v1`. « Public » signifie sans session, avec les protections et limitations serveur nécessaires.

### 4.1 Accès et compte

| Méthode et route                    | Accès et usage             | Corps ou réponse attendue                                                                                                                             |
| ----------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /auth/csrf`                    | Public, si cookies retenus | 200 : `data.csrfToken`, associé au contexte de session.                                                                                               |
| `POST /auth/register`               | Public                     | `accountType`, `displayName`, `organization` si professionnel, `phone`, `password`. 201 : identifiant, statut de compte et prochaine étape explicite. |
| `POST /auth/login`                  | Public                     | `phone`, `password`. 200 : session créée, cookie et utilisateur courant ; 401 en cas d’identifiants invalides.                                        |
| `POST /auth/logout`                 | Connecté                   | Révoquer la session côté serveur. 204, cookie expiré.                                                                                                 |
| `GET /me`                           | Connecté                   | Identité, rôle, type de compte, état de vérification et permissions du compte courant.                                                                |
| `GET /me/profile`                   | Connecté                   | Profil et préférences, avec version.                                                                                                                  |
| `PATCH /me/profile`                 | Propriétaire               | Champs modifiables, préférences et `expectedVersion`. 200 : profil complet actualisé.                                                                 |
| `POST /auth/password-reset/request` | Public                     | `phone`. 202 : accusé neutre, sans révéler l’existence d’un compte.                                                                                   |
| `POST /auth/password-reset/confirm` | Public avec preuve valide  | `phone`, `code` ou preuve de récupération, `newPassword`. 204 ; preuve à usage unique et sessions révoquées selon la politique retenue.               |

Les comptes publics sont `producer`, `buyer_individual` et `buyer_business` ; le rôle technique acheteur est `buyer`, avec un type particulier ou professionnel. Le rôle `agent` n’est pas attribuable par l’inscription publique. La politique actuelle du formulaire propose 12 à 128 caractères pour un nouveau mot de passe ; elle doit être alignée avec le serveur. Le champ de confirmation n’est pas envoyé.

La validation du téléphone et l’ouverture du compte restent à choisir : activation immédiate, vérification ou revue. Si un code téléphonique est retenu, compléter le contrat et l’interface de vérification. Le front actuel ne comprend pas encore l’écran de confirmation de récupération ; cette étape sera à développer lors du raccordement. Une requête acceptée ne prouve pas la réception d’un SMS.

La modification d’un téléphone de contact ne doit pas changer silencieusement l’identifiant de connexion. Ce dernier demande un parcours distinct, avec vérification. Ne jamais reprendre un identifiant local de démonstration comme identité serveur.

### 4.2 Lots, publication et stock agent

| Méthode et route                        | Accès et usage                                                                        | Corps ou réponse attendue                                                                                                                          |
| --------------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /reference-data`                   | Public ou connecté selon contenu                                                      | Produits et codes, régions, unités et modes autorisés.                                                                                             |
| `GET /lots`                             | Public pour `scope=market` ; producteur pour `scope=mine` ; agent pour `scope=sector` | Liste paginée ; filtres `productCode`, `regionCode`, `q`, `status`, `cursor`, `limit`. Le serveur restreint le périmètre.                          |
| `GET /lots/{lotId}`                     | Public si publié ; propriétaire ou agent habilité sinon                               | Lot, disponibilité, version et actions autorisées.                                                                                                 |
| `POST /lots`                            | Producteur ; accompagnement agent à arbitrer                                          | `productCode`, `variety`, `declaredGrams`, `pricePerKgXof`, `minimumGrams`, zone, lieu et note. 201 : lot déclaré. Clé d’idempotence requise.      |
| `POST /agent/lots/{lotId}/verification` | Agent affecté au lot                                                                  | `expectedVersion`, `verifiedGrams`, `method`, `reason`, `proofReference`. 200 : lot et mouvement enregistrés.                                      |
| `POST /agent/lots/{lotId}/movements`    | Agent affecté au lot                                                                  | `expectedVersion`, `kind=correction\|loss`, `quantityGrams`, `method` si contrôle, `reason`, `proofReference`. 200 : lot et mouvement enregistrés. |
| `GET /agent/stock-events`               | Agent, périmètre autorisé                                                             | Journal paginé ; filtre `lotId` facultatif.                                                                                                        |

Pour une correction, `quantityGrams` est le nouveau stock physique absolu ; pour une perte, c’est une quantité positive à déduire. Méthodes actuelles : `weighing` ou `inventory`. Motif de 5 à 500 caractères ; référence de preuve de 160 caractères maximum. L’interface actuelle saisit une référence, sans téléversement de justificatif.

Un lot déclaré n’est pas automatiquement vérifié. La publication est une décision serveur explicite, après contrôle et selon la règle métier validée. Le marché exclut les lots non publiés, bloqués ou sans disponibilité ; une commande reste refusée si le minimum n’est plus atteint. Une correction ou perte ne peut pas rendre le stock physique inférieur aux réservations sans traitement métier dédié.

### 4.3 Réservation et traitement des commandes

| Méthode et route                     | Accès et usage         | Corps ou réponse attendue                                                                                                                                                                             |
| ------------------------------------ | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /orders`                       | Acheteur               | `lotId`, `quantityGrams`, `expectedLotVersion`, `expectedPricePerKgXof`, `mode`, adresse si livraison et note. 201 : commande complète ; relire ensuite le lot pour actualiser le disponible affiché. |
| `GET /orders`                        | Acheteur ou producteur | Liste des seules commandes autorisées ; `status`, `q`, pagination et tri serveur.                                                                                                                     |
| `GET /orders/{orderId}`              | Parties autorisées     | Commande, historique, organisation du transport, règlements, synthèse financière et actions permises.                                                                                                 |
| `POST /orders/{orderId}/transitions` | Selon action           | `action=cancel\|confirm\|decline\|prepare\|ready`, `expectedVersion`, `note`. 200 : commande actualisée.                                                                                              |

La création et la réservation sont une seule transaction. Il n’y a pas d’étape indépendante « réserver puis créer la commande ». Le serveur recalcule le montant et vérifie prix, minimum, publication, disponibilité et version. Il fige le prix et les informations commerciales utiles à l’historique.

### 4.4 Retrait et livraison

`POST /orders/{orderId}/fulfillment` reçoit une action et la version attendue. Chaque succès retourne la commande actualisée. Une clé d’idempotence est requise.

| Action           | Acteur     | Champs complémentaires et condition                                                                                                                  |
| ---------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `propose`        | Producteur | `organizer=producer\|partner`, `carrierName` si partenaire, `costXof` explicite, `plannedAt` nullable, `note`. Commande prête et livraison demandée. |
| `approve`        | Acheteur   | `deliveryPlanId` courant, accord sur organisation et coût.                                                                                           |
| `request_change` | Acheteur   | `deliveryPlanId`, motif d’au moins 5 caractères ; bloquer le départ.                                                                                 |
| `handover`       | Producteur | `pickupPoint`, référence facultative, `acknowledged=true`. Commande prête en retrait.                                                                |
| `dispatch`       | Producteur | `deliveryPlanId` accepté, référence facultative, `acknowledged=true`. Commande prête en livraison.                                                   |
| `receive`        | Acheteur   | `acknowledged=true`, après remise ou départ ; confirmer la réception complète.                                                                       |

Une livraison offerte a `costXof=0`, jamais `null`. Une nouvelle proposition invalide tout accord antérieur. Une proposition liée à un versement de transport en attente ou confirmé ne se modifie pas automatiquement : une régularisation habilitée est nécessaire. Les livraisons partielles et le traitement des anomalies de réception restent hors du parcours actuel et doivent être cadrés avant usage réel.

### 4.5 Règlements manuels

| Méthode et route                                       | Accès et usage                                        | Corps ou réponse attendue                                                                                                                 |
| ------------------------------------------------------ | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /orders/{orderId}/payments`                       | Parties autorisées                                    | Historique paginé et synthèse financière officielle.                                                                                      |
| `POST /orders/{orderId}/payments`                      | Acheteur pour déclarer ; rôle habilité pour constater | `action=declare\|record`, `expectedVersion`, `amountXof`, `allocation`, `method`, référence, date civile, note et confirmation explicite. |
| `POST /orders/{orderId}/payments/{paymentId}/decision` | Rôle habilité                                         | `action=confirm\|reject`, `expectedVersion`, motif si refus. Retourner la commande et les soldes actualisés.                              |

Le prototype propose au producteur de constater et vérifier un encaissement. Cette permission doit être validée par le métier ; elle ne découle pas automatiquement du nom du rôle. Affectations : `products` ou `transport`. Modes : `cash`, `wave`, `orange_money`, `transfer`, `other`. Les libellés Wave et Orange Money décrivent ici un mode de versement déclaré, pas une intégration de leurs API.

Un montant est positif et entier. Une référence de transaction de 3 à 120 caractères est demandée hors espèces. Le serveur contrôle date, doublons, plafond et habilitation. Aucun paiement confirmé ne s’efface depuis ce parcours ; les corrections et remboursements nécessitent des écritures et permissions dédiées.

### 4.6 Notifications et tableaux de bord

| Méthode et route                   | Usage et réponse                                                                                                                |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `GET /notifications`               | Notifications du compte courant ; filtres catégorie, non lues et pagination. Inclure le compteur non lu global.                 |
| `PATCH /notifications/read-status` | `{ids, read}` ; mise à jour limitée au destinataire courant, puis compteur actualisé.                                           |
| `GET /dashboards/producer`         | Paramètre period : all, 7d ou 30d. Ventes réceptionnées, volumes, encaissements, stocks actuels, soldes et commandes à traiter. |
| `GET /dashboards/buyer`            | Commandes en cours, quantités encore réservées, paiements, solde connu et prochaines actions.                                   |

Les notifications sont produites par le serveur après validation de l’événement métier et ne doivent pas être perdues si leur envoi est différé. Les données de lecture ne modifient ni commande ni règlement. Une notification peut référencer `orderId` et `category` ; le front construit sa route interne, sans suivre une URL arbitraire fournie par un tiers.

Les agrégats précisent `generatedAt`, `timezone`, `currency` et les bornes appliquées. Les ventes sont datées à la réception ; les encaissements au constat. Les stocks et soldes actuels ne sont pas filtrés comme des ventes historiques. Les données non datées ne sont pas antidatées. Ne pas calculer les totaux financiers à partir des seules lignes chargées dans une liste paginée.

### Enveloppes de mutation à figer dans OpenAPI

Les créations et changements de commande, de logistique ou de règlement renvoient `data: Commande`, avec la version, les actions permises et `financialSummary` actualisées. Les mouvements et vérifications agent renvoient `data: {lot, event}`. La modification de profil renvoie `data: Profil`. Le changement de lecture renvoie `data: {updatedCount, unreadCount}`. Une liste de règlements conserve `data: Règlement[]` et `page`, avec sa synthèse globale dans `meta.financialSummary`.

Ces enveloppes permettent au front de remplacer l’objet par la réponse officielle, puis de relire les listes affectées. La mise à jour d’un stock peut intervenir entre deux lectures : seule la transaction de mutation garantit sa cohérence. Une erreur sur un identifiant non autorisé dans un lot de lectures de notifications annule toute la mutation, sans valider partiellement les autres identifiants.

## 5. Formats des objets échangés

Les exemples suivants sont documentaires et ne sont pas injectés dans l’application. Ils emploient des identifiants simplifiés. OpenAPI doit figer les champs obligatoires, les longueurs, les nullabilités et les bornes exactes.

### Utilisateur et profil

```json
{
  "id": "user_01",
  "role": "producer",
  "accountType": "producer",
  "displayName": "Producteur de test",
  "phoneVerified": true,
  "permissions": ["lots:create", "orders:confirm"]
}
```

Le profil porte `userId`, `version`, `displayName`, `contactPhone`, `email`, `organization`, `regionCode`, `town`, `address`, `notificationView=all|unread`, `reduceMotion` et `updatedAt`. Les coordonnées facultatives sont nullables. La devise XOF et la langue française sont des configurations actuelles, pas des préférences de conversion ou de traduction.

Le corps `PATCH /me/profile` reprend uniquement ces champs modifiables et `expectedVersion` ; il exclut `userId`, le rôle et les attributs de vérification. Le serveur renvoie la version réellement enregistrée, que le front conserve sans supposer un incrément local.

### Lot

```json
{
  "id": "lot_01",
  "version": 3,
  "producerId": "user_01",
  "producerName": "Producteur de test",
  "productCode": "onion",
  "productLabel": "Oignons",
  "variety": "Violet de Galmi",
  "regionCode": "TH",
  "regionLabel": "Thiès",
  "town": "Mboro",
  "declaredGrams": 2000000,
  "verifiedGrams": 2000000,
  "reservedGrams": 500000,
  "availableGrams": 1500000,
  "minimumGrams": 50000,
  "pricePerKgXof": 350,
  "currency": "XOF",
  "status": "verified",
  "isPublished": true,
  "isBlocked": false,
  "imageUrl": null,
  "harvestDate": null,
  "updatedAt": "2026-11-04T10:00:00Z",
  "allowedActions": ["order"]
}
```

Les codes produit et région sont définis par les référentiels serveur ; `TH` est un exemple à confirmer, pas un code déjà imposé au backend. Les images réelles utilisent des URL HTTPS autorisées et des formats/poids bornés. Une illustration de marque ne doit pas être présentée comme une photo réelle du lot.

### Création d’une commande

En-tête `Idempotency-Key` unique, conservé lors des reprises de la même intention :

```json
{
  "lotId": "lot_01",
  "quantityGrams": 500000,
  "expectedLotVersion": 3,
  "expectedPricePerKgXof": 350,
  "mode": "pickup",
  "address": null,
  "note": null
}
```

L’objet Commande retourné comprend obligatoirement `id`, `reference`, `version`, `buyerId`, `producerId`, `lotId`, `status`, `quantityGrams`, `pricePerKgXof`, `productsTotalXof`, `currency`, `mode`, `createdAt`, `updatedAt`, `allowedActions` et un instantané produit. Cet instantané contient code, libellé, variété, producteur et lieu au moment de la commande.

Le détail comprend aussi `address`, `note`, `deliveryPlan`, `pickupPoint`, `handoverReference`, `stockOutAt`, `stockOutEventId`, `receivedAt` et les informations d’annulation, avec `null` quand elles n’existent pas. `activities` est un historique ordonné ou paginé explicitement ; ne jamais le tronquer silencieusement. Un changement de profil ne réécrit pas les auteurs historiques.

### Règlement et synthèse financière

Un Règlement porte `id`, `orderId`, `amountXof`, `allocation`, `method`, `reference`, `paidOn`, `recipientName`, `status=pending|confirmed|rejected`, `createdAt`, `declaredById`, `decidedById`, `decidedAt`, `decisionNote`. Les champs de décision sont nuls avant traitement. Le statut et l’auteur sont déterminés par le serveur.

```json
{
  "products": {
    "dueXof": 175000,
    "confirmedXof": 25000,
    "pendingXof": 10000,
    "remainingXof": 150000,
    "declarableXof": 140000
  },
  "transport": {
    "amountKnown": false,
    "dueXof": null,
    "confirmedXof": 0,
    "pendingXof": 0,
    "remainingXof": null
  },
  "commission": { "status": "unconfigured", "amountXof": null },
  "netProducerXof": null,
  "paymentStatus": "partial"
}
```

Le reste à régler vaut montant dû moins paiements confirmés. La capacité à déclarer retranche aussi les déclarations en attente. Un transport inconnu et une commission non paramétrée ne sont jamais assimilés à zéro. Le net est fourni seulement si toutes ses règles sont validées et calculées par le serveur.

Les valeurs financières `paymentStatus` proposées sont `unpaid`, `pending_verification`, `partial`, `products_paid` et `settled`. `settled` exige les produits réglés et un transport soit non applicable, soit convenu et réglé. La présence d’un règlement à vérifier reste visible même si une autre partie du montant a déjà été confirmée.

### Agrégats de tableau de bord

Le tableau producteur renvoie les blocs `period`, `sales`, `cash`, `stock`, `balances`, `actions` et `recentOrders`. Champs attendus : `period.key/from/to` ; `sales.productsGrossXof/quantityGrams/receivedOrdersCount` ; `cash.productsConfirmedXof/transportConfirmedXof` ; `stock.verifiedGrams/reservedGrams/availableGrams/declaredLotsCount` ; `balances.productsRemainingXof/transportRemainingXof/pendingXof/unknownTransportOrdersCount` ; `actions.toConfirm/toPrepare/ready/awaitingReceipt/paymentsToVerify`, sous forme de compteurs.

Le tableau acheteur renvoie `activeOrdersCount`, `reservedGrams`, `productsRemainingXof`, `transportRemainingXof`, `pendingXof`, `confirmedXof`, `unknownTransportOrdersCount`, `nextActions` et `recentOrders`. Une prochaine action contient `kind`, `count` et un `orderId` nullable pour un accès direct lorsqu’un seul objet est concerné. Les dernières commandes sont des résumés de Commande, avec une limite explicite ; leur nombre ne représente pas le total.

Dans les deux réponses, les champs communs sont `generatedAt`, `timezone` et `currency`. `period.from` peut être nul pour toute l’activité ; `period.to` fixe la borne de calcul. Les périodes de 7 et 30 jours incluent le jour courant au Sénégal. Les montants dont le transport reste inconnu sont signalés par un compteur, sans supposer qu’ils valent zéro.

### Activité, mouvement et notification

| Objet                    | Champs minimaux                                                                                                                                                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Activité de commande     | `id`, `orderId`, `kind`, `status`, `actorId`, `actorName`, `actorRole`, `at`, `note` ; horodatage serveur.                                                                                                                                  |
| Mouvement de stock       | `id`, `lotId`, `kind=verification\|correction\|loss\|order_out`, `beforeGrams`, `afterGrams`, `reservedBeforeGrams`, `reservedAfterGrams`, `reason`, `method`, `proofReference`, `authorId`, `authorRole`, `createdAt`, `orderId` nullable. |
| Notification             | `id`, `category=orders\|payments`, `title`, `description`, `orderId`, `reference`, `createdAt`, `readAt` nullable. Identifiant et lecture propres au destinataire.                                                                          |
| Proposition de livraison | `id`, `version`, `organizer`, `carrierName`, `costXof`, `plannedAt` nullable, `status=pending\|accepted\|changes_requested`, `proposedAt`, `acceptedAt`, `changeReason`.                                                                    |

### Adaptation entre le contrat et le front actuel

| Format actuel du prototype                             | Adaptation prévue lors du raccordement                                                                                                    |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `quantityKg`, `verifiedKg`, `reservedKg`               | Conversion explicite depuis les grammes ; ne pas renommer une valeur sans conversion.                                                     |
| `pricePerKg`, totaux locaux                            | Lire les champs `Xof` et les totaux officiels de réponse.                                                                                 |
| Propriétaires et périmètres parfois comparés par nom   | Remplacer par `producerId`, `buyerId`, identité de session et permissions serveur.                                                        |
| `expectedVersion` local et version parfois facultative | Version serveur obligatoire ; `expectedLotVersion` à la réservation, version de commande ensuite.                                         |
| `plannedAtLocal` sans fuseau                           | Interpréter la saisie dans `Africa/Dakar`, envoyer `plannedAt` UTC.                                                                       |
| `phone` du profil et libellés de régions               | Mapper vers `contactPhone` et les codes du référentiel, sans modifier implicitement le téléphone de connexion.                            |
| Profils, notifications et commandes IndexedDB          | Sources API pour les données réelles ; pas de mélange entre objets locaux et objets serveur.                                              |
| Client API minimal, sans session raccordée             | Ajouter le transport de session, CSRF si nécessaire, délais, erreurs métier, validation des réponses et annulation des requêtes périmées. |

Ces adaptations sont du travail d’intégration futur. La seule création de ce document ne les réalise pas.

## 6. Transitions et invariants à implémenter côté serveur

| État initial                        | Action et acteur                       | État obtenu        | Conséquence stock                                                                   |
| ----------------------------------- | -------------------------------------- | ------------------ | ----------------------------------------------------------------------------------- |
| Aucun                               | Réserver, acheteur                     | `reserved`         | Augmenter le réservé, réduire le disponible, stock physique inchangé.               |
| `reserved`                          | Confirmer, producteur                  | `confirmed`        | Réservation conservée.                                                              |
| `reserved`                          | Annuler acheteur ou refuser producteur | `cancelled`        | Libérer uniquement la quantité de cette commande ; motif obligatoire pour le refus. |
| `confirmed`                         | Préparer, producteur                   | `preparing`        | Aucun mouvement supplémentaire.                                                     |
| `preparing`                         | Marquer prête, producteur              | `ready`            | Aucun mouvement supplémentaire.                                                     |
| `ready`, retrait                    | Remettre, producteur                   | `awaiting_receipt` | Réduire le physique et le réservé une seule fois ; créer le mouvement `order_out`.  |
| `ready`, livraison acceptée         | Enregistrer le départ, producteur      | `in_delivery`      | Même sortie unique de stock.                                                        |
| `awaiting_receipt` ou `in_delivery` | Confirmer réception complète, acheteur | `delivered`        | Aucun second mouvement de stock.                                                    |

Toute transition interdite est refusée côté serveur. Dans les parcours actuels, l’annulation autonome s’arrête à l’acceptation par le producteur. Après acceptation, les règles doivent être arbitrées avec le métier. `delivered` exprime une réception, pas un règlement complet ni une clôture comptable.

Les mises à jour de commande, réservation, mouvement et historique concernés sont atomiques. Une transaction échouée n’en laisse pas une partie validée. La formule du disponible est stock physique vérifié moins réservations actives, sans double déduction des sorties.

Toutes les créations et mutations sensibles utilisent `Idempotency-Key`. Sa portée est liée à l’utilisateur, à l’opération et au contenu ; même clé et même contenu rejouent le résultat sans double écriture, même clé et autre contenu renvoient 409. Sa durée de conservation est à fixer dans le contrat et doit couvrir les délais de reprise du pilote. Une contrainte serveur garantit aussi l’unicité de la sortie de stock par commande.

Le contrôle de version et la protection contre la concurrence sont réalisés dans la transaction PostgreSQL. Un délai d’expiration éventuel est traité côté serveur avec `expiresAt`, historique et libération atomique ; le prototype n’a pas encore ce parcours. Ne pas introduire une expiration silencieuse non visible par le front.

Les règlements ne modifient jamais le stock. Une déclaration ne vaut pas encaissement. Le contrôle du solde, des références et des décisions concurrentes reste transactionnel. L’acceptation d’un tarif transport vise la proposition courante, pas une proposition remplacée.

## 7. Ordre d’intégration et preuves de passage

Les incréments suivants décrivent un ordre de dépendance, pas un engagement de délai. Les dates seront fixées après examen de l’état réel du backend et des disponibilités. Une courte revue de contrat précède chaque raccordement ; les corrections et la recette font partie de chaque incrément.

| Incrément                              | Livraison Backend                                                                 | Raccordement Frontend ultérieur                                                 | Preuve commune avant de poursuivre                                                                             |
| -------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| I0 — Contrat et environnement          | URL HTTPS, OpenAPI, conventions, comptes et données de test, politique de session | Valider les exemples et préparer l’adaptateur                                   | Front et API accessibles depuis les téléphones de test ; aucun secret dans Git.                                |
| I1 — Identité et profil                | Connexion, `/me`, profil, déconnexion et refus d’accès                            | Session réelle, navigation par rôle, profil persistant                          | Connexion et profil relu après déconnexion/reconnexion ; accès à un autre compte refusé.                       |
| I2 — Lot et stock                      | Déclaration, vérification agent, mouvements et catalogue                          | Remplacer les lots fictifs, relier les formulaires, gérer pagination et erreurs | Deux tonnes déclarées, contrôlées et visibles dans le marché ; lot non vérifié non réservable.                 |
| I3 — Commande complète                 | Création atomique, lecture, annulation, confirmation et préparation               | Réserver, retrouver la commande côté producteur, actualiser le suivi            | Même commande visible sur deux appareils ; deux réservations concurrentes ne survendent pas le lot.            |
| I4 — Logistique et règlements          | Proposition, accord, sortie unique, réception, versements et décisions            | Relier les confirmations existantes et les montants officiels                   | Réception distincte du paiement ; acompte et solde corrects ; aucune double sortie ou double décision.         |
| I5 — Notifications, agrégats et pilote | Compteurs, lectures, tableaux de bord, supervision, sauvegarde/restauration       | Relier les listes et agrégats ; recette sur appareil et réseau réels            | Totaux indépendants de la pagination, lecture isolée par compte, mise à jour et expiration de session testées. |

Le premier lot de travail à demander au Backend est I0/I1, puis le parcours I2/I3. Les notifications et agrégats peuvent avancer en parallèle lorsque les événements métier et les schémas sont stables. Ne pas attendre que tout le backend soit terminé pour faire le premier essai connecté.

### Éléments à remettre à chaque incrément

- Routes déployées, schémas OpenAPI versionnés et exemples valides de succès et d’erreurs.
- Migrations, données de test rejouables et comptes par rôle ; accès de test transmis hors du dépôt.
- Permissions, transitions, règles de version et d’idempotence documentées et testées.
- Scénario commun exécuté sur la version déployée, anomalies classées et limites annoncées.
- Changements incompatibles annoncés avant modification ; conserver les champs et statuts utilisés par les anciennes versions installées pendant la période de transition convenue.

## 8. Recette d’intégration minimale

| Test                                                    | Résultat attendu                                                                                   |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Session expirée pendant une confirmation                | Réponse 401 ; aucune fausse réussite ; saisie ou récapitulatif conservé pour reprise contrôlée.    |
| Accès à une commande d’un autre compte                  | Refus serveur sans exposition du contenu.                                                          |
| Agent hors secteur                                      | Vérification et modification de stock refusées.                                                    |
| Deux acheteurs demandent simultanément le dernier stock | Aucune survente, aucune quantité négative ; une demande incompatible est refusée.                  |
| Double appui ou reprise après délai réseau              | Même clé, une seule commande ou mutation ; résultat relisible.                                     |
| Refus d’une réservation                                 | Libération exacte, autres réservations inchangées, motif conservé.                                 |
| Modification concurrente du stock ou du prix            | Conflit explicite avant réservation ; le front ne confirme pas un ancien montant.                  |
| Livraison proposée puis remplacée                       | Ancien accord inutilisable ; nouveau coût à accepter.                                              |
| Double remise, départ ou réception                      | Une seule sortie physique ; confirmation de réception sans seconde sortie.                         |
| Versement déclaré puis confirmé ou refusé               | Solde réduit seulement après confirmation ; refus historisé ; capacité de déclaration mise à jour. |
| Deux décisions ou versements concurrents                | Aucun double encaissement ni dépassement du solde autorisé.                                        |
| Réception avant règlement complet                       | État logistique correct et montant restant dû conservé.                                            |
| Plusieurs pages de commandes et notifications           | Pagination stable ; agrégats et compteur non lu globaux corrects.                                  |
| Coupure réseau puis reconnexion                         | Aucun succès supposé ; même intention reprise de façon idempotente.                                |
| Changement d’utilisateur sur un téléphone partagé       | Aucune donnée privée ou file locale attribuée au compte précédent.                                 |

Les essais de concurrence doivent utiliser PostgreSQL et plusieurs requêtes simultanées. Les tests du front avec des réponses simulées ne prouvent pas l’atomicité serveur. Prévoir aussi Safari iOS, Android, réseau mobile réel, erreurs 429/503 et échec de stockage sur appareil.

## 9. Hors connexion, données locales et mise à jour

Les brouillons locaux actuels ne constituent pas des lots publiés. Avant leur raccordement, définir leur association à l’utilisateur connecté, leur durée de conservation et leur comportement sur appareil partagé. Les données de démonstration ne doivent pas être importées comme opérations réelles.

La synchronisation d’une déclaration est un chantier distinct : identifiant d’intention stable, résultat relisible après délai réseau, état en attente/confirmé/erreur et traitement des conflits. Sans ce protocole validé, conserver la saisie en brouillon et demander une confirmation en ligne. Aucune réservation, remise ou validation de règlement n’est considérée confirmée hors ligne.

Lors d’une mise à jour, ne pas supprimer une file ou un brouillon en attente. Les API, sessions et pages privées ne sont pas mises en cache comme des pages publiques. Une réponse 503 ne devient pas une liste vide et une réponse invalide n’est pas remplacée par des fixtures. Tester aussi l’accès HTTPS sur téléphone, nécessaire aux fonctions PWA et à certaines API du navigateur.

## 10. Décisions à enregistrer avant ouverture

| Décision                          | Proposition ou état actuel                                                             | Validation attendue   |
| --------------------------------- | -------------------------------------------------------------------------------------- | --------------------- |
| Session et hébergement            | Cookie web et même origine proposés ; aucun raccordement actuel                        | Backend et Frontend   |
| Inscription et récupération       | Téléphone et mot de passe dans les formulaires ; vérification et prestataire à choisir | Backend et métier     |
| Publication et périmètres agent   | Contrôle préalable, propriété par identifiant, secteur serveur                         | Métier et Backend     |
| Réservation et expiration         | Pas d’expiration automatique dans le prototype                                         | Métier et Direction   |
| Annulation après acceptation      | Aucun traitement autonome prévu dans les écrans actuels                                | Métier                |
| Frais et commissions              | Transport explicite ; commission et net non calculés                                   | Direction et métier   |
| Rôle de validation des règlements | Producteur dans le prototype ; habilitation réelle à confirmer                         | Métier et Backend     |
| Arrondis et plafonds              | Grammes entiers et XOF entiers proposés ; règles et limites à figer                    | Backend et métier     |
| Retours, partiels et litiges      | Non couverts par les parcours actuels                                                  | Direction et métier   |
| Exploitation du pilote            | Sauvegarde, restauration, journaux, responsable et critères de fermeture à préparer    | Responsable technique |

Le raccordement est accepté après recette entre appareils, contrôle des permissions et transactions, et résolution des décisions bloquantes. Les API décrites restent à valider.
