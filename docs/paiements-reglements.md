# Suivi des paiements et règlements — frontend mobile

## Parcours

Les listes de commandes donnent accès à deux vues de suivi : `/commandes/paiements` pour l’acheteur et `/producteur/commandes/paiements` pour le producteur. Elles affichent les sommes confirmées dans la démo, le solde restant et les déclarations en attente. Recherche et filtres permettent de retrouver une commande à régler, à vérifier ou réglée. Les commandes encore réservées et les commandes annulées sont exclues.

La fiche d’une commande acceptée contient le détail des règlements. L’acheteur peut déclarer un versement partiel ou complet avec son montant entier en FCFA, son affectation, son mode, sa date et sa référence. Les modes de démonstration sont espèces, Wave, Orange Money, virement et autre. La référence est facultative pour les espèces et obligatoire pour les autres modes. Aucune saisie de code secret ou de code de validation n’est prévue.

Le producteur peut examiner une déclaration puis confirmer le constat d’encaissement, ou la refuser avec un motif obligatoire. Il peut également saisir un règlement directement constaté, notamment pour les espèces. Une confirmation explicite est demandée. Les deux espaces partagent l’état, les dates de saisie et de constat, l’auteur de la déclaration et le motif éventuel. La déclaration refusée reste visible ; une nouvelle déclaration peut être saisie.

La validation par le producteur est une proposition d’interaction pour la démonstration. Elle ne fixe pas l’habilitation au rapprochement financier réel : le point D07 du planning reste à valider par les responsables métier et le Backend.

## Calculs et affectations

Une déclaration en attente ne diminue pas le reste à régler. Elle réserve seulement une capacité de déclaration pour éviter que plusieurs saisies en attente dépassent le montant dû. Exemple : produits de 175 000 FCFA, versement déclaré de 25 000 FCFA → solde confirmé de 175 000 FCFA, somme à vérifier de 25 000 FCFA ; après constat → confirmé 25 000 FCFA et solde 150 000 FCFA.

Le produit et le transport ont des soldes distincts. Un versement possède une seule affectation. Le bénéficiaire déclaré est figé lors de la saisie : producteur pour les produits, responsable du transport convenu pour le transport. Un règlement de transport ne représente pas un revenu produit du producteur. Le contrôle d’un versement destiné à un partenaire doit porter sur le bénéficiaire indiqué ; il ne signifie pas que le producteur a personnellement reçu la somme.

Le transport n’est payable dans le prototype qu’après accord sur sa proposition. Tant que son coût n’est pas convenu, le solde connu exclut le transport et une commande dont seuls les produits sont réglés ne porte pas le statut financier global « Réglé en démo ». Une livraison explicitement offerte n’ajoute aucun montant dû.

Une proposition de transport liée à des versements en attente ou confirmés ne peut pas être modifiée ni remise en négociation automatiquement. Le refus des déclarations en attente libère cette protection si aucun règlement confirmé de transport ne subsiste. Les remboursements, régularisations, retours et corrections après constat nécessitent un futur parcours habilité ; aucune écriture confirmée n’est effacée ou réduite par cette interface.

Les montants sont des entiers XOF. Les montants nuls, négatifs, décimaux et supérieurs au solde disponible sont refusés. La date de versement doit être valide et non future à l’heure du Sénégal. Une référence déjà active sur la même commande et le même mode est refusée, sans distinction de casse. Les paiements groupés couvrant plusieurs commandes ou plusieurs affectations ne sont pas pris en charge par ce formulaire ; le Backend devra définir leur rapprochement.

## Livraison, stock et commission

Les opérations de règlement ne modifient ni le stock ni l’état logistique. Un acompte peut être enregistré après acceptation, avant la remise. Un règlement complet ne confirme pas la réception et ne clôture pas automatiquement une vente. Inversement, la confirmation de réception conserve les paiements et n’en crée aucun.

Le producteur peut consulter le montant brut des produits, avec commission « À paramétrer » et net « Non calculé ». Aucun taux pilote, commission nulle ou net définitif n’est supposé. Les commissions, frais et conditions historiques de confiance devront être calculés et figés par le serveur après validation métier. Les totaux de la vue de suivi ne constituent pas le revenu net du producteur.

## Persistance et limites

Les versements sont embarqués dans la commande IndexedDB, avec un historique d’activités associé. La base reste en version 2, les commandes sans champ `payments` restant compatibles. La réinitialisation des commandes efface leurs règlements de démonstration. Les mutations financières, leur historique et l’incrément de version sont écrits ensemble dans une transaction. L’identifiant d’action assure l’idempotence ; une version périmée est refusée. Les changements sont diffusés aux autres onglets de la même origine.

Le navigateur bloque les mutations hors connexion sans les mettre en file d’attente. Les nouvelles pages financières sont exclues du cache de navigation PWA. Ces contrôles locaux ne remplacent ni l’authentification serveur ni une preuve bancaire. Les auteurs, dates et données locales restent modifiables par le propriétaire de l’appareil.

Aucun prestataire de paiement n’est appelé. Aucun compte, transfert, débit, reçu bancaire officiel, remboursement réel, rapprochement bancaire ou relevé comptable n’est produit. Les noms des modes décrivent le versement déclaré ; leur affichage ne signifie pas une intégration avec le prestataire.

## Raccordement Backend

Le planning propose `GET /v1/orders/:id/payments` et `POST /v1/orders/:id/payments`. Le contrat OpenAPI devra distinguer déclaration acheteur, saisie de constat par un rôle habilité, confirmation et refus, avec identifiant de paiement, affectation, bénéficiaire, état, mode, montant, référence, date de versement, auteur et horodatages serveur.

Avant activation réelle : valider qui peut constater et rapprocher, les destinataires et circuits de fonds, les frais applicables, la preuve attendue, les références uniques selon chaque prestataire, les paiements groupés, la séparation des droits, les annulations et remboursements ainsi que les règles de clôture. Le serveur doit contrôler propriétaire et permissions, calculer le solde de confiance, traiter les conflits et clés d’idempotence, et conserver un journal auditable. Les références de démonstration ne doivent pas devenir des règlements réels automatiquement.

## Recette

La suite de régression comprend 114 tests Playwright réussis dans Chrome, dont 16 vérifications financières et 98 vérifications des parcours précédents, sur mobile et ordinateur. Le build de production, TypeScript, ESLint et le formatage accompagnent cette livraison.

Les tests couvrent acompte et solde, déclaration distincte du constat, refus motivé, contrôles de saisie, références dupliquées, concurrence entre onglets, échec de stockage, blocage hors connexion, affectation transport et protection du tarif. Un parcours vérifie qu’un règlement complet avant retrait ne remplace pas la réception et qu’une remise ne déduit pas le stock une deuxième fois. Les captures des formulaires et du suivi sont contrôlées sur mobile et ordinateur, avec une vérification des débordements à 320 px. La recette sur téléphone physique et l’intégration API restent à réaliser.
