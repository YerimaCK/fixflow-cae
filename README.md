# FixFlow, l'application (démo NEOMA, cas fictif Voltéo)

*One broken bike. One clear job.* Application web statique (HTML, CSS, JavaScript, sans build), installable en PWA. **On suit les vélos, pas les personnes** : aucune position, aucun compte, aucun cookie.

## Les rôles (page d'accueil, sans compte)
| Rôle | Où | Ce qu'il fait |
|---|---|---|
| **Technicien (Joël)**, rôle principal | `#jobs` | tâches par priorité avec temps restant avant les 24 h, fiche, scan du QR, clôture en 2 taps, hors ligne |
| Rider | `/report?bike=1844` ou `#/report` | signale une panne (liste courte, photo facultative), suit : Reported, In progress, Repaired. Si le vélo a déjà une tâche ouverte (c'est le cas de 1187 au départ), un bandeau « Already reported » s'affiche et le signalement est ajouté à cette tâche : pour voir une création, prendre 1844, 0271 ou 0518 |
| Ops (Karim) | `#/ops` | liste en direct, filtres zone, statut, urgence, attribution en 1 tap, bloc « Close to 24 h » |
| Swapper | `#/swapper` | « Report a broken bike » pendant un échange de batterie |
| Ville | `#/city` | 3 KPI, export CSV anonymisé par zone et heure |
Aussi : `#/privacy` (Data & privacy), `#/stickers` (QR des vélos de démo).

## Faire la démo (vidéo : un seul utilisateur, le technicien)
1. Ouvrir l'app, **Reset demo** (ou `?reset=1`), puis **Technician**.
2. Mes tâches : 1187 en haut, « URGENT · 3 h left ».
3. Ouvrir 1187, **Scan QR** : avec une caméra, montrer le QR du 1187 (page `#/stickers` sur un autre écran). Sans caméra, taper sur le cadre (scan simulé) ou **Enter bike ID**.
4. **Repair done**, puis **Close job**. Hors ligne : touche **o** (ou appui long sur la pastille « Synced ») avant de clore, puis **o** de nouveau : « Synced ✓ ».
Touches de démo : `o` réseau coupé/rétabli, `w` mauvais vélo au scan, `r` reset. `?cam=0` force le mode sans caméra.
Les écrans du technicien sont ceux de `index.html`. Seuls écarts : bouton **Enter bike ID** sur l'écran de scan, heure et durées en direct (« 21 h 07 » au lieu de « 21 h 40 »), pastille de synchro à zone de toucher de 48 px (même aspect), pas de fausse barre d'état sur un vrai téléphone.

## Réel ou simulé
- **Réel** : PWA hors ligne (service worker), IndexedDB, file d'attente de clôture envoyée au retour du réseau, vraie caméra (BarcodeDetector, sinon html5-qrcode 2.3.8 depuis cdn.jsdelivr.net), génération des QR, temps restant en direct, synchro entre onglets (BroadcastChannel), photo réduite et stockée localement, export CSV.
- **Simulé** : le « serveur » est une IndexedDB locale (`js/server.js`) : **pas de synchro entre deux appareils**, seulement entre onglets d'un même navigateur. Les tâches et l'historique de 14 jours (donc les KPI) sont fictifs. La coupure réseau par la touche `o`. Le scan sans caméra. La carte est la même illustration pour toutes les stations, « Navigate » n'affiche qu'un message, la photo du 1187 est une illustration, le bonjour « Morning, Joël » est fixe.
- **Vérifié par test** : lecture d'un QR par la caméra avec BarcodeDetector (fausse caméra qui filme un QR généré). **Non vérifié sur appareil** : html5-qrcode en flux direct (la caméra démarre et la librairie décode bien les QR générés sur image, mais pas vu en flux avec la fausse caméra) : à essayer sur iPhone avec `#/stickers` avant la vidéo.
- Rien n'est envoyé nulle part. Les polices Barlow viennent de cdn.jsdelivr.net.

## Lancer en local
`cd app && python3 -m http.server 8000`, puis http://127.0.0.1:8000 (le service worker exige http://localhost ou https).

## Déployer (à lancer par l'étudiant, rien n'est déployé)
- Vercel : `cd app && npx vercel --prod` (projet statique, aucun build, aucune variable). Tester en navigation privée, sur téléphone : la caméra exige https.
- Ou GitHub Pages : `app/` n'est pas publiable tel quel, il faut mettre son contenu à la racine du dépôt (ou dans `/docs`) puis activer Pages.
Après un nouveau déploiement, changer `VERSION` dans `sw.js` pour renouveler le cache. La page `#/stickers` génère les QR avec l'adresse où elle est ouverte : l'ouvrir sur l'URL publique avant de les imprimer.
