# Monster Capture — Idées d'assets d'exploration 2,5D et d'arènes
> **Idées documentées le 3 novembre ; état corrigé par le créateur le 6 novembre 2026.** Les visuels neige et arènes sont livrés ; les mécaniques d'arène et l'ensemble port/navigation ne sont pas développés. Propriétaire décor/map : **Labo Exploration** ; identité, progression et état de champion : **Monster Capture / GenSrpg** ; IA et résolution des combats : **Labo Combat** ; duel de joueurs en direct : futur contrat PvP. Respecter la [charte](GENSRPG_CHARTE.md) et éviter toute seconde autorité.


## État officiel déclaré par le créateur — 6 novembre 2026
| Chantier | Visuels | Système / gameplay | Suite |
|---|---|---|---|
| Maisons enneigées | **FAITS ET LIVRÉS** | Aucun travail supplémentaire demandé | **CLOS**, ne pas recréer |
| Arbres enneigés | **FAITS ET LIVRÉS** | Aucun travail supplémentaire demandé | **CLOS**, ne pas recréer |
| Arènes élémentaires | **VISUELS FAITS** | **NON FAIT** : champion PNJ initial, conquête, titre persistant, invitation PvP, IA défensive et équipe enregistrée | Concevoir et développer les mécaniques plus tard |
| Ports et bâtiments portuaires | **RIEN DE FAIT** | **RIEN DE FAIT** | Créer assets, interactions et ports |
| Navigation / bateaux | **RIEN DE FAIT** | **RIEN DE FAIT** | Étudier et développer système de navigation en lien avec ports (bateaux, embarquement, déplacement, débarquement, transitions) |

Ce statut provient de la confirmation explicite du créateur, sans nouvel audit technique des fichiers. Ne pas confondre « visuels d'arènes réalisés » et « gameplay d'arène implémenté ». Pour les ports, le chantier visuel et la navigation constituent un **même futur axe**, à cadrer ensemble. Aucun développement lancé par cette mise à jour documentaire.

## Intention
Les cartes possèdent déjà notamment des maisons, ponts, arbres, cascades et décors. L'objectif n'est pas d'empiler des objets : chaque nouvel asset doit créer un lieu **reconnaissable, visitable et potentiellement interactif**, utilisable dans le World Builder. Exemples inspirants : **Pokémon GO** (défense d'arènes), **Temtem** (dojos à conquérir et défense par équipe enregistrée), villages et points d'intérêt de RPG d'exploration. Ne copier aucun visuel ou univers propriétaire.

## A. Priorité : variantes enneigées pour cartes neige
- **Maisons :** variantes couvertures neige cohérentes des modèles existants (toitures, corniches, perrons, rebords de fenêtres, escaliers, porches et cheminées), avec portes fonctionnelles, collisions et échelles préservées.
- **Arbres :** conifères sous neige, arbres à branches dénudées enneigées, arbustes/buissons givrées, troncs et souches ; silhouettes distinctes pour lecture à l'écran.
- **Décors assortis :** murets, barrières, ponts, bancs, rochers, panneaux indicateurs, lampadaires, puits et chemins enneigés ; quelques stalactites/glaçons.
- **Visuels facultatifs :** fumée de cheminée, lumière chaude aux fenêtres, neige soufflée légère, sans pénaliser le Pixel paysage.
- Assurer un assortiment d'assets **non enneigés / enneigés** cohérent sans remplacer les maisons existantes ; sélectionner par biome ou manuellement.

## B. Côte, fleuve, lac : un vrai port à visiter
- **Quais et jetées modulaires** (bois, pierre), escaliers et raccords à l'eau pour gérer différents niveaux et perspectives.
- **Bâtiments :** capitainerie, entrepôt de marchandises, chantier naval, cabane de pêcheur, marché aux poissons, phare, auberge du port.
- **Petits décors :** barques, embarcadères, cordages, caisses, tonneaux, filets, bouées, grues, panneaux.
- **Usage possible, non décidé :** PNJ batelier / traversée entre régions, quête de cargaison, marchand spécialisé, créatures aquatiques, découverte de nouvelles zones. Les systèmes de trajet/quête doivent réutiliser les événements et transitions d'Exploration.

