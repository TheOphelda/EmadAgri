# Espace agent — simulation du contrôle terrain

## Écrans et parcours

| Route               | Contenu                                                                                      |
| ------------------- | -------------------------------------------------------------------------------------------- |
| `/agent`            | Tableau de tournée, secteur, contrôles à réaliser et dernières opérations                    |
| `/agent/lots`       | Recherche et filtres par producteur et statut                                                |
| `/agent/lots/{id}`  | Producteur propriétaire, quantités, contrôle terrain, correction, perte et historique du lot |
| `/agent/historique` | Journal local des opérations et réinitialisation explicite de la démonstration               |

Un lien est disponible depuis le profil producteur. Ce lien ouvre une démonstration et ne donne aucun rôle réel. La navigation inférieure passe aux rubriques Terrain, Lots, Journal et Producteur. Les couleurs, polices, cartes et actions reprennent la charte graphique déjà intégrée.

L’agent fictif Awa Diop accompagne Moussa Ndiaye et Fatou Fall, dans le secteur de démonstration Mboro et Notto. Les autres producteurs ne sont pas proposés dans cet espace ; un accès direct à leur fiche de contrôle affiche une indisponibilité de secteur. Ce filtrage client illustre le parcours sans remplacer une autorisation serveur.

## Vérification et mouvements

Un lot seulement déclaré ne reçoit jamais implicitement le statut vérifié. L’agent saisit la quantité réellement constatée en kg, une méthode de contrôle, un motif et éventuellement une référence de justificatif. Un récapitulatif présente les quantités et l’écart avec la déclaration avant confirmation.

Trois opérations sont disponibles :

- Vérification d’un lot déclaré : enregistre un stock physique vérifié ; la quantité déclarée initialement reste conservée.
- Correction d’inventaire : remplace la quantité physique vérifiée par la nouvelle quantité constatée, avec méthode et motif.
- Perte : déduit la quantité perdue du stock physique, avec sa cause. Le champ attend la perte à déduire, pas le stock final.

Une quantité nulle est admise pour un inventaire ou une vérification sans réservation ; le lot est alors présenté comme épuisé et exclu du catalogue disponible. Une perte doit être strictement positive. Une correction identique au stock courant est refusée.

Les saisies acceptent le point ou la virgule et au plus trois décimales. Les opérations sont calculées en grammes entiers avant retour à l’affichage en kg. Aucune conversion de sac n’est inventée. La limite technique de saisie du prototype est de neuf chiffres avant la virgule ; les bornes métier et précisions du contrat serveur restent à fixer.

Les réservations ne sont jamais modifiées par ces opérations. Un nouveau stock inférieur à la quantité déjà réservée est refusé avec un message explicite. Cet écart nécessite un traitement métier ; le prototype ne l’efface pas et ne réduit pas les réservations pour faire passer la saisie. Le blocage d’un lot et la résolution de ces écarts restent à développer avec les règles serveur.

## Cohérence de la démonstration

L’état simulé est partagé par les écrans agent, catalogue, fiches de lots, accueil et liste du producteur. Exemple : le lot LOT-005 contient une déclaration de 600 kg. Un contrôle à 580 kg ajoute un événement, conserve les 600 kg déclarés et rend 580 kg vérifiés visibles dans le marché fictif.

Pour LOT-001, 2 000 kg vérifiés et 500 kg réservés donnent 1 500 kg disponibles. Une perte de 100 kg produit 1 900 kg physiques, 500 kg toujours réservés et 1 400 kg disponibles. Il ne s’agit ni d’une vente ni d’une réservation nouvelle.

## Persistance, historique et conflits

La simulation utilise une base IndexedDB distincte, `emad-agri-stock-demo-v1`. Les brouillons producteur existants restent dans leur base séparée. Chaque confirmation locale écrit le nouvel état et son événement dans une même transaction Dexie. Une erreur d’écriture du journal annule également la modification du lot.

