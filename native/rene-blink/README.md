# René Blink native V1 (experimental)

Base applicative : René Web 9.2.4. Aucun changement dans le runtime Electron distribué.

- Style I : détection bornée de marqueurs de styles dans chaque bloc HTML décodé avant le tokenizer principal. Les indices peuvent avancer le scanner de préchargement natif dans son chemin différé existant ; ils ne déclenchent aucune requête directement et ne modifient pas les décisions de sécurité.
- Style II : classification des attributs style/class/id sur les tokens réels avant leur insertion DOM ; traces Blink pour mesurer cette préparation. Ce n'est pas encore un cache de styles calculés.
- Style III : moteur CSS natif inchangé, cascade, sélecteurs, héritage et invalidation restent canoniques.
- Oilpan+ : seuil initial de MinorGCHeapGrowing de 1 à 8 MiB (configurable 1–16), uniquement pour ce chemin de collecte mineure du tas C++ unifié V8. Ce n'est ni une réservation de 8 Go, ni un plafond global Blink. Le facteur de croissance et les autres mécanismes GC ne sont pas modifiés.

## Essai du patch

Depuis ce dossier, avec un checkout Electron/Chromium dont les dépendances sont synchronisées :

    python3 apply_native.py /chemin/vers/src
    python3 apply_native.py /chemin/vers/src --apply --oilpan-minor-mib 8

Le premier appel affiche le diff sans écrire ; un repère absent ou multiple refuse le patch. Utiliser une copie de travail dédiée. Le patch vise des points d'insertion vérifiés sur les sources amont modernes, pas une révision Electron 45.6.1 déjà compilée. Vérifier la révision exacte de Chromium et de V8 liée au tag Electron avant de construire. Les deux dépôts git (Chromium et V8) doivent enregistrer leurs diffs séparément selon le système de patches Electron. Ne jamais distribuer un binaire issu de ce prototype sans compilation native et validation.

## Tests

    c++ -std=c++17 -Wall -Wextra -Werror test_prepass.cpp -o /tmp/rene-prepass
    /tmp/rene-prepass
    python3 -m unittest -v test_apply_native

Ces tests couvrent le scanner C++ autonome et le générateur sur des fixtures, pas une compilation complète de Blink. Mesurer ensuite les traces, la fréquence des GC, la mémoire agrégée, les temps de rendu et les régressions HTML/CSS (WPT), puis YouTube/TV/radio, sessions privées et télécommande. Comparer à un build natif non modifié de la même révision. Aucun gain n'est encore démontré.

Sources : https://chromium.googlesource.com/chromium/src/+/main/third_party/blink/renderer/core/html/parser/html_document_parser.cc ; https://chromium.googlesource.com/v8/v8/+/e9232ea461feb96ce4d90c4eae9f0544ec645a5e/src/heap/cppgc-js/cpp-heap.cc ; https://www.electronjs.org/docs/latest/development/build-instructions-gn
