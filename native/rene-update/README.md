# René Update Engine V1

Base protégée : Turbo++ 9.2.8, Electron 45.6.1, Chromium 156.0.8078.129, Oilpan 16 Mio.

- `check` : compare les sources officielles npm, GitHub et releases.electronjs.org, résout le tag stable en SHA Git, écrit last-check.json. Aucun téléchargement de binaire ou de sources.
- `build --version X.Y.Z --allow-download` : opération volontaire, dans G:\ReneChromiumV1\UpdateEngine\electron-X.Y.Z. Gclient suit DEPS d'Electron ; cache Git réutilisé si GIT_CACHE_PATH existant. Le premier remplissage peut être volumineux ; un cache ne garantit pas un téléchargement différentiel minimal. Aucune réinitialisation du checkout stable.
- Reprise du même candidat à partir du checkpoint de synchronisation ; vérification des révisions et des ancres avant les modifications. Si une ancre a changé, arrêt pour portage manuel. Les optimisations applicatives 9.2.8 restent identiques.
- Compilation GN/Ninja et sondes natives Blink, Renderer, vidéo et GPU ; tests logiciels ; packaging répertoire sans publication, contrôle SHA-256 de l'ASAR identique. Un écart bloque le candidat.
- L'installation automatique et la publication ne sont pas activées. Il manque la validation Windows fonctionnelle complète, signature/chaîne de distribution et décision explicite de promotion. Un candidat natif n'est pas une mise à jour distribuable.
- La veille peut être appelée manuellement ou via le Planificateur de tâches Windows, uniquement en mode check. Pas de service permanent et aucune tâche Windows installée par défaut. Le script register_watch.ps1 permet une inscription volontaire à 10 h, modifiable via -At, ou une suppression via -Remove. La tâche tourne seulement dans la session utilisateur avec réseau. Le texte des notes officielles est examiné pour des mentions explicites de sécurité et de CVE (signal, pas audit exhaustif).
- Aucun changement des sources application ou télécommande, ni des fichiers de profil.
- Tests: python native/rene-update/test_update_engine.py.
