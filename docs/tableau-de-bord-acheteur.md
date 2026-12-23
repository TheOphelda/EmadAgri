# Tableau de bord acheteur

## Accès et interface

Le nouvel accueil `/acheteur` regroupe les commandes, réservations et paiements de l’acheteur de démonstration. La navigation acheteur comporte Accueil, Marché, Commandes et Compte sur téléphone et ordinateur. Le logo revient vers l’accueil acheteur. Le marché reste sur `/catalogue` et le parcours de commande conserve sa navigation simplifiée sans barre inférieure pendant la préparation de réservation.

Le tableau de bord reprend la charte : DM Sans locale, vert pétrole, orange pour l’action principale, fond clair et cartes sobres. Les indicateurs se présentent en lignes sur mobile. Le suivi des prochaines étapes et le récapitulatif des paiements occupent deux colonnes sur ordinateur. Aucun compte à rebours, délai de livraison ou paiement réussi n’est inventé.

## Indicateurs et périmètre

| Indicateur                            | Définition                                                                                                                                                                               |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Commandes en cours                    | Commandes de l’acheteur, hors états annulé et réception confirmée. Une commande en livraison reste en cours.                                                                             |
| Quantité encore réservée              | Somme des commandes réservées, confirmées, en préparation ou prêtes, sans sortie de stock déjà enregistrée. Les commandes remises, expédiées, réceptionnées et annulées sont exclues.    |
| Valeur des réservations               | Montant des produits de ces commandes. Il n’est pas présenté comme un débit ou un paiement.                                                                                              |
| Reste à payer connu                   | Solde des produits et frais de transport acceptés, uniquement sur les commandes acceptées. Une réservation encore en attente de confirmation ne crée pas un règlement dans le prototype. |
| Confirmé en démo                      | Somme des versements confirmés sur les commandes acceptées, produits et transport compris.                                                                                               |
| Déclaré, à vérifier                   | Somme et nombre des déclarations encore en attente. Elles ne sont pas déduites du reste à payer avant confirmation.                                                                      |
| Produits et transport restant à payer | Soldes distincts, selon les règles partagées du suivi financier. Les frais de transport non convenus sont exclus du solde connu et signalés.                                             |

Tous les agrégats portent sur l’identifiant de l’acheteur de démonstration. Les commandes passées auprès de plusieurs producteurs sont incluses ; les commandes d’un autre acheteur sont exclues. Les réservations globales du stock, qui peuvent appartenir à d’autres acheteurs, ne sont pas utilisées pour inventer les quantités de cet acheteur. Les additions de quantités utilisent des grammes entiers et les montants sont exprimés en FCFA entiers.

Une réception confirmée retire la commande des commandes en cours mais ne supprime pas son solde impayé. Un paiement ne confirme aucune réception. Une remise ou un départ retire la quantité de l’indicateur de réservations sans retirer la commande en livraison du suivi en cours. Une annulation conserve la commande dans Toutes et libère sa réservation selon le parcours existant.

## Prochaines étapes et liste

Les prochaines étapes donnent accès aux réceptions à confirmer, propositions de livraison à examiner, retraits à organiser et règlements dont une partie peut encore être déclarée. Une commande en livraison ne doit être réceptionnée qu’après réception complète ; le tableau de bord ne réalise pas cette confirmation lui-même. Une proposition déjà acceptée ou une modification en attente n’est pas présentée comme une nouvelle proposition à accepter.

Un lien ouvre directement la fiche lorsqu’une catégorie contient une seule commande ; plusieurs commandes ouvrent la liste de suivi. Le lien de règlement unique vise la section des paiements de la fiche. Si les versements en attente couvrent déjà la somme à déclarer, le tableau de bord n’incite pas à saisir un deuxième versement pour cette somme.

La liste possède trois filtres : En cours, Réservations et Toutes. Elle affiche les cinq commandes les plus récentes de la sélection, avec un lien vers la liste complète. Chaque ligne présente référence, statut logistique, produit, producteur, quantité, mode de récupération, montant des produits, date et statut financier éventuel. Le tableau de bord permet de consulter les détails ; les actions sensibles restent dans les formulaires de confirmation existants.

## Données locales et connexion

La page lit la base IndexedDB existante via le mécanisme partagé et ne crée aucune écriture métier. Les changements effectués côté acheteur, producteur et agent, ainsi que les réinitialisations, sont répercutés entre onglets. Aucun nouveau schéma ou enregistrement automatique de commande n’est ajouté. Les indicateurs restent masqués pendant le chargement ou après une erreur de lecture ; une nouvelle tentative est proposée.

L’accueil déjà ouvert reste consultable sans réseau avec une indication de lecture locale. `/acheteur` est exclu de la liste des navigations mises en cache par le service worker ; son rechargement hors connexion n’est pas garanti. Les mutations restent soumises aux contrôles de connexion des parcours existants. Aucune synchronisation, notification, réservation serveur, opération bancaire ou transaction avec un prestataire n’est simulée comme réelle.

## Raccordement Backend et recette

Validation : 138 tests Playwright réussis dans Chrome, dont 12 vérifications du tableau de bord acheteur et 126 vérifications des parcours précédents, sur mobile et ordinateur. Le build de production, TypeScript, ESLint et le formatage sont validés.

Le planning propose `GET /v1/dashboard` pour les indicateurs filtrés. Le contrat du tableau de bord acheteur devra fixer l’identité issue de session, le périmètre des commandes, les définitions des réservations et soldes, les permissions, les agrégats, les dernières commandes et la pagination. Les dates, montants et états de confiance proviendront du serveur. La constante de démonstration ne constitue pas une autorisation d’accès.

La recette couvre le démarrage sans commande, la navigation à quatre entrées, la réservation, la déclaration et le constat de versement, la remise, la réception, l’annulation, la réinitialisation et les mises à jour entre onglets. Les contrôles incluent les quantités au gramme, les producteurs multiples, l’exclusion d’un autre acheteur, les frais non convenus, les déclarations en attente, les accès aux propositions, la limite de cinq lignes, la lecture indisponible et la consultation hors connexion. Les captures sont contrôlées sur mobile et ordinateur, avec vérification du débordement à 320 px. La recette sur téléphone physique et le raccordement API restent à réaliser.
