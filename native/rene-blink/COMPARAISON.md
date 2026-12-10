# Validation comparative native

La branche actuelle contient déjà les optimisations de 9.2.4 (réseau, HLS, renderer) et René Blink V1. Pour isoler l'effet du patch natif, les deux moteurs de comparaison utilisent la même révision Electron, les mêmes arguments GN, la même application 9.2.4 et le même ordinateur. La CI hébergée exécute seulement la référence officielle et des tests de logique, pas la compilation complète.

Sur une station Windows équipée d'un checkout Electron synchronisé et dédié, exécuter :

    powershell -File native/rene-blink/compare_windows.ps1 -ChromiumSrc C:\electron\src -OutputRoot D:\ReneBlink-AB

Ce script compile d'abord le moteur de référence puis le moteur modifié en réutilisant le dossier GN. Il conserve les deux distributions, exige l'absence/présence de la trace native selon le cas, vérifie les résultats DOM/CSS, alterne les moteurs en 4 sessions de 7 mesures chacun et compare les médianes de temps de recalcul style/layout, de navigation locale et de mémoire résidente renderer. Le seuil de rejet exploratoire est +10 % sur chaque métrique ; ce n'est pas une preuve de significativité ni un budget Oilpan. Les tests existants de médias et d'interface sont ensuite exécutés avec les deux moteurs. En cas d'échec, aucune publication. Les résultats restent locaux. Il reste à tester YouTube et les flux publics, les standards WPT et la mémoire Oilpan spécifiquement avant une release.

Les runners GitHub standard Windows ne disposent pas du stockage nécessaire à une compilation native Chromium complète. Ne pas lancer un runner payant ni inscrire un PC personnel comme runner public sans accord distinct. Les sources et l'EXE 9.2.3 publiés restent intacts.
