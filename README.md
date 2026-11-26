# Plot Grid — Plugin Obsidian

> Visualisez vos scènes déjà écrites contre vos fils narratifs. Complément de Word-Smith, alternative libre à StoryLine, inspiré de Dabble.

**État** : phase de conception (novembre 2026). Pas encore de code — voir la [`ROADMAP.md`](./docs/ROADMAP.md).

## Pourquoi ce plugin

Les outils d'écriture Obsidian actuels sont soit trop rigides (StoryLine impose sa structure), soit trop libres (Word-Smith n'offre aucun visuel narratif). Plot Grid occupe le juste milieu :

- une **grille de fils narratifs** inspirée de Dabble, souple et réversible ;
- **zéro wizard**, vos données restent dans le markdown de votre vault (cf. [ADR 0001](./docs/adr/0001-donnees-en-markdown.md)) ;
- **complémentaire de Word-Smith** (pas de concurrence sur l'écriture, l'organisateur ou l'export) ;
- **multi-machine natif** (desktop + tablette, `isDesktopOnly: false`).

## Documentation

Toute la documentation vit dans [`docs/`](./docs/) :

- [`docs/VISION.md`](./docs/VISION.md) — la vision, le manque à combler, les inspirations, les principes.
- [`docs/SPEC.md`](./docs/SPEC.md) — spécification fonctionnelle v0.1 (user stories, critères d'acceptation).
- [`docs/TECHNICAL.md`](./docs/TECHNICAL.md) — stack, architecture, modèle de données, API Obsidian utilisée, risques.
- [`docs/ROADMAP.md`](./docs/ROADMAP.md) — jalons, mouvements, pratiques de gestion de projet.
- [`docs/adr/`](./docs/adr/) — architecture decision records.

## Aperçu

Modèle de données cible (v0.1) :

```markdown
---
# Note de config des fils narratifs (Plotlines.md)
plotlines:
  - id: romance
    name: Romance Aella/Théo
    color: "#e05c5c"
  - id: enquete
    name: L'enquête
    color: "#5c9ee0"
---
```

```markdown
---
# Une scène du manuscrit
title: La confrontation au marché
plotlines:
  romance: "Première rencontre, tension évidente"
  enquete: "Théo repère l'indice volé"
---
```

La grille Plot Grid lit ce frontmatter et affiche chaque scène contre chaque fil.

## Licence

À définir avant première release (MIT probable).

## Pré-requis (pour développer)

- **Node.js** ≥ 20. Sur Ubuntu, le paquet APT fournit Node 18 (limite basse acceptable), mais Node 20+ est préférable pour Vitest 5. Installer Node 20 via [NodeSource](https://github.com/nodesource/distributions) :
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

Le projet est en phase de spécification. Découpage complet dans [`docs/ROADMAP.md`](./docs/ROADMAP.md). La spec v0.1 est dans [`docs/SPEC.md`](./docs/SPEC.md). Prochaine étape concrète : setup tooling et squelette plugin (jalon 1).
