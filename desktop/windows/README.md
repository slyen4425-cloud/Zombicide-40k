# GenSrpG pour Windows

L’installateur crée une icône sur le Bureau et une entrée dans le menu Démarrer. Le premier lancement s’ouvre en plein écran. **F11** bascule le mode d’affichage, qui est mémorisé pour les relances. **Alt+F4** ferme la fenêtre.

Le lanceur ouvre la PWA de production à l’adresse `https://slyen4425-cloud.github.io/Zombicide-40k/`. Il utilise un profil de stockage indépendant de Chrome. Pour reprendre une partie existante, utiliser l’export dans la PWA et l’import dans GenSrpG pour Windows. Les mises à jour du site suivent la publication habituelle.

## Construire le paquet Windows x64

Sous Windows, avec Node.js 24 et npm, exécuter `npm ci --omit=optional`, `npm run check` puis `npm run build` depuis ce dossier. Le programme d’installation NSIS est produit sous `dist/`. Le paquet d’essai est non signé.

## Recette

Installer sur une session Windows de test, ouvrir depuis le Bureau puis vérifier le chargement de la PWA et le passage du curseur au bord supérieur. Tester F11, Alt+F4 et la relance pour vérifier la préférence. Exporter une partie de test depuis Chrome, l’importer dans le lanceur, puis sauvegarder et rouvrir cette partie. Désinstaller et vérifier que les deux raccourcis sont retirés et que les données du lanceur sont conservées.
