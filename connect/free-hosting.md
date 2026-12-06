# René Connect — Déploiement gratuit strict

## Règles
- Aucun achat, carte bancaire ou changement de plan automatique.
- Seuls les comptes dont le forfait gratuit permanent et le blocage des dépassements sont confirmés sont admissibles.
- Les limites applicatives ne sont pas un plafond de facturation. La protection financière doit être appliquée chez le fournisseur.
- Chaque instance a son propre stockage. Une invitation est attachée à son serveur d'origine. Ne jamais envoyer une clé organisateur à un serveur tiers ni présenter un nouveau salon comme la reprise d'un ancien.
- Déploiement initial mono-instance, autres instances indépendantes pour les nouveaux salons. Pas de synchronisation automatique ni de disponibilité 24h/24 garantie.
- Pas de TURN public non autorisé. WebRTC direct quand possible ; réseau NAT restrictif non couvert sans relais.

## Configuration minimale (Node)
Root directory: connect
Build: npm install --omit=dev --ignore-scripts --no-audit
Start: node server.mjs
HOST=0.0.0.0
PUBLIC_ORIGIN=https://<adresse-fournie-par-hebergeur>
MAX_ROOMS=24
MAX_SOCKETS=80
GROUP_DB=<chemin-volume-persistant>/groups.json
ICE_SERVERS_JSON=[]

Ne pas activer les groupes permanents en production sur un disque éphémère. Le nom de domaine public doit être fourni par le véritable hébergeur, pas inventé.

## Candidats
- Railway : vérifier crédit récurrent et blocage de consommation dans le compte avant toute création.
- Render/Koyeb : prototype stateless seulement si pas de disque persistant gratuit. Ne pas promettre conservation des groupes.
- Oracle : uniquement ressources Always Free éligibles, aucune conversion payante; vérification de disponibilité nécessaire.
- Cloudflare Workers/Durable Objects : adaptation du serveur Node et du stockage nécessaire. Ne pas déployer le serveur ws existant comme une simple fonction HTTP.

## Validation avant diffusion
GET /health, connexion WSS, deux réseaux externes, création/réouverture après redémarrage, invitation par e-mail, test Windows, contrôle du tableau des quotas. Aucun déploiement public effectué.

## Registre natif multiserveur
Le lanceur Connect accepte jusqu'à dix origines HTTPS administrées et explicitement confirmées gratuites. Vérification /health sans redirection ; choix du premier serveur disponible pour les nouveaux salons. Les liens privés ne sont jamais reroutés et restent associés à leur origine. La déclaration de gratuité est une confirmation humaine, pas un contrôle de facture. Les anciennes configurations mono-serveur doivent être ressaisies afin de confirmer la gratuité. Aucune adresse publique n'est préremplie.
