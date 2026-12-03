# DevToolkit

Boîte à outils gratuite et open source pour développeurs. Tout fonctionne **dans votre navigateur** : aucune donnée n'est envoyée à un serveur.

🔗 Site : https://snnistadev.github.io/devtoolkit/

## Fonctionnalités

- **Développement** : formateur/minifieur/validateur JSON, Base64 (UTF-8), générateur d'UUID v4, encodeur d'URL, entités HTML, convertisseur de timestamp
- **Design** : sélecteur de couleur (HEX, RGB, HSL)
- **Texte** : compteur (caractères, mots, lignes, temps de lecture), convertisseur de casse, slug, suppression de doublons, tri de lignes, inversion, Lorem ipsum
- Recherche d'outils, filtres par catégorie, thème clair/sombre mémorisé, notifications, navigation au clavier

## Captures d'écran

À ajouter dans un dossier `assets/images/`.

## Développement local

Aucune installation requise. Au choix :

- ouvrez `index.html` dans votre navigateur ;
- ou lancez un petit serveur : `python -m http.server 8000` puis visitez http://localhost:8000

## Structure

```text
index.html        page unique
css/style.css     styles (thèmes clair/sombre via variables)
js/app.js         outils + interface
.github/workflows/deploy.yml   déploiement GitHub Pages
```

## Ajouter un outil

Dans `js/app.js`, ajoutez un objet au tableau `TOOLS` : `id`, `name`, `cat`, `desc` et une liste `actions` (`[libellé, fonction(texte) → résultat]`). L'interface (champ, boutons, copie, effacement, erreurs, recherche) est générée automatiquement. Une fonction qui lance `new Error("message")` affiche ce message à l'utilisateur.

## Contribuer

Les issues et pull requests sont bienvenues : https://github.com/SnnistaDev/devtoolkit/issues. Gardez le code simple, sans dépendance inutile, et testez sur mobile.

## Feuille de route

- Comparateur de texte (diff)
- Formateurs HTML / CSS / JavaScript
- Générateur de QR code
- CONTRIBUTING, CODE_OF_CONDUCT et SECURITY

## Licence

MIT, voir `LICENSE`.
