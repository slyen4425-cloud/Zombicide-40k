## Médias V1.1 — 2026-12-04 — NON GREEN
- CI du premier lot c738cb95 : run 47299145571, trois jobs SUCCESS. Ajout des références UUID et Blobs image/police dans la médiathèque existante IndexedDB, aperçu et lecture Adventure. Aucun stockage base64, aucun média publié en double. JSON = réglages et références locales ; bundle portable médias et réglages par fenêtre restent à réaliser. Tests navigateur réels nécessaires pour imports et reprise.

# Capture V2 — thème d'interface V1 — 2026-12-04 — NON GREEN
- Publisher main de départ d4f1e20cf7ea515cafae073b1d0b58936be66a1d ; checkpoint/gensrpg-start-capture-ui-theme-2026-12-04.
- Source effective ec6e5e49d2a5592dc9658ed7e69b3a796e31f7b0 ; checkpoint/capture-ui-theme-source-20261204 ; work/capture-v2-ui-theme-source-20261204.
- Propriétaire : présentation Capture, données versionnées par univers, Shell + Adventure. Aucun changement de règles, sauvegardes de jeu, pins des Labs, navigation ou assets.
- V1 : polices système, couleurs, fond uni/contour/texte, rayon, taille, sélection, fond des dialogues, transparence, aperçu, JSON, sauvegarde/reset. Pas encore d'import images/polices, variantes par fenêtre, HUD ni habillage des Labs.
- Risques : CSS spécifique, lisibilité, focus, isolation univers et restauration. Tests unitaires + recette Chromium vrai Shell -> Créateur -> Jouer -> dialogues, PC/Android paysage ; CI exacte, publication unique et HTTPS avant GREEN. Dernier checkpoint vert : non établi pour ce chantier.
- Prochaine étape : intégrer la sentinelle navigateur et la gate publisher sur la dernière base réconciliée, puis compléter les médias et variantes.