## C. Bâtiments mémorables avec une raison d'y entrer
- **Centre de soins / refuge des créatures** : halte sur la route, interaction et PNJ.
- **Boutique / marché / forge** : objets et ressources (seulement si l'économie V2 est décidée dans #230).
- **Laboratoire / observatoire** : recherche sur créatures, indices, découverte.
- **Serre botanique / pépinière** : biome plantes, rencontres, récoltes.
- **Bibliothèque / école / musée** : histoire du monde, quêtes et collection.
- **Tour de guet / phare / moulin** : repère visible de loin ; pour un moulin, réutiliser la famille d'animations visuelles en préparation après validation/placement.
- **Ruines, sanctuaire, temple, mine abandonnée, grotte, fort** : lieu d'exploration et éventuel événement rare.
- **Relais / auberge / gare / téléporteur narratif** : étapes et éventuels voyages ; les mécaniques ne sont pas présumées existantes.
- Décliner l'architecture par **biome** (neige, forêt, littoral, volcanique, désert, marais) avec peu de variantes solides plutôt qu'une grande quantité de doublons.

## D. Arènes à champion persistant

**Conception précisée par le créateur le 4 décembre 2026.** Une arène est un bâtiment placé sur une carte dont les joueurs peuvent conquérir et défendre le titre. Les dix bâtiments élémentaires existent déjà dans le World Builder. La déclaration d’arène, la conquête, le duel sur invitation et les récompenses décrits ici sont du gameplay à développer. [Intégration des visuels dans Exploration](https://github.com/slyen4425-cloud/laboratoire_dynamique_exploration-/pull/373)

### Déclarer une arène et présenter son gardien

1. Dans le World Builder, l’auteur sélectionne un asset de bâtiment posé sur la carte et choisit **Déclarer comme arène**. La déclaration s’applique à cet exemplaire. Un second bâtiment utilisant le même visuel garde son propre rôle.
2. Dans la fiche du bâtiment, l’auteur associe son intérieur et y place ou sélectionne un PNJ gardien. Il règle son apparence, son dialogue et son équipe avec les commandes du **dresseur amical**. Le joueur engage le défi en lui parlant. Le contrat existant accepte jusqu’à six créatures. [Profil du dresseur](https://github.com/slyen4425-cloud/laboratoire_dynamique_exploration-/blob/main/src/actors/user-npc-definition-v1.js) · [Configuration de l’équipe](https://github.com/slyen4425-cloud/laboratoire_dynamique_exploration-/blob/main/src/actors/map-actor-npc-settings-v1.js)
3. L’arène présente **le bâtiment et son gardien actuel ensemble**. Proposition d’affichage : sur la carte, le bâtiment garde son visuel et son enseigne ouvre une fiche avec le nom et le portrait du détenteur. À l’intérieur, le gardien représente ce même détenteur. Au départ, c’est le PNJ créé par l’auteur. Après une conquête, ces deux vues affichent le nouveau champion.
4. Le thème reste libre. Feu, eau, glace, nature ou électricité peuvent guider l’enseigne, les couleurs du champion et le décor intérieur. Le choix du terrain de combat conserve sa fonction dans le moteur existant. [Choix du terrain de combat](https://github.com/slyen4425-cloud/laboratoire_dynamique_exploration-/blob/main/src/world/world-combat-arena-v1.js)

### Conquête et défense

Le premier challenger affronte l’équipe du PNJ gardien, pilotée par l’IA. Après une victoire confirmée, le vainqueur choisit, ordonne et enregistre son équipe de défense. Le titre lui est attribué au moment où cette défense valide est enregistrée. Le champion peut ensuite modifier son équipe. Chaque monde de jeu persistant possède ses champions, même si plusieurs mondes utilisent la même carte. Un monde partagé conserve son propre palmarès. La connexion d’un joueur ou de l’hôte ne lui transfère aucun titre gagné en solo. En monde partagé, un arbitre serveur vérifie chaque résultat, y compris les combats contre l’IA, avant d’autoriser le vainqueur à choisir sa défense. Une défaite du challenger laisse le titre au gardien. Le titre et la dernière défense enregistrée doivent survivre à la fermeture de la partie.

**Protection après conquête.** Dès que l’enregistrement de la défense transfère le titre, l’arène est protégée pendant une durée X, encore à fixer. Pendant ce délai, aucun nouveau défi ne peut commencer, en duel direct comme contre l’IA. Le champion peut préparer et enregistrer son équipe de défense. Dès l’expiration du délai, les défis rouvrent selon les règles ci-dessous. Une défense victorieuse du champion ne relance pas le délai, puisque le titre n’a pas changé de mains.

| Situation lors d’un nouveau défi après expiration de la protection | Réponse du jeu |
|---|---|
| Le champion est présent et accepte | Le champion reçoit l’invitation. Son acceptation ouvre un duel direct avec le challenger. Le champion contrôle l’équipe enregistrée pour cette arène, la même que celle que piloterait l’IA. |
| Le champion est présent et refuse | Le refus clôt l’invitation. Le challenger peut combattre immédiatement l’équipe de défense enregistrée, pilotée par l’IA. Le refus seul ne transfère aucun titre. |
| Le champion est absent | Le challenger affronte cette même défense IA sans attendre la connexion du champion. |
| Le challenger bat le champion ou sa défense IA | Il choisit sa défense. Après son enregistrement, l’arène affiche le nouveau gardien et l’ancien champion perd le titre. |

**Proposition pour un défi en cours.** Conserver la composition engagée au départ du combat pour qu’une modification ultérieure de l’équipe ne change pas les adversaires du challenger.

Les duels ordinaires feront l’objet d’un chantier distinct. L’équipe présente est envisagée pour ces duels. La future réserve limitée et le stockage des autres créatures sont reportés à un autre chantier.

### Récompense périodique facultative

Le créateur envisage qu’une arène puisse attribuer à son champion une récompense spécifique toutes les **X unités de temps**. Prévoir dans la conception un réglage par arène pour activer cette règle, choisir la récompense dans le catalogue du jeu et fixer son intervalle. Sa nature, sa quantité et sa cadence restent ouvertes.

Dans la version en développement, l’auteur saisit un intervalle en minutes sur le bâtiment. Zéro désactive la règle. La récompense reprend la monnaie et les objets définis pour le gardien. Le premier intervalle commence à la conquête, lorsque le vainqueur enregistre sa défense. Chaque intervalle complet donne droit à une récompense, y compris hors connexion. Le joueur peut réclamer plusieurs périodes dans « Mes arènes ». La perte du titre clôt le mandat et conserve les périodes déjà acquises. En monde partagé, le serveur calcule les échéances et attribue le versement à une seule sauvegarde. Une interruption permet de reprendre la livraison dans cette sauvegarde.

### Responsabilités et vérifications prévues

- **Exploration** porte le bâtiment placé, le lien vers l’intérieur, le PNJ initial et l’interaction. **Monster Capture / GenSrpG** porte l’identité du joueur, le détenteur persistant, sa défense enregistrée et les récompenses. **Combat** résout les combats IA et les duels. Le duel direct dépend d’une invitation et d’une session PvP opérationnelles.
- Identifier l’arène dans son monde et rattacher chaque défi à l’arène, au détenteur au départ et à un identifiant de combat. En cas de victoires concurrentes ou de résultat reçu deux fois, appliquer une seule transition de titre pour la même possession. Une ancienne invitation ne doit pas permettre de défier un champion déjà remplacé.
- Vérifier les parcours sur **deux joueurs** : première conquête contre le PNJ, défense victorieuse, duel accepté, refus avec repli IA, absence avec repli IA, changement de champion visible sur les deux appareils et restauration après reconnexion.
- Vérifier qu’un défi est refusé juste avant l’expiration de la protection et accepté dès l’échéance, même après reconnexion ou depuis un autre appareil. Une nouvelle conquête démarre sa propre période. Le délai de protection et l’intervalle de récompense sont indépendants.
- Vérifier deux exemplaires du même bâtiment, la modification de la défense pendant un défi, le passage d’une échéance de récompense au changement de champion et la répétition d’une demande de versement.
- **Arbitrages de jeu restants** : délai d’une invitation sans réponse, champion occupé, déconnexion en plein duel, égalité ou abandon, éligibilité et niveaux de l’équipe, séquencement de défis simultanés, éventuels badges, rotation ou remise à zéro. L’absence et le refus explicite conduisent déjà à une défense IA dans la conception retenue.

## E. Idée combat à cadrer — retour forcé d'une créature KO (6 novembre 2026)
**Statut : idée de gameplay confirmée par le créateur, à étudier ; non développée, aucun taux de risque ni règle définitive validés.**

- Permettre au joueur de **forcer le retour au combat d'une créature déjà KO**, en acceptant un **risque de perte définitive de cette créature**.
- Prévoir un avertissement explicite et une confirmation avant le choix irréversible ; ne jamais déclencher automatiquement la perte.
- À décider : conditions d'activation, probabilité du risque, durée et limites du retour, PV/énergie au retour, déclencheur exact de la perte définitive, interaction avec victoire/défaite, protection des créatures spéciales, options MJ et sauvegardes.
- Préserver l'autorité du Labo Combat pour les états et le combat ; GenSrpg / Monster Capture pour l'identité, l'inventaire et la persistance de la créature. Éviter un second moteur.
- **Recherche préalable** : retrouver une éventuelle note historique plus détaillée avant de figer ces paramètres ; la présente note consolide uniquement le principe explicitement rappelé par le créateur.


## F. World Builder — tableau des zones et intérieurs hiérarchisés (demande du 6 novembre 2026)
**Statut : demande UX à concevoir, non développée. Propriétaire : Labo Exploration / World Builder.**

1. **Tableau des zones réorganisable :** pouvoir glisser-déposer les cartes de zones (ex. Area 1 au centre, zones reliées en haut, à droite, à gauche), pour organiser visuellement le monde. La position des cartes sur le tableau est une **aide à l'auteur**, indépendante des coordonnées et déplacements du jeu. Sauvegarder/restaurer cet agencement d'édition sans altérer les connexions réelles.
2. **Deux niveaux de lecture :** au niveau global, afficher uniquement les **zones extérieures** et leurs connexions interzones (flèches utiles) ; ne plus afficher comme zones globales les intérieurs de maisons, arènes ou donjons.
3. **Détails locaux d'une zone :** un clic sur la carte d'une zone (ex. Area 1 avec trois maisons et une arène) ouvre un panneau/page de cette zone, listant les bâtiments et sous-lieux associés avec leurs paramètres : intérieurs, entrées, sorties, points de passage et liens locaux. Les connexions des sous-lieux sont gérées **dans cette vue**, sans flèches traversant le tableau global.
4. **Préservation des données :** ne pas supprimer les vrais intérieurs ni leurs identifiants/liaisons, ne pas modifier la logique de téléportation, les sauvegardes ni le runtime. Il s'agit d'une **refonte de représentation et d'ergonomie**, avec migration d'affichage non destructive.
5. **Validation attendue :** tests de création de zones, glisser-déposer tactile et souris, sauvegarde/rechargement de disposition, ouverture de la fiche Area 1, trois maisons et une arène, entrées/sorties aller-retour, export/import sans perte, absence de flèches locales au niveau global, lisibilité smartphone paysage. Charte : RED, checkpoint, CI GREEN avant intégration.

**À ne pas confondre :** placement visuel d'une carte dans le dashboard ≠ déplacement de sa géographie en jeu ; masquer les flèches d'intérieurs ≠ casser les connexions fonctionnelles.

## G. Cartes de combat par zone, bâtiment et salle (ajout 8 novembre 2026)
**Statut : futur chantier documenté, non développé.** Chaque zone extérieure pourra choisir une carte de combat disponible ; bâtiments, arènes, donjons et salles pourront avoir un choix propre prioritaire, avec héritage hiérarchique **salle → intérieur/bâtiment → zone**. L'interface d'édition doit rester simple (sélecteur, aperçu, « Hériter de la zone », suppression de surcharge), sans recopier de moteur ni de cartes.

La **spécification et les critères de test uniques** sont inscrits dans [le backlog Monster Capture V2 #230](https://github.com/slyen4425-cloud/Zombicide-40k/issues/230) sous « Nouveau chantier — cartes de combat par zone et intérieur (08/11/2026) ». Cette note n'en fait pas un deuxième suivi.

## Inspiration documentée
- [Pokémon GO — défendre une arène](https://niantic.helpshift.com/hc/en/6-pokemon-go/faq/383-earning-the-defender-bonus/?l=en) : défense persistante au-delà de la présence du joueur.
- [Temtem — Dojo Wars](https://temtem.wiki.gg/wiki/Dojo_Wars) : contrôle de dojos par des joueurs et défense organisée.
- [Temtem — Dojo Park](https://temtem.wiki.gg/wiki/Dojo_Park) : adversaires IA reprenant les équipes utilisées par les défenseurs.

## Prochaine étape souhaitable, **non lancée**
Les maisons et arbres enneigés sont livrés et les visuels d'arènes sont réalisés : **ne pas les recréer**. Prochain lot visuel à concevoir : quai, capitainerie, phare, embarcations et accessoires portuaires ; cadrer simultanément la mécanique de navigation/bateaux (embarquement, traversée, débarquement, transitions et sauvegarde). Séparément, concevoir puis développer le gameplay des champions d'arène sans supposer le PvP existant.

Liens associés : [Backlog Monster Capture V2 #230](https://github.com/slyen4425-cloud/Zombicide-40k/issues/230) · [Point d'entrée](GENSRPG_POINT_ENTREE.md).

### Anciennes sauvegardes et accès aux titres partagés

L’admissibilité dépend de chaque créature. Une aventure déjà commencée peut participer dès que le joueur y possède une créature dont le serveur a vérifié l’acquisition dans le monde partagé. Les créatures dont l’historique existe uniquement sur l’appareil restent disponibles dans l’aventure. Importer une sauvegarde ne crée aucune preuve d’acquisition.

Avant le défi, le sélecteur doit indiquer les créatures admissibles et expliquer les exclusions. Le joueur confirme lui-même sa composition. Si une créature sélectionnée manque au registre du joueur dans ce monde, le serveur refuse toute la demande avant de réserver l’arène ou d’inviter le champion. Une nouvelle sélection valide permet de réessayer immédiatement. Cette règle s’applique aussi à la défense choisie après victoire.
