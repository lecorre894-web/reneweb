## Correctif ergonomique télécommande — non publié
- Les résultats ne flottent plus au-dessus des commandes : panneau dans le flux sous les commandes originales, bouton de fermeture et accès rapide. Recherche en haut intacte, commandes toujours accessibles par défilement. Sélection explicite conservée jusqu'à validation ou annulation. Bouton VALIDER et jauge originale à cinq segments conservés, appui d'une seconde; relâchement anticipé annule l'appui. PLAY/PAUSE reste exclusivement une commande du lecteur actuel.
- Ajout de tests de clics réels et de hit-testing, y compris lecture/pause avec résultats ouverts. Pas de publication automatique.

## René Web 8.9.2 — candidate complète du 7 décembre 2026
- Télécommande originale conservée, boutons ON/OFF (veille et réouverture), MÉDIAS EN COURS et ARTISTES & ALBUMS. Recherche TV, radio et YouTube indépendante de la lecture, sélection stable, miniatures et navigation discographique.
- Audit Windows réussi au commit b8bdb26 : veille, appairage, aperçu TV, recherche par catégorie et parcours artiste/album/piste sur données contrôlées. Audit MusicBrainz réel réussi : 24 références Rockin’ Squat, 18 pistes du volume 2 des Confessions, dont Illuminazi 666.
- Recherche YouTube réelle réussie, mais lecture effective du clip non confirmée (délai dépassé lors de l'essai réel). Autres vidéos HTML5 et téléphone physique non validés spécifiquement. Catalogue et disponibilité des médias dépendent des services tiers. Aucun serveur public Connect inclus.
- Compilation des packages EXE et APPX après réexécution des audits Windows. Pas de publication automatique.

## Discographie musicale — non publiée
- Bouton ARTISTES & ALBUMS dans le style original. Recherche MusicBrainz, sélection de l'artiste, albums/EP/singles paginés (50 par page), pochettes Cover Art Archive si disponibles, titres des pistes de l'édition choisie et recherche YouTube de l'album ou du morceau. Catalogue dépendant des données publiques, pas de garantie d'exhaustivité ni de lecture.

## Extension recherche télécommande — non publiée
- TV, RADIO et YOUTUBE sélectionnent désormais la catégorie de recherche sans modifier la lecture active. La catégorie reste mémorisée; les interrogations périodiques ne la réinitialisent plus. Bouton OK, recherche au clavier, résultats YouTube avec titre, chaîne, durée et miniature, validation manuelle conservée.
- Les résultats YouTube restent séparés de la playlist active jusqu'au choix confirmé. Le serveur associe le choix à un identifiant vidéo et à un jeton de recherche borné; les réponses périmées sont ignorées. Radio et TV filtrées avant classement.

## Extension télécommande — non publiée
- Deux boutons ajoutés sans refonte : RENÉ WEB ON/OFF (veille/rouverture de la fenêtre, processus maintenu) et MÉDIAS EN COURS (miniature de la vidéo visible). OFF suspend les lecteurs des onglets non privés; il ne ferme pas Windows ni le processus et ne coupe pas les téléchargements. ON restaure la fenêtre, sans reprise automatique.
- Autres vidéos HTML5 : lecture du titre et état de l'élément vidéo visible; aperçu JPEG depuis les pixels vidéo uniquement si le navigateur l'autorise. Pas de contournement DRM ni de capture d'autres sites privés. Une miniature du lecteur actif à la fois. Validation spécifique en cours.

## René Web 8.9.2 — candidate télécommande mini-écran à la demande
- Design d'origine conservé : mêmes commandes, molette, thèmes et disposition. Seul un bouton « EN COURS » est ajouté en bas. Le panneau est replié par défaut; sa fermeture arrête l'aperçu.
- Média visible sur le PC affiché indépendamment du choix en attente sur la télécommande. Titre, état de lecture, temps du clip YouTube si connu; radio en mode audio.
- Aperçu vidéo facultatif, sans son, limité au rectangle du lecteur sur l'onglet actif non privé, réseau local et code d'appairage existants. Une image JPEG environ par seconde, maximum 480 px de large; pas de capture de bureau ni de redistribution de flux. Pas d'aperçu si le lecteur est indisponible ou protégé. Wi-Fi de confiance uniquement (HTTP local existant).
- Essai Windows réussi avec une vidéo de test locale, appairage HTTP, capture JPEG et arrêt de l'aperçu à la fermeture. YouTube réel et téléphone physique non testés. Paquets candidats, pas de publication automatique.

## René Web 8.9.1 — candidate progression compacte
- Trois points animés, pourcentage des étapes du catalogue WebTV et estimation du temps restant après deux mesures.
- Téléchargements : remplacement de la barre par les points, le pourcentage réel des octets reçus et le délai estimé; délai indéterminé si taille ou débit inconnu.
- Respect du mouvement réduit, sources indisponibles signalées, animation arrêtée après traitement. Compilation conditionnée par un test Electron Windows; aucune publication automatique.

## René Web 8.9.0 — candidate Connect
- Connect intégré au navigateur : appels privés, conférences et télétravail (4 participants par salon), avatars et mode discret.
- Invitations par e-mail avec lien Microsoft Store et lien de groupe; groupes privés permanents avec organisateur présent.
- Registre de dix serveurs gratuits confirmés manuellement, vérification de disponibilité et choix du serveur des nouveaux salons.
- Aucun serveur public préconfiguré ni déployé. Le logiciel nécessite une instance HTTPS de confiance pour fonctionner à distance. Pas de basculement des groupes existants.
- Base publique 8.7.0; modules Gaming expérimentaux 8.8.x non intégrés à cette candidate. Les branches Gaming sont conservées.
- Paquets de test EXE et APPX, pas de publication automatique. Identité Store inchangée.

## René Web 8.7.0 — candidat
- Onglet Images : galerie, recherche par mots-clés dans l’index WordBook (355 références) et Wikimedia Commons.
- Onglet Shopping : recherche vers boutiques et comparateurs dans dix marchés, sans affiliation ajoutée.
- Index WordBook mondial et contributions collectives : service Web distinct, pas une copie de tout Internet.
- Identité Microsoft Store et installateur EXE conservés.

## René Web 8.5.2
- Moteur Electron mis à jour (dernière version) : derniers correctifs de sécurité de Chromium.
