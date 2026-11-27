# Plot Grid — Spécification jalon 6 : Brainstorm standalone

**Statut** : Draft — jalon 6 du projet (cf. [`ROADMAP.md`](./ROADMAP.md))
**Version spec** : 0.6.0
**Date** : 2026-11-27

Cette spec décrit le brainstorm standalone : un grid de beats libres, non
liés à des scènes, pour la phase de découverte (pantser). La liaison tardive
des beats aux scènes est hors scope (jalon 7+).

## 1. Objectif

> Permettre à l'auteur·ice de brainstormer librement, en balançant des beats
> dans des fils narratifs, sans avoir à créer des scènes au préalable.

Le brainstorm est une note markdown autonome, avec ses propres fils et ses
propres beats. Il peut servir de brouillon avant l'écriture, ou de lieu de
réflexion parallèle (« et si ? »).

## 2. Modèle de données

### Note brainstorm

Une note markdown avec :

- `type: plot-grid-brainstorm` (permet au plugin d'identifier les notes
  brainstorm).
- `title` (optionnel) : titre libre du brainstorm.
- `plotlines` : liste locale des fils narratifs du brainstorm (mêmes
  champs que la `Plotlines.md` globale : `id`, `name`, `color`).
- `beats` : liste des beats libres. Chaque beat a :
  - `id` : identifiant stable (auto-généré, ex: `beat-001`, `beat-002`...).
  - `plotline` : id du fil auquel le beat est rattaché.
  - `text` : texte libre du beat (chaîne, peut être longue).

Exemple :

```markdown
---
type: plot-grid-brainstorm
title: Brainstorm Acte I
plotlines:
  - id: romance
    name: Romance
    color: "#e05c5c"
  - id: enquete
    name: Enquête
    color: "#5c9ee0"
beats:
  - id: beat-001
    plotline: romance
    text: "Aella et Théo se rencontrent au marché"
  - id: beat-002
    plotline: romance
    text: "Tension palpable, regard qui s'attarde"
  - id: beat-003
    plotline: enquete
    text: "Théo repère l'indice volé"
---

# Brainstorm Acte I

Notes libres sur l'acte I.
```

Le corps markdown est libre (l'auteur·ice peut y mettre des notes globales
qui ne sont pas des beats).

### Référence

- ADR 0001 : données en markdown (les brainstorms suivent le même principe
  que les scènes).
- ADR 0005 : préservation du formatage via le package `yaml`.

## 3. User stories (MVP jalon 6)

### BS-01 — Créer un brainstorm

**En tant que** pantser,
**je veux** créer une nouvelle note brainstorm via une commande palette,
**afin de** démarrer un nouveau brouillon sans setup.

**Critères d'acceptation** :

- `AC-01.1` : commande « Plot Grid: Créer un brainstorm » dans la palette.
- `AC-01.2` : un `Modal` demande le nom du brainstorm (qui devient le `title`
  et le nom de fichier suggéré).
- `AC-01.3` : la note est créée avec le frontmatter minimal
  (`type: plot-grid-brainstorm`, `title`, `plotlines: []`, `beats: []`).
- `AC-01.4` : un premier fil d'exemple « idée » est ajouté pour démarrer
  (l'utilisateur·ice peut le supprimer ensuite).
- `AC-01.5` : la note est ouverte dans l'éditeur après création.

### BS-02 — Ouvrir un brainstorm

**En tant que** auteur,
**je veux** ouvrir un brainstorm existant via une commande palette,
**afin de** reprendre un brouillon en cours.

**Critères d'acceptation** :

- `AC-02.1` : commande « Plot Grid: Ouvrir un brainstorm » dans la palette.
- `AC-02.2` : `FuzzySuggestModal` qui liste toutes les notes avec
  `type: plot-grid-brainstorm` dans le vault.
- `AC-02.3` : si aucune note brainstorm n'existe, message d'aide qui suggère
  de créer un brainstorm.
- `AC-02.4` : au choix, la vue Plot Grid s'ouvre en mode brainstorm (pas de
  colonne Scène, colonnes = plotlines du brainstorm, beats empilés).

### BS-03 — Afficher les beats en colonnes

**En tant que** auteur,
**je veux** que la grille affiche les beats de mon brainstorm empilés par fil,
**afin de** visualiser la répartition de mes idées.

**Critères d'acceptation** :

- `AC-03.1` : 1 colonne par fil du brainstorm (avec couleur, comme la grille
  principale).
- `AC-03.2` : chaque colonne liste les beats rattachés à ce fil, empilés
  verticalement, dans l'ordre du frontmatter.
- `AC-03.3` : un beat sans `plotline` valide (id inexistant) est affiché dans
  une colonne « Orphelins » à droite.
- `AC-03.4` : pas de colonne « Scène » (mode standalone, contrairement à la
  grille principale).
