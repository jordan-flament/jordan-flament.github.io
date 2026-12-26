# Portfolio de Jordan Flament

Portfolio statique moderne, éditable sans toucher au code grâce à **Pages CMS** et déployé automatiquement sur **GitHub Pages**.

## ✏️ Modifier le contenu (zéro code)

1. Rendez-vous sur [app.pagescms.org](https://app.pagescms.org) et connectez-vous avec votre compte GitHub.
2. Sélectionnez le dépôt `jordan-flament/jordan-flament.github.io`.
3. Vous accédez directement à des formulaires visuels pour :
   - **Profil & Contact** (`content/profile.json`)
   - **Compétences** (`content/skills.json`)
   - **Parcours (Formations & Expériences)** (`content/parcours.json`)
   - **WorldSkills** (`content/worldskills.json`)
   - **Projets** (`content/projects/*.md`) — ajoutez ou modifiez des projets librement !
4. À chaque enregistrement, GitHub Actions met automatiquement le site en ligne en ~30 secondes.

## 🏗️ Architecture

```
├── .pages.yml                     # Schéma d'édition Pages CMS
├── .nojekyll                      # Désactive Jekyll sur GitHub Pages
├── .github/workflows/deploy.yml   # Build + déploiement auto sur gh-pages
├── scripts/build-projects-index.mjs # Compile les projets Markdown en JSON
├── index.html                     # Point d'entrée
├── css/style.css                  # Design system (mode sombre & clair)
├── js/
│   ├── app.js                     # Rendu dynamique + routage #projet/<slug>
│   ├── markdown.js                # Convertisseur Markdown léger et sécurisé
│   └── network.js                 # Animation réseau interactive
├── content/                       # Toutes les données (JSON + Markdown)
└── images/                        # Photos, logos et CV
```
