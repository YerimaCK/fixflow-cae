# Plan app FixFlow (vanilla, statique, sans build)

**Architecture** : `index.html` + ES modules (`js/*.js`) + `css/` + `sw.js` + `manifest`. Routeur à hash (`#/`, `#/tech/...`, `#/report?bike=1187`, `#/ops`, `#/swapper`, `#/city`, `#/privacy`, `#/stickers`). `report/index.html` = petit relais pour que `/report?bike=1187` marche sur Vercel, GitHub Pages et python.

**Données** : IndexedDB `fixflow` = `server` (faux serveur local partagé par tous les rôles), `device` (cache du téléphone du technicien), `outbox` (file d'attente par rôle), `applied` (dédoublonnage), `meta`. Une seule couche `server.js` applique les opérations (create / assign / close), idempotentes. BroadcastChannel prévient les autres onglets, qui rechargent la mémoire et se redessinent.

**Technicien (Joël)** : écrans du prototype repris tels quels (CSS et copies extraits de `../index.html`, sans le modifier). Tâches triées par priorité, temps restant calculé en direct, fiche, scan, clôture 2 clics, écran Done. Scan : vraie caméra (BarcodeDetector, sinon html5-qrcode 2.3.8 depuis cdn.jsdelivr.net), saisie manuelle de l'ID, QR lu = URL `report?bike=XXXX` ou 4 chiffres. Sans caméra : le cadre simule le scan (démo).

**Hors ligne** : `sw.js` (cache de l'app, SWR) + IndexedDB + `outbox`. Clôture hors ligne → « Offline · saved on your phone » ; au retour du réseau (événement `online`) la file part vers `server`, « Synced ✓ ». Touche `o` / icônes de la barre d'état = coupure simulée pour la démo.

**Rider** : `#/report?bike=1187` ou `#/rider` : ID (lien, scan ou saisie), panne dans une liste courte, photo facultative (réduite, locale), envoi → tâche (ID, lieu du vélo, heure), suivi Signalé / En cours / Réparé. Lieu = dernière station connue du vélo, jamais la position de la personne. Doublon détecté si le vélo a déjà une tâche ouverte.

**Karim / ops** (page large) : liste en direct triée par priorité, filtres zone / statut / urgence, bloc « approche des 24 h », attribution à un technicien en 1 tap. **Swapper** : un bouton « Report a broken bike », mêmes données, jamais de position. **Ville** : 3 KPI calculés en direct (% retirés en < 24 h, % avec ID, délai médian) + export CSV agrégé par zone et par heure, sans ID vélo ni nom.

**Autres** : bouton « Reset demo » + `?reset=1`, mention « We track bikes, not people », page « Data & privacy », page `#/stickers` (QR générés en JS pour les 4 vélos, à scanner avec la vraie caméra).

**Réel ou simulé** : réel = PWA, hors ligne, file d'attente, caméra, QR, IndexedDB, synchro entre onglets. Simulé = le « serveur » (IndexedDB locale, pas d'appareil à appareil), les 4 vélos et l'historique de démo, la coupure réseau par touche. Rien n'est envoyé nulle part, aucun compte, aucune clé.

**Ordre** : technicien → rider → Karim → swapper → ville → tests Playwright → README.
