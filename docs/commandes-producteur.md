# Commandes reçues et préparation — frontend producteur

## Parcours livré

| Route                        | Fonction                                                                  |
| ---------------------------- | ------------------------------------------------------------------------- |
| `/producteur/commandes`      | Commandes des lots du producteur, recherche et filtres par état           |
| `/producteur/commandes/{id}` | Demande, quantité, montant, récupération, suivi, traitement et historique |

L’onglet « Reçues » de la navigation mobile donne accès aux commandes. L’accueil producteur affiche aussi un accès lorsqu’il existe des commandes de démonstration. Le catalogue reste accessible depuis l’accueil. La navigation garde cinq entrées sur téléphone.

L’espace courant représente Moussa Ndiaye. Les commandes des autres producteurs ne sont pas affichées et leur fiche directe reste indisponible. Ce contrôle client illustre la séparation des espaces ; il ne constitue pas une autorisation serveur. Les commandes sont celles créées dans le parcours acheteur, sans ajout automatique de commandes fictives à l’ouverture de l’écran.

## Interface

Les écrans reprennent la charte : DM Sans, vert pétrole, orange pour l’action principale, fonds clairs et séparations légères. La liste met en avant référence, état, produit, quantité et montant, avec une recherche et des filtres horizontaux sur mobile.

La fiche présente le produit, la quantité et le montant avant l’action de traitement. Sur mobile, celle-ci précède les détails de la demande et l’historique. Sur ordinateur, elle est dans une colonne latérale. Une seule étape suivante est proposée à la fois et chaque changement demande une confirmation explicite.

Le suivi de préparation se poursuit par le [retrait et la livraison](retrait-livraison.md), avec remise ou départ puis confirmation de réception distincte. Aucune vente n’est clôturée financièrement.

Le [suivi des paiements et règlements](paiements-reglements.md) affiche les versements déclarés, leur constat ou refus et les soldes, séparément des étapes logistiques. La validation par le producteur dans la démonstration reste une proposition d’interaction à confirmer dans les habilitations métier.

## États et actions

| État stocké        | Vue producteur     | Action disponible                                |
| ------------------ | ------------------ | ------------------------------------------------ |
| `reserved`         | À confirmer        | Confirmer ou refuser avec motif                  |
| `confirmed`        | Confirmée          | Démarrer la préparation                          |
| `preparing`        | En préparation     | Marquer la commande prête                        |
| `ready`            | Prête              | Enregistrer le retrait ou proposer une livraison |
| `awaiting_receipt` | Remise à confirmer | Attendre la réception acheteur                   |
| `in_delivery`      | En livraison       | Attendre la réception acheteur                   |
| `delivered`        | Retirée / Livrée   | Consulter le suivi ; règlement séparé            |
| `cancelled`        | Annulée            | Consultation du motif et de l’historique         |

Les transitions sont séquentielles. Une commande réservée ne peut pas passer directement à Prête. Une commande annulée ne peut pas être réactivée par une confirmation préparée précédemment.

Une précision facultative de suivi peut accompagner une action. Le champ indique qu’elle est visible dans le suivi acheteur de démonstration. Le refus avant acceptation demande un motif de 5 à 500 caractères.

## Stock et réservation

La réservation existe déjà lorsque le producteur reçoit la commande. Confirmer, préparer et marquer Prête ne modifient ni le stock physique ni la quantité réservée. Exemple : sur 2 000 kg physiques, avec 500 kg initialement réservés et une nouvelle commande de 500 kg, les 1 000 kg réservés restent inchangés pendant ces trois étapes. Aucune deuxième déduction de disponible n’est effectuée.

Le refus avant acceptation annule uniquement la commande concernée et restitue exactement sa quantité au disponible, sans modifier les autres réservations. Le changement de commande, son historique et la restitution sont effectués dans une même transaction locale. Si l’écriture échoue, aucune restitution partielle n’est conservée.

