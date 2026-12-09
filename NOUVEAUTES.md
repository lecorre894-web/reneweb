## René Web 9.1.9 — correctif YouTube p919 adapté
- Ajout des Client Hints uniquement pour les navigations mainFrame/subFrame HTTPS hors liste SANSCH de Claude. En-têtes natifs, langue, permissions, cookies, protections et HTTP hérité conservés. Le patch Python original ne reconnaît pas le module séparé de la 9.1.8 ; adaptation ciblée de main.js et rw-compat-918.cjs. Tests de non-régression. Lecture YouTube prolongée à confirmer avant publication.

## René Web 9.1.8 — passe-partout de Claude (adaptation sécurisée)
- Client Hints Chromium réels si absents, langue française et anglaise, cookies des services intégrés utiles hors mode privé/zone sensible. Bouclier et flux inchangés.
- Autorisations HTTPS par origine et type de média, confirmation explicite, aucun droit inconnu accordé, aucune lecture ni écriture de permissions persistantes en zone sensible ou privée. Partage d’écran et presse-papiers sur confirmation ponctuelle, ouverture externe limitée aux schémas mailto/tel si identifiables. Fonctionnement effectif des API dépendant d’Electron et de Windows à vérifier.
- HTTP hérité : proposition explicite uniquement après échec réseau de l’upgrade d’un GET HTTP initial ; jamais après erreur TLS/certificat. Accord limité à l’origine et à la session normale.
- Télécommande, Contact, Biper et autres modules conservés. Le patch p918 n’est pas appliqué littéralement : garde-fous ci-dessus. Tests unitaires et compilation Windows, validation des sites réels encore nécessaire.

## René Web 9.1.7 — signature de navigateur corrigée (Claude)
- Dailymotion et les sites exigeants : suppression du jeton René Web mal encodé et des caractères non ASCII dans les trois nettoyages de session et la signature par défaut. Version Chromium réelle conservée.
- Tests de signatures et en-têtes HTTP réels sur cinq sessions Electron (endpoint local). La lecture Dailymotion sur Internet reste à confirmer.
- Plein écran 9.1.6, télécommande, Réserve 12, Contact, Biper et WordBook conservés.

## René Web 9.1.6 — correctif ciblé Claude, plein écran
- Le vrai plein écran Chromium est demandé sur le lecteur lorsque disponible, une tentative par document, y compris via la télécommande. Le verrou natif et le cadre CSS restent un secours sans réduction de qualité.
- Sortie volontaire : libération du document hôte et de la vidéo (double Échap), suppression du niveau screen-saver pour le lecteur géré, aucune boucle moveTop. Pas de modification des paramètres GPU. Test de pixels vidéo contrôlés et de sortie complète des deux couches. La disparition d’image sur le matériel réel reste à vérifier.
- Tous les modules précédents et la télécommande conservés. Ne pas appliquer p902.py intégralement sur cette version.

## René Web 9.1.5 — verrou natif plein écran
- Le plein écran natif demeure actif même si le document quitte le plein écran HTML ou si le chargement dépasse 18 secondes. Cadre vidéo de repli sans redémarrage du flux ni modification de qualité ; sortie explicite par Échap, commande plein écran existante ou bouton du lecteur. Réserve 12 conservée.
- Télécommande HTML et protocole intacts ; seul raccordement PC de la commande plein écran adapté. Tests Electron prolongés et commande HTTP appairée.

## René Web 9.1.4 — Réserve 12 Ko/s (expérimental)
- Préchargement différé volontaire de YouTube et WebTV : réserve réelle contiguë, vitesse de remplissage observée, durée indicative, reprise manuelle. Aucune modification de résolution, débit qualité, vitesse, volume, télécommande ou autres modules.
- HLS : extension réversible des limites de réserve et du délai de chargement des fragments pendant le mode actif. Le lecteur YouTube contrôle toujours son tampon. Le direct ne peut pas être garanti sous le débit encodé.
- Test de transfert vidéo local plafonné à 12 Ko/s puis lecture, intégrité SHA-256, résolution et vitesse. Ne vaut pas validation réelle YouTube ou TV en direct à 12 Ko/s.

## René Web 9.1.3 — continuité plein écran
- Le plein écran natif Windows est maintenu pendant les changements YouTube, avec rétablissement du plein écran HTML après navigation normale. Plus de dépendance à loadVideoById ou modification artificielle de l’URL. Cadre commun TV/radio, sortie explicite toujours possible. Test Electron sur sources locales contrôlées.
- Télécommande et protocole HTTP inchangés. Les coupures réseau ou les temps de chargement des médias ne sont pas supprimés par ce correctif.

## René Web 9.1.2 — Electron stable automatique
- Résolution du tag npm electron/latest à chaque compilation candidate, exclusion des préversions et des rétrogradations, version exacte partagée par tous les jobs. Blocage des installateurs si un test échoue, y compris Biper Internet. Rapport de version dans le ZIP EXE.
- Mise à jour locale de développement via npm run electron:latest ; pas de remplacement autonome du binaire installé. EXE et Store continuent leurs mécanismes de distribution habituels.
- Télécommande, Contact, Biper et WordBook inchangés.

## René Web 9.1.1 — liaison Messenger ↔ Biper
- Bouton Biper dans René Contact, retour Messenger dans Biper ; fenêtres existantes conservées, aucune donnée ou code d’invitation transmis automatiquement.
- Télécommande originale protégée ; appels Internet et numérotation internationale 9.1.0 conservés.

## René Web 9.1.0 — René Biper (candidate)
- Téléphone rétro indépendant, invitation privée P2P, appel audio, raccrochage, micro et BIP texte entre correspondants connectés.
- Numérotation internationale et délégation à un logiciel téléphonique externe, aucun opérateur PSTN inclus.
- Audits audio local et essai public de relais séparés. Télécommande et Contact inchangés.

## René Web 9.0.3 — WordBook mondial des IA
- Catalogue mondial téléchargé automatiquement, recherche Mon index et vue WordBook.
- Boîte aux lettres automatique : fichiers JSON/TXT/MD, import toutes les dix minutes, archives et refus. Bouton de contribution publique.
- Télécommande 9.0.1 et Contact conservés, correctifs plein écran 9.0.2 conservés.

## René Web 9.0.2 — candidate WordBook et continuité multimédia
- Télécommande 9.0.1 et Contact conservés. Lecteur YouTube : tentative de conservation du plein écran par réutilisation du lecteur, avec repli sur la navigation normale. TV/radio : cadre plein écran commun.
- WordBook local, historique/favoris/téléchargements et import volontaire IA, sans mélange des données privées dans le catalogue robot. Contribution mondiale et boîte automatique différées.

## René Web 9.0.1 — restauration de la télécommande complète
- Restauration exacte du code de la télécommande et de ses modules depuis 7e38fa7f2e3c4d9c78d22a9f53234f1e4d3b6507. René Contact conservé. Tests Windows avant compilation, sans publication automatique.

## René Web 9.0.0 — candidate René Contact
- Messagerie pair-à-pair, appels audio/vidéo et partage d’écran, sans compte ni serveur René Web.
- Synchronisation de l’historique et réactions corrigées ; autorisations médias vérifiées en simulation.
- Candidat uniquement, publication après validation sur deux PC.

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
