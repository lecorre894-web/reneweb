# AutoRepair & Optimizer V1

- observe.ps1 : observation OS de René Web actif, 30 secondes, mémoire privée et CPU global normalisé, aucun contenu de page, journal local borné par fichier. Ctrl+C pour arrêter. Ne répare pas le processus en cours.
- prepare.py : candidat source local indépendant à partir de la 9.2.8 vérifiée SHA256 et ASAR. Pas de compilation native, téléchargement npm, installation ou publication.
- Google sous Edge : Chrome installé s'il existe, sinon navigateur Windows par défaut, URL Google fixe. Aucun transfert de session ou d'adresse active. Zone sensible interdit le lanceur comme avant.
- Profils réseau candidats : network-profile.json dans le profil utilisateur, {"mode":"standard"} (défaut), "compatibility" (sans QUIC), "http1" (sans QUIC/HTTP2). Modification au prochain démarrage, aucun gain présumé. En zone sensible aucun changement de protocole par ce module.
- Collecteur candidat facultatif : repair-observer.json avec {"on":true} dans le profil du candidat. Métriques agrégées localement, pas d'URL, pause en zone sensible/privée, 60s, maximum 12 webviews. Fichier repair-metrics.jsonl + une rotation. Ne mesure pas tout le moteur natif et ne peut pas inférer seul chaque bug.
- Corrections défensives des points d'ancrage UI, tests de non-régression. Toute réparation ultérieure nécessite une preuve et un candidat validé. Pas de réparation arbitraire en direct.
