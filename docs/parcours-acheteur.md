# Parcours acheteur — commande et réservation de démonstration

## Parcours livré

| Écran                                  | Fonction                                                                          |
| -------------------------------------- | --------------------------------------------------------------------------------- |
| `/catalogue`                           | Catalogue de lots vérifiés, avec recherche et filtres existants                   |
| `/catalogue/{id}`                      | Fiche, minimum de commande, quantité souhaitée et entrée dans le parcours         |
| `/commandes/nouvelle?lot=…&quantite=…` | Quantité, retrait ou demande de livraison, précision facultative et récapitulatif |
| `/commandes/{id}`                      | Référence, état, quantités, montant figé, récupération, historique et annulation  |
| `/commandes`                           | Liste et filtres Toutes, En cours et Annulées                                     |

Le pilote utilise une commande directe par lot, autorisée par le cahier développeur V1.1, plutôt qu’un panier de plusieurs producteurs. La sélection de quantité et le récapitulatif ne réservent rien. La confirmation finale crée ensemble la commande de démonstration et sa réservation locale.

## Choix d’interface

L’interface conserve le logo, la palette et la typographie de la charte. Le parcours privilégie des libellés courts, une quantité en kg, des montants alignés et une seule action principale à chaque étape. Il n’ajoute pas de bannière promotionnelle, de faux avis, de compteur d’urgence ni d’indicateur de livraison fictif.

La navigation acheteur contient Accueil, Marché, Commandes et Compte. L’accueil `/acheteur` propose le [tableau de bord de suivi](tableau-de-bord-acheteur.md). La navigation inférieure est retirée pendant la préparation de commande pour limiter les sorties involontaires ; le retour au produit et la modification du récapitulatif restent disponibles. Le transport est séparé du montant des produits.

Compte ouvre désormais le [profil acheteur](profils-parametres.md) sur `/acheteur/profil`, avec ses coordonnées et préférences locales. Les parcours d’accès aux comptes réels restent disponibles depuis cette page.

Les erreurs de saisie sont associées aux champs et la première saisie invalide reçoit le focus. Les boutons de quantité, les radios et la confirmation utilisent des contrôles accessibles au clavier. Les opérations en cours désactivent leur bouton pour limiter les doubles actions.

La quantité et l’action de commande précèdent les informations de stock détaillées dans la fiche produit. Le minimum et le disponible restent visibles auprès du champ ; le stock physique et les réservations déjà engagées se consultent dans un volet de détails, sans encombrer l’action principale.

## Réservation locale et stock

Les commandes sont liées à un acheteur fictif commun au prototype. Elles ne sont pas envoyées à un producteur et ne constituent ni un achat réel, ni une autorisation d’accès à un compte réel. La mention de démonstration reste visible et le détail de commande explique ce statut.

La confirmation vérifie, dans une transaction IndexedDB :

1. L’existence du lot et son statut vérifié.
2. Le minimum de commande et le disponible restant.
3. La version du lot et son prix, comparés au récapitulatif préparé.
4. L’identifiant de l’opération pour éviter une deuxième création lors d’une réémission identique.

La quantité réservée augmente ; le stock physique ne diminue pas. Le catalogue, les fiches, l’espace agent et l’espace producteur relisent le même état. Exemple : sur 2 000 kg physiques dont 500 kg déjà réservés, une nouvelle commande de 500 kg porte les réservations à 1 000 kg et laisse 1 000 kg disponibles.

Deux confirmations préparées sur une même version ne s’écrasent pas. La seconde doit refaire son récapitulatif si le lot a changé. Le stock et la commande sont écrits dans la même transaction : l’échec d’une écriture annule l’ensemble. Les contrôles ne prouvent pas la concurrence d’un service distant ; celle-ci devra être assurée par la base et les transactions Backend.

## Annulation

Le [suivi producteur](commandes-producteur.md) ajoute les états Confirmée, En préparation et Prête. L’annulation autonome acheteur décrite ici est limitée aux commandes encore réservées, avant acceptation. Un refus du producteur avant acceptation est également visible dans le suivi, avec son motif et la restitution de la réservation.

L’annulation demande une confirmation explicite. Elle ne libère que la quantité de la commande concernée, conserve les autres réservations et ne modifie pas le stock physique. L’état annulé et sa date sont conservés. Une deuxième annulation de la même commande ne restitue pas de nouveau du stock.

Le [suivi du retrait et de la livraison](retrait-livraison.md) ajoute une sortie de stock simulée à la remise ou au départ. Il ne propose pas d’annuler une quantité déjà remise ou expédiée. Les annulations après acceptation, retours et règlements doivent être définis dans le contrat serveur avant activation réelle.

