# GenSrpG — Autonomie, performance, stockage et multijoueur
13 décembre 2026 — Audit initial / NON GREEN / aucun raccord runtime.

## Base et isolation
- Checkpoint : checkpoint/gensrpg-start-autonomie-audit-2026-12-13.
- Base candidate 2410ce66cc97edb5a1571a2ad2d65f231bd55b56 : 14 checks, aucun échec (incluant éventuels skipped). Main observé d5cedc4a34847e4e33a7002d77a0f6d83781af10 : 15 checks, browser-sentinel en échec, build/deploy/public-pages-http réussis. Ne pas corriger ni fusionner dans ce lot.
- Périmètre documentaire uniquement. Aucun changement de main, publisher, pin labo, données auteur, workflows ou serveur.
- Réconcilier avec main et le coordinateur avant tout raccord; chaque lot ultérieur a son propre checkpoint, branche, tests, preview et recette.

## Inventaire vérifié
- Racine Hub : index.html, manifest.webmanifest, service-worker.js, assets, scripts, tools, supabase; pas de package.json racine.
- Le workflow .github/workflows/main.yml construit Pages et résout des sources officielles épinglées : le checkout brut n'est pas nécessairement le produit exécutable complet.
- assets/gensrpg/core/storage-v1.js expose GensStorageV1.create(adapter getItem/setItem), readJson/writeJson synchrones. Réutiliser cette autorité; les écritures atomiques asynchrones et médias binaires nécessitent une frontière explicite, pas un shim silencieux.
- docs/GENSRPG_PHASE12_R05_CORE_CLOUD_SYNC_BACKUP_2026-10-17.md : extraction legacy-cloud-sync-backup-v1.js, CI historique verte; vrai compte, installation hors ligne non attestés par ce rapport.
- docs/GENSRPG_PHASE10_PVP_S1_PROVIDER_2026-10-12.md : provider session PvP non composé à cette date; ne pas confondre contrat de session et réseau opérationnel. Inventorier les développements ultérieurs.
- Labo Exploration package.json : ESM JavaScript, node --test et génération d'assets Node/Python; responsabilité propriétaire du labo. Son README interdit tout changement direct d'un autre dépôt. Le build local doit consommer les sources officielles à SHA fixé, sans créer de seconde bibliothèque canonique.

## Lots proposés (pas de technologie imposée)
1. Reproductibilité locale : inventorier entrées build, imports externes, ressources manquantes, licences et secrets; matérialiser une seule bibliothèque d'assets dans un artefact local. Tester démarrage via serveur loopback puis enveloppe desktop Windows (comparer Tauri/Electron), aucun besoin de GitHub à l'exécution. Tester réseau coupé, import PNG/GIF/son, édition, sauvegarde, reprise, export et réimport. Installer sans écraser les données PWA. Stockage par utilisateur; pas de cache navigateur comme seule sauvegarde.
2. Performance : instrumenter le propriétaire Exploration, temps CPU/GPU si disponible, rendu/collisions/animation/IA, p50/p95/p99 frametime, mémoire, chargements, draw calls; carte et fonctionnalités identiques, résolution, VSync, FPS cap, build et matériel consignés. Godot référence, pas autorité de gameplay. GTX 1060 et Android Pixel 10a. Tester index spatial, culling, caches, batching et cadence simulation avant C++/WASM. Comparer coût de transfert JS/WASM et parité des collisions. Un seul moteur de règles actif.
3. Stockage : contrats versionnés univers/ressources/sauvegardes joueur, identifiants générés, manifestes avec hash, écritures atomiques, sauvegarde/restauration, migrations. Bibliothèque canonique locale et références; SQLite ou fichiers selon test. Cloud facultatif, blobs par hash et métadonnées, quotas, permissions par univers, publication immuable, gestion conflits de révision explicite, aucune perte silencieuse. Auditer intégration existante avant de choisir le fournisseur; aucune migration distante ni accès aux données utilisateur dans ce lot.
4. Multijoueur : identifier API PvP/session existantes; séparer simulation/rendu/transport, version de protocole et de contenu. Serveur autoritaire pour progression/combat, commandes validées, snapshots et reconnexion, parties privées puis hébergement persistant. Identités/authentification, ACL, sauvegardes des joueurs distinctes des univers des créateurs, contrôle de coûts, limites uploads, tests d'isolation. Mode solo reste hors ligne; aucun choix de transport/serveur irréversible avant preuve.
5. Intégration : conserver import simple image -> asset éditable (collisions, profondeur, occlusion, animation, ponts et intérieurs) et formats canoniques. Windows/PWA/Android restent compatibles; aucune régression d'éditeur. Chaque lot est isolé, preview indépendante, CI SHA exact, puis validation auteur avant promotion. GitHub reste outil de source et livraison, jamais stockage des univers clients.

## Priorité demandée par l'auteur
Chantier prioritaire, en parallèle des développements courants. Priorité opérationnelle : préflight local reproductible, puis autonomie hors ligne; conserver stockage et multijoueur comme contraintes de conception dès le départ. Aucune fusion ni publication anticipée.

## Prochain micro-lot
Préflight local reproductible, read-only vis-à-vis de la version publiée : inventaire des URL réseau et du staging Pages, scénario offline à froid avec univers de test exportable. Définir la liste des chemins et des propriétaires avec le coordinateur avant code. Aucun exécutable, serveur ou benchmark n'est encore validé.

## Préflight 1 — lanceur local expérimental (13 décembre)
- Le workflow Pages compose _site à partir du Hub, d'une version Capture approuvée et des sources Combat/Exploration/visuels épinglées. Les scripts de staging existants restent propriétaires; ne pas lancer le checkout brut comme s'il était le produit final.
- Ajout isolé de tools/autonomie/serve-local.mjs (commit e1b0b8a8fee692f6c4065be5d8222c3ad9f6297b), outil de recette sans raccord runtime ni dépendance npm. Usage avec Node 22 : node tools/autonomie/serve-local.mjs CHEMIN_SITE_CONSTRUIT 8765 ; ouvrir http://127.0.0.1:8765/ sur le PC. Écoute loopback, lecture seule, contrôle du Host et des chemins réels, type MIME JS/ESM/WASM. Utiliser exclusivement un dossier de release dédié, jamais le dépôt ou un dossier de données privées. Le port doit rester fixe pour préserver l'origine locale.
- Prototype équivalent vérifié en environnement de test Node 22 : syntaxe et 7/7 contrôles sur fixture synthétique (GET racine, MIME module, HEAD, 404, lien symbolique externe refusé, POST refusé, Host externe refusé). La version committée ne diffère que par la syntaxe de construction de trois chaînes. Pas de test sur le véritable artefact Pages, pas de CI certifiée, pas d'exécutable Windows, pas de garantie de fonctionnement hors ligne intégral. Les médias avec requêtes Range, les dépendances réseau, le service worker et l'import/sauvegarde restent à vérifier. Stockage navigateur local distinct de la PWA publique, aucun transfert automatique.
- Suite : obtenir le paquet _site exact sans le republier, mesurer les appels réseau au démarrage et en jeu, tester hors connexion avec un profil jetable. Aucun changement main ou serveur distant.
