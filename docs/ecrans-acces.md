# Écrans de connexion, inscription et récupération

## Périmètre livré

Les écrans prolongent les mockups mobiles des pages 36 à 41 de la charte EMAD AGRI : logo fourni, vert pétrole, accents orange, crème, DM Sans, grandes cibles tactiles et libellés en français. Les formulaires d’accès n’étant pas détaillés dans les mockups, leur composition applique ce langage graphique aux fonctions du cahier développeur V1.1, section 6.1.

| Route                  | Parcours                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------ |
| `/connexion`           | Téléphone, mot de passe, affichage/masquage du mot de passe, lien de récupération et inscription |
| `/inscription`         | Étape 1 : choix du profil ; étape 2 : informations, mot de passe et confirmation                 |
| `/mot-de-passe-oublie` | Saisie du téléphone, contrôle local et information sur la récupération non activée               |
| `/profil`              | Profil local modifiable et liens vers les parcours d’accès ; aucun compte serveur modifié        |

L’inscription présente uniquement les profils producteur, acheteur particulier et acheteur professionnel. Le nom de structure est demandé pour ce dernier. Les rôles agent, commercial et administrateur ne sont jamais proposés en inscription publique.

## Proposition à confirmer avec le Backend

La méthode de connexion n’a pas encore été figée dans le contrat commun. Le frontend propose téléphone sénégalais et mot de passe, sans OTP dans cet incrément. Cela ne valide pas la stratégie d’authentification de production.

La saisie accepte neuf chiffres, avec espaces, parenthèses ou tirets, et les formes préfixées `+221` ou `00221`. Le normaliseur retourne une forme `+221` suivie des neuf chiffres. Cette validation de forme ne prouve ni l’attribution, ni l’existence, ni la possession du numéro ; ces contrôles relèvent du service approprié.

Pour la création de compte, le prototype demande un nom complet, le nom de structure pour un acheteur professionnel, le téléphone, un mot de passe d’au moins 12 caractères et sa confirmation. Les maxima sont de 100 caractères pour le nom, 150 pour la structure et 128 pour le mot de passe. Ce sont des conventions d’interface à aligner sur le contrat et la politique serveur. La connexion ne réapplique pas le minimum de création à un compte existant.

Le profil sélectionné est une demande de type de compte ; il n’est pas une permission. Le serveur devra autoriser les types publics et appliquer les éventuelles validations manuelles sans accepter une élévation de privilèges envoyée par le client.

## Comportement actuel, sans API

Les formulaires vérifient les champs au clic sur leur action principale, associent les erreurs aux champs et placent le focus sur la première saisie invalide. L’inscription conserve les informations en mémoire lors du retour entre étapes.

Une saisie valide affiche une information indiquant que le service n’est pas encore activé. Elle ne déclenche aucune requête d’authentification, ne crée aucun compte et aucune session, et n’envoie aucun SMS. Aucun message n’annonce un accès réussi ou un compte inexistant. Le mot de passe et sa confirmation sont effacés de l’état du formulaire après cette action valide.

Les identifiants restent dans l’état temporaire des composants ; ils ne sont pas écrits dans localStorage, sessionStorage, IndexedDB, les URL, les journaux ou les cookies applicatifs. L’autocomplétion standard du navigateur reste autorisée pour les gestionnaires de mots de passe. Aucun mode de connexion fictive ne donne accès à des données réelles.

Les routes d’accès sont absentes de la liste de cache du service worker. Une coupure réseau est signalée ; l’accès au compte nécessitera une connexion. Les espaces de démonstration existants restent visitables depuis les liens d’exploration. Les routes métier du prototype n’ont pas encore de garde d’authentification et ne constituent donc pas des espaces protégés.

## Raccordement à réaliser

1. Figer les DTO OpenAPI et la méthode téléphone/e-mail, mot de passe ou OTP. Ne pas transformer les types du formulaire en contrat serveur implicite.
2. Définir les réponses de `POST /v1/auth/login` et `POST /v1/auth/register`, les états de compte et les erreurs de validation. Ajouter les états de chargement et empêcher les soumissions concurrentes lors du raccordement asynchrone.
3. Choisir le mécanisme de session et la protection CSRF adaptée. Si la stratégie web utilise un cookie de session, utiliser un cookie serveur HttpOnly avec les attributs appropriés ; ne pas stocker de jeton de session dans le stockage des brouillons.
4. Vérifier la possession du contact et traiter les comptes à valider sans ouvrir prématurément de session active. Les textes et l’éventuel écran OTP dépendront du service réellement disponible.
5. Implémenter la récupération via les contrats `forgot-password` et `reset-password`, avec une réponse générique ne révélant pas si un compte existe. Aucun écran de code SMS n’est simulé ici.
6. Relier le profil réel, la déconnexion, l’expiration, les gardes de routes et la séparation des données locales par compte. Les permissions restent contrôlées sur le serveur pour chaque opération.

Les pages et le client HTTP existant sont séparés : l’activation de l’API exigera une modification explicite du flux. Une variable d’environnement seule ne met pas en production un service d’authentification.

## Recette

Vérification de cet incrément : build de production et contrôle TypeScript réussis, ESLint et formatage validés. Les 30 parcours Playwright passent dans Chrome : 14 vérifications des écrans d’accès et 16 parcours existants, sur les formats mobile et ordinateur. Les trois nouvelles routes répondent également en HTTP 200 sur la prévisualisation locale.

Les tests Playwright vérifient les erreurs et leur focus, les formes de téléphone acceptées, l’affichage du mot de passe, les trois types de compte, le retour entre étapes, les champs professionnels, la confirmation du mot de passe, l’absence de faux succès, la récupération et les routes exclues du cache PWA. Les écrans sont contrôlés aux formats mobile et ordinateur, avec recherche de débordement à 320 px.

La validation sur appareils réels reste nécessaire pour le clavier téléphonique, le gestionnaire de mots de passe, le zoom, le lecteur d’écran et les coupures réseau. Le document de planning continue de distinguer interface, intégration API et fonctionnalité livrée de bout en bout.
