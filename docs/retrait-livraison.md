# Retrait et livraison des commandes prêtes

## Parcours disponibles

Les écrans existants `/producteur/commandes/[id]` et `/commandes/[id]` présentent le suivi selon le rôle, sans nouvelle navigation. Les commandes prêtes créées précédemment restent utilisables.

Pour un retrait, le producteur enregistre le lieu de remise, une référence facultative de bon et confirme la remise de toute la quantité. La commande passe en « Remise à confirmer ». L’acheteur confirme ensuite avoir reçu la totalité : le statut devient « Retirée ».

Pour une livraison, le producteur propose le responsable du transport, les frais entiers en FCFA et éventuellement un créneau à l’heure du Sénégal. Le nom du partenaire est obligatoire si le transport est confié à un partenaire. Saisir explicitement 0 permet une livraison offerte. La destination est celle indiquée à la commande.

L’acheteur accepte l’organisation et les frais, ou demande une modification motivée. Toute nouvelle proposition révoque l’accord précédent. Le départ n’est disponible qu’après accord sur la proposition courante. Une fois le départ enregistré, la commande est « En livraison » ; seul l’acheteur peut confirmer sa réception complète, donnant le statut « Livrée ».

Les listes distinguent les commandes en cours, les réceptions attendues et les réceptions confirmées. L’historique commun conserve les propositions, accords, demandes de modification, sorties et réceptions avec leur auteur et leur date de démonstration.

## Règles de stock et règlement

La remise au retrait ou le départ en livraison représente le moment où les produits quittent le producteur. Une transaction unique écrit la sortie dans le journal, diminue le stock physique et retire la même quantité des réservations. Le disponible, déjà réduit lors de la réservation, ne subit donc pas une deuxième réduction. Exemple : physique 2 000 kg, réservé 1 000 kg, sortie de commande 500 kg → physique 1 500 kg, réservé 500 kg, disponible toujours 1 000 kg.

La confirmation de réception ne crée aucune nouvelle sortie. Les calculs utilisent des grammes entiers, sans stock négatif. Les contrôles portent sur le lot vérifié, sa propriété, la cohérence du réservé et la version de commande. Les actions possèdent une clé d’idempotence ; une validation périmée exige de relire l’état courant. Si l’écriture du journal échoue, toute la transaction est annulée.

Réception et règlement sont distincts. Accepter les frais ou confirmer la réception n’enregistre aucun paiement. Le [suivi des paiements et règlements](paiements-reglements.md) conserve séparément les versements déclarés et constatés. Des règlements actifs de transport protègent le tarif contre une modification sans régularisation. Il n’existe pas encore d’état « terminée » après rapprochement financier.

## Limites et raccordement Backend

Il s’agit d’une simulation IndexedDB locale partagée entre les onglets de la même origine, sans transport réel, géolocalisation, notification, paiement ou preuve de remise vérifiée. Le responsable de transport et la référence du bon sont des saisies déclaratives. L’indicateur de connexion du navigateur bloque les mutations hors connexion ; il ne vérifie pas la disponibilité d’un serveur.

Le schéma de base reste en version 2 : les champs de livraison, sortie et réception sont facultatifs. Le journal de stock accepte désormais `order_out`, lié à la commande et à l’auteur producteur. La réinitialisation de la simulation efface ces écritures avec les autres commandes et mouvements.

Avant le pilote, valider les règles de remise réelle, d’identification du bénéficiaire, de responsabilité du transport, de délais, d’échec de livraison, de réception partielle, de retour et de litige. Ces cas ne sont pas automatisés : une quantité incomplète ne doit pas être confirmée comme reçue.

Le Backend devra fournir des commandes métier de proposition, accord, demande de modification, remise, départ et réception, avec authentification par rôle et propriétaire, contrôle serveur de version, idempotence et transaction stock/journal/commande. Les auteurs, horodatages, prix et quantités de confiance doivent provenir du serveur. Les champs de preuve et les contrats OpenAPI restent à convenir avec les responsables métier.

## Recette

La suite de régression compte 98 tests Playwright réussis dans Chrome : 12 vérifications du retrait et de la livraison et 86 vérifications des parcours précédents, aux formats mobile et ordinateur. Le build de production, TypeScript, ESLint et le formatage sont contrôlés avec cette livraison.

Les tests de navigateur couvrent le retrait et la réception distincts, les frais et leur accord, les modifications concurrentes, la livraison offerte explicite, les doubles remises, les quantités au gramme, l’annulation transactionnelle en cas de stockage indisponible et le blocage hors connexion. Les parcours sont exécutés aux formats mobile et ordinateur ; les captures et le débordement à 320 px sont également contrôlés. La recette sur téléphone physique et la validation des API restent à réaliser.
