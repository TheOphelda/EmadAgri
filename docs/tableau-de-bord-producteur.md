# Tableau de bord producteur

## Accès et présentation

La page d’accueil `/`, accessible par l’onglet Accueil, devient le tableau de bord du producteur de démonstration Moussa Ndiaye. Elle remplace la bannière promotionnelle et le catalogue d’accueil par une synthèse opérationnelle. Les accès à la déclaration d’un lot, au marché, aux commandes, aux lots et aux règlements restent disponibles.

Le dessin reprend la charte : DM Sans, vert pétrole, orange pour l’action principale, fond clair et séparations légères. Les indicateurs restent lisibles sur téléphone ; les sections de suivi et de règlements se placent côte à côte sur ordinateur. Le stock comporte une barre représentant les parts disponible et réservée, accompagnée des quantités textuelles. Aucun taux de croissance, chiffre d’affaires prévisionnel ou comparaison inventée n’est affiché.

## Définition des indicateurs

| Indicateur                  | Source et règle                                                                                                                                                       |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ventes réceptionnées        | Somme des montants bruts des produits des commandes dont la réception est confirmée (`delivered`). Le transport est exclu. Il ne s’agit pas d’une clôture comptable.  |
| Volume réceptionné          | Somme en kg des quantités de ces commandes, avec leur nombre. Les additions de quantités utilisent des grammes entiers.                                               |
| Encaissements produits      | Somme des versements affectés aux produits et confirmés dans la démonstration. Les acomptes sont inclus ; les déclarations en attente et les refus sont exclus.       |
| Transport constaté          | Somme distincte des versements confirmés affectés au transport. Ce montant n’est pas ajouté aux encaissements produits et ne représente pas un revenu net producteur. |
| Produits restant à régler   | Solde actuel des commandes acceptées : montant des produits moins versements produits confirmés.                                                                      |
| Transport restant à régler  | Solde actuel des frais de transport acceptés, moins versements transport confirmés. Les frais non convenus sont exclus et signalés.                                   |
| Versements à vérifier       | Montant et nombre des déclarations encore en attente. Elles ne diminuent pas les soldes.                                                                              |
| Disponible vérifié          | Stock physique vérifié moins réservations, uniquement sur les lots du producteur.                                                                                     |
| Réservé et physique vérifié | Valeurs actuelles des lots vérifiés. Les lots déclarés non vérifiés et les brouillons sont exclus de ces totaux.                                                      |

Une réservation et une préparation ne sont pas comptées comme des ventes réceptionnées. Une remise ou un départ provoque une sortie de stock, mais ne devient une vente réceptionnée qu’après confirmation de réception par l’acheteur. Un acompte peut donc apparaître avant toute vente réceptionnée. Ces distinctions expliquent pourquoi ventes, encaissements et stock ne se déduisent pas directement les uns des autres.

La commission demeure à paramétrer et le montant net producteur n’est pas calculé. Les commandes et lots d’autres producteurs sont exclus de tous les agrégats et des listes de suivi. La réservation initiale des fixtures de stock n’est pas transformée artificiellement en commande ou en vente.

## Périodes et suivi courant

Les boutons Toute l’activité, 7 jours et 30 jours filtrent les ventes par date de réception et les encaissements par date de constat. Les périodes utilisent des jours calendaires à l’heure du Sénégal, aujourd’hui inclus. Les horodatages futurs ne sont pas comptés. Les anciennes écritures sans date valide restent incluses dans Toute l’activité et sont exclues des fenêtres datées, avec une indication explicite ; aucune date n’est inventée.

Le regroupement des ventes par produit suit la même période. Le stock, les tâches et les soldes restent une situation actuelle sur toutes les périodes ; le libellé de chaque section le précise. Les trois dernières commandes sont classées par création, indépendamment du filtre de période, et leur état logistique et financier est consultable.

Le bloc À suivre maintenant distingue les commandes à confirmer, à préparer, prêtes et en attente de réception, ainsi que les versements à vérifier. Lorsqu’une catégorie ne contient qu’une commande, son accès ouvre directement cette fiche. Pour plusieurs commandes, il ouvre la liste où les filtres existants sont disponibles.

Le détail du stock distingue les lots vérifiés et non vérifiés. Un stock épuisé, entièrement réservé ou disponible en dessous du minimum de commande du lot est signalé textuellement. Aucun seuil d’alerte commercial arbitraire n’est ajouté.

## Données, connexion et limites

Le tableau de bord lit la même base IndexedDB que les écrans agent, acheteur et producteur. Il ne crée aucune vente, sortie ou écriture financière. Les mises à jour et réinitialisations de la simulation sont répercutées entre onglets via le mécanisme de rafraîchissement existant. Les chiffres ne s’affichent qu’après lecture réussie ; une erreur de stockage masque les indicateurs et propose de réessayer.

Le tableau de bord déjà ouvert reste consultable sans connexion, avec une indication de lecture locale. Sa navigation HTML est exclue du cache PWA, comme les autres vues financières. La version du cache passe à `emad-agri-demo-shell-v2` pour retirer l’ancienne page d’accueil mise en cache lors de l’activation du nouveau service worker. Le rechargement du tableau de bord sans réseau n’est pas garanti. Les brouillons conservent leur parcours hors connexion existant.

Ces données sont celles de l’appareil et ne constituent ni une situation bancaire, ni un revenu net, ni une comptabilité officielle. Aucun rapprochement habilité ou remboursement n’est ajouté par ce tableau de bord.

## Raccordement Backend et recette

Validation : 126 tests Playwright réussis dans Chrome, dont 12 vérifications du tableau de bord et 114 vérifications des parcours précédents, sur mobile et ordinateur. Le build de production, TypeScript, ESLint et le formatage sont validés.

Le planning propose `GET /v1/dashboard` pour les indicateurs filtrés. Cette route reste à définir dans OpenAPI ; elle n’est pas appelée par la démonstration.

Les API devront fournir l’identité et les permissions du producteur, les indicateurs agrégés et leurs définitions, les soldes et frais de confiance, les dates serveur et les périodes de référence. Pour de grands volumes, les agrégats, le regroupement par produit et les dernières commandes doivent être calculés et paginés côté serveur. Les filtres de démonstration côté client ne constituent pas une autorisation d’accès.

La recette vérifie les états initiaux, les données du seul producteur, la séparation entre réservation, acompte, remise et réception, les mises à jour entre onglets, la réinitialisation, les bornes de période, le transport séparé, les annulations, les anciennes écritures sans date, les erreurs de lecture et la consultation hors connexion. Les captures sont contrôlées sur mobile et ordinateur, avec une vérification à 320 px. La recette sur téléphone physique et l’intégration API restent à réaliser.
