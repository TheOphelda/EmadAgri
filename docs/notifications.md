# Notifications des commandes et paiements

## Accès et présentation

Le centre producteur remplace les anciens exemples sur `/notifications`. Le centre acheteur se trouve sur `/acheteur/notifications`. Une cloche dans l’en-tête ouvre le centre correspondant à l’espace consulté. Le compteur représente les notifications non lues ; aucune pastille fixe n’est affichée en l’absence de notification. Le compteur visuel est plafonné à 99+, tandis que son libellé accessible conserve le nombre complet.

La cloche reste distincte de l’accès aux commandes et n’est pas ajoutée pendant la préparation d’une réservation. Les navigations inférieures conservent leurs cinq entrées producteur et quatre entrées acheteur. Aucun centre agent n’est ajouté par cet incrément.

Les listes reprennent la charte avec fond clair, vert pétrole pour les éléments non lus, icônes discrètes et accents orange pour le compteur. Les filtres Toutes, Non lues, Commandes et Paiements facilitent la consultation. Les notifications sont classées par date d’événement décroissante ; vingt lignes sont affichées initialement, avec un bouton pour afficher la suite. Les références, dates et statuts de lecture restent textuels et lisibles sur mobile.

## Événements et destinataires

| Événement enregistré                                                            | Destinataire                                        |
| ------------------------------------------------------------------------------- | --------------------------------------------------- |
| Nouvelle réservation par un acheteur                                            | Producteur du lot                                   |
| Annulation de réservation par l’acheteur                                        | Producteur                                          |
| Confirmation, préparation, commande prête ou refus producteur                   | Acheteur de la commande                             |
| Proposition d’organisation et de frais de livraison                             | Acheteur                                            |
| Accord ou demande de modification de livraison par l’acheteur                   | Producteur                                          |
| Remise au retrait ou départ en livraison enregistré                             | Acheteur                                            |
| Réception confirmée par l’acheteur                                              | Producteur                                          |
| Versement déclaré par l’acheteur                                                | Producteur, pour vérification dans la démonstration |
| Encaissement saisi, versement confirmé ou déclaration refusée par le producteur | Acheteur                                            |

Les actions effectuées dans son propre rôle restent dans l’historique de commande et ne produisent pas une notification supplémentaire à soi-même. L’espace producteur ne reçoit que les événements de ses commandes ; l’espace acheteur peut recevoir ceux de plusieurs producteurs, uniquement pour ses propres commandes. Les événements d’acheteur dont l’auteur ne correspond pas à celui de la commande sont ignorés.

Les messages proviennent des activités réellement enregistrées dans la simulation, après réussite des transactions existantes. Il n’existe pas de liste de messages ajoutés arbitrairement à l’ouverture. Une clé stable combine espace, destinataire, commande et activité. Une activité identique réémise ou présente deux fois dans une même commande n’ajoute pas de deuxième notification. Les lectures et rechargements ne créent pas d’événement métier.

Les notifications sont des événements historiques : elles ne remplacent pas l’état actuel de la commande. Les commandes, paiements et propositions continuent d’exiger leurs formulaires et confirmations propres. Lire une notification de remise ne confirme pas la réception ; lire une déclaration de versement ne confirme pas son encaissement.

## Lecture, navigation et concurrence

Ouvrir une notification non lue enregistre sa lecture puis ouvre la fiche de commande. Un événement de paiement pointe vers la section `#reglements`. Les boutons Marquer lue et Marquer non lue permettent de changer ce statut explicitement. Une notification déjà lue s’ouvre sans réécrire son horodatage de lecture.

Tout marquer comme lu porte sur l’ensemble des notifications non lues connues dans l’espace au moment du clic, y compris celles d’une autre catégorie ou au-delà des vingt premières lignes affichées. Les nouveaux événements arrivant ensuite restent non lus. Les statuts de lecture producteur et acheteur sont séparés. Ils sont conservés sur l’appareil et propagés entre ses onglets.

