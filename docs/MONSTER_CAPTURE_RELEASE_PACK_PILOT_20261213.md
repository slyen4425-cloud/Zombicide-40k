# Monster Capture — pilote GitHub Releases (13 décembre 2026)

Objectif : distribution des médias du jeu et des futures applications natives sans abonnement supplémentaire. Aucun changement de PWA, du moteur, des éditeurs, des sauvegardes ni de la méthode de travail des laboratoires. Pas de nouveau fournisseur facturable.

Premier pack expérimental : animations de la créature lunaire issues du chemin public assets/library/capture/creatures/creature_lunaire/animations au commit exact 04daaaf70cd939074b026633d61ed1d1d0d3bfb4 du labo Combat. Filtrage des images uniquement ; pas d'archives auteur, d'identifiants personnels ni de sons privés. Ce pack est un test de transport, pas une sélection certifiée des animations finales. Aucun déplacement de source.

Le CI PR construit un ZIP déterministe et manifeste SHA-256, vérifie les octets et chemins, limite à 256 Mio décompressés et ne stocke aucun artefact Actions supplémentaire. Après fusion et CI verte, le push sur main déclenche la publication d'une prérelease non production puis son téléchargement et sa vérification. Le workflow manuel reste disponible pour un nouvel essai. Un probe Chromium vérifie aussi le téléchargement direct CORS depuis l'origine PWA, sans modifier la PWA. Un échec CORS bloque la bascule PWA mais pas la distribution native du pack. Le tag ne doit jamais être écrasé.

Avant une migration réelle : sélectionner les médias effectivement référencés du moteur officiel, mesurer les packs par biome/usage, tester le téléchargement avec le navigateur réel (CORS et redirections GitHub), installation atomique avec vérification d'intégrité, stockage local et reprise hors ligne, mise à jour par pack, rollback. Si CORS bloque, conserver les chemins PWA actuels et utiliser le téléchargement natif ou import utilisateur ; aucun proxy payant. Ne pas supprimer le contenu Pages avant parité de toutes les fonctions et validation utilisateur. Les applications Android et Windows seront un lot séparé.

Limites officielles : https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases (1000 fichiers par release, moins de 2 Gio par fichier, respect des conditions d'utilisation).
