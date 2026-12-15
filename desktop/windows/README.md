# GenSrpG pour Windows — ressources locales

Le programme d’installation x64 contient les moteurs, l’interface et les ressources de la publication indiquée dans `release-source.json`. Le premier démarrage et le jeu solo ne demandent aucune connexion ni installation préalable de Node.js. Monster Capture / Monster InvoC est le parcours de référence. Les services multijoueurs et cloud conservent leur besoin de réseau.

Installer puis ouvrir **GenSrpG** depuis le Bureau ou le menu Démarrer. **F11** bascule le plein écran et mémorise ce choix ; **Alt+F4** ferme la fenêtre. Le paquet de recette est non signé.

Les parties et créations sont conservées sur le PC par les propriétaires de stockage existants. La désinstallation conserve ces données. Le profil de l’application est indépendant de Chrome : utiliser les fonctions natives d’export/import pour transférer les contenus pris en charge. Le programme utilise son contenu installé ; une nouvelle publication web ne remplace pas automatiquement cette version locale.

## Construire et vérifier

Sous Windows avec Node.js 24 :

```powershell
npm ci --omit=optional
npm run check
npm test
$env:GH_TOKEN = '<jeton GitHub autorisé en lecture des artefacts>'
npm run prepare:site
npm run build
```

La CI fournit son jeton de lecture sans intervention. Le script télécharge uniquement l’artefact de la publication Pages réussie épinglée, contrôle son SHA-256, ses SHA Capture/Combat/Exploration et les empreintes des fichiers. Il matérialise les ressources dans `site/`, exclu de Git. Les dépendances Supabase v2 et QR du bootstrap sont fournies par les octets npm verrouillés avec leurs licences. Les fichiers du jeu restent inchangés. Le hook `beforePack` vérifie l’intégralité de l’inventaire avant création du paquet.

Les artefacts Pages sont temporaires. S’ils ont expiré, fournir le répertoire déjà assemblé par le publisher certifié : `npm run prepare:site -- C:\chemin\publication`. Les mêmes vérifications de provenance s’appliquent. Pour adopter une autre publication, mettre à jour explicitement le pin après sa certification ; aucune branche mouvante ni site récupéré sans preuve ne sert de repli.

Le transport HTTPS local maintient l’origine et les chemins de la PWA dans la session Electron, sans serveur ni port local, sans réécriture du moteur et sans copie de sauvegarde. Un fichier local absent produit une erreur, jamais un téléchargement implicite du site. Les services réseau optionnels restent distincts.

Le workflow `gensrpg-windows-offline.yml` teste le vrai installateur : profil neuf, réseau inaccessible dès le lancement, accueil → Monster Capture → Monster InvoC → création → scène native → retour au titre ; export/import JSON par le World Builder ; fermeture, nouvelle ouverture et reprise du même personnage ; préférence F11 ; installation/désinstallation avec données conservées. Il place l’exécutable, son SHA-256 et les preuves dans un brouillon GitHub Releases uniquement si ces contrôles passent. Les gros binaires ne sont pas conservés en artefacts Actions. Aucun déploiement PWA ni publication publique de Release n’est déclenché par ce workflow. L’auteur peut télécharger le paquet depuis son brouillon pour la recette PC.

La recette combat utilise un profil séparé et un monde éphémère créé par les API officielles du World Builder. Un déplacement déclenche une rencontre Ombre, Lumilo active sa capacité native, puis la fuite produit le résultat Core. Le test ferme entièrement l’application et vérifie la même partie, le journal et la position après relance. Aucun moteur ni résultat ne sont simulés. L’installation vérifie aussi la version, la description et l’icône incorporées dans l’exécutable.
