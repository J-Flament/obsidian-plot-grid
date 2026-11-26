# Plot Grid — Documentation

Plugin Obsidian de structuration narrative pour auteurs « entre plotter et pantser ». Complémentaire de Word-Smith, alternative libre à StoryLine, inspiré de Dabble.

##_documents

| Document | Contenu |
|---|---|
| [`VISION.md`](./VISION.md) | Vision, usage cible, manque à combler, inspiration, principes de conception. À lire en premier. |
| [`TECHNICAL.md`](./TECHNICAL.md) | Stack technique, architecture, modèle de données, API Obsidian mobilisée, risques. |
| [`ROADMAP.md`](./ROADMAP.md) | Jalons, mouvements (versions), méta-pratiques de gestion de projet. |

## Décisions d'architecture (ADR)

| ADR | Sujet | Statut |
|---|---|---|
| [0001 — Les données vivent dans le markdown](./adr/0001-donnees-en-markdown.md) | Stockage des données du plugin | Accepté |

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
