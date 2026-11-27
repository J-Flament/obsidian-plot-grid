# Plot Grid — Plugin Obsidian

> Visualisez vos scènes déjà écrites contre vos fils narratifs, et brainstormez librement avant d'écrire. Complément de Word-Smith, alternative libre à StoryLine, inspiré de Dabble.

**Version** : 0.2.0

## Pourquoi ce plugin

Les outils d'écriture Obsidian actuels sont soit trop rigides (StoryLine impose sa structure), soit trop libres (Word-Smith n'offre aucun visuel narratif). Plot Grid occupe le juste milieu :

- une **grille de fils narratifs** inspirée de Dabble, souple et réversible ;
- un **brainstorm standalone** pour balancer des beats libres avant de savoir où ils atterrissent (pantser-friendly) ;
- **zéro wizard**, vos données restent dans le markdown de votre vault (cf. [ADR 0001](./docs/adr/0001-donnees-en-markdown.md)) ;
- **complémentaire de Word-Smith** (pas de concurrence sur l'écriture, l'organisateur ou l'export) ;
- **multi-machine natif** (desktop + tablette, `isDesktopOnly: false`).

## Fonctionnalités (v0.2.0)

### Grille scène × fil narratif

- Affiche vos scènes (notes markdown d'un dossier) alignées contre vos fils narratifs.
- Édition inline d'un beat depuis la grille → réécrit le frontmatter de la scène via `vault.process` (atomique, pas de corruption).
- Signalétique des trous : fils sans aucun beat, scènes sans aucun fil.
- Tri naturel des scènes (`01-`, `02-`, `10-`...).
- Réordonner les colonnes (boutons ←/→).
- Live update : la grille se rafraîchit quand les notes changent.

### Brainstorm standalone

- Crée des notes brainstorm dédiées (`type: plot-grid-brainstorm`) avec leurs propres fils et beats libres.
- Beats empilés par colonne, éditables, supprimables.
- Idéal pour la phase de découverte avant d'écrire les scènes.

### Éditeur de fils narratifs

- Commandes palette pour ajouter / modifier / supprimer des fils, avec **color picker** natif.
- Plus besoin d'éditer du YAML à la main pour les couleurs hex.
- Couleurs des fils visibles dans le panneau **Properties** d'Obsidian (injection CSS).

### Aide contextuelle

- Boutons d'action dans la grille quand la config est absente : « Créer la note de config » (avec auto-détection des fils existants), « Ouvrir les réglages ».

## Documentation

Toute la documentation vit dans [`docs/`](./docs/) :

- [`docs/VISION.md`](./docs/VISION.md) — la vision, le manque à combler, les inspirations, les principes.
- [`docs/SPEC.md`](./docs/SPEC.md) — spécification fonctionnelle v0.1 (user stories, critères d'acceptation).
- [`docs/SPEC-jalon6.md`](./docs/SPEC-jalon6.md) — spécification du brainstorm standalone.
- [`docs/TECHNICAL.md`](./docs/TECHNICAL.md) — stack, architecture, modèle de données, API Obsidian utilisée, risques.
- [`docs/ROADMAP.md`](./docs/ROADMAP.md) — jalons, mouvements, pratiques de gestion de projet.
- [`docs/BACKLOG.md`](./docs/BACKLOG.md) — pistes d'amélioration post-MVP.
- [`docs/adr/`](./docs/adr/) — architecture decision records (5 ADRs).

## Aperçu du modèle de données

**Note de config des fils narratifs** (`Plotlines.md`, ou tout chemin configuré) :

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

**Note de scène** (frontmatter avec clés plates `plotline-xxx`, éditables dans le panneau Properties) :

```markdown
---
title: La confrontation au marché
plotline-romance: "Première rencontre, tension évidente"
plotline-enquete: "Théo repère l'indice volé"
---
```

**Note brainstorm** (beats libres non liés à des scènes) :

```markdown
---
type: plot-grid-brainstorm
title: Brainstorm Acte I
plotlines:
  - id: romance
    name: Romance
    color: "#e05c5c"
beats:
  - id: beat-001
    plotline: romance
    text: "Aella et Théo se rencontrent au marché"
---

# Brainstorm Acte I

Notes libres.
```

## Installation

### Via BRAT (recommandé)

1. Installez le plugin [BRAT](https://github.com/TfTHacker/obsidian42-brat) dans Obsidian.
2. BRAT settings → **Add Beta Plugin** → collez `J-Flament/obsidian-plot-grid`.
3. Activez **Plot Grid** dans Community plugins.
4. Configurez le dossier manuscrit et la note de config dans les réglages Plot Grid.

### Depuis une release

Téléchargez `main.js`, `manifest.json`, `styles.css` depuis la [page des releases](https://github.com/J-Flament/obsidian-plot-grid/releases) et placez-les dans `.obsidian/plugins/plot-grid/`.

## Licence

MIT.

## Pré-requis (pour développer)

- **Node.js** ≥ 20. Sur Ubuntu, installez Node 20 via [NodeSource](https://github.com/nodesource/distributions) :
  ```bash
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
  ```
- **pnpm** (activé via corepack, fourni avec Node) :
  ```bash
  corepack enable
  corepack prepare pnpm@9 --activate
  ```
- Un **vault Obsidian de test** (séparé du vault principal) pour charger le plugin.

Voir [ADR 0002](./docs/adr/0002-gestionnaire-de-paquets-pnpm.md) pour la rationale du choix pnpm.

## Démarrer le développement

```bash
pnpm install      # installe les dépendances
pnpm dev          # watch : recompile main.js à chaque save
pnpm check        # typecheck + lint + test + build (tout en un)
```

Pour charger le plugin dans Obsidian : voir [`docs/VAULT-TEST.md`](./docs/VAULT-TEST.md).

Le découpage complet des jalons est dans [`docs/ROADMAP.md`](./docs/ROADMAP.md).
