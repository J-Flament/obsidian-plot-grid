# Plot Grid — Cadrage technique

## Stack

| Élément | Choix | Raison |
|---|---|---|
| Langage | TypeScript (strict) | API Obsidian entièrement typée, autocomplétion, fichier officiel `obsidian.d.ts`. Le pur JS est déconseillé. |
| Bundler | esbuild (config du template officiel) | Standard de la communauté, fast, watch mode pour dev. |
| Tests unitaires | Vitest | Rapide, config minimale, ESM-native, idéal pour le cœur pur. |
| Linter | ESLint + `eslint-plugin-obsidianmd` | Connaît les pièges spécifiques aux plugins Obsidian. |
| Formatter | Prettier | Style homogène, config plateau d'équipe. |
| UI (MVP) | **DOM vanilla** (`<table>`) | Zéro dépendance, pédagogique, suffisant pour le MVP. Migration possible vers Svelte au mouvement 2 (drag-and-drop du brainstorm). |
| Git | GitHub + Conventional Commits | Génère le CHANGELOG automatiquement (`git-cliff` ou release-please). |
| CI | GitHub Actions | Build + tests + release (workflow fourni par le template officiel). |
| Distribution | Releases GitHub + plugin BRAT | Multi-machine desktop + tablette, mises à jour automatiques. |
| Gestionnaire de paquets | **pnpm** (via corepack) | Standard de la communauté Obsidian, économe en disque, déterministe via le champ `packageManager`. Voir [ADR 0002](./adr/0002-gestionnaire-de-paquets-pnpm.md). |

## Architecture — cœur pur / coquille Obsidian

Principe : séparer la logique testable (sans Obsidian) de la glue UI/API Obsidian. Cela rend le TDD possible et pragmatique.

```
src/
  core/                    ← 100 % testable, zéro import 'obsidian'
    frontmatter.ts         # parse/sérialise le YAML de frontmatter (round-trip safe)
    plotlines.ts           # parse la note de config → Plotline[]
    grid.ts                # Scenes + Plotlines → GridModel
    gaps.ts                # analyze(): fils vides, scènes sans fil, séquences creuses
    types.ts               # Plotline, Scene, GridModel, GridCell, Gap...
  views/
    GridView.ts            # extends ItemView, registerView
    grid.template.html     # structure DOM de la grille
  main.ts                  # glue : lifecycle, settings, registerView
  settings.ts              # PlotGridSettings + SettingTab
```

Règle de projet : toute logique métier vit dans `core/`, testée par Vitest. La couche `views/` et `main.ts` est mince, testée manuellement avec une checklist d'acceptation.

## Modèle de données (le contrat)

Toutes les données du plugin sont stockées dans le markdown de l'auteur.

### Note de configuration des fils narratifs (chemin configurable)

La note désignée (par défaut `Plotlines.md` à la racine du vault, mais configurable dans les réglages) porte les définitions :

```markdown
---
plotlines:
  - id: romance
    name: Romance Aella/Théo
    color: "#e05c5c"
  - id: enquete
    name: L'enquête
    color: "#5c9ee0"
---
```

- `id` : identifiant interne stable, snake-case. Sert de clé dans le frontmatter des scènes.
- `name` : libellé affiché en tête de colonne.
- `color` : couleur de la colonne (hex).

### Note de scène

Chaque note du dossier manuscrit (désigné dans les réglages) est une scène. Le frontmatter porte le contenu des cellules de la grille, sous forme de **clés plates** (un fil = une clé Properties) — voir [ADR 0003](./adr/0003-format-plat-plotline-xxx.md) :

```markdown
---
title: La confrontation au marché
plotline-romance: "Première rencontre, tension évidente"
plotline-enquete: "Théo repère l'indice volé"
---
```

