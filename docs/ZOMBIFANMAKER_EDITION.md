# ZombifanMaker — édition Survie

Copie issue du checkpoint d276abd6c3922d10d97da53af2394dcfbc876d81 (5 décembre 2026). Cette branche autonome ne doit jamais être fusionnée dans Genesis RPG ni publier sur son site Pages.

- L'accueil ouvre Survie ; Donjon, Capture et Duel restent dans les sources, mais leurs cartes sont masquées. Le sélecteur d'univers affiche les profils Survie uniquement.
- Identité ZombifanMaker, manifeste statique et cache propre. Aucun changement de règles, vagues, héros, équipements, données de jeu ni clés de sauvegarde.
- Hébergement indépendant obligatoire sur une **origine web différente** (hôte ou port différent) : les chemins, scopes et identifiants PWA ne séparent pas localStorage/IndexedDB. Ne pas déployer cette édition sous un simple sous-dossier du domaine Genesis RPG.
- Avant migration, exporter les sauvegardes depuis l'ancienne application. Importer seulement une copie sur la nouvelle origine, vérifier l'univers Survie, les ressources importées et la reprise de partie ; ne pas effacer l'origine précédente. Le mode en ligne et la bibliothèque partagée nécessitent une vérification séparée du backend avant usage concurrent.
- Logo auteur validé le 5 décembre : `Icon/Emblème post-apocalyptique ZombiMaker.png`, original conservé. Le visuel porte ZombiMaker ; le nom technique de l’édition reste ZombifanMaker. Accueil Survie et icônes PWA dérivées 192/512 et maskable ; aucun changement gameplay. Ne pas déclencher le workflow Pages Genesis sur cette branche. Créer un dépôt/site distinct, vérifier le vrai build, les chemins d'assets, le manifeste et le cache, puis tester PC et Android.

Statut : source candidate, pas une livraison navigateur certifiée. Les autres modules demeurent dans les fichiers pour ne pas casser leurs dépendances historiques.

## Personnalisation du logo — 5 décembre 2026
Le paquet construit dérive les icônes à partir du dépôt de l'auteur, sans retoucher l'original. Les tests navigateur vérifient l'affichage du logo, la résolution des trois icônes et le démarrage de Survie. Les anciennes sources d'icônes restent présentes ; les alias du paquet reçoivent les nouvelles icônes. CI à certifier pour ce nouveau lot.
