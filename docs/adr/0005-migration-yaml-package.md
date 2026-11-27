# ADR 0005 — Migration js-yaml → yaml (préservation du formatage)

**Statut** : Accepté
**Date** : 2026-11-27

## Contexte

Le plugin utilisait `js-yaml` pour parser et sérialiser le frontmatter YAML
des notes. Or `js-yaml` normalise le formatage : il enlève les quotes
inutiles, peut réordonner certaines structures, reformate les block scalars.

Concrètement : si l'utilisateur·ice édite le frontmatter à la main avec
`plotline-romance: "Première rencontre"` (quotes double), et qu'il édite
ensuite un autre beat depuis la grille Plot Grid, le plugin réécrit la note
via `vault.process` en passant par `js-yaml` — qui enlève les quotes de
toutes les clés. Le diff est surprenant et pollue l'historique de la note.

Identifié comme TECH-01 dans le backlog post-MVP.

## Décision

**Migrer vers le package `yaml` (eemeli/yaml)** qui préserve le formatage
source via un AST `Document`.

- `parseFrontmatter` renvoie un `Document` (AST) en plus du `frontmatter`
  (objet JS).
- `setSceneBeat` modifie le `Document` en place via `doc.set(key, value)`
  et `doc.delete(key)` : seules les clés modifiées changent, les autres
  gardent leur formatage (quotes, ordre, commentaires).
- `serializeFrontmatter` prend maintenant le `Document` en argument pour
  pouvoir le reserialize fidèlement.

## Conséquences

### Positives

- **Préservation du formatage** : les éditions via le plugin ne polluent
  plus les diffs des notes. Concrètement, modifier un beat ne change pas
  les quotes des autres beats.
- **Moins de surprises pour l'utilisateur·ice** : le YAML reste comme il
  l'a écrit, modulo ce qu'il a demandé de changer.
- **Tests round-trip renforcés** : nouveau test « préserve les quotes
  originales des valeurs non modifiées » (cycle TDD 7 étendu).

### Négatives

- **Taille du bundle** : `yaml` est plus gros que `js-yaml` (main.js passe
  de 65 ko à 104 ko). Acceptable pour un plugin desktop+mobile.
- **API plus complexe** : `ParsedNote` expose maintenant `document` en
  plus de `frontmatter`. Les appelants qui fabriquent un `ParsedNote` à
  la main (tests) doivent ajouter `document: null`.
- **Pas de préservation dans le cas "note sans frontmatter"** : si la
  note n'avait pas de frontmatter, on crée un nouveau `Document` à partir
  du frontmatter — le formatage est imposé par `yaml`. C'est acceptable
  car ce cas est rare (création initiale) et l'utilisateur·ice n'a pas
  encore de formatage à préserver.

### Migration

- `package.json` : `js-yaml` et `@types/js-yaml` retirés, `yaml` ajouté.
- `src/core/frontmatter.ts` : `parseDocument`, `Document` importés depuis
  `yaml`. `ParsedNote` gagne le champ `document`.
- `src/core/scenes.ts` : `setSceneBeat` utilise `doc.set`/`doc.delete`.
- Tests mis à jour pour la nouvelle signature de `serializeFrontmatter`
  (3 args) et `ParsedNote` (champ `document`).
- 44 tests verts (un de plus qu'avant, grâce au test de préservation).

## Alternatives rejetées

- **Garder js-yaml** : rejeté car le reformatage est surprenant pour
  l'utilisateur·ice et pollue l'historique git des notes.
- **Écrire un parser YAML custom** : hors de question (trop fragile,
  YAML est complexe).
- **Utiliser `yaml` en mode simple `parse`/`stringify` (sans Document)** :
  ne préserve pas le formatage non plus (comportement similaire à js-yaml).

## Référence

- Backlog `docs/BACKLOG.md` TECH-01.
- Tests `tests/frontmatter.test.ts` round-trip et préservation des quotes.