Prête signifie que la quantité entière est préparée. Cela n’enregistre pas encore une remise au client, un départ, une consommation de stock ou un règlement. La remise ou le départ s’enregistre ensuite dans un parcours distinct et comptabilise la sortie une seule fois. Les livraisons partielles et le rapprochement restent à définir avec les contrats serveur.

## Cohérence du suivi acheteur

Le statut et l’historique sont communs aux deux vues. La liste acheteur classe Confirmée, En préparation et Prête dans En cours. Le détail affiche les changements et les précisions de suivi. Une demande de livraison reste une demande : marquer la commande Prête ne réserve pas de transporteur et ne fixe pas son tarif.

L’annulation autonome acheteur reste disponible avant acceptation. Après confirmation du producteur, elle est désactivée dans l’interface et refusée par le dépôt de simulation. Une annulation à ce stade doit être traitée selon des règles métier encore à valider ; aucun retour automatique de stock n’est inventé après acceptation.

Cette règle de prototype doit être validée avec les responsables métier et le Backend avant activation réelle, avec les règles d’expiration, de refus après acceptation, de frais et de consommation partielle.

## Historique, concurrence et compatibilité

Les commandes possèdent une version logique et une liste d’activités. Chaque activité conserve son identifiant, son état, sa date, son auteur, son rôle et sa précision éventuelle. L’interface ne propose ni modification ni suppression individuelle de ces écritures.

Les enregistrements créés avant cet incrément restent compatibles : l’absence de version vaut version 1, et les informations connues de création et d’annulation permettent de présenter leur historique initial. La première modification conserve ces informations et ajoute une activité. Le schéma IndexedDB reste en version 2, les nouveaux champs ne demandant pas de nouvel index.

La confirmation compare la version préparée et l’état courant dans la transaction. Une action périmée après annulation acheteur ou après modification dans un autre onglet est refusée. L’identifiant d’action déjà enregistré évite une deuxième activité en cas de réémission identique. Les autres onglets sont rafraîchis via le mécanisme partagé existant.

Les auteurs et dates sont ceux de la démonstration sur l’appareil. Le stockage local reste modifiable par son propriétaire et n’est pas un journal d’audit serveur immuable. La réinitialisation explicite efface ces commandes avec le reste de la simulation et conserve les brouillons producteur.

## Limites et raccordement

Les actions demandent une connexion déclarée par le navigateur et ne sont pas mises en file de synchronisation. Les pages producteur ne sont pas ajoutées au cache des navigations PWA. Aucune notification, aucun SMS, aucun e-mail et aucun paiement réel ne sont envoyés ou enregistrés.

Le raccordement aux API devra apporter la session du producteur, l’identifiant propriétaire réel, les permissions et les transitions autorisées. Les auteurs, horodatages, versions et quantités de confiance seront contrôlés côté serveur. Les clés d’idempotence, conflits, écritures transactionnelles et éventuelles notifications devront être vérifiés de bout en bout.

Les routes proposées dans le planning, notamment les actions de confirmation et de statut de commande, restent à figer dans OpenAPI. Les filtres client et constantes de profils de démonstration ne doivent pas être utilisés comme règles d’accès de production.

## Vérification de livraison

Build de production, TypeScript, ESLint et formatage validés. Les 86 tests Playwright passent dans Chrome : 18 vérifications producteur et 68 vérifications des parcours existants, sur mobile et ordinateur. Ils couvrent les transitions séquentielles, le suivi acheteur, la conservation du stock réservé, le refus motivé, les commandes d’un autre producteur, l’annulation concurrente, les doubles confirmations, l’échec transactionnel, le blocage hors connexion et la compatibilité des anciennes commandes.

Les captures des commandes reçues, du détail, de la confirmation, de la préparation et du statut Prête ont été inspectées. Les débordements sont contrôlés à 320 px. Les nouvelles routes répondent sur la prévisualisation locale. La recette sur téléphone physique et l’intégration aux API restent à réaliser avant le pilote.
