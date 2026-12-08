# Confidentialité — René Web / Privacy policy

**René Web ne collecte aucune donnée personnelle.** Pas de compte, pas de télémétrie, pas de statistiques d'usage, pas de publicité. Rien n'est envoyé aux auteurs de René Web.

## Connexions réseau faites automatiquement
En plus des sites que vous visitez vous-même, René Web se connecte de lui-même à :

| Service | Pourquoi | Quand |
|---|---|---|
| GitHub (github.com) | vérifier s'il existe une nouvelle version et la télécharger | 30 s après le lancement, puis toutes les 6 h |
| iptv-org (github.io, githubusercontent.com) | listes publiques des chaînes TV | à l'ouverture de la TV et pour le WordBook (toutes les 6 h) |
| radio-browser.info | annuaire public des radios | à l'ouverture de la radio et pour le WordBook |
| flagcdn.com | petits drapeaux des pays | à l'affichage des chaînes |

Ces services voient, comme tout site web, l'adresse IP de votre connexion. Leurs propres règles de confidentialité s'appliquent : [GitHub](https://docs.github.com/fr/site-policy/privacy-policies/github-general-privacy-statement), [radio-browser](https://www.radio-browser.info), [flagpedia](https://flagpedia.net).

## Seulement quand vous le demandez
Paysages Bing (Microsoft), recherche YouTube (Google) depuis la télécommande, page spatiale (NASA JPL), robots explorateurs (sites qu'ils visitent, en respectant robots.txt).

## Ce qui reste sur votre ordinateur
Historique, favoris, réserve hors ligne, index des robots et réglages sont enregistrés uniquement sur votre ordinateur. La télécommande n'est accessible que sur votre réseau local, protégée par un code secret.

## Tout désactiver
Le **Mode zone sensible** (icône 🕊️ de l'accueil) coupe la vérification des mises à jour, la mise à jour automatique du WordBook, les robots automatiques et la télécommande, et efface cookies, cache et historique à la fermeture.

## Désinstallation
René Web se désinstalle depuis Paramètres Windows → Applications.

---
*English summary: René Web collects no personal data and has no telemetry. It automatically contacts GitHub (update checks), iptv-org, radio-browser.info and flagcdn.com (public channel, radio and flag lists). All of this can be turned off with the "Zone sensible" mode.*


## René Contact
René Contact utilise des relais Nostr publics pour la signalisation de connexion (SDP chiffré par le secret du salon). Ces services et les correspondants peuvent connaître votre adresse IP et des métadonnées réseau. Les échanges entre pairs utilisent WebRTC ; aucun serveur René Web ne conserve vos messages. Historique et profil sont conservés localement. Toute personne possédant le code d’invitation peut rejoindre le salon. Caméra, microphone et partage d’écran nécessitent une action explicite. Une connexion peut échouer sur des réseaux restrictifs en l’absence de relais TURN.


## Télécommande : bouton EN COURS (8.9.2)
Le téléphone appairé reçoit les informations du lecteur visible sur le PC. Si l'utilisateur ouvre le panneau et active l'aperçu, des images JPEG de taille limitée du lecteur actif non privé sont transmises sur le réseau local, sans son ni enregistrement prévu. La fermeture du panneau arrête les requêtes d'aperçu. Le serveur requiert le code d'appairage et vérifie que les requêtes d'images proviennent d'une adresse locale. La connexion HTTP locale n'est pas chiffrée : n'utiliser la télécommande que sur un réseau de confiance, ne pas exposer son port sur Internet et renouveler le code si nécessaire. Certains flux protégés ou lecteurs non visibles peuvent ne pas être capturés. Le mode zone sensible désactive la télécommande.

La télécommande appairée peut également mettre la fenêtre principale en veille ou la rouvrir sur le réseau local; elle ne peut pas arrêter ni démarrer Windows. Les autres pages HTTP(S) non privées peuvent exposer le titre du média HTML5 actif et, sur demande, les pixels de la vidéo si le navigateur l'autorise. Aucun contournement des protections n'est effectué. Les onglets privés ne sont pas inclus.

La recherche ARTISTES & ALBUMS envoie les noms d'artistes à MusicBrainz et charge les pochettes de Cover Art Archive si disponibles. Le PC conserve un cache temporaire en mémoire. La lecture reste effectuée par YouTube selon ses propres conditions et disponibilités.


## WordBook local 9.0.2
Historique, favoris, téléchargements terminés et liens IA importés volontairement sont indexés localement. Les apports privés ne sont jamais fusionnés dans le fichier public revérifié par les robots ni dans la page WordBook chargeant des scripts tiers. La vue IA → WordBook et Mon index les consultent localement. Vérifier des liens IA contacte leurs hôtes publics sans cookies, sans suivre les redirections. Zone sensible : collecte désactivée et index privé effacé. Contribution mondiale et boîte aux lettres automatique non activées.


## WordBook mondial et boîte aux lettres 9.0.3
Le catalogue public est téléchargé depuis GitHub une fois par jour environ et consulté localement. Les liens proposés dans les fichiers .json, .txt et .md déposés volontairement dans userData/wordbook-ia sont traités automatiquement toutes les dix minutes, par contrôle réseau sans cookies et sans redirection ; ils sont archivés dans importes ou refuses. Ces fichiers et l'historique ne sont jamais envoyés au catalogue mondial. Les contributions publiques sont déposées volontairement sur GitHub (tickets publics). Zone sensible : collecte, boîte aux lettres, téléchargement et recherche mondiale désactivés.


## René Biper
Appels vocaux et messages courts entre correspondants connectés par invitation privée via WebRTC et relais Nostr publics. Les relais et les correspondants peuvent connaître des métadonnées réseau et adresses IP. Microphone uniquement après action explicite. Les numéros internationaux sont transmis à l’application téléphonique externe après confirmation, sans preuve de connexion ni garantie de gratuité. Aucun service d'urgence ou numéro PSTN attribué. Zone sensible : Biper désactivé.
