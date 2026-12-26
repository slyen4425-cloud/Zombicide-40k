# GenSrpG — Charte permanente de développement

## Organisation et règles prioritaires — décision auteur du 26 décembre 2026

GenSrpG / Monster Capture est avant tout un **éditeur de jeu** : tout contenu et toute règle de gameplay créés doivent rester éditables dans l'éditeur, sauvegardables et réutilisables (voir §24). Répondre à l'auteur en français, simplement et directement.

### Dépôts et responsabilités (organisation `slyen4425-cloud`)

- `Zombicide-40k` (Hub) : PWA publique, pins, tests, intégration et publication GitHub Pages.
- `GenSrpg_labo_combat_dynamique` (Combat) : créatures, compétences, bestiaire, moteur de combat et éditeur. La branche `global-assets` porte le catalogue officiel d'assets.
- `laboratoire_dynamique_exploration-` (Exploration) : quêtes, monde, cartes et moteur d'exploration.
- `gensrpg-media` : site des médias de créatures, alimenté depuis les Releases selon les manifestes du Hub.
- `gensrpg-assets-libres` : page de partage des assets libres de l'auteur ; distincte du catalogue officiel de jeu.
- `GenSrpg_core` : **en pause, ne pas utiliser**. Les mentions de Core dans cette charte désignent les composants internes déjà présents dans les propriétaires actifs, pas ce dépôt.

### Travail avec plusieurs IA

- Lire d'abord `docs/GENSRPG_CHARTE.md` et la charte du laboratoire concerné.
- Partir du `main` à jour du dépôt de la tâche (pour le catalogue, de `global-assets` à jour). Examiner les PR ouvertes et les chantiers en cours de Claude avant de commencer ; ne jamais intervenir sur une branche ou un travail en cours d'une autre IA.
- Toujours une branche dédiée et une PR vers la branche propriétaire. Aucun push direct sur main ni réécriture d'historique.
- **Fusion uniquement lorsque la CI du SHA exact est verte**, sans exception pour un échec ancien ou prétendument indépendant. Les workflows réellement non applicables doivent être identifiés et justifiés.
- Obtenir l'accord de l'auteur avant toute modification d'un autre dépôt que celui de la tâche, y compris les pins du Hub et le site médias. Une certification n'autorise pas automatiquement une synchronisation inter-dépôts.
- Vérifier que les commits sont réellement présents sur la branche distante et que le HEAD de la PR correspond au SHA testé.
- Indiquer précisément quoi tester dans la PWA, ce qui a été testé et ce qui ne l'a pas été. Ne jamais annoncer une mise en ligne sans vérifier le site réellement servi.

### Checklist — nouvelle créature Monster Capture

Vérifier et mettre à jour, dans les dépôts propriétaires autorisés : `data/capture/showcase/`, les deux catalogues de presets, les compteurs de créatures dans les tests, une référence de réaction, le catalogue `global-assets`, le chemin Release dans `global-visual-library.js` et le jeton `?v=` des modules concernés. Respecter les IDs existants ; les animations idle utilisent le suffixe `-idle-opponent-gif-v1`.

Après un changement Combat, certifier le nouveau SHA exact, puis demander l'accord avant la mise à jour des pins et tests du Hub. Aucun raccord sur une branche non certifiée.

Ces dispositions remplacent toute consigne antérieure incompatible ; les protections techniques et les règles compatibles restent en vigueur.

## RÈGLE 0 TER — Gestion du raisonnement et des crédits (16 décembre 2026)

**Décision auteur, obligatoire pour tous les fils et chantiers GensRPG.**

- Mode Instant par défaut, y compris pour le code, GitHub, les tests et les publications.
- Si une difficulté exige un raisonnement supérieur, demander préalablement l'accord de l'auteur, en précisant le motif et le niveau minimal nécessaire (Moyen ou Élevé).
- Réserver le niveau Élevé aux difficultés particulièrement complexes. Dès la tâche nécessitant ce niveau accomplie, revenir à Instant ; si le retour automatique est indisponible, demander à l'auteur de sélectionner Instant.
- Ne jamais réduire les exigences de qualité, de tests, de CI, de validation, de source unique ou de publication pour économiser des crédits. Ne pas contourner les limites de l'abonnement.


## RÈGLE 0 BIS — CRITIQUE : nouveaux médias Monster Capture en GitHub Releases (13 décembre 2026)

**Décision auteur, applicable à tous les fils, aux laboratoires Combat/Exploration, à l'Atelier Animation, au propriétaire global-assets, au Hub et au chantier Windows/Android. Coût supplémentaire strictement nul.**

- Pour tout nouvel asset officiel destiné au jeu (sprite, animation, atlas, icône, texture, décor, FX, son ou musique autorisé), le premier dépôt de distribution est un pack GitHub Releases versionné, pas un commit de fichiers binaires dans le Git ordinaire. Le propriétaire métier reste inchangé. Les sources auteur, Blender et audio privé restent des archives de fabrication privées ou locales : ne jamais les rendre publiques sans droits et autorisation. Aucun univers joueur ni sauvegarde dans une Release.
- L'auteur dépose les médias dans une Release GitHub publique versionnée, avec un tag immuable et un nom de pack stable par version. Le propriétaire du média transmet les octets et le manifeste au coordinateur publisher ; pas de copie Git de secours ni de republication d'un pack déjà disponible dans une Release de l'auteur. Le code Git conserve seulement les références, chemins logiques, provenance, licences, tailles, SHA-256 du pack et de ses fichiers, et contrats de consommation. Pack strictement inférieur à 2 Gio ; préférer des packs plus petits par besoin réel. Ne pas contourner les règles de GitHub.
- Publier dans Releases AVANT raccordement. Le Hub épingle chaque pack dans `release-packs/<pack>.json` ; la publication télécharge les fichiers, vérifie les tailles et SHA-256, puis les matérialise dans un staging temporaire non committé. Les médias de créatures sont servis par `gensrpg-media`, jamais par une URL de Release ni depuis la bibliothèque finale du Hub. Le mode natif utilise le même manifeste et son stockage local propriétaire. Aucun proxy ou stockage payant.
- Aucun asset déclaré livré avant tests réels : rendu dans le labo et la PWA de preview, Android paysage/PC, absence de 404, cache/hors ligne et transitions selon le type de média, conservation des sauvegardes, budget Pages, CI verte du SHA exact et preuve HTTPS après publication. Si le raccord échoue, bloquer la livraison du nouveau contenu et corriger le transport ; ne pas réintroduire silencieusement le binaire dans Git. Conserver les anciens médias déjà en service jusqu'à migration certifiée ; ne pas réécrire l'historique.
- Les branches anciennes doivent relire cette règle avant tout nouveau dépôt média. Une seule autorité, un lot/branche/preview/CI, pas de nouveau moteur ni de stockage joueur concurrent.

