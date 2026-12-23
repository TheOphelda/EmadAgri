# Conventions de contribution

- Branches courtes et descriptives : `feat/frontend-mobile`, `fix/catalogue`, `docs/planning`.
- Commits décrivant le changement livré : `feat: ...`, `fix: ...`, `docs: ...`.
- Les livrables, documents, métadonnées et messages de contribution portent l’identité du projet EMAD AGRI. Ne pas ajouter de signature ou d’attribution à un outil de rédaction ou de développement.
- Ne pas committer de secrets, de données personnelles réelles, de dépendances installées ni de fichiers de build.
- Conserver les mentions et licences requises pour les ressources et dépendances tierces.
- Avant proposition d’intégration : `npm run typecheck`, `npm run lint`, `npm run build`, puis les tests de parcours concernés.
- Les données de démonstration doivent rester identifiables et séparées des réponses de l’API. Une action locale ne doit jamais être annoncée comme une opération serveur réussie.

Le périmètre fonctionnel et les livrables hebdomadaires sont décrits dans [le planning technique](docs/planning-technique-front-backend-1-mois.md).
