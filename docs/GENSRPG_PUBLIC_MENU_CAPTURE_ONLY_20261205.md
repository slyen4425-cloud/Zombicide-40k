# Masquage public Genesis RPG — 2026-12-05

Autorisation auteur : Donjon, Duel et Survie masqués, édition séparée ZombifanMaker. Propriétaire : Shell du publisher existant. Aucun changement de règles, sauvegardes, moteurs, assets, routes ou IDs.

Le fichier index.html historique retourne exactement à son blob 97b3dd1dd5b71b3f7bd486694c28d4367eb4104e, protégé par les sentinelles. Les tests existants de Survie et Donjon conservent leurs vrais chemins à quatre modes ; le test du vrai Shell Pages Donjon se déroule avant le masquage, sur le même build. Le masquage (trois attributs de présentation) est ensuite appliqué uniquement à _site/index.html avant le calcul existant de provenance Capture V2. Le test navigateur réel Capture, avec GENSRPG_EXPECT_CAPTURE_ONLY, vérifie les quatre cartes présentes mais trois invisibles à l'arrivée et au retour, en plus du vrai parcours existant. Aucun test historique supprimé. Aucun second publisher.

Ne pas fusionner avant certification de la CI exacte, réconciliation des publications concurrentes et validation auteur. ZombifanMaker : paquet autonome certifié sur SHA 1c61bcec882f404ac5f6bfb187e3e5261d50947f ; run 47494630226. Hébergement HTTPS indépendant et validation des sauvegardes restent à réaliser.

Le masquage public n'est pas une désinstallation de modules ni un contrôle d'accès. Retour arrière : retirer le seul raccord de composition et publier via la même autorité.