## Quantités et montants

Les quantités acceptent au plus trois décimales, avec point ou virgule, et sont contrôlées en grammes entiers. La quantité minimale et la disponibilité proviennent du lot. Les montants utilisent le prix du lot et sont arrondis au franc CFA le plus proche, avec demi-franc arrondi vers le haut dans ce prototype. Cette règle doit être alignée avec le contrat serveur.

Le prix, la quantité et le montant des produits sont figés dans la commande de démonstration. Un changement ultérieur du catalogue ne recalcule pas une commande déjà créée. Le récapitulatif ne masque pas un changement de prix : une version ou un prix différent bloque la confirmation.

Aucune commission, taxe supplémentaire, remise ou frais de transport n’est inventé. Le libellé « Montant des produits » évite de présenter un total logistique définitif lorsque le transport n’est pas connu. Le [suivi manuel des règlements](paiements-reglements.md) permet ensuite de déclarer les versements et de suivre leur constat dans la démonstration, sans paiement réel.

## Retrait et livraison

Le retrait chez le producteur est le choix initial. La localité du lot est affichée ; le point exact est précisé lors de la remise. La demande de livraison nécessite un lieu souhaité, mais ne garantit ni un transporteur, ni un tarif, ni un délai. Le montant du transport reste « À confirmer » à la réservation. Une proposition distincte d’organisation et de frais est ensuite soumise à l’accord de l’acheteur lorsque la commande est prête. La réception complète est confirmée séparément par l’acheteur, sans paiement.

Les coordonnées et notes de test sont conservées uniquement dans le navigateur. Le parcours n’ajoute pas de collecte de téléphone ou d’adresse à la connexion ; les profils réels et les contacts nécessaires devront venir des API. Utiliser des données fictives dans cette démonstration.

## Persistance, migration et réinitialisation

La base existante `emad-agri-stock-demo-v1` passe au schéma Dexie version 2, avec une table `orders`. Elle conserve les états de stock et écritures agent existants ; le nom de la base est maintenu pour permettre la migration.

La réinitialisation de la simulation agent efface désormais aussi les commandes de démonstration et rétablit les réservations initiales, dans une même transaction. La description et la confirmation l’annoncent. Les brouillons producteur restent dans leur base séparée et ne sont pas supprimés.

## Connexion et limites du prototype

La création et l’annulation exigent que le navigateur se déclare en ligne. Elles ne sont pas placées dans une file hors connexion. Les pages de commande ne sont pas ajoutées au cache des navigations PWA. Ce contrôle local ne vérifie pas la disponibilité d’un serveur : le futur parcours connecté ne devra annoncer une réservation qu’après une réponse API réussie.

Il n’y a pas de durée d’expiration automatique dans cette simulation. Une réservation reste active jusqu’à son annulation ou la réinitialisation. La durée, l’expiration, l’acceptation producteur et les conditions de renouvellement sont des décisions métier encore à figer ; aucun compte à rebours arbitraire n’est ajouté.

La session acheteur n’est pas implémentée et les commandes ne sont pas isolées par utilisateur connecté. Les horodatages viennent de l’appareil. Le rôle, le propriétaire, les permissions et les montants de confiance seront des responsabilités serveur. Le développement et les essais utilisent localhost ; le déploiement PWA exige HTTPS.

## Raccordement Backend

Le contrat cible du planning repose sur une création et une réservation atomiques via `POST /v1/orders`, puis lecture, suivi et annulation selon les routes à valider. Les DTO, codes de conflit, clés d’idempotence, prix serveur, règles d’arrondi, autorisations d’annulation et politique d’expiration doivent être fixés avant intégration.

L’interface devra ensuite distinguer réservation serveur, attente d’acceptation producteur, confirmation, préparation, livraison et règlement selon les événements réels. Les données de cette démonstration ne devront pas être envoyées automatiquement comme des commandes métier.

## Vérification de livraison

Build de production, TypeScript, ESLint et formatage validés. Les 68 tests Playwright passent dans Chrome : 20 vérifications acheteur et 48 vérifications des parcours existants, sur mobile et ordinateur. Les contrôles couvrent la commande depuis la fiche, l’absence de réservation avant confirmation, les montants, les limites de quantité, la demande de livraison, les réservations concurrentes, l’annulation partielle du réservé, l’échec transactionnel, le blocage hors connexion, la migration des stocks existants et la réinitialisation.

Les captures du produit, du formulaire, du récapitulatif, de la réservation et de la liste ont été inspectées. Le débordement est contrôlé à 320 px. Les routes du parcours répondent en HTTP 200 sur la prévisualisation locale ; la recette sur téléphone physique et l’intégration avec les API restent à réaliser.
