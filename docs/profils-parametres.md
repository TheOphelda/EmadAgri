# Profils et paramètres des espaces producteur et acheteur

## Parcours et interface

| Route                         | Écran                                                       |
| ----------------------------- | ----------------------------------------------------------- |
| `/profil`                     | Profil du producteur de démonstration                       |
| `/profil/parametres`          | Préférences et réinitialisation locale du profil producteur |
| `/acheteur/profil`            | Profil de l’acheteur de démonstration                       |
| `/acheteur/profil/parametres` | Préférences et réinitialisation locale du profil acheteur   |

Les entrées Profil côté producteur et Compte côté acheteur ouvrent ces pages. Une seule entrée de navigation reste active sur les pages de profil et de paramètres. Les accès aux notifications, règlements et parcours d’accès restent disponibles. Le producteur conserve les liens vers les brouillons et l’espace agent de démonstration.

Le dessin reprend la charte avec DM Sans locale, vert pétrole, cartes claires et une action orange pour enregistrer. Les informations sont regroupées par identité, coordonnées, préférences et accès au compte. Les formulaires utilisent des libellés explicites, des champs adaptés au téléphone et des retours de saisie accessibles. L’avatar représente les initiales du nom d’affichage ; aucun service de photo de profil n’est intégré.

## Informations modifiables et validation

Le nom d’affichage est obligatoire, de 2 à 100 caractères. Téléphone, e-mail, région, localité et adresse ou point de repère sont facultatifs. Le producteur peut renseigner sa structure ou coopérative. L’acheteur peut indiquer Particulier ou Professionnel ; un nom de structure de 2 à 150 caractères est demandé pour le type professionnel. Ce type déclaré ne confère pas une habilitation ni une vérification d’organisation.

Le téléphone reprend la convention du prototype : numéro sénégalais à neuf chiffres, avec ou sans préfixe +221 ou 00221. Un numéro valide est normalisé en +221 suivi des neuf chiffres. Cette validation de format ne vérifie pas la possession du numéro. L’e-mail est contrôlé à la saisie, sans envoi de message de vérification. Les champs facultatifs peuvent être effacés. Le passage d’un profil acheteur professionnel à particulier retire la structure de ce profil local.

Les coordonnées ne sont pas des identifiants de connexion vérifiés. L’adresse est une information de profil : sa modification ne remplace pas l’adresse d’une commande passée ou d’un formulaire de commande en cours. La connexion, la réinitialisation d’accès et l’inscription restent les écrans de démonstration existants.

## Identité et conservation des opérations

Les identifiants des deux profils de démonstration restent `PRODUCER-DEMO-01` et `BUYER-DEMO-01`. Le rôle du profil ne peut pas être modifié dans les formulaires. Les sauvegardes écrivent uniquement les champs de profil autorisés et n’écrivent ni lot, ni commande, ni mouvement, ni paiement, ni statut de lecture des notifications.

Le nom d’affichage personnalise le profil et l’accueil producteur. Il ne réécrit pas les noms, propriétaires ou auteurs des fixtures métier et des historiques existants. Les règles de propriété de la démonstration conservent leurs références canoniques ; changer le nom affiché ne doit pas faire disparaître des lots ou commandes. Le Backend devra utiliser des identifiants propriétaires et d’auteurs stables, avec noms de profil courants et éventuels instantanés historiques définis par le contrat métier.

Les profils producteur et acheteur sont séparés, même dans un même navigateur. La modification du profil d’un espace ne change pas celui de l’autre. Les coordonnées restent des informations fictives pour la recette et ne sont pas transmises à un serveur.

## Préférences appliquées

La préférence Notifications choisit la vue à l’ouverture du centre : Toutes ou Non lues. Les autres catégories restent consultables. Les événements, statuts de lecture et compteurs ne sont ni supprimés ni modifiés. Un filtre choisi pendant une consultation du centre conserve la priorité jusqu’à la prochaine ouverture de l’écran ; la préférence s’applique à une nouvelle ouverture.

