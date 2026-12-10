# René Multi-Engine V1

Position logique : après le Browser Process / gestionnaire de navigation et avant les renderers. René Chromium reste le moteur principal. Le broker sélectionne une famille de renderer et refuse les substitutions silencieuses. Ce prototype est une couche de laboratoire en processus séparés, non une fusion ABI de Blink, Gecko et WebKit.

- Opera moderne et Edge reposent sur Blink. Edge est exécuté par son canal réel msedge ; Opera est un adaptateur optionnel exigeant le chemin d'une installation réelle (Playwright ne garantit pas sa compatibilité).
- Firefox : Gecko via la distribution de test Firefox de Playwright.
- Safari : WebKit via la distribution de test WebKit Windows, pas le navigateur Safari d'Apple.
- René : moteur natif personnalisé via le pipeline de compilation et preuve existants. Un Chromium Playwright de référence ne peut pas prendre son identité.

Le broker lance les moteurs réels pour une fixture HTML/CSS locale, contrôle DOM, cascade et géométrie, et conserve les versions et capacités observées. Les requêtes externes sont bloquées et aucun profil, cookie, compte ou mot de passe utilisateur n'est transmis. Les sessions normales, privées, authentifiées et multimédia restent sur René. Aucun changement de main.js, aucune installation automatique, aucun changement de l'EXE/APPX. La sélection des moteurs pour des pages utilisateur, l'intégration graphique dans une fenêtre René Web et le partage des résultats avec Blink natif restent à développer.

## Exécution dans ce dossier
    npm install --ignore-scripts --no-audit
    npx playwright install chromium firefox webkit
    node --test test-broker.cjs
    node run.cjs chromium firefox safari edge

Edge doit être installé ; pour Opera, définir RW_OPERA_EXE sur le chemin absolu de son exécutable local et lancer node run.cjs opera. Un échec est un échec, pas une substitution par Chromium. Ne pas redistribuer les exécutables propriétaires de Safari/Opera/Edge ; vérifier les licences et notices des moteurs et dépendances avant toute redistribution. Playwright reste une dépendance séparée de laboratoire.

Sources : https://developer.chrome.com/docs/web-platform/blink ; https://playwright.dev/docs/browsers ; https://docs.webkit.org/Ports/Introduction.html ; https://learn.microsoft.com/en-us/microsoft-edge/webview2/