L’événement conserve son identifiant, le lot, le produit, le producteur propriétaire, l’agent auteur, la nature de l’opération, le stock avant et après, les réservations, le motif, la méthode, la référence et la date. Pour la première vérification, le stock avant est présenté comme « Non vérifié », sans prétendre connaître un inventaire physique antérieur.

L’application n’offre pas de modification ou de suppression individuelle des écritures. Une nouvelle correction ajoute un nouvel événement. Le stockage du navigateur reste modifiable et effaçable par son propriétaire : cet historique n’est donc pas un journal d’audit serveur immuable.

Les lots portent une version locale. La confirmation compare la version préparée à la version courante dans la transaction. Une saisie préparée dans un deuxième onglet est refusée si un premier onglet a modifié le lot entre-temps. Le formulaire permet alors de revenir à la saisie et de refaire son récapitulatif. Un identifiant d’opération déjà enregistré ne produit pas une deuxième écriture. Ces mécanismes locaux ne prouvent pas l’idempotence ni la concurrence d’un futur service distant.

Les vues sont rafraîchies après les opérations et via BroadcastChannel entre les onglets du même navigateur. Le journal et l’état persistent après rechargement. L’option « Réinitialiser la simulation » exige une confirmation et rétablit les états de départ en effaçant l’historique et les commandes de démonstration ; les brouillons producteur ne sont pas supprimés. Le [parcours acheteur](parcours-acheteur.md) précise la migration vers le schéma version 2 et la gestion des réservations partagées.

## Hors connexion et limites

Un écran de contrôle déjà chargé permet de préparer et confirmer une simulation sans réseau. Le message indique clairement que l’opération reste sur cet appareil. Il n’y a aucune synchronisation, aucun envoi différé et aucun statut de confirmation serveur. Les pages agent ne sont pas ajoutées au cache des navigations PWA : leur ouverture ou rechargement hors réseau n’est pas garanti dans cet incrément.

Les dates proviennent de l’appareil et sont affichées à l’heure de Dakar ; elles ne constituent pas un horodatage de confiance. Les auteurs et affectations sont fictifs. Ne pas saisir de données réelles, de coordonnées personnelles ni de justificatifs confidentiels dans la simulation. Le champ de référence n’est pas un téléversement de fichier.

## Raccordement Backend restant

Le planning propose les contrats de périmètre agent, de vérification et de mouvements. Le raccordement exigera notamment :

1. Authentification réelle et périmètre des producteurs accordé par le serveur ; aucun rôle ne doit provenir du lien de démonstration.
2. Lecture des lots, quantités, réservations et versions depuis l’API, avec pagination et états d’erreur réseau.
3. Vérifications et mouvements transactionnels côté serveur, contrôle systématique des quantités et du statut, auteur issu de la session et horodatage serveur.
4. Idempotence des commandes, réponse métier en cas de conflit et récapitulatif renouvelé avant nouvelle confirmation.
5. Contrats de justificatifs, validation des téléversements, traitement des écarts sous réservation, blocages et éventuelles autorisations de déblocage.
6. File locale par compte, règles d’opérations autorisées hors connexion et synchronisation avec conflits explicites. La simulation actuelle ne doit pas être envoyée automatiquement comme une donnée métier.

L’activation se fera en remplaçant explicitement le dépôt de simulation par les appels contractuels. Aucun échec API ne devra être caché par un retour aux fixtures.

## Vérification de livraison

Build de production, contrôle TypeScript, ESLint et formatage validés. Les 48 parcours Playwright passent dans Chrome : 18 vérifications agent et 30 vérifications existantes, sur mobile et ordinateur. Les contrôles couvrent les filtres, la propriété du lot, le récapitulatif, les réservations, la précision au gramme, la persistance, les conflits entre onglets, l’annulation transactionnelle lors d’un échec d’écriture du journal, la saisie déjà ouverte hors réseau et la réinitialisation sans suppression des brouillons. Les écrans ont été inspectés visuellement et le débordement contrôlé à 320 px.

Les quatre routes agent répondent en HTTP 200 sur la prévisualisation locale. Une recette sur un téléphone Android d’entrée de gamme, avec clavier et réseau réels, reste à réaliser avant le pilote.
