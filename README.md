# À table Drive

Application React Native avec Expo pour préparer les repas de la semaine, suivre les ingrédients à la maison et calculer la liste de courses.

## Prérequis

- **Node.js 22.18 ou plus récent** pour lancer Expo et les outils JavaScript. Installe la version LTS depuis [nodejs.org](https://nodejs.org/). npm est fourni avec Node.js.
- **Git** pour enregistrer les changements et les envoyer sur GitHub. Installe Git for Windows depuis [git-scm.com](https://git-scm.com/download/win).
- **pnpm** pour installer les dépendances en respectant le fichier `pnpm-lock.yaml`. Après Node.js, active Corepack avec `corepack enable`, puis vérifie `pnpm --version`. Si Corepack n'est pas disponible, installe pnpm avec `npm install --global pnpm`.

Android Studio est facultatif si tu testes sur un téléphone Android avec Expo Go. Pour ouvrir l'application sur PC, un navigateur moderne suffit. Pour construire localement une application iOS native, il faut un Mac avec Xcode.

## Démarrer l'application

Dans PowerShell, depuis le dossier du projet :

```powershell
pnpm install
pnpm web
```

Pour le téléphone, lance `pnpm start`, installe Expo Go sur le téléphone, puis scanne le QR code affiché par Expo. Le téléphone et le PC doivent pouvoir communiquer sur le même réseau.

## Sauvegarder sur GitHub

Le dépôt distant créé pour ce projet est `https://github.com/LucasBertrandOclock/RN-PCA.git`. Depuis le dossier du projet, après avoir installé Git et configuré son accès GitHub :

```powershell
git init
git add .
git commit -m "Initialise À table Drive"
git branch -M main
git remote add origin https://github.com/LucasBertrandOclock/RN-PCA.git
git push -u origin main
```

Si `origin` existe déjà, utilise `git remote set-url origin https://github.com/LucasBertrandOclock/RN-PCA.git` à la place de `git remote add origin`.

## État actuel

Les données de recettes, du stock et du planning sont conservées sur l'appareil dans le stockage local. La création de recette par chat est une aide locale qui extrait les lignes d'ingrédients d'un texte structuré. Elle n'appelle pas encore de modèle d'IA. Le lien du Drive favori peut être mémorisé, mais la connexion au compte Leclerc et le remplissage automatique de son panier restent à développer et à valider.
