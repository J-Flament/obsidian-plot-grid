# Plot Grid — Backlog post-MVP

**Statut** : Document vivant — captures d'idées identifiées pendant le dev v0.1, à traiter dans des jalons ultérieurs. Ce ne sont **pas** des engagements, juste pour ne pas les oublier.

Les éléments sont groupés par thème. Chacun peut donner lieu à un ADR quand on décide de l'implémenter.

## UX — Édition des métadonnées narratrives

Les frictions identifiées pendant le jalon 3 (retour utilisateur) :

### UX-01 — Éditeur de fils narratifs intégré

**Problème** : La note `Plotlines.md` est éditée en mode Source (YAML brut), ce qui impose à l'utilisateur·ice de connaître le format et les codes couleur hex (ex: `#e05c5c`). Cf. ADR 0004.

**Piste** : Fournir dans le plugin une UI dédiée :
- Une commande palette « Plot Grid : Ajouter un fil narratif » qui ouvre un modal avec champs (id, name, color).
- Un **color picker** natif Obsidian (`input type="color"`) plutôt qu'un champ texte hex.
- Une commande « Supprimer un fil » (avec confirmation).
- Une commande « Renommer un fil » (avec migration des `plotline-{oldId}` → `plotline-{newId}` dans toutes les scènes).

**Effort estimé** : moyen. Un modal + 3 commandes + une migration de clés.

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

### UX-05 — Tri naturel pour les noms de fichiers (Q-04 de la SPEC)

**Problème** : `01-`, `02-`, `10-` trient alphabétiquement → `01`, `10`, `2` au lieu de `01`, `02`, `10`. Word-Smith utilise les préfixes numériques, ses utilisateurs s'attendent au tri naturel.

**Piste** : Implémenter un tri naturel (`localeCompare` avec option numeric) dans `parseScenes`. Ajouter un réglage « Tri naturel » (activé par défaut).

**Effort estimé** : faible. Déjà identifié comme Q-04 dans la spec.

### UX-06 — Drag-and-drop des colonnes de fils

**Problème** : L'ordre des colonnes = ordre de la liste dans `Plotlines.md`. Réordonner implique d'éditer la note de config.

**Piste** : Drag-and-drop des colonnes dans la grille, qui réécrit l'ordre dans `Plotlines.md` via `vault.process`.

**Effort estimé** : moyen. Probablement plus facile avec Svelte qu'en DOM vanilla.

### UX-07 — Cellules plus épaisses / scroll horizontal sur mobile

**Problème** : Sur tablette, plusieurs fils → la grille déborde. Le scroll horizontal existe mais n'est pas signalé visuellement.

**Piste** : Indicateur de scroll, et/ou vue mobile dédiée (une colonne à la fois avec switch).

**Effort estimé** : moyen (vue mobile dédiée) ou faible (indicateur de scroll).

## Architecture / Technique

### TECH-01 — Round-trip YAML préservant le formatage

**Problème** : `js-yaml` normalise le formatage (quotes, ordre des clés). L'utilisateur·ice qui édite le YAML à la main peut voir le formatage changer après une édition via le plugin (cf. cycle TDD 7).

**Piste** : Utiliser le package `yaml` (eemeli/yaml) qui préserve le formatage source. Plus lourd mais plus poli.

**Effort estimé** : faible (remplacement de js-yaml par yaml), à valider sur les tests round-trip existants.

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
