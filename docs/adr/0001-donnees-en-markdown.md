# ADR 0001 — Les données vivent dans le markdown, pas dans un format propriétaire

**Statut** : Accepté
**Date** : 2026-11-26

## Contexte

Le plugin Plot Grid doit stocker :

- la définition des fils narratifs (leurs id, noms, couleurs) ;
- le contenu de chaque cellule (beat d'une scène sur un fil donné) ;
- l'appartenance d'une scène à un/des fil(s) ;
- l'ordre des scènes.

Plusieurs approches sont possibles :

1. Stocker tout dans `data.json`, le fichier de sérialisation d'Obsidian pour les plugins (non lisible hors plugin).
2. Stocker dans une base de données SQLite tiers dans le vault.
3. Stocker dans le markdown (frontmatter YAML des notes de scènes + une note de config pour les fils).

Le plugin se veut complémentaire de Word-Smith, qui fonctionne entièrement sur fichier markdown, et alternative libre à Dabble, qui enferme les données dans un cloud propriétaire. Il se veut aussi multi-machine, fonctionnant sur un vault synchronisé.

## Décision

**Toutes les données sémantiques (fils, beats, ordre des scènes) vivent dans le markdown de l'auteur.** Plus précisément :

- Les **fils narratifs** sont définis dans une note de configuration dédiée (par défaut `Plotlines.md`), via le frontmatter YAML.
- Le **contenu des cellules** et l'**appartenance d'une scène à un fil** vivent dans le frontmatter de chaque note de scène, sous la clé `plotlines.{filaId}`.
- L'**ordre des scènes** = ordre alphabetique des noms de fichiers dans le dossier manuscrit ; Plot Grid ne stocke pas cet ordre, il le lit.
- Seuls les **réglages UI** du plugin (chemin du dossier manuscrit, chemin de la note de config) sont stockés dans `data.json` d'Obsidian.

## Conséquences

### Positives

- **Transparence** : l'auteur peut éditer ses données à la main (frontmatter direct ou note de config), sans le plugin.
- **Pérennité** : si le plugin disparaît, est cassé, ou n'est pas installé sur une machine, les notes restent parfaitement lisibles et exploitables.
- **Compatibilité** : Word-Smith, qui lit le frontmatter, peut coexister et même afficher ces métadonnées dans son organisateur.
- **Sync natif** : comme le vault est déjà synchronisé entre machines, les données le sont automatiquement, sans code de sync à écrire.
- **Testabilité** : le cœur du plugin (parsing frontmatter, modèle de grille) ne dépend pas de l'API Obsidian, donc 100 % testable en TDD sans contournement.
- **Philosophie Obsidian** : proche du « your data is yours et stays in plain text ».

### Négatives / points d'attention

- **YAML frontmatter est fragile sous édition atomique** : la réécriture d'une clé peut corrompre la note si on ne prend pas de précautions. → Mitigation : `vault.process` d'Obsidian (sémantique atomique) + tests de round-trip dans `core/frontmatter.ts` (frontmatter absent, YAML invalide, tableaux, multi-lignes…).
- **Performance** : on doit lire et parser plusieurs fichiers. → Mitigation : `MetadataCache` (frontmatter déjà parsé par Obsidian), pas de re-parse, surtout pas de lecture de tout le vault.
- **Limitation de format** : YAML ne supporte pas tout (texte long avec sauts de ligne, citations complexes). Un beat pourra être multi-ligne via block scalar YAML (`|` ou `>`), mais on accepte cette contrainte : un beat reste court.
- **Pas de requêtes complexes** : sans base de données, on ne fait pas de jointures avancées. Pour un projet de roman (ordre de grandeur : dizaines à centaines de scènes), c'est largement suffisant.

### Détails d'implémentation à figer plus tard

- Conflit possible si deux machines éditent la même scène entre deux syncs. Hors périmètre MVP (les outils de sync du vault gèrent ça ou pas, ce n'est pas la responsabilité de Plot Grid).
- Clé interne des fils : snake_case stable, car utilisé en clé de frontmatter. Renommer un fil = migration (champ `id` stable par opposition à `name` affichable librement).

## Alternatives rejetées

- **`data.json` pour les données** : rejeté car non lisible hors plugin, illusoirement invisible pour l'auteur, et incompatible avec l'esprit « mes données m'appartiennent ».
- **Base SQLite** : rejeté pour complexité, opacité, conflit potentiel avec les outils de sync (fichiers binaires), et surdimensionnement (pas de besoin de requêtes).

## Référence

Discussion initiale sur la vision du plugin (cf. `docs/VISION.md`), inspiration Word-Smith (« your book lives wherever you put it ») et Dabble (qui à l'inverse enferme les données dans le cloud).