### Modèle certifié « pack Release → matérialisation à la compilation » (référence Polocendre V8, 16 décembre 2026)

Décision auteur du 18 décembre 2026 : ce mécanisme, déjà en service pour les idles de Polocendre, est **la méthode standard** pour tout média de créature destiné au jeu (idle, déplacement, attaque, envol, KO). Objectif : zéro binaire dans le Git ordinaire, tout en chargeant le média en jeu.

1. **Dépôt** : les fichiers (WebP animés natifs, ou ZIP si nécessaire) sont publiés dans une Release **publique** d'un dépôt du propriétaire : le Hub `Zombicide-40k` par défaut, mais une Release **déjà publiée par l'auteur dans un autre de ses dépôts (par exemple le labo Combat ou Exploration) est une source valide**, sans la republier ni la copier. Conditions : dépôt public, tag immuable, nom de pack stable, et pin avec `releaseId`, `assetId`, taille et SHA-256 vérifiés. Une Release qui n'est pas épinglée ne fait pas foi. Ne jamais demander à l'auteur de ré-uploader un média déjà en Release. L'auteur dépose les médias dans les Releases ; si une Release manque, demander sa création à l'auteur, sans redemander les fichiers déjà publiés.
2. **Pin** : un descripteur `release-packs/<pack>.json` (schéma `gensrpg-release-media-replacements-v1`) liste `sources` (nom, tag, `releaseId`, `assetId`, URL, taille, SHA-256) et `media` (créature, rôle, vue, ID de catalogue, fichier ou membre de ZIP, taille, SHA-256, nombre d'images, cadence, taille source, `transport` `native`, `strip` ou `sheet` — planche maître PNG en grille, recentrée sans rognage sur un carré puis encodée en WebP animé natif —, `activate`). Seul ce descripteur entre dans Git.
3. **Matérialisation** : `tools/materialize_creature_release_replacements.py` télécharge chaque source, vérifie taille et SHA-256, décode les images (nombre de frames, alpha réel, cadence) puis écrit le média dans le staging de compilation (`assets/library/capture/creatures/<créature>/release-vN/…`) et met à jour le catalogue **de l'artefact seulement**. La publication finale sert les médias de créatures depuis `gensrpg-media` ; ils sont retirés de l'artefact final du Hub selon la règle 0 QUATER. Rien n'est recommité.
4. **Preuve** : un workflow candidat dédié (`<pack>-candidate.yml`) prouve octets, empreintes, IDs et chemins avant toute activation ; le publisher PWA existant reste l'unique chemin de publication. Le budget de `tools/pages_release_budget.v1.json` s'applique.
5. **Pourquoi pas de lien direct** : le navigateur refuse la lecture des pixels d'une URL de Release (CORS). Le jeu charge donc les médias de créatures matérialisés sur `gensrpg-media`, jamais l'URL de la Release. Les IDs de catalogue restent stables ; un nouveau pack remplace ou ajoute des IDs sans toucher aux anciens.
6. **Avant la Release** : un média de créature doit avoir été validé par l'auteur (aperçus face et dos, première image conforme au maître approuvé) selon la charte Monster Capture des modèles, animations et icônes.

## RÈGLE 0 QUATER — Site médias `gensrpg-media` (23 décembre 2026)

**Décision auteur : les médias Capture sont publiés sur un second site GitHub Pages, pour ne plus alléger à chaque nouvelle créature.**

### Qui publie quoi
- Site principal `slyen4425-cloud.github.io/Zombicide-40k/` : code, éditeurs, catalogue officiel. Budget inchangé : **900 Mio**, mesuré après le retrait des médias.
- Site médias `slyen4425-cloud.github.io/gensrpg-media/` : la bibliothèque `capture-assets/assets/library` (créatures, effets, décors de combat). Même origine que la PWA : pas de blocage CORS, et le service worker met ces fichiers en cache comme avant.
- Le dépôt `gensrpg-media` ne contient que son workflow et `source.json` (`hubSha`). Aucun média dans Git : la source reste les Releases et la branche `global-assets`.
- `tools/media_site.v1.json` active la bascule. `tools/split_media_site.mjs`, dernière étape avant l'envoi, ne retire les médias que si le site médias sert **les mêmes octets** (SHA-256), puis redirige les adresses. Sinon la CI échoue et rien n'est publié.

### Ajouter un pack ou un média (ordre obligatoire)
Avant toute étape dans un dépôt autre que celui de la tâche, obtenir l'accord de l'auteur. Vérifier les PR ouvertes ; aucune branche d'un autre chantier n'est modifiée.
1. Hub, sur une branche : pin `release-packs/<pack>.json` et pins habituels (Combat, catalogue), comme avant.
2. `gensrpg-media`, sur une branche : `source.json` reçoit le SHA du commit Hub poussé à l'étape 1. PR, CI verte, fusion, puis vérifier que le site médias est republié.
3. Hub : PR (relancer sa CI si elle a tourné avant l'étape 2), fusion, vérification HTTPS.

Cela vaut aussi pour tout changement du SHA `global-assets` qui ajoute ou modifie un fichier.

### Limite et site plein
- GitHub limite un site Pages à **1 Go** (et environ 100 Go de trafic par mois). La construction du site médias s'arrête à **900 Mio**.
- Surveiller la taille réelle. Dès que la limite de construction est atteinte ou que le prochain pack risque de dépasser 1 Go, proposer à l'auteur un nouveau dépôt médias (par exemple `gensrpg-media-2`) sans réduire la qualité des images. Ne créer le dépôt et ne modifier la répartition des médias qu'après accord de l'auteur. L'extension de `tools/media_site.v1.json`, `split_media_site.mjs` et `build_media_site.mjs` doit alors être certifiée. Ne jamais relever un budget sans accord de l'auteur.


## RÈGLE 0 QUINQUIES — Options d’éditeur en volets repliés (23 décembre 2026)

**Décision auteur, pour tous les éditeurs (Hub, Combat, Exploration).** Toute nouvelle option d’éditeur va dans un volet replié, avec les options du même sujet. Jamais de gros bloc ouvert au milieu de l’écran.

- Volet fermé à l’ouverture ; champs compacts, dans le style existant.
- Une case à cocher reste petite, son texte à côté.
- Un choix parmi plusieurs comportements = une liste déroulante, pas un nouveau bloc.
- Vérifier le rendu sur téléphone paysage et sur PC avant de livrer.

## RÈGLE 0 SEXIES — La 3D ne dénature pas le style graphique (24 décembre 2026)

**Décision auteur.** Le style dessiné est ce qui place GenSrpG au-dessus des autres jeux du genre. Toute vue 3D (carte, objets, sols, plus tard combat) le conserve : volumes peints avec les dessins d’origine, contours et bords irréguliers, jamais de formes lisses, cubiques ou en couleurs unies. Dans le doute, l’objet garde son image. Détail : `docs/LAB_CHARTE.md` 6.11 bis du labo Exploration.

## RÈGLE 0 — CRITIQUE : publication unique et sans bibliothèque recopiée (5 novembre 2026)

**Règle bloquante pour GenSrpg, Labo Combat et Labo Exploration, chacun sur son dépôt propriétaire.** Aucune règle de ce chapitre n'autorise un dépôt à modifier les sources privées d'un autre.

1. **Une bibliothèque canonique par site** : ne jamais copier la bibliothèque Combat/Capture, sprites, musiques ou atlas en intégralité dans plusieurs previews. Toute prévisualisation ancienne peut conserver un lien compatible, mais pas reconstituer sans justification une seconde bibliothèque lourde. Ne pas placer les ZIP sources dans l'artefact navigateur sans usage réel démontré.
2. **Preuve de poids avant déploiement** : mesurer les octets réels de l'artefact Pages non compressé, les ressources par sous-arbre et le nombre de copies. Budget du site publié **900 Mio non compressés**, à ne jamais relever sans accord explicite de l'auteur, modification de cette charte et test ; ne jamais seulement augmenter timeout/retries pour masquer un site trop lourd.
3. **Préservation des contrats** : garder les URL des éditeurs, l'unique source de jeu, les importations ESM réelles, les vrais assets, les sauvegardes et les scopes PWA. Les anciennes URL doivent être redirigées explicitement si leur contenu est retiré ; une redirection ne prouve pas que l'ancienne version fonctionne toujours. Tester HTTPS, SHA, Android paysage et PC avant GREEN.
4. **Source distincte du déploiement** : le `main` du laboratoire est une autorité de code, pas une licence de copier ou supprimer aveuglément `gh-pages` ou l'historique. Les travaux auteur sont réconciliés par contrats et PR ciblées ; ne jamais importer une ancienne branche divergente en bloc.
5. **Gate permanent** : un unique publisher par site, métriques et contrôle de duplication avant `upload-pages-artifact`, tests navigateur et liens, checkpoint avant/après, CI du SHA exact, preuve HTTPS après publication. **Aucune fusion quand le poids, les imports ou la publication sont rouges.** Aucun original, média auteur, sauvegarde ou branche ne doit être effacé par un nettoyage de build.

**Exception temporaire vérifiée (5 novembre 2026)** : `capture-world-2v2-test.html`, URL déjà publiée, consomme encore la bibliothèque Combat V1 épinglée et `runtime-data/author-inputs.json`. Ne pas retirer son transport tant qu'une migration fonctionnelle équivalente vers V2, démontrée dans le vrai navigateur et dans le smoke HTTPS, n'a pas été certifiée. Cette dépendance utile et documentée doit être mesurée au même budget ; ce n'est pas une autorisation de multiplier les previews ni de conserver des paquets inutilisés.

Cette règle prime sur les workflows historiques, même s'ils étaient autrefois verts.



Cette charte est la référence obligatoire avant chaque travail sur GenSrpG. Elle s’applique à toutes les branches, tous les fils de discussion et toutes les futures versions.

Objectif : empêcher les régressions, l’empilement de correctifs, le mélange entre modes, les doubles sources de vérité et les fonctions globales qui reprennent l’autorité sur des systèmes déjà validés.

## 1. Quatre modules de jeu strictement séparés

GenSrpG comporte quatre modules principaux :

1. Survie
2. Dungeon / Aventure RPG
3. Monster Capture
4. Duel / Affrontement PvP

Un module ne pilote jamais directement le runtime, l’UI, les données privées ou les règles d’un autre module.

Ce qui est réellement commun doit passer par les composants Core internes existants et documentés des dépôts actifs ; ne pas utiliser le dépôt `GenSrpg_core` en pause.

## 2. Un système validé ne doit pas être recréé

Avant d’ajouter une fonction, vérifier si elle existe déjà : stats, dés, fiche personnage, inventaire, équipement, sets, sauvegarde, navigation, combat, dégâts, armure, résistances, progression, déplacement, assets, spawn, événements ou règles configurables.

Si elle existe, le nouveau contenu utilise son API. Il ne crée pas de second système concurrent.

## 3. Une responsabilité critique = un propriétaire unique

Une seule autorité active est permise pour chaque domaine :

- navigation globale : Shell/UI principal ;
- stats : Core stats ;
- dés : Core dice + présentation du module ;
- inventaire/équipement/sets : Core inventory/equipment ;
- sauvegarde/reprise : Core storage + état du module ;
- fiche personnage : Shell/module actif selon contexte, jamais Tactical ;
- déplacement Dungeon : Dungeon ;
- déclenchement du combat Dungeon : Dungeon ;
- résolution du combat tactique : Tactical ;
- retour de résultat : contrat Tactical -> Dungeon ;
- Survie : runtime Survie ;
- Capture : runtime Capture ;
- PvP : runtime PvP ;
- assets : resolver central ;
- cache PWA : service worker.

Si deux fichiers pensent posséder la même responsabilité, le développement s’arrête jusqu’à clarification.

## 4. Fonctions protégées

Ne jamais écraser silencieusement :

- fiche personnage ;
- navigation ;
- stats et calculs dérivés ;
- dés et interprétation des jets ;
- calcul de touche ;
- dégâts / armure / résistances / critique ;
- inventaire / équipement / sets ;
- sauvegarde / reprise / export ;
- déplacement ;
- participants d’un combat ;
- XP / récompenses / loot ;
- résolution d’assets ;
- cache/version PWA.

Ordre d’extension autorisé : API existante -> hook/événement documenté -> stratégie injectée -> nouvelle méthode du propriétaire -> modification du propriétaire avec tests.

## 5. Pas de pollution globale

Interdits par défaut :

- MutationObserver sur document.body/documentElement ;
- listener global capture bloquant la propagation ;
- stopImmediatePropagation comme mécanisme général d’autorité ;
- location.reload comme navigation ;
- heartbeat global ;
- setInterval permanent ;
- retries longs destinés à reprendre une fonction écrasée ;
- monkey-patch global sans propriétaire clair ;
- scan DOM général d’un autre module ;
- auto-install implicite d’un module complexe.

Tout module temporaire doit fournir install() + dispose() et libérer observers/listeners/timers.

## 6. Contrats explicites entre modules

Exemple Dungeon/Tactical :

Dungeon -> startTacticalCombat(snapshot)
Tactical -> CombatResult
Dungeon -> applyCombatResult(result)

Tactical reçoit ce dont il a besoin et ne relit pas arbitrairement toute l’application pendant le combat.

Même logique pour Survie, Capture et PvP.

## 7. Une source de vérité unique par donnée

Exemples :

- Force finale : Core stats ;
- équipement porté : Core inventory/equipment ;
- position Dungeon : état Dungeon ;
- PV pendant combat Tactical : état Tactical puis résultat appliqué au Dungeon ;
- règles RPG : configuration normalisée ;
- personnage sélectionné : Shell/module actif.

L’UI affiche ou met en cache ; elle ne devient pas une deuxième source de vérité.

## 8. Aucun calcul important dupliqué dans l’UI

L’UI affiche le calcul fourni par le moteur. Elle ne recalcule pas touche, bonus de stat, dégâts, armure, résistance, critique, XP ou mouvement.

Le moteur doit renvoyer un détail explicable, par exemple :

Épée 2
+ Force 16 : +1
= dégâts bruts 3
- Armure 3
= 0
Jet d’armure : 50 % blocage / 50 % minimum 1 dégât
Résultat final : 1 dégât

## 9. Découpage physique obligatoire du code

index.html doit devenir un shell léger et ne doit plus contenir l’essentiel du runtime.

Structure cible :

assets/gensrpg/core/
assets/gensrpg/shell/
assets/gensrpg/survival/
assets/gensrpg/dungeon/
assets/gensrpg/tactical/
assets/gensrpg/capture/
assets/gensrpg/pvp/
assets/gensrpg/builders/

Un fichier ne doit pas mélanger plusieurs domaines majeurs. Un fichier de performance ne doit pas devenir bootstrapper Tactical, un fichier UI ne doit pas devenir moteur de règles, etc.

## 10. Découpage physique obligatoire des assets

Les assets doivent suivre les mêmes frontières que le code.

Structure cible :

assets/common/
assets/survival/
assets/dungeon/
assets/capture/
assets/pvp/

Puis des sous-dossiers explicites : heroes, enemies, creatures, bosses, items, tiles, walls, doors, traps, chests, icons, ui, effects, arenas, biomes, etc.

Règles :

- un asset spécifique ne sort pas de son module ;
- aucun fallback automatique d’un module vers un autre ;
- les chemins doivent passer par un resolver central quand il existe ;
- noms d’assets uniques ou préfixés ;
- les assets vraiment partagés seulement vont dans common ;
- toute migration d’assets se fait avec table ancien chemin -> nouveau chemin et compatibilité temporaire contrôlée.

## 11. Les éditeurs produisent des données, pas du runtime

Flux autorisé : Éditeur -> données validées -> sauvegarde -> runtime du module.

Interdit : Éditeur -> modification directe du runtime actif.

## 12. Travail toujours sur base connue

Avant chaque changement :

- relever le SHA exact du main à jour (ou de global-assets pour son catalogue) ;
- examiner les PR ouvertes et ne pas modifier le travail en cours de Claude ou d'une autre IA ;
- créer une branche dédiée et une PR ;
- créer une branche de sauvegarde si un runtime validé est touché ;
- ne jamais développer ou pousser directement sur main, ni réécrire l'historique ;
- demander l'accord de l'auteur avant toute modification d'un autre dépôt.

## 13. Périmètre déclaré avant codage

Avant de coder, écrire :

- module concerné ;
- propriétaire ;
- systèmes existants réutilisés ;
- fonctions qui ne doivent pas être touchées ;
- tests nécessaires ;
- risque inter-module.

Si le périmètre déborde, on arrête et on recadre.

## 14. Tests du vrai chemin réel

Un test ne doit pas injecter artificiellement la bonne valeur lorsque le risque est justement dans le raccord.

Exemple : pour 16 Force -> +1 dégât, le test part d’un vrai héros avec Force 16 et traverse stats -> snapshot -> arme -> attaque -> dégâts.

## 15. Tests sentinelles permanents

La CI doit progressivement posséder des sentinelles pour :

- Survie ;
- Dungeon ;
- Monster Capture ;
- Duel/PvP ;
- fiche héros ;
- Save & Quit / reprise ;
- déplacement ;
- stats ;
- dés ;
- combat ;
- sauvegardes ;
- PWA/cache ;
- frontière inter-modules.

## 16. Règle de gel fonctionnel

Une fonction déclarée stable devient protégée. Ses invariants sont documentés et testés.

Tout futur changement qui touche cette fonction doit le déclarer explicitement et repasser ses tests sentinelles.

## 17. Gestion des régressions

En cas de régression :

- pas de nouvelle rustine immédiate ;
- revenir à la dernière version sûre ;
- identifier le premier changement responsable ;
- retirer ou isoler l’autorité fautive ;
- préférer un correctif soustractif ;
- ajouter un test reproduisant précisément la régression.

## 18. Refactor progressif uniquement

Pas de big-bang.

Ordre générique : documenter -> tester les frontières -> identifier le propriétaire -> déplacer une responsabilité -> retirer l’ancienne autorité -> comparer -> publier un petit jalon -> continuer.

Le code historique peut rester dans Git mais n’a pas besoin de rester chargé en production.

## 19. Sauvegardes et migrations

Toute structure persistante modifiée doit conserver la compatibilité ou fournir une migration versionnée, idempotente et testée.

## 20. Publication

1. branche dédiée ;
2. tests ;
3. revue des fichiers modifiés ;
4. vérification de non-interférence ;
5. sauvegarde main ;
6. PR/merge ;
7. SHA exact ;
8. CI main ;
9. GitHub Pages ;
10. relance PWA si cache changé ;
11. test utilisateur ciblé.

La CI du SHA exact doit être verte avant fusion ; une CI rouge bloque la fusion et la publication. Vérifier la branche distante et le SHA du commit. Après publication, contrôler le site réellement servi en HTTPS et préciser la recette PWA, les tests effectués et ceux restant à faire.

## 21. Critère de fin d’un chantier

Un chantier n’est terminé que si :

- le propriétaire cible est unique ;
- l’ancien propriétaire est retiré du runtime ;
- les tests unitaires sont verts ;
- le vrai raccord est testé ;
- les frontières inter-modules sont testées ;
- la documentation est à jour ;
- la CI est verte ;
- le comportement utilisateur ciblé est validé.

## 22. Règle finale

Quand deux solutions sont possibles, choisir celle qui réduit les effets globaux, réutilise l’existant, sépare les modules, garde une seule source de vérité, facilite les tests et le rollback, et minimise le risque pour les autres modes.

Cette charte prime sur la solution la plus rapide.

## 23. Priorité au diagnostic de conflit d’affichage avant toute modification fonctionnelle

Lorsqu’une nouvelle interface, map, overlay, popup, panneau ou couche visuelle apparaît puis qu’une ancienne fonction UI cesse de répondre (par exemple : fiche personnage impossible à ouvrir après ajout de la map de combat), il faut d’abord considérer le problème comme un conflit d’affichage ou d’événement, pas comme une panne du système métier.

Avant de modifier la fiche personnage, la navigation, les stats ou tout autre système protégé, vérifier obligatoirement :

- `z-index` et ordre réel des couches ;
- présence d’un overlay transparent ou invisible encore actif ;
- `display`, `visibility`, `opacity`, `pointer-events`, `position` et taille des conteneurs ;
- backdrop ou `div` plein écran resté monté après fermeture ;
- classe CSS d’état non retirée ;
- verrouillage `overflow` du `body` ;
- élément invisible qui intercepte les clics ;
- listener en phase capture ;
- `preventDefault`, `stopPropagation` ou `stopImmediatePropagation` ;
- focus trap ou modal encore actif ;
- observer DOM qui réaffiche la couche ;
- fonction de rendu du nouveau module qui remonte par-dessus l’ancienne vue après le clic.

Règle stricte : si le défaut est apparu après l’ajout d’une nouvelle couche UI, corriger uniquement le conflit de couche ou d’événement démontré. Ne pas réécrire la fiche personnage, le routeur, le système de clic ou le moteur concerné tant qu’ils ne sont pas prouvés fautifs.

Exemple de diagnostic attendu : « Depuis l’ajout de la map de combat, la fiche personnage ne s’ouvre plus. Vérifier d’abord overlay/z-index/pointer-events/listeners de la map, puis corriger cette couche uniquement. »

Toute correction de ce type doit être accompagnée d’un test navigateur qui prouve simultanément que la nouvelle couche fonctionne et que l’ancienne fonction UI reste cliquable après ouverture/fermeture.

## 24. Aucune règle de gameplay importante codée en dur : tout doit être éditable, transparent et explicable

GenSrpG est un moteur de création de jeux paramétrable. Son objectif n’est pas d’imposer des règles cachées, mais de permettre au créateur de comprendre, modifier, sauvegarder, exporter et réutiliser les règles de son jeu.

Par conséquent, aucune valeur de gameplay autoritaire ne doit être enfermée dans le code si elle appartient au design du jeu.

Cela concerne notamment :

- caractéristiques et statistiques ;
- statistiques dérivées ;
- formules, paliers, gains, multiplicateurs, minimums, maximums et caps ;
- précision et chances de toucher ;
- dégâts physiques, magiques ou élémentaires ;
- armure, défense et résistances ;
- PV, mana et autres ressources ;
- critique, esquive et initiative lorsqu’ils dépendent d’une règle ;
- mouvement, portée et distances configurables ;
- XP, niveaux et progression ;
- coûts, cooldowns, charges et consommations ;
- économie, valeurs, drops et récompenses ;
- toute autre règle exposée au créateur ou susceptible de varier selon un monde/profil.

### Configuration avant code

Le runtime doit lire ces valeurs depuis une configuration normalisée appartenant au profil, au monde ou au module concerné.

Les nombres de gameplay ne doivent pas être dispersés comme des « nombres magiques » dans les fonctions du runtime.

Une valeur par défaut peut exister dans le Core uniquement pour :

1. initialiser un nouveau profil ;
2. migrer une ancienne sauvegarde ;
3. fournir un fallback technique contrôlé lorsqu’une configuration est absente ou invalide.

Dès qu’une configuration valide existe, elle devient l’autorité. Le défaut du code ne doit jamais reprendre silencieusement le dessus sur une valeur sauvegardée par l’utilisateur.

### Les statistiques doivent être pilotées par les données

Lorsqu’une statistique ou une caractéristique est créée, son nom, son identifiant, sa valeur de base, ses limites, ses liens avec les statistiques dérivées et ses règles doivent être décrits autant que possible par des données configurables plutôt que par des branches de code spécifiques à son nom.

Les primitives réellement génériques du moteur peuvent être codées (`step`, pourcentage, addition, multiplicateur, cap, minimum, etc.), mais leurs paramètres de gameplay doivent venir de la configuration.

Exemple autorisé :

`bonus = floor(Force / physicalDamageStep) * physicalDamageGain`

à condition que `physicalDamageStep` et `physicalDamageGain` proviennent de la règle active et soient éditables.

Exemple interdit :

`if (force >= 10) damage += 1`

si le `10` et le `1` sont des décisions de gameplay impossibles à modifier dans la configuration.

### Transparence obligatoire

Toute règle utilisée pour produire un résultat important doit pouvoir être expliquée à l’utilisateur.

Le moteur doit pouvoir fournir les valeurs ayant participé au calcul : valeur de départ, caractéristique utilisée, règle active, bonus/malus, équipement ou effet appliqué, réduction, seuil, jet éventuel et résultat final.

L’interface ne doit pas afficher uniquement « 3 dégâts » si le moteur peut expliquer :

`Arme 2 + Force 16 avec règle 10/+1 = 3 dégâts bruts - Armure 3 = 0 -> test d’armure 50/50 -> 1 dégât final`.

### Édition, sauvegarde et portabilité

Une règle annoncée comme configurable doit réellement être :

- modifiable depuis l’éditeur ou le réglage approprié ;
- sauvegardée dans les données du profil/monde ;
- restaurée après reprise ;
- exportable/importable lorsque le profil ou le monde l’est ;
- respectée par tous les modules qui consomment cette règle via le Core.

### Tests obligatoires contre le codage en dur

Pour chaque nouvelle règle Core configurable, les tests doivent vérifier au minimum :

1. le comportement avec les valeurs par défaut ;
2. le comportement avec des valeurs personnalisées différentes ;
3. que la valeur personnalisée gagne réellement sur le fallback ;
4. que le détail explicatif reflète la règle réellement utilisée.

Un test qui ne passe qu’avec les valeurs par défaut ne suffit pas à prouver qu’une règle est réellement configurable.

Cette règle s’applique à toute la restructuration actuelle et aux développements futurs de GenSrpG.

## 25. Checkpoint obligatoire au début de chaque chantier et point de reprise unique

À chaque nouveau chantier, avant le premier changement de code, de configuration ou d’asset :

1. identifier le SHA exact servant de base ;
2. créer un checkpoint de départ lisible sur ce SHA, au format `checkpoint/gensrpg-start-<chantier>-YYYY-MM-DD` ;
3. créer la branche de travail dédiée depuis exactement ce checkpoint ;
4. mettre à jour `docs/GENSRPG_CURRENT_WORK.md` avec au minimum : chantier, branche, checkpoint de départ, SHA de base, dernier checkpoint vert, périmètre, fonctions protégées, tests prévus, risques et prochaine étape.

Si le checkpoint de départ a été oublié, il doit être recréé rétroactivement sur le véritable SHA de base. Il est interdit de créer un checkpoint tardif sur un état déjà modifié en le présentant comme le début du chantier.

Lorsqu’un chantier est long, créer des checkpoints intermédiaires pour chaque jalon structurel vert important.

À la fin d’un jalon validé :

1. CI/tests requis verts ;
2. créer un checkpoint final lisible au format `checkpoint/gensrpg-<chantier>-green-YYYY-MM-DD` sur le SHA exact validé ;
3. mettre à jour `GENSRPG_CURRENT_WORK.md` avec le résultat, les tests/runs utiles et le prochain chantier ;
4. fournir un lien de test manuel lorsque le comportement utilisateur doit être vérifié ;
5. ne pas commencer le chantier suivant avant d’avoir créé son propre checkpoint de départ.

En cas de changement de fil de discussion, la reprise doit pouvoir se faire en lisant seulement :

1. `docs/GENSRPG_CHARTE.md` ;
2. `docs/GENSRPG_CURRENT_WORK.md` ;
3. le checkpoint indiqué dans ce fichier.

La procédure détaillée est conservée dans `docs/GENSRPG_CHECKPOINT_POLICY.md`.


## 26. Accès à `index.html` : demander directement le fichier exact à l'utilisateur

`index.html` est un fichier historique très volumineux. Les outils de lecture ou de modification GitHub peuvent l'échouer, le tronquer, retourner un contenu inutilisable ou provoquer des tentatives répétées coûteuses et peu fiables.

### Règle obligatoire

Dès qu'un chantier nécessite de **consulter, comparer ou modifier le contenu exact de `index.html`**, ne pas commencer par multiplier les tentatives de lecture du fichier via les connecteurs GitHub.

La procédure normale est désormais :

1. identifier d'abord la **branche / le checkpoint / le SHA exact actuellement requis par le chantier** ;
2. résoudre le **SHA exact** de cet état ;
3. fournir immédiatement à l'utilisateur le lien GitHub direct vers ce fichier précis, de préférence sous forme de permalink SHA :

   `https://github.com/slyen4425-cloud/Zombicide-40k/blob/<SHA_EXACT>/index.html`

4. demander explicitement à l'utilisateur :
   - d'ouvrir ce lien ;
   - de télécharger le fichier `index.html` correspondant ;
   - de le compresser en ZIP si nécessaire ;
   - de joindre ce ZIP à la conversation ;
5. vérifier le fichier reçu avant utilisation :
   - SHA / blob Git si possible ;
   - taille/cohérence ;
   - correspondance avec le checkpoint ou SHA demandé ;
6. utiliser ensuite **le fichier reçu et vérifié** pour toute inspection ou modification locale du gros HTML ;
7. continuer à utiliser GitHub comme autorité pour :
   - la branche ;
   - les checkpoints ;
   - les SHA ;
   - les commits ;
   - les diffs ;
   - la CI ;
   - la publication.

### Interdictions

- ne pas répéter plusieurs fois une méthode de lecture GitHub déjà connue comme défaillante sur ce gros fichier ;
- ne pas tenter de faire transiter les ~8 Mo de `index.html` par une API/connecteur qui vient déjà d'échouer ;
- ne pas utiliser une vieille copie locale simplement parce qu'elle est disponible si le chantier exige un état plus récent ;
- ne jamais supposer qu'un fichier reçu précédemment correspond encore au HEAD courant : vérifier sa référence.

### Exception

Une lecture légère de métadonnées GitHub reste autorisée pour :
- résoudre le SHA courant ;
- vérifier le blob ;
- comparer des commits ;
- confirmer qu'`index.html` a ou non changé.

Mais si le **contenu exact** du fichier est nécessaire, la demande du fichier à l'utilisateur devient la voie normale, pas une solution de dernier recours.

Cette procédure est un mécanisme d'accès contrôlé au gros fichier ; elle ne remplace pas GitHub comme source de vérité du projet.


## 27. Publication proportionnée au risque et diagnostic des sentinelles historiques (25 octobre 2026)

Cette règle précise les sections 15, 20 et 21 : **toute CI rouge bloque la fusion et la publication**. Un échec historique doit être diagnostiqué, documenté et résolu avant fusion. Aucun contrôle n'est supprimé ou déclaré vert artificiellement.

### Trois classes de changement

- **C1 — Correctif localisé** : propriétaire unique, petite modification réversible, aucune modification de contrat, stockage, migration, calcul partagé ou API publique. Exécuter tests du propriétaire, test de reproduction, non-régression ciblée et contrôle du diff. Le déploiement reste soumis à la sécurité des données.
- **C2 — Modification fonctionnelle ou transversale** : contrat, shell, cache PWA, sauvegarde, migration, chargement, navigation, ou interaction de plusieurs modules. Exécuter tests ciblés, vrais parcours utilisateurs, compatibilité des données, tests navigateur et sentinelles des frontières concernées. Un correctif PWA est C2, même s'il modifie un seul fichier.
- **C3 — Restructuration/autorité critique** : extraction de propriétaire, refactor multi-modules, règles Core, réécriture d'architecture. Exécuter la matrice d'architecture et d'intégration complète et checkpoint GREEN.

### Traitement obligatoire d'une CI rouge

1. Identifier le premier échec et le reproduire sur le SHA de base **inchangé** avec le même environnement et la même suite.
2. Classer avec preuve : **régression introduite**, **échec préexistant**, **sentinelle historique couplée aux octets**, ou **infrastructure instable**.
3. Toute CI rouge, y compris un échec préexistant ou d'infrastructure, bloque la fusion.
4. Documenter les échecs préexistants (test, SHA de base, logs, propriétaire, ticket de réparation) et corriger la cause dans le périmètre autorisé avant fusion ; demander l'accord avant d'intervenir dans un autre dépôt. Ne jamais masquer l'échec ni changer les valeurs attendues sans preuve.
5. Pour une sentinelle historique qui compare un blob exact, vérifier si elle teste une propriété fonctionnelle ou uniquement une empreinte obsolète. Conserver la protection du comportement ; mettre à jour le mécanisme de reconstruction historique dans un lot distinct si nécessaire. Ne pas modifier le runtime pour satisfaire une empreinte de test.

### Publication et rollback

La PR indique sa classe, ses fichiers, ses tests requis et les workflows réellement non applicables justifiés. Aucune PR, quelle que soit sa classe, n'est fusionnée si sa CI n'est pas verte. Garder un point de retour identifiable et valider la version réellement servie après déploiement. Une mise à jour PWA doit être testée sur application déjà installée, avec et sans réseau, sans suppression des sauvegardes.

La règle « une branche/un lot » et l'autorité unique restent applicables. Cette procédure ne permet jamais de contourner une vraie régression.


## Synchronisation tripartite — Labo Combat / Labo Exploration / GenS RPG (27 octobre 2026)

**Architecture obligatoire :** Labo Combat est la source officielle du moteur de combat, des capacités, de l'IA, des animations et de l'éditeur de créatures. Labo Exploration est propriétaire du moteur d'exploration 2.5D, de ses rencontres et de ses scènes. GenS RPG est propriétaire de l'intégration Monster Capture, de la progression, des identités, des sauvegardes et des résultats persistants. Aucun projet ne duplique l'autorité ou le moteur d'un autre.

**Trois dépôts, un contrat de liaison versionné :** le Labo Combat publie sur son `main` une version validée (commit SHA immuable ou tag) avec son contrat d'intégration public. Labo Exploration et GenS RPG consomment le même contrat et la même version de référence via des adaptateurs distincts, sans copie concurrente du moteur. Les évolutions du contrat doivent être compatibles ou explicitement versionnées; les capacités optionnelles sont annoncées et testées.

**Chaîne de synchronisation :** (1) chaque lot part du main à jour du propriétaire sur une branche isolée avec checkpoint START, tests RED/GREEN et revue des PR ouvertes ; (2) les changements Combat sont intégrés dans son `main` par PR uniquement après CI verte ; (3) certifier le nouveau SHA exact de Combat ; (4) proposer la mise à jour des pins et tests du Hub et, si nécessaire, du consommateur Exploration ; obtenir l'accord de l'auteur avant de modifier chaque autre dépôt ; (5) chaque consommateur adopte le SHA certifié par sa propre PR à CI verte, vérifie les contrats, dépendances et tests d'intégration et conserve son rollback. Aucune mise à jour automatique depuis la pointe mouvante de `main`.

**Synchronisation Exploration ↔ GenS RPG :** Labo Exploration doit également publier des versions stables de son `main`, identifiées par SHA ou tag. GenS RPG récupère les versions validées du moteur d'exploration via un contrat d'exploration versionné, indépendant du contrat Combat, afin d'intégrer les cartes, rencontres, déplacements, intérieurs et leurs futures évolutions. Le lien des rencontres vers le combat emprunte le contrat Combat commun; aucune dépendance circulaire ni autorité multiple. Une mise à jour d'Exploration ne remplace pas les sauvegardes ou règles propriétaires de GenS RPG.

**Matrice de compatibilité :** enregistrer pour chaque version GenS RPG les SHA validés du Labo Combat et du Labo Exploration, les versions de leurs contrats et les tests/preview correspondants. Vérifier la compatibilité croisée lorsqu'une évolution Combat affecte Exploration et Monster Capture. Si l'un des contrôles échoue, conserver la dernière combinaison GREEN sans masquer les erreurs ni modifier artificiellement les sentinelles. Prévoir une preview sur smartphone paysage et le retour arrière avant promotion.

Les pins exacts du Hub sont l'autorité de la version intégrée ; cette politique ne constitue pas une preuve de l'état réel d'un déploiement. La mise en œuvre reste soumise aux autorisations, validations et PR propres à chaque dépôt.

## Prévention des files GitHub Actions bloquées (30 octobre 2026)

Cette règle s'applique à **chaque chantier**, aux trois dépôts GenSrpg, Labo Combat et Labo Exploration, et à tout workflow susceptible de déclencher une publication.

1. **Avant un lot et avant de publier**, relever les SHAs des branches réellement publiées (`gh-pages` pour l'éditeur Combat ; `main` pour GenSrpg et Exploration), les PR ouvertes et les exécutions GitHub Actions des états `queued`, `pending`, `waiting`, `in_progress` et `requested`. Vérifier séparément le déploiement Pages, les CI de la branche et les runs du commit exact ; un ancien run d'une autre branche n'est pas un blocage prouvé.
2. **Trier par risque** : ne jamais interrompre un déploiement en cours, la CI du SHA actuel, un checkpoint utile, une PR active ou une synchronisation inter-dépôts sans identifier son propriétaire. Les échecs `completed/failure` ne sont **pas** des actions à nettoyer : diagnostiquer leur étape défaillante et corriger la cause. Ne pas supprimer de branche, historique, artefact ou workflow pour rendre un voyant vert.
3. **File suspecte** : une exécution sans progression depuis plus de 30 minutes est à examiner ; une exécution devenue inutile (branche/commit remplacé, PR fermée, ou ancien run après preuve d'un déploiement plus récent) peut être annulée après vérification. L'annulation doit cibler **l'ID exact du run** et être journalisée. Si l'accès disponible n'autorise pas l'annulation, le dire explicitement et transmettre son lien direct : interdiction d'annoncer un nettoyage non effectué.
4. **Concurrence** : pour une CI ordinaire, préférer une clé par workflow et par ref (`github.workflow` + `github.ref`) et l'annulation des précédentes exécutions **de la même ref seulement** ; limiter les jobs par un `timeout-minutes` adapté. Pour les publications Pages, conserver un seul propriétaire de déploiement, protéger le SHA cible et sérialiser les mises en ligne : ne jamais appliquer `cancel-in-progress: true` indistinctement à la publication.
5. **Preuve de fin** : relever les runs de CI et de Pages correspondant au commit publié, leurs conclusions, la révision réellement servie et les exécutions restant en attente. `GREEN` signifie tests requis + publication du bon SHA ; ni un ancien voyant orange ni un nouveau déploiement vert ne prouvent seuls la livraison. Refaire le contrôle de file après toute tentative de débloquage.
6. **Reprise** : inscrire dans le journal de chantier les ID des runs suspects, le motif de tri, l'action entreprise ou sa limite d'autorisation, le SHA protégé et le dernier statut connu. Toute nouvelle équipe ou conversation doit poursuivre le diagnostic à partir de ces preuves et non relancer aveuglément plusieurs workflows en parallèle.

Ces règles ne dispensent jamais des tests, checkpoints, revues et validations fonctionnelles déjà exigés par la présente charte.