Une transaction vérifie que chaque identifiant demandé appartient au centre courant puis écrit uniquement les statuts de lecture. Elle ne modifie ni version de commande, ni quantité, ni solde, ni historique métier. Les opérations de lecture sont idempotentes ; plusieurs onglets appliquant le même état ne créent pas de doublon. En cas de changements opposés, l’état de la dernière transaction reste celui de la simulation locale.

Un échec d’écriture n’est pas annoncé comme une lecture réussie. Une erreur reste visible et l’accès à la fiche peut être proposé sans enregistrer la lecture. Le marquage lu/non lu est possible hors connexion sur un centre déjà ouvert ; il reste local, sans mise en file vers un serveur. L’ouverture ou le rechargement d’une fiche hors réseau n’est pas garanti.

## Données et compatibilité

La table `notificationReads`, introduite en version logique Dexie 3 (version native IndexedDB 30), conserve identifiant, espace et horodatage de lecture. Elle reste présente en version logique 4 (native 40), qui ajoute les profils locaux. Les installations précédentes en version logique 2 utilisent la version native 20. La migration conserve lots, commandes, mouvements, règlements et lectures. La réinitialisation métier efface les statuts de lecture avec les commandes et conserve les profils locaux.

La cloche et les pages partagent désormais un même fournisseur de données au sein d’un onglet. Cela évite des lectures indépendantes et garde les compteurs cohérents avec les fiches. Ce fournisseur n’est pas monté sur les formulaires d’accès. Les événements de changement et la reprise de visibilité déclenchent le rafraîchissement existant entre onglets.

Les activités enregistrées avant cet incrément peuvent apparaître comme non lues après la migration, avec leur date historique. Pour une ancienne commande sans activités, seules sa création connue et une annulation datée avec auteur explicite sont représentées. Aucun changement de préparation, réception ou paiement n’est reconstitué à une date inventée. Une date absente ou invalide est indiquée comme non renseignée.

Les deux centres sont exclus du cache HTML de navigation PWA. Le cache courant `emad-agri-demo-shell-v4` exclut également les profils ; les anciennes versions sont retirées lors de l’activation du service worker mis à jour. La base de lecture locale et les ressources statiques ne constituent pas une garantie de livraison de messages.

## Limites et raccordement Backend

Il s’agit de notifications internes de démonstration sur l’appareil. Aucun SMS, e-mail ou message push n’est envoyé. Aucun abonnement push, permission de notification système ou service de diffusion externe n’est activé. Les compteurs ne prouvent pas une remise de message, une lecture sur un autre appareil ou un accusé de réception bancaire.

Le Backend devra fournir des notifications persistantes par destinataire authentifié, avec identifiant d’événement stable, type, date serveur, référence métier et autorisations. Il devra définir la récupération et la pagination, le compteur non lu, les mutations de lecture, la lecture en masse et sa borne d’événements, la rétention et les éventuels canaux externes. La création d’événement doit être cohérente avec la transaction métier et les réémissions doivent rester idempotentes. Les profils de démonstration et filtres client ne constituent pas une autorisation serveur.

## Recette

Validation : 152 tests Playwright réussis dans Chrome, dont 14 vérifications des notifications et 138 vérifications des parcours précédents, sur mobile et ordinateur. Le build de production, TypeScript, ESLint et le formatage sont validés.

Les scénarios couvrent les centres vides, les compteurs, les destinataires de commande et de paiement, la lecture séparée par espace, les liens profonds, les doublons d’événement, les changements entre onglets, la pagination, la lecture en masse, les nouveaux événements encore non lus, l’annulation transactionnelle en cas d’échec de stockage, le marquage hors connexion, la réinitialisation et la migration depuis les données précédentes. Les tests comparent les données métier avant et après lecture. Le rendu est contrôlé sur mobile et ordinateur, avec vérification du débordement à 320 px. La recette sur téléphone physique et les API de notifications restent à réaliser.
