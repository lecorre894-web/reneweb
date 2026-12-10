# René multi-engine native ports V1

Philosophie commune à René Blink : Style I avant tokenisation, Style II sur les attributs natifs avant DOM, Style III cascade native inchangée. Le scanner est borné à 4096 unités de texte, sans allocation ni réseau. Les compteurs atomiques sont internes et consultables au débogueur ; ils ne sont pas encore exposés à l'interface et ne changent pas les décisions du moteur. À ce stade, le prétraitement est diagnostique, pas une accélération démontrée.

- René Gecko : patch source sur le parseur réseau et le supplément C++ de construction du DOM (pas de modification du tokenizer généré). Seuil de base d'allocation GC SpiderMonkey : 27 → 32 Mio. Ce seuil est une valeur par défaut par zone, susceptible d'être remplacée par des préférences.
- René WebKit : patch source sur HTMLDocumentParser avant tokenisation et insertion. Taille de référence du petit tas JavaScriptCore : 1 → 2 Mio. Ce n'est pas un plafond mémoire global ni une modification de la mémoire DOM.
- Opera et Edge : variantes Blink, restent des références de compatibilité. On utilise le fork René Chromium pour leur famille ; leurs composants propriétaires ne sont ni extraits ni modifiés.
- La pression mémoire, le GC natif, la cascade, les règles de sécurité et les sandboxes sont conservés par conception ; audit réel obligatoire.

Les révisions de travail exactes sont dans versions.json. Pour chaque famille, dans un checkout dédié propre de cette révision :

    python3 apply_ports.py gecko /path/to/gecko
    python3 apply_ports.py gecko /path/to/gecko --apply

Ou remplacer gecko par webkit. Le script affiche le diff par défaut et refuse une révision différente ou des repères ambigus. Les tests CI compilent le noyau autonome et vérifient l'application aux véritables sources, mais ne compilent pas Gecko ou WebKit intégralement. Les moteurs Playwright testés précédemment restent non modifiés. Avant intégration : build natif par famille, WPT, comparaisons mémoire/GC/latence, licences (MPL et LGPL/BSD selon composants), mises à jour de sécurité. Aucun binaire ni package officiel publié. Cette branche reste indépendante du lanceur Chromium déjà en cours d'installation.
