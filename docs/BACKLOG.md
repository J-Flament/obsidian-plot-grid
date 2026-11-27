# Plot Grid — Backlog post-MVP

**Statut** : Document vivant — captures d'idées identifiées pendant le dev v0.1, à traiter dans des jalons ultérieurs. Ce ne sont **pas** des engagements, juste pour ne pas les oublier.

Les éléments sont groupés par thème. Chacun peut donner lieu à un ADR quand on décide de l'implémenter.

## UX — Édition des métadonnées narratrives

Les frictions identifiées pendant le jalon 3 (retour utilisateur) :

### UX-01 — Éditeur de fils narratifs intégré ✅ TRAITÉ

Traité par le jalon 5, mouvement 2. Modal d'ajout + modal de modification +
modal de suppression, tous avec FuzzySuggestModal pour choisir le fil
(côté modifier et supprimer) et color picker natif (côté ajouter/modifier).

### UX-02 — Affichage enrichi des `plotline-xxx` dans le panneau Properties

**Problème** : Les beats `plotline-romance`, `plotline-enquete` s'affichent dans le panneau Properties comme des champs Text génériques, sans indiquer que ce sont des fils narratifs ni leur couleur. On perd l'information visuelle de la note Plotlines.

**Piste** : Enregistrer les clés `plotline-*` comme des Properties custom avec un type dédié (si l'API Obsidian le permet — à investiguer), ou au moins une description qui indique le nom du fil. Complexité API à évaluer.

**Effort estimé** : inconnu, dépend de l'API Obsidian (peut être limité).

### UX-03 — Aide contextuelle dans la vue Plot Grid

**Problème** : Quand la note de config est absente ou invalide, le message d'erreur est texte-only. L'utilisateur·ice doit savoir quoi faire.

**Piste** : Dans le message d'erreur, ajouter un bouton « Créer la note de config » qui crée une `Plotlines.md` avec un modèle de base, et un bouton « Ouvrir les réglages » qui pointe vers l'onglet Plot Grid des réglages.

**Effort estimé** : faible.

### UX-04 — Couleurs de fils dans le panneau Properties des scènes

**Problème** : Dans une scène, les clés `plotline-romance` etc. s'affichent en Properties comme du texte brut, sans rappeler la couleur du fil. Difficile de voir rapidement quel fil correspond à quoi.

**Piste** : Cf. UX-02 (même investigation API).

## UX — Vue Plot Grid

### UX-05 — Tri naturel pour les noms de fichiers (Q-04 de la SPEC) ✅ TRAITÉ

Traité par le jalon 5 (UX finalisation). `parseScenes` utilise
`localeCompare({ numeric: true })`. Q-04 de la SPEC tranché en faveur du tri
naturel par défaut (cohérent avec l'usage Word-Smith). Pas de réglage ajouté.

### UX-06 — Drag-and-drop des colonnes de fils

**Problème** : L'ordre des colonnes = ordre de la liste dans `Plotlines.md`. Réordonner implique d'éditer la note de config.

**Piste** : Drag-and-drop des colonnes dans la grille, qui réécrit l'ordre dans `Plotlines.md` via `vault.process`.

**Effort estimé** : moyen. Probablement plus facile avec Svelte qu'en DOM vanilla.

### UX-07 — Cellules plus épaisses / scroll horizontal sur mobile

**Problème** : Sur tablette, plusieurs fils → la grille déborde. Le scroll horizontal existe mais n'est pas signalé visuellement.

**Piste** : Indicateur de scroll, et/ou vue mobile dédiée (une colonne à la fois avec switch).

**Effort estimé** : moyen (vue mobile dédiée) ou faible (indicateur de scroll).

## Architecture / Technique

### TECH-01 — Round-trip YAML préservant le formatage ✅ TRAITÉ

Traité par l'ADR 0005 (jalon 5, mouvement 1). Migration de `js-yaml` vers le
package `yaml` qui préserve le formatage source via l'AST `Document`.

### TECH-02 — Tests E2E de la vue via Obsidian

**Problème** : Le cœur est testé (43 tests), mais la vue (GridView, édition inline, live update) ne l'est pas du tout. Toute régression n'est détectée que par test manuel.

**Piste** : Investiguer les frameworks de test E2E pour Obsidian (obsidian-tools, mocks de l'API). Coût probablement élevé vs bénéfice pour un projet solo.

**Effort estimé** : élevé. À considérer seulement si le projet grandit ou devient collaboratif.

## Migration & données

### DATA-01 — Script de migration format imbriqué → format plat

**Problème** : Si l'utilisateur·ice avait des scènes au format `plotlines: { id: ... }` (pré-ADR 0003), il n'y a pas de migration automatique vers `plotline-xxx`.

**Piste** : Fournir une commande « Migrer les scènes vers le format plat » qui scanne le dossier manuscrit et réécrit les frontmatter.

**Effort estimé** : faible. Uniquement pertinent si le plugin est publié et a des utilisateurs pré-0.1.0.

## Ajout d'un item

Quand une idée émerge pendant le dev :
1. L'ajouter ici (thème approprié, problème + piste + effort estimé).
2. Si elle est retenue pour un jalon futur, créer une issue GitHub et référencer ce backlog.
3. Si elle est rejetée, la déplacer dans une section « Rejected » avec rationale.

## Items considérés mais rejetés

(vide pour l'instant)
