# René Gamer — composants facultatifs et licences

René Web Gaming embarque les créations originales CHIP-8, Chasse aux étoiles, Pluie de météores, Attrape-cristaux, Poursuite orbitale et René Mini (MIT).
Il embarque JSNES 1.2.1 (Apache-2.0) pour le jeu NES original Interception 8 bits. Aucun noyau EmulatorJS, BIOS propriétaire ou jeu commercial fourni.
Les noyaux sont téléchargés uniquement par le laboratoire ou par l'utilisateur qui lance lui-même l'installateur source. L'application n'effectue aucun téléchargement de noyau.

| Composant | Licence déclarée en amont / réserve | Sources |
|---|---|---|
| EmulatorJS | GPL-3.0, obligations de source si redistribution | https://github.com/EmulatorJS/EmulatorJS |
| FCEUmm | GPL-2.0 | https://github.com/libretro/libretro-fceumm |
| Gambatte | GPL-2.0 | https://github.com/libretro/gambatte-libretro |
| Stella 2014 | GPL-2.0 | https://github.com/libretro/stella2014-libretro |
| PCSX-ReARMed | GPL-2.0, vérifier les notices des composants | https://github.com/libretro/pcsx_rearmed |
| mGBA | MPL-2.0 | https://github.com/mgba-emu/mgba |
| Snes9x | restrictions non commerciales | https://github.com/snes9xgit/snes9x |
| Genesis Plus GX | restrictions non commerciales | https://github.com/ekeeke/Genesis-Plus-GX |
| FinalBurn Neo | restrictions non commerciales, firmware et sets compatibles requis | https://github.com/finalburnneo/FBNeo |
| GnGeo / ngdevkit | licences propres aux composants, voir sources | https://github.com/dciabrin/ngdevkit |
| Exemples Neo Geo | sources libres, vérifier chaque asset | https://github.com/dciabrin/ngdevkit-examples |

Sources complémentaires : https://docs.libretro.com/development/licenses/

Les étiquettes ci-dessus sont un inventaire de premier niveau, pas une autorisation de redistribution.
L'intégrité npm ne prouve pas à elle seule la conformité de licence ou la sécurité du code. Les paquets EmulatorJS de laboratoire n'entrent jamais dans les artefacts EXE/APPX. Les licences et sources correspondantes doivent être auditées avant toute redistribution future.

## Installation locale facultative (utilisateur qui accepte les licences)

1. Dans René Web, Maj+clic sur le bouton René Gamer ouvre le dossier **gamer-engines**.
2. Obtenir le code source officiel de René Web, ouvrir un terminal dans la racine du dépôt. Node.js 22, npm et tar sont requis.
3. Lire les licences en amont. Pour une installation personnelle explicite :
   `node gamer/install-cores.mjs --destination "CHEMIN_COMPLET_DU_DOSSIER_gamer-engines" --accept-licenses`
4. Dans René Gamer, choisir une console et importer un fichier de jeu que vous êtes autorisé à utiliser. Certains jeux demandent un firmware autorisé. Neo Geo n'est pas encore validé via FinalBurn Neo.

Ne placer dans ce dossier que les moteurs de confiance. Les fichiers restent dans une partition de navigation isolée, sans IPC privilégié et sans accès réseau extérieur. Le Microsoft Store ne distribue pas ces paquets.

## NES intégré
JSNES 1.2.1, Ben Firshman et contributeurs, Apache-2.0. Sources originales des modules incorporées sans modification dans `nes-core.js`, sous un adaptateur local CommonJS. Licence et auteurs : `nes-license.txt`, `nes-authors.txt`. https://github.com/bfirsh/jsnes/tree/v1.2.1. Le jeu Interception 8 bits est original MIT, sans ROM commerciale ni BIOS. Le moteur ne télécharge rien.

## Édition Gaming GitHub 8.8.2 — moteurs natifs
Cette édition ne doit pas être soumise au Microsoft Store (règle 10.13.10). Le bouton Consoles Windows installe ares v148 depuis la release officielle après consentement, avec contrôle de taille et SHA-256. Le ZIP n'est pas redistribué dans le package René Web. Les moteurs PCSX2, RPCS3, PPSSPP, Vita3K, xemu, Xenia et shadPS4 restent installés séparément et sont ouverts dans leur propre fenêtre. Aucune ROM commerciale ni BIOS ajouté par René Web. L'intégration native ne prouve pas la compatibilité des jeux individuels. Sources : https://github.com/ares-emulator/ares/releases/tag/v148 et https://learn.microsoft.com/en-us/windows/apps/publish/store-policies.

## Bibliothèque Mega Drive
Six ROM de Luis Montes, licence MIT, distribution officielle build-27 : https://github.com/monteslu/retro-homebrew-games/releases/tag/build-27. Licence incluse et copiée avec les jeux. Les ROM sont téléchargées à la demande ; aucune ROM commerciale n'est fournie. Le fichier rom-library.json fixe les URL, tailles et SHA-256. Tests d'exécution individuelle encore requis.
