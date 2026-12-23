# Audit transversal du Frontend

## Périmètre et méthode

La revue couvre les espaces producteur, acheteur et agent : tableaux de bord, catalogue, déclaration et brouillons, réservations, commandes, préparation, retrait et livraison, règlements, notifications, profils, préférences et écrans d’accès. Les pages hors connexion et introuvable sont également contrôlées.

Les parcours métier existants restent couverts par leurs tests. Une suite `apps/web/tests/quality.spec.ts` ajoute les contrôles transversaux : structure des pages, navigation active, erreurs JavaScript, accessibilité automatisée avec axe, absence de débordement à 320 px, taille des textes des champs et navigation au clavier. Les écrans principaux sont aussi vérifiés à 360, 430, 768 et 1 024 px, en complément des projets mobile à 390 px et ordinateur à 1 440 px. Des captures permettent la revue visuelle.

Les vérifications d’accessibilité s’appuient sur les règles automatisables des [WCAG 2.2](https://www.w3.org/TR/WCAG22/), notamment le [réagencement du contenu](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) et les [cibles tactiles](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum). Les liens de navigation et actions isolées corrigés visent une hauteur utile d’au moins 44 px. Ce contrôle automatisé et la revue visuelle ne constituent pas une certification de conformité.

## Corrections apportées

| Défaut observé                                                                                   | Correction et effet                                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Un décrément de 75 kg à 25 kg alors que le minimum est de 50 kg                                  | Le sélecteur borne ses incréments au minimum et au disponible, y compris après une saisie libre avec virgule. Les règles métier de réservation continuent de valider la saisie.                              |
| Brouillons non actualisés dans un autre onglet déjà ouvert                                       | Abonnement Dexie `liveQuery` avec nettoyage à la fermeture du composant : création, modification et suppression se reflètent sans rechargement.                                                              |
| Contrastes insuffisants dans les pieds de page, le libellé d’espace et les étapes de préparation | Textes secondaires harmonisés sur une couleur plus lisible.                                                                                                                                                  |
| Texte sombre sur le bouton vert de la page introuvable                                           | Suppression d’un style global de lien qui écrasait la couleur du composant Button.                                                                                                                           |
| Contraste trop faible du bouton orange au survol                                                 | Couleur de survol ajustée ; les textes restent anthracite.                                                                                                                                                   |
| Réinitialisation globale de police écrasant la graisse des boutons                               | Suppression de la règle redondante pour laisser les styles du composant s’appliquer.                                                                                                                         |
| Explications placées directement dans les listes de définitions des indicateurs                  | Description intégrée dans chaque définition : structure HTML valide et chiffres inchangés.                                                                                                                   |
| Logo invisible encore accessible au clavier sur ordinateur                                       | L’élément de marque masqué n’est plus un arrêt de tabulation. Le logo de la barre latérale reste accessible.                                                                                                 |
| Contrôles difficiles à atteindre au clavier sous la navigation mobile                            | Marge de défilement adaptée à la barre fixe et aux zones de sécurité ; suppression du défilement animé global qui retardait la visibilité du focus.                                                          |
| Navigation et messages variables selon les écrans                                                | Libellé Commandes cohérent entre mobile et ordinateur ; accueil actif dans le centre de notifications ; logo agent renvoyant vers son espace ; messages hors connexion adaptés aux profils et notifications. |
| Liens isolés trop petits et champs de recherche à 14 px                                          | Hauteur utile augmentée, champs de recherche à 16 px, focus visible sur les volets dépliables et la navigation sombre.                                                                                       |
| Dégradés SVG réutilisant le même identifiant                                                     | Identifiants React `useId` distincts pour chaque illustration de produit.                                                                                                                                    |

La suppression d’un brouillon conserve également un point de reprise au clavier sur le titre Mes brouillons. Les bordures de cartes, tailles de titres, espacements de profils et notifications ainsi que les pieds de page sont harmonisés.

L’illustration de connexion n’est plus préchargée lorsqu’elle est masquée sur mobile. Elle conserve le chargement différé natif de Next Image et une taille adaptée au point de rupture ; son conteneur est positionné sur tous les formats pour éviter les avertissements de rendu. Les cartes des tableaux de bord ne s’étirent plus artificiellement à la hauteur de la carte voisine lorsqu’elles contiennent peu de données.

## Choix de design et de rédaction

La palette, le logo et la police DM Sans reprennent la charte fournie : vert pétrole `#006B6C`, orange `#FF6500`, anthracite `#252629` et crème `#F4EBE0`. Le vert guide la navigation, l’orange distingue les actions principales et les statuts restent accompagnés de texte. Aucun indicateur fictif supplémentaire n’est ajouté.

Les messages génériques sont remplacés par des indications concrètes. Le grand bloc promotionnel agent devient un accès compact aux contrôles du secteur. Le slogan décoratif de la barre latérale est retiré. Les explications de calcul et l’aide aux brouillons restent consultables dans des volets dépliables, afin de donner la priorité aux chiffres et aux actions. Le repère global de démonstration reste visible.

Les titres et composants restent sobres : pas de nouvel effet décoratif, de témoignage inventé, de promesse commerciale ou de bouton sans fonction. Les montants restent en FCFA, les quantités en kilogrammes ou tonnes et les numéros acceptent le préfixe sénégalais +221.

## Validation et limites

Résultat : 232 tests Playwright réussis, soit 168 vérifications des parcours existants et 64 contrôles transversaux sur mobile et ordinateur. Après les derniers ajustements du chargement d’image et des cartes, les 78 contrôles des écrans d’accès et de qualité ont été relancés avec succès. Aucun défaut couvert par les règles axe sélectionnées n’est relevé sur les scénarios contrôlés. Le build de production, TypeScript, ESLint et le formatage sont validés.

La recette s’exécute sur le build de production avec Chrome, dans des contextes de test séparés des données du navigateur utilisé pour la démonstration. Elle couvre aussi les écrans remplis : récapitulatif de commande, confirmation producteur, déclaration de versement, notifications et édition du profil.

Les comptes, stocks, commandes et règlements restent ceux du prototype local. Aucun paiement, compte authentifié, SMS ou envoi externe n’est activé par cet audit. Les données métier existantes sont conservées.

La validation sur téléphone physique, Safari iOS, lecteur d’écran et réseau mobile réel reste à effectuer avant un pilote terrain. Les intégrations Backend et la mesure des performances avec de gros volumes ne peuvent pas être validées avec les seuls jeux de démonstration. L’absence de violation détectée par axe ne suffit pas à démontrer une conformité WCAG complète.
