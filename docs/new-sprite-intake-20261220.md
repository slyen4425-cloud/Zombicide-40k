# New_sprite — inventaire préalable, 20 décembre 2026

Source unique : [release New_sprite](https://github.com/slyen4425-cloud/Zombicide-40k/releases/tag/New_sprite).
[CI d'inventaire](https://github.com/slyen4425-cloud/Zombicide-40k/actions/runs/50620109895) : succès. Sept archives vérifiées par taille et SHA-256, 825 fichiers, 37 groupes de doublons exacts. Aucun binaire ajouté au dépôt ni à la PWA.

## Décisions de tri

| Archive | Fichiers | Statut | Destination |
|---|---:|---|---|
| BattleFXFree.zip | 31 | CC0 dans l'archive | Combat, 5 scènes Godot (bouclier, slash, swing, griffes, charge), conversion requise |
| DarkMagicFXFree.zip | 29 | CC0 déclaré, texte générique mentionnant Stylized Flame FX : confirmer avec auteur avant publication | Combat, 3 scènes (orbe, projectile, zone), conversion requise |
| ElementalMagicFXFree.zip | 28 | CC0 dans l'archive | Combat, 3 scènes (projectile feu, zone feu, cast feu), conversion requise |
| Elemental_Magic_VFX_LITE.zip | 161 | Interdit de redistribuer le pack brut | Retirer de la release publique ; import local seulement ; 6 effets HD + pixel à exclure |
| Fantasy.Props.MegaKit.Standard.zip | 517 | CC0 confirmé | Exploration, 94 modèles distincts, FBX/OBJ/glTF ; rendus 2.5D Blender |
| new_sprite.zip | 51 | Source très probablement Vinish.dev, licence CC BY 4.0 à confirmer sur les fichiers déposés | 51 planches PNG 1024x1024 alpha ; classement ci-dessous |
| Spell_VFX_Free_2.zip | 8 | Interdiction de redistribution en pack | Retirer de la release publique ; import local seulement ; slash et soin |

Les 37 groupes de doublons ne doivent pas être supprimés aveuglément : textures et dépendances des modèles, ou images finales transparentes nécessaires aux animations. Dédupliquer au niveau de l'export final. Ne pas importer les projets Godot dans GensRPG ; rendre les scènes en planches compatibles après contrôle visuel. Pour Quaternius retenir un seul format modèle par objet. Le découpage 8x8 (128x128 par image) est à confirmer contre la source de chaque planche ; aucun agrandissement artificiel à 512 px.

Sources :
- [Quaternius](https://quaternius.itch.io/fantasy-props-megakit)
- [Vinish](https://vinish.dev/free-vfx) : crédit si provenance confirmée : VFX by vinish.dev (https://vinish.dev/free-vfx), CC BY 4.0. Indiquer toute modification.
- [Walrus Sound Queen](https://walrussoundqueen.itch.io/elemental-magic-vfx-lite)
- [Sh4rkDev](https://sh4rkdev.itch.io/spell-vfx-free)
- [Binbun](https://binbun3d.itch.io/dark-magic-fx)

## Classement des 51 planches (candidats, non publiés)

### Ombre

- `abyss_pool_loop_sheet_1024.png`
- `cursed_flames_loop_sheet_1024.png`
- `dark_orb_loop_sheet_1024.png`

### Glace

- `frost_aura_loop_sheet_1024.png`
- `frost_breath_loop_sheet_1024.png`
- `frost_ground_loop_sheet_1024.png`

### Feu

- `burning_status_loop_sheet_1024.png`
- `fireball_projectile_loop_sheet_1024.png`

### Foudre

- `lightning_beam_loop_sheet_1024.png`

### Poison

- `miasma_ground_loop_sheet_1024.png`
- `poison_cloud_loop_sheet_1024.png`
- `poison_status_loop_sheet_1024.png`
- `toxic_goo_bubbles_loop_sheet_1024.png`

### Vent

- `sonic_wave_loop_sheet_1024.png`
- `tornado_loop_sheet_1024.png`

### Physique

- `claw_slash_sheet_1024.png`
- `heavy_slash_sheet_1024.png`
- `spin_slash_sheet_1024.png`
- `sword_slash_arc_sheet_1024.png`
- `thrust_stab_sheet_1024.png`
- `x_cross_slash_sheet_1024.png`

### Magie / énergie

- `beam_segment_loop_sheet_1024.png`
- `energy_blade_trail_sheet_1024.png`
- `energy_orb_loop_sheet_1024.png`
- `homing_orb_loop_sheet_1024.png`
- `magic_missile_loop_sheet_1024.png`
- `orbiting_sparkles_loop_sheet_1024.png`
- `summon_circle_sheet_1024.png`

### Buffs / soins / contrôle

- `charmed_hearts_loop_sheet_1024.png`
- `confused_swirl_loop_sheet_1024.png`
- `heal_beam_loop_sheet_1024.png`
- `rage_aura_loop_sheet_1024.png`
- `stun_stars_loop_sheet_1024.png`

### Mobilité / téléportation

- `portal_open_sheet_1024.png`
- `respawn_point_loop_sheet_1024.png`
- `speed_lines_loop_sheet_1024.png`
- `teleport_in_sheet_1024.png`
- `teleport_out_dissolve_sheet_1024.png`
- `warp_in_ripple_sheet_1024.png`

### Exploration / ambiance

- `building_collapse_dust_sheet_1024.png`
- `dust_motes_sunbeam_loop_sheet_1024.png`
- `fireflies_loop_sheet_1024.png`
- `pollen_drift_loop_sheet_1024.png`
- `water_glints_loop_sheet_1024.png`

### Interface / récompenses

- `coin_sparkle_loop_sheet_1024.png`
- `collect_burst_sheet_1024.png`
- `rarity_glow_rare_loop_sheet_1024.png`
- `star_glint_sheet_1024.png`

### À écarter (style technique)

- `gas_leak_jet_loop_sheet_1024.png`
- `plasma_beam_loop_sheet_1024.png`
- `plasma_bolt_loop_sheet_1024.png`

## Contrôles à effectuer avant raccordement

- Confirmer provenance exacte de new_sprite.zip et licence de chaque ressource.
- Retirer les archives non redistribuables de la release publique, sans perdre les copies personnelles.
- Prévisualiser les effets animés ; conserver cadence originale et boucles ; contrôler alpha et cadrage.
- Raccorder aux catalogues existants des labos combat/exploration avec IDs générés, stockage Release, pas de double autorité ni duplication du poids PWA.
- Valider les previews, CI et publication conformément à la charte.