Réduire les animations limite les transitions, animations et défilements animés dans l’espace consulté. La préférence est appliquée après sauvegarde et reste distincte entre producteur et acheteur. La réduction des mouvements demandée par le système d’exploitation demeure respectée, même lorsque le réglage local est désactivé.

Le français et le franc CFA (XOF) sont indiqués comme configuration actuelle de l’interface. Aucun changement de langue, traduction Wolof ou conversion monétaire n’est simulé. Les préférences sont locales au navigateur ; aucun envoi de SMS, e-mail ou push n’est activé par ces réglages.

## Persistance, conflits et réinitialisations

La base passe à la version logique Dexie 4, soit version native IndexedDB 40, avec la table `accounts`. Les profils utilisent leur identifiant stable, leur rôle, une version logique et un horodatage local. Les valeurs initiales sont proposées sans créer de record avant la première sauvegarde. La migration conserve les tables et données des versions précédentes, notamment les lectures de notifications.

Les écritures sont transactionnelles. Une version de profil modifiée dans un autre onglet empêche une sauvegarde périmée. Le formulaire conserve les saisies non enregistrées et propose de recharger les informations courantes explicitement. Une erreur de stockage n’est pas annoncée comme un succès. Les mises à jour sont diffusées aux autres onglets par le fournisseur de données partagé.

L’enregistrement hors connexion fonctionne localement, sans file de synchronisation ou statut de mise à jour serveur. Les pages de profil et de paramètres sont exclues du cache HTML PWA. Le cache devient `emad-agri-demo-shell-v4` pour retirer l’ancienne page publique de profil lors de l’activation du nouveau service worker. Une page déjà ouverte peut être modifiée hors réseau ; son rechargement sans connexion n’est pas garanti.

Réinitialiser ce profil local demande une confirmation dans l’interface. L’action restaure ses coordonnées et préférences de départ, sans toucher à l’autre profil, aux commandes, lots, règlements, lectures ou brouillons. La version du record est incrémentée, afin qu’un ancien formulaire ne puisse pas effacer la réinitialisation avec une version périmée. La réinitialisation métier depuis l’espace agent conserve également les profils et préférences : ces deux actions sont distinctes.

## Accès et sécurité

Le planning propose `GET /v1/me` et `GET, PATCH /v1/me/profile`. Les champs modifiables et le contrat de préférences restent à figer dans OpenAPI. Ces API ne sont pas appelées par le prototype.

L’interface ne stocke aucun mot de passe, code de validation, jeton de connexion ou moyen de paiement dans les profils. Elle ne prétend pas modifier un identifiant authentifié, confirmer une possession de téléphone, fermer une session serveur ou supprimer un compte réel. Les liens Se connecter, Créer un compte et Récupérer l’accès ouvrent les parcours existants. Aucun bouton de fausse déconnexion n’est ajouté.

Avant activation réelle, les API devront fournir l’identité issue de session, les permissions d’édition, les profils et préférences persistants, la validation des coordonnées, le changement sécurisé d’identifiants, la gestion des sessions et la politique de suppression. Les contrats doivent définir les versions de mise à jour, les champs historisés et le comportement multi-appareils. Les profils locaux et leur type professionnel ne doivent pas devenir des autorisations de production.

## Recette

Validation : 168 tests Playwright réussis dans Chrome, dont 16 vérifications des profils et paramètres et 152 vérifications des parcours précédents, sur mobile et ordinateur. Le build de production, TypeScript, ESLint et le formatage sont validés.

Les contrôles couvrent les deux espaces, la validation des coordonnées, la normalisation du téléphone, le profil professionnel, l’effacement des champs facultatifs, la persistance, les conflits entre onglets, les préférences appliquées, la réduction des animations par espace, les sauvegardes hors connexion, l’échec d’écriture et la migration. Les tests comparent les données métier avant et après une édition ou une réinitialisation de profil. Les captures sont contrôlées sur mobile et ordinateur, avec vérification des débordements à 320 px. La recette sur téléphone physique et le raccordement aux comptes réels restent à réaliser.
