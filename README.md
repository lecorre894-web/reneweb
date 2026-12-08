# René Web

Navigateur Windows gratuit, sans Google, sans compte et sans publicité ajoutée.
Tout est réuni dans une seule application : le web, la TV et la radio du monde entier, YouTube et un annuaire tenu à jour par ses propres robots.

## Télécharger
Page **Releases** du dépôt → fichier `Rene-Web-Setup-x.y.z.exe` → Suivant, Suivant, Installer.

> **Avertissement Windows (SmartScreen).** Tant que l'installateur n'est pas signé, Windows peut afficher
> « Windows a protégé votre ordinateur ». Cliquez sur **Informations complémentaires**, puis **Exécuter quand même**.
> Le code source complet est ici, et l'installateur est fabriqué automatiquement par GitHub à partir de ce code.

## Ce que fait René Web
- **Accueil** : grandes icônes 📺 TV, 📻 Radio, 🌍 Monde, ▶️ YouTube, 📚 WordBook.
- **TV** : chaînes en direct du monde entier, drapeau du pays sur chaque chaîne, choix automatique de la meilleure source et bascule si une source coupe.
- **Radio** : radios du monde entier, recherche en direct dans tout l'annuaire.
- **Bouclier** : bloque les régies publicitaires et les pisteurs, force le HTTPS.
- **YouTube** : clique tout seul sur le bouton « Passer » des publicités quand YouTube l'affiche (il ne fait que ce clic, à votre place).
- **Robots** : un robot explorateur, un préchargeur et un essaim de 4 robots indexent les pages pour la recherche locale et gardent une réserve consultable hors ligne. Ils respectent les règles `robots.txt` des sites.
- **WordBook** : annuaire local des sites, vidéos, chaînes et radios vérifiés par les robots.

## Ce que René Web ne fait pas
René Web n'héberge, ne copie et ne diffuse aucune vidéo ni aucun son. Il lit des listes publiques tenues par d'autres :
- TV : [iptv-org](https://github.com/iptv-org/iptv) (liens vers des flux publiés librement par les chaînes) ;
- radio : [radio-browser.info](https://www.radio-browser.info) ;
- vidéos : [SepiaSearch / PeerTube](https://sepiasearch.org) ;
- drapeaux : [flagcdn.com / flagpedia.net](https://flagpedia.net) (domaine public).

Certaines chaînes ne sont visibles que depuis leur pays.

## Construire soi-même
Windows, Node.js 22 ou plus : `npm install` puis `npx electron-builder --win nsis`.

## Confidentialité
Aucune donnée personnelle collectée, aucune télémétrie : voir [PRIVACY.md](PRIVACY.md).

## Code signing policy
Voir [CODE_SIGNING_POLICY.md](CODE_SIGNING_POLICY.md). Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org) (dès l acceptation du projet).

## Licence
MIT — libre d'utiliser, copier, modifier et redistribuer.


## Contributions mondiales des IA
Les IA peuvent contribuer au WordBook : [consignes llms.txt](llms.txt). Le tri public est automatique ; aucune donnée de navigation personnelle n'est envoyée.