- `AC-03.5` : si le brainstorm n'a aucun fil, message d'aide invitant à
  créer un fil via la commande dédiée.

### BS-04 — Éditer un beat

**En tant que** auteur,
**je veux** cliquer un beat et éditer son texte,
**afin de** raffiner mes idées.

**Critères d'acceptation** :

- `AC-04.1` : clic sur un beat → textarea inline.
- `AC-04.2` : Enter valide, Esc annule, blur valide (comme US-03 de la grille
  principale).
- `AC-04.3` : la validation réécrit le frontmatter de la note brainstorm via
  `vault.process`.
- `AC-04.4` : les autres beats ne sont pas modifiés (préservation formatage,
  ADR 0005).

### BS-05 — Ajouter un beat

**En tant que** auteur,
**je veux** cliquer « + » en bas d'une colonne pour ajouter un beat à ce fil,
**afin de** capturer une nouvelle idée.

**Critères d'acceptation** :

- `AC-05.1` : un bouton « + Ajouter un beat » en bas de chaque colonne.
- `AC-05.2` : clic → ouvre un textarea vide ; validation crée un nouveau
  beat avec un `id` auto-généré (incrémental), `plotline` = fil de la colonne,
  `text` = texte saisi.
- `AC-05.3` : le nouveau beat apparaît à la fin de la colonne.

### BS-06 — Supprimer un beat

**En tant que** auteur,
**je veux** supprimer un beat (bouton ✕),
**afin de** retirer une idée qui ne me convient plus.

**Critères d'acceptation** :

- `AC-06.1` : un bouton ✕ sur chaque beat.
- `AC-06.2` : clic → suppression immédiate (pas de confirmation pour un
  beat ; c'est léger, et l'auteur peut undo via git/Obsidian).
- `AC-06.3` : le frontmatter est réécrit via `vault.process`.

### BS-07 — Réordonner les colonnes

**En tant que** auteur,
**je veux** réordonner les fils du brainstorm (boutons ←/→),
**afin de** réorganiser visuellement.

**Critères d'acceptation** :

- `AC-07.1` : boutons ←/→ dans chaque en-tête de colonne (comme la grille
  principale, UX-06).
- `AC-07.2` : le déplacement réécrit l'ordre des `plotlines` dans la note
  brainstorm via `vault.process`.

### BS-08 — Gérer les plotlines du brainstorm

**En tant que** auteur,
**je veux** ajouter/modifier/supprimer les fils de mon brainstorm,
**afin de** structurer mon brouillon.

**Critères d'acceptation** :

- `AC-08.1` : commande « Plot Grid: Ajouter un fil au brainstorm » qui ouvre
  le `PlotlineEditorModal` (mode create, réutilise l'existant).
- `AC-08.2` : la modification est appliquée à la note brainstorm courante
  (pas à `Plotlines.md` globale).
- `AC-08.3` : modification et suppression disponibles via commande palette
  dédiées au brainstorm (distinctes des commandes globales).
- `AC-08.4` : supprimer un fil ne supprime pas les beats rattachés (ils
  deviennent orphelins, affichés dans la colonne « Orphelins »).

## 4. Hors périmètre jalon 6 (explicitement)

- Liaison tardive d'un beat à une scène du manuscrit (jalon 7+).
- Drag-and-drop libre des beats entre colonnes (jalon 7+).
- Réordonnancement vertical des beats dans une colonne (jalon 7+).
- Export du brainstorm vers le manuscrit (transformer beats en scènes).
- Recherche/filter sur les beats.
- Multi-brainstorms ouverts en parallèle.

## 5. Questions ouvertes (à trancher en dev)

| ID | Question | Note |
|---|---|---|
| Q-BS-01 | Format de l'id des beats : `beat-001` incrémental ? UUID ? | Incrémental simple suffit pour le MVP ; on peut passer à UUID si conflit. |
| Q-BS-02 | Colonne « Orphelins » : la nommer comment ? Que faire si vide ? | « Sans fil » ou « Orphelins » ; masquer si vide. |
| Q-BS-03 | Le bouton ✕ doit-il demander confirmation ? | Non pour le MVP (geste léger). À voir à l'usage. |
| Q-BS-04 | Peut-on avoir un brainstorm sans fils ni beats (juste `type`) ? | Oui, état initial valide. |

## 6. Références

- [`VISION.md`](./VISION.md) US-2 (brainstorm).
- [`ROADMAP.md`](./ROADMAP.md) jalon 6, mouvement 2.
- [`adr/0001-donnees-en-markdown.md`](./adr/0001-donnees-en-markdown.md)
  (données en markdown).
- [`adr/0005-migration-yaml-package.md`](./adr/0005-migration-yaml-package.md)
  (préservation du formatage).
