# Intégration de René Blink dans René Web — laboratoire Windows

Le moteur personnalisé doit remplacer la distribution Electron, pas seulement être présent comme fichier de code. Les versions sont verrouillées dans versions.json. Aucun téléchargement de binaire Electron standard n'est accepté comme moteur du laboratoire.

1. Préparer sur Windows une copie de travail Electron synchronisée à v45.6.1 avec Visual Studio, Windows SDK, depot_tools, Python, Node/npm et suffisamment de stockage. Les instructions officielles Electron expliquent gclient sync, GN et Ninja.
2. Depuis la branche expérimentale de René Web, exécuter :

    powershell -File native/rene-blink/build_windows.ps1 -ChromiumSrc C:\electron\src -OilpanMinorMiB 8

Le script contrôle les révisions, applique le patch natif, lance GN/Ninja et génère dist.zip. Il exécute ensuite le moteur compilé avec une page locale et exige un véritable événement de trace C++ ReneStylePreDOM, en plus de la vérification de la cascade CSS. Un binaire officiel non modifié ne passe pas ce test. Il fabrique une édition Windows non installée dans un dossier isolé via electron-builder electronDist, sans publication et sans updater GitHub. Le programme expérimental a un nom et un identifiant distincts ; ne pas le lancer simultanément avec la version officielle (ports locaux partagés possibles). Le script requiert un checkout dédié non encore patché ; en cas d'échec après le patch, conserver les journaux et restaurer uniquement les fichiers du patch avant une nouvelle tentative. Aucun APPX ni installateur de production n'est généré.

La CI publique vérifie le code C++ autonome, les repères exacts des sources distantes et la configuration de packaging, mais ne compile pas le moteur Chromium complet. Le test Oilpan vérifie le changement de source, pas un gain mesuré ni un budget mémoire global. La compilation native Windows et les tests multimédias complets restent à exécuter.

Documentation officielle :
- https://www.electronjs.org/docs/latest/development/build-instructions-gn
- https://www.electronjs.org/docs/latest/development/build-instructions-windows
- https://www.electron.build/v26/docs/api/electron-builder.interface.configuration/
