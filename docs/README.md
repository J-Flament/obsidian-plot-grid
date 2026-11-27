# Plot Grid — Documentation

Plugin Obsidian de structuration narrative pour auteurs « entre plotter et pantser ». Complémentaire de Word-Smith, alternative libre à StoryLine, inspiré de Dabble.

##_documents

| Document | Contenu |
|---|---|
| [`VISION.md`](./VISION.md) | Vision, usage cible, manque à combler, inspiration, principes de conception. À lire en premier. |
| [`SPEC.md`](./SPEC.md) | Spécification fonctionnelle v0.1 : user stories, critères d'acceptation, périmètre. |
| [`SPEC-jalon6.md`](./SPEC-jalon6.md) | Spécification du brainstorm standalone (jalon 6). |
| [`TECHNICAL.md`](./TECHNICAL.md) | Stack technique, architecture, modèle de données, API Obsidian mobilisée, risques. |
| [`ROADMAP.md`](./ROADMAP.md) | Jalons, mouvements (versions), méta-pratiques de gestion de projet. |
| [`BACKLOG.md`](./BACKLOG.md) | Pistes d'amélioration post-MVP identifiées pendant le dev (UX, technique, données). |
| [`VAULT-TEST.md`](./VAULT-TEST.md) | Guide du vault de test (à `/tmp/opencode/plot-grid-test-vault`) pour charger le plugin en dev. |

## Décisions d'architecture (ADR)

| ADR | Sujet | Statut |
|---|---|---|
| [0001 — Les données vivent dans le markdown](./adr/0001-donnees-en-markdown.md) | Stockage des données du plugin | Accepté |
| [0002 — Choix du gestionnaire de paquets : pnpm](./adr/0002-gestionnaire-de-paquets-pnpm.md) | Gestionnaire de paquets Node | Accepté |
| [0003 — Format plat `plotline-xxx` pour les beats](./adr/0003-format-plat-plotline-xxx.md) | Format des clés de beat dans le frontmatter | Accepté |
| [0004 — Format de la note Plotlines : garder l'imbriqué](./adr/0004-format-note-plotlines.md) | Format de la note de config des fils narratifs | Accepté |
| [0005 — Migration js-yaml → yaml](./adr/0005-migration-yaml-package.md) | Préserver le formatage YAML des notes (TECH-01) | Accepté |

## État du projet

Avant-première (novembre 2026). Le plugin n'est pas encore codé ; cette documentation pose le cadre avant le premier commit.

Arborescence :

```
obsidian-plot-grid/
  docs/
    README.md          (ce fichier)
    VISION.md
    TECHNICAL.md
    ROADMAP.md
    adr/
      0001-donnees-en-markdown.md
```

Prochaine étape : `SPEC.md` détaillée (user stories, critères d'acceptation) puis initialisation du repo git et du squelette plugin. Voir [`ROADMAP.md`](./ROADMAP.md) jalon 1.
