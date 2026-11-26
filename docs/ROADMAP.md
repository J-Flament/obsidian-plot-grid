# Plot Grid — Roadmap et jalons

Le projet est découpé en **mouvements** (versions publiées). Chaque mouvement a un périmètre fermé et un livrable testé sur plusieurs machines.

## Jalon 0 — Mise en route (~2 semaines, apprentissage)

**Objectif** : Apprends le TypeScript avant d'écrire le plugin.

- Lire le handbook TypeScript (`typescriptlang.org/docs`).
- Fili rouge : écrire un mini parseur de frontmatter YAML en TS pur, avec tests. C'est littéralement un morceau du futur `src/core/frontmatter.ts`.
- Cloner le repo `obsidian-sample-plugin`, le compiler, le charger dans un vault de test, modifier le ribbon icon.
- Cloner (en lecture) StoryLine et Word-Smith, lire leur code (en particulier le Plotgrid View de StoryLine) : c'est l'école gratuite la plus pertinente du domaine.

**Connaissance acquise** : bases TS, structure d'un plugin, chan  de release, lecture de code dans le domaine.

## Jalon 1 — Spécification et setup

**Livrables** :

- `SPEC.md` (cette fois-ci la spec détaillée, user stories et critères d'acceptation).
- `README.md` (présentation, usage, screenshots placeholders).
- Squelette plugin : `package.json`, `tsconfig.json` strict, `esbuild.config.mjs`, `vitest.config.ts`, `eslint.config.mjs`, `.gitignore`, `manifest.json`.
- GitHub repo + workflow CI (build, type-check, test).
- Premier ADR (`docs/adr/0001-donnees-en-markdown.md`).

**Critère d'acceptation J1** : `pnpm build` passe, `pnpm test` passe, CI verte, et `SPEC.md` relu.

## Jalon 2 — Cœur TDD complet

**Périmètre** : `src/core/` uniquement, zéro import `obsidian`.

- `frontmatter.ts` : parse/sérialise YAML, round-trip stable, cas limites.
- `plotlines.ts` : parse la note de config → `Plotline[]`.
- `grid.ts` : `Scenes[] + Plotlines[] → GridModel`.
- `gaps.ts` : détection de trous (fils sans beats, scènes sans fil, séquences consécutives sans avancée d'un fil).
- `types.ts` : types partagés.

**Critère d'acceptation J2** :

- Tous les modules ont leurs tests Vitest.
- Round-trip frontmatter stable sur 20 cas de test (frontmatter absent, tableaux, strings multiples, YAML invalide lève une erreur typée).
- `gaps.analyze(gri)` renvoie des résultats cohérents sur un jeu de données factice représentatif.
- Couverture correcte sur `core/`.

## Jalon 3 — Vue Plot Grid desktop

**Périmètre** : `views/` et `main.ts`.

- `registerView` + `ItemView` « Plot Grid ».
- Ribbon icon + commande palette « Ouvrir Plot Grid ».
- Table HTML : 1ère colonne = scènes (lien cliquable vers la note), 1 colonne par fil (couleur du fil en tête).
- Lecture initiale via `MetadataCache`.
- Rafraîchissement sur `metadataCache.on('changed')`.
- Édition inline d'une cellule → `vault.process` réécrit le frontmatter.
- Onglet de réglages : `manuscriptFolder`, `plotlinesNotePath`.
- Signalétique simple : surligner les scènes sans fil d'aucune sorte.

**Critère d'acceptation J3** :

- Sur un projet réel (manuscrit ≥ 10 scènes), la grille se remplit et se lit.
- Édition d'une cellule persiste en rechargeant Obsidian.
- Suppression d'une ligne (scene renommée/déplacée) ne corrompt pas une note.

## Jalon 4 — Release v0.1.0 multi-machine

**Action** :

- Version `0.1.0` dans `manifest.json`, bump SemVer dans `versions.json`.
- Tag git, GitHub Action build + release (attache `main.js`, `manifest.json`, `styles.css`).
- BRAT installé sur PC principal et sur tablette, `Add Beta Plugin` avec l'URL du repo.
- Tests d'usage sur tablette : édition de cellule tactile, rechargement, vérification de la persistance.

**Critère d'acceptation J4** : plugin installé sur au moins 2 machines différentes, édition d'une cellule sur l'une est visible sur l'autre après sync du vault.

## Mouvements suivants (v0.2.0+, périmètre à affiner après usage réel)

- **v0.2 — Brainstorm standalone** : grille sans scènes liées, beats libres flottants, puis liaison tardive au manuscrit. Probable migration DOM → Svelte (pour le drag-and-drop).
- **v0.3 — Analyse de trous** : panneau dédié listant les fichiers détectés par `gaps.analyze`, filtres, export Markdown (« todo de révision »).
- **v0.4 — Vue mobile dédiée** : table tactile compacte, mode lecture prédominant, édition en modale.
- **v0.5+ — Au gré des besoins réels** : timeline, profils de personnages (pour autant que ça reste en markdown, sans réinventer StoryLine).

Chaîne règle mouvante : une nouvelle version ne part que si la précédente est utilisée en vraie conditions sur desktop + tablette. On évite la fuite en avant ; l'usage dicte.

## Méta-pratiques (tout au long)

- Git : branche par jalon, merges via PR même en solo (revue de code par soimême, usage pédagogique).
- Commit conventionnels (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`).
- CHANGELOG généré automatiquement (git-cliff).
- ADR pour chaque décision structurante (au moins 3-4 sur tout le projet).
- Issues GitHub pour découper un jalon en tâches franchissables (< 1h de travail chacune).
- Un petit board Kanban (Todo / Doing / Done) par jalon.