- La cellule `scène X romance` = la clé `plotline-romance` du frontmatter de la scène.
- Une scène sans frontmatter `plotlines` = ligne vide (aucun beat sur aucun fil).
- L'ordre des scènes = ordre alphabétique des noms de fichiers dans le dossier manuscrit. Word-Smith gère lui-même cet ordre ; Plot Grid le lit tel quel.
- Le format plat rend chaque beat éditable dans le panneau **Properties** d'Obsidian (les nested properties ne le sont pas nativement).

### Réglages du plugin (dans `data.json`, pas dans le markdown)

Ces informations sont purement UI / configuration du plugin :

- `manuscriptFolder` : chemin du dossier manuscrit (relatif à la racine du vault).
- `plotlinesNotePath` : chemin de la note de config des fils narratifs.
- Affichage éventuel : show advanced toggles, etc.

## L'API Obsidian mobilisée (MVP)

Référence : `obsidian.d.ts` dans le package `obsidian`.

| API | Usage |
|---|---|
| `Plugin` (classe de base) | Cycle de vie `onload` / `onunload`. |
| `registerView(viewType, viewCreator)` | Enregistre la vue Plot Grid. |
| `ItemView` (classe étendue) | Vue principale, `onOpen` / `onClose`, `getDisplayText`, `getViewType`, `getIcon`. |
| `workspace.getLeaf()` + `leaf.openView(viewType)` | Ouvrir la grille depuis la commande ou le ribbon. |
| `addRibbonIcon`, `addCommand` | Icône ribbon + entrée commande palette « Ouvrir Plot Grid ». |
| `addSettingTab` | Onglet de réglages. |
| `PluginSettingTab`, `Setting` | UI de réglages. |
| `vault.getAbstractFileByPath(...)`, `vault.getFiles()` | Lire le dossier manuscrit et la note de config. |
| `vault.read(file)` | Lire le contenu markdown de la note. |
| `vault.process(file, fn)` | **Modifier le frontmatter en sécurité** : `process` applique une fonction de transformation sur le contenu, évite les corruptions en relecture-concurrente. |
| `MetadataCache.getFileCache(file)` | Accès rapide au frontmatter parsé, tags, etc. |
| `metadataCache.on('changed', ...)` (via `registerEvent`) | Rafraîchir la grille quand une scène change. |

Important : aucune API Node / Electron (`fs`, `path`, `child_process`...) → `isDesktopOnly: false`, ça tourne sur mobile.

## Risques connus et mitigations

| Risque | Mitigation |
|---|---|
| **Corruption de note** lors de la réécriture du frontmatter. | Tests de cas limites en TDD : frontmatter absent, YAML invalide, round-trip parse→serialize→parse stable. Utiliser `vault.process` (sémantique atomique). Garder une sauvegarde mentale : c'est *le* bug à craindre pour l'utilisateur. |
| Chute de performance sur un gros manuscrit (centaines de scènes). | MVP : table simple, lectures via `MetadataCache` (pas de re-parse). Profiler avant d'ajouter du drag-and-drop. |
| Réactivité tactile sur tablette. | Vue mobile allégée mais testée dès le jalon 4 (BRAT sur tablette), pas à la fin. |
| `MetadataCache` indisponible en mobile hors-ligne au lancement. | `onload` écoute `metadataCache.on('resolved', ...)` avant de remplir la grille. |
| Oubli de cleanup dans `onunload`. | Utiliser systématiquement `registerEvent`, `registerDomEvent`, `registerInterval`. Pas de `setTimeout` sauvage. |

## Manifest prévu

```json
{
  "id": "plot-grid",
  "name": "Plot Grid",
  "version": "0.1.0",
  "minAppVersion": "1.5.0",
  "description": "Visualisez vos scènes contre vos fils narratifs. Complément de Word-Smith, alternative libre à StoryLine, inspiré de Dabble.",
  "author": "à compléter",
  "authorUrl": "à compléter",
  "isDesktopOnly": false
}
```

Note : `id` ne doit contenir ni `obsidian` ni finir par `plugin` (règle du catalogue communautaire).
