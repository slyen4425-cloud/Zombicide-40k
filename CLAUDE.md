# CLAUDE.md : Hub `Zombicide-40k`

Charte : `docs/GENSRPG_CHARTE.md` (règle 0 bis : médias en Release ; section « pack Release »). Travail en cours : `docs/GENSRPG_CURRENT_WORK.md`.

## Contexte du projet GenSrpG / Monster Capture

Projet de jeu tactique (PWA) de l'auteur `slyen4425-cloud`. Réponds en français, simplement et directement.

| Dépôt | Rôle |
|---|---|
| `Zombicide-40k` (le Hub) | PWA publique, pins, tests de publication, GitHub Pages |
| `GenSrpg_labo_combat_dynamique` | Labo Combat : créatures, compétences, bestiaire, éditeur. La branche `global-assets` porte le catalogue officiel d'assets |
| `laboratoire_dynamique_exploration-` | Labo Exploration : quêtes, monde, carte, PNJ |
| `GenSrpg_core` | **En standby : ne pas l'utiliser** |

## Règles de travail

- Lis d'abord la charte de ce dépôt (chemin plus bas), puis `docs/*CURRENT_WORK.md`.
- Toujours une branche à part, puis une PR. Jamais de push direct sur `main`, jamais de réécriture d'historique.
- Fusionner seulement quand les contrôles (CI) sont verts **et** après l'accord de l'auteur pour tout ce qui change la PWA publique.
- Ne pas toucher à un autre dépôt que celui de la tâche sans l'accord explicite de l'auteur.
- L'auteur teste directement dans la PWA : dis-lui précisément quoi tester. Ne dis jamais « c'est en ligne » sans l'avoir vérifié, et dis ce que tu n'as pas pu tester.
- Vérifie que ce que tu commits est bien sur la branche poussée (pas de HEAD détaché) avant d'ouvrir la PR.

## Médias : pas de gros binaire dans Git

- Les médias restent dans une Release GitHub. Git ne garde que le pin `release-packs/<pack>.json` (tailles, SHA-256) dans le Hub.
- À la publication de la PWA, les fichiers sont téléchargés, vérifiés par empreinte, puis copiés dans le site. Le navigateur ne peut pas lire une Release directement (CORS). Modèle de référence : Polocendre V8.
- Une Release déjà publiée dans un des dépôts de l'auteur est une source valide : ne lui demande pas de la ré-uploader.
- Une session Claude ne peut **pas** créer ni modifier une Release (HTTP 403).
- Le site publié a un budget de **900 Mo** (test de budget). Ne jamais le relever sans l'accord de l'auteur ; cherche d'abord des doublons.
- Les IDs idle animés suivent la convention `...-idle-opponent-gif-v1`.

## Spécifique au Hub

- La PWA épingle des SHA exacts : le Combat certifié, le catalogue `global-assets`, et des empreintes de blobs de fichiers dans `tests/gens_capture_v2_isolated_pages_preview.test.cjs`. Après un changement de Combat : nouveau Combat certifié (CI verte sur sa branche `main`), commit « source pin » sur une branche dédiée (il modifie `assets/gensrpg/capture-v2/source-pins-v1.json` et son test), dont le SHA est ensuite référencé par la PR de publication qui met à jour `tools/capture_v2_pages_preview_pin.json` et les tests.
- Nouveau pack Release : `release-packs/<pack>.json`, enregistré dans `releaseMediaPacks` du pin, matérialisé par `tools/materialize_creature_release_replacements.py` (preuve par un workflow candidat).
- Une publication dure une dizaine de minutes. Quelques étapes réseau de la CI échouent par délai (ETIMEDOUT) : relancer les jobs en échec avant de chercher un bug.
