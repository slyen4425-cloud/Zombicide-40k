# Architecture de stockage GensRPG — lot 1 (2026-12-13)

## Constat
GitHub Pages limite le site publié à 1 Go et recommande de limiter sa bande passante à 100 Go/mois. Le 13 décembre, les 100 premiers artefacts Actions actifs du hub totalisent 20 569 183 047 octets, dont 7 027 205 333 pour github-pages, 5 509 415 268 pour les aperçus Capture review, 4 013 523 077 pour les aperçus Capture static et 3 866 948 024 pour trois aperçus Windows. Ce total n'est pas le quota facturable du compte. La PR #826 est distincte : ne pas écraser ses exclusions des archives auteur.

## Décision de ce lot
- Pas de migration de données, pas de réécriture Git, pas de modification des moteurs, du cache PWA ou du site public.
- Rétention de l'aperçu Capture de revue : 3 jours au lieu de 14. Ne pas supprimer les artefacts existants automatiquement. Conserver les preuves légères et commits.
- Inventaire SHA-256 des médias réellement livrés : `node tools/inventory_publish_media.mjs _site > /tmp/gensrpg-media-inventory.json`. Le résultat contient chemins logiques, octets et empreintes ; la déduplication n'est qu'une mesure. Ne pas exécuter sur un arbre en cours de construction.
- Le CI du lot valide l'inventaire. Aucun nouveau gros artefact CI.

## Contrat cible (pas encore actif)
- GitHub : sources, versions, labos, manifestes, publication du shell, sources médias préservées.
- Stockage objet/CDN : médias officiels immuables par SHA-256, téléchargement à la demande par univers/zone ; pas de stockage utilisateur sur GitHub.
- Supabase existant : comptes, sauvegardes, droits et métadonnées ; ressources utilisateur privées et politiques d'accès ; quotas propres aux créateurs ; aucune clé privilégiée côté client.
- Résolution : étendre les propriétaires existants (voir GENSRPG_PHASE4_ASSET_RESOLVER_FINAL_AUDIT.md), pas de second resolver d'entités. Conserver les chemins locaux en mode actuel. Le manifeste doit être versionné, les URLs HTTPS et la provenance vérifiées. CORS à tester. Cache des médias immuables séparé du cache de shell, sans supprimer IndexedDB ni sauvegardes. Application native : même manifeste, téléchargement et cache fichier avec vérification d'intégrité et installation atomique. Autorité unique des contenus.
- Cloudflare R2 : 10 Go-mois, 1M opérations A et 10M B/mois inclus, trafic sortant gratuit ; facturation possible au-delà. Pas d'activation de compte facturable sans accord explicite. Supabase Free a des quotas distincts. Aucune promesse de gratuité à échelle illimitée. Évaluer une option de distribution de packs via GitHub Releases dans les limites et usages autorisés avant de choisir le fournisseur.

## Gates avant toute bascule
1. Mesurer les médias du candidat exact après #826 ; identifier les packs à externaliser, dépendances et contenu de démarrage.
2. Choisir et provisionner un stockage à coût contrôlé ; test de téléchargement HTTPS/CORS, intégrité, rollback par version de manifeste.
3. Développer un adaptateur dans le propriétaire actuel, flag désactivé par défaut ; tester Android paysage, Windows, PWA, passage entre zones (réseau lent), mise à jour, accès hors ligne des zones installées, médias combat, éditeurs, sauvegardes.
4. Activer en preview, CI green, validation humaine, ensuite seulement publier. Aucun retrait des originaux sans preuve de récupération et possibilité de retour arrière.
5. Pour les artefacts historiques, auditer les runs et conserver les derniers candidats et les preuves de publication ; réduire les rétentions des autres workflows (Windows inclus) après inspection de leurs consommateurs.

Sources : https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits ; https://developers.cloudflare.com/r2/pricing/ ; https://supabase.com/pricing .

## Politique zéro dépense supplémentaire — précision du 13 décembre
R2 n'est pas retenu tant que des dépassements facturables sont possibles. Disque local et Google Drive existant : archives auteur et sauvegardes, éventuellement distribution manuelle de packs ; pas de serveur de jeu dépendant d'un PC personnel. Évaluer les Releases GitHub pour les vrais packs versionnés et installateurs, dans les règles GitHub (fichiers <2 GiB), et tester le téléchargement natif et la voie PWA HTTPS/CORS avant adoption. Pas de fragmentation artificielle pour contourner les règles de service.
Supabase : mesure SQL en lecture seule le 13 décembre, 63 351 955 octets de base totale, dont 49 446 912 octets de relation z40k_sync_state (taille physique avec index/TOAST), zéro objet Storage. Ne pas supprimer de sauvegarde. Optimiser la synchronisation et mesurer l'egress et le Realtime séparément.
Nettoyage Actions : script et CI de contrôle des seuls anciens artefacts Capture review de PR fusionnées, âgés de plus de 7 jours et remplacés par une version plus récente, jamais le SHA final de la PR, jamais un run en cours. Audit à blanc en PR ; application après fusion sur main ou déclenchement manuel explicite. Maximum 100 candidats contrôlés par exécution. Aucun effacement de Pages, Windows ou native-static sans audit des consommateurs. Le script ne touche ni au code, ni aux runs, ni aux autres dépôts. Les résultats d'effacement sont uniquement confirmés par le journal de l'exécution apply.
