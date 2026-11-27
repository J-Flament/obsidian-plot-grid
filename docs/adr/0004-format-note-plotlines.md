# ADR 0004 — Format de la note Plotlines : garder l'imbriqué, éditer en mode Source

**Statut** : Accepté
**Date** : 2026-11-27

## Contexte

Suite à l'ADR 0003, l'utilisateur a constaté que la note `Plotlines.md` (note
de configuration des fils narratifs) n'est pas non plus éditable dans le
panneau Properties d'Obsidian. Son format actuel est un tableau d'objets
imbriqué :

```yaml
plotlines:
  - id: romance
    name: Romance Aella/Théo
    color: "#e05c5c"
  - id: enquete
    name: L'enquête
    color: "#5c9ee0"
```

Le panneau Properties ne sait pas éditer les nested properties (cf. ADR 0003
et doc Obsidian Help). Le problème était aisé à résoudre pour les scènes (un
fil = une valeur chaîne simple, on aplatit), mais il est plus complexe pour
la note de config car un fil a **trois attributs** (id, name, color).

Options envisagées :

1. **Garder l'imbriqué**, éditer la note en mode Source (YAML).
2. Aplatir en clés plates : `plotline-romance-name`, `plotline-romance-color`
   (3 × N clés, très pollué visuellement).
3. Plugin fournit son propre éditeur de fils (panneau / commande) plutôt que
   de s'appuyer sur le panneau Properties.
4. Trois List parallèles (`plotlines-id`, `plotlines-name`, `plotlines-color`)
   où l'ordre des éléments fait la correspondance. Fragile si l'ordre casse.

## Décision

**Garder le format imbriqué pour la note Plotlines.** L'édition se fait en
**mode Source** de la note (Obsidian affiche le YAML brut, éditable
directement), ou via un éditeur de fils fourni par le plugin (post-MVP).

## Conséquences

### Positives

- **Aucune refactorisation** : le cœur (`parsePlotlines`) et la note existante
  restent inchangés.
- **Lisibilité YAML** : le format actuel reste le plus lisible pour un humain
  éditant en mode Source.
- **Stabilité de l'id** : pas de risque de désynchronisation entre attributs
  (à la différence des List parallèles).
- **Cohérent avec la philosophie** : la note de config est un cas spécial,
  édité rarement (création des fils, puis modifications occasionnelles).
  L'investissement dans un éditeur dédié ne se justifie pas pour la v0.1.

### Négatives

- **Pas d'édition via Properties** : pour ajouter / modifier / supprimer un
  fil narratif, l'utilisateur·ice doit basculer en mode Source. C'est une
  friction légère, acceptable compte tenu de la frquence de l'opération.
- **Risque d'erreur de syntaxe YAML** : l'utilisateur·ice peut casser le YAML
  en éditant à la main. `parsePlotlines` gère déjà ce cas (renvoie une liste
  d'erreurs plutôt que de crasher, cf. cycles TDD 8-12).
- **L'utilisateur·ice doit connaître le format** : le README du plugin doit
  documenter comment éditer la note Plotlines (modèle à copier-coller).

### Mitigations

- Le panneau d'aide de la vue Plot Grid (qui affiche « Note de config
  introuvable / invalide ») peut inclure un lien vers la doc ou un modèle
  YAML à copier-coller (post-MVP).
- Pour la v0.2+, envisager un éditeur de fils dans le plugin (commande
  palette « Ajouter un fil narratif », « Supprimer un fil », etc.) qui
  réécrit la note Plotlines proprement via `vault.process`. Ce serait plus
  robuste que de s'appuyer sur Properties.

## Alternatives rejetées

- **Clés plates `plotline-xxx-name` / `plotline-xxx-color`** : rejeté pour
  la pollution visuelle (3N clés) et l'absence d'unicité d'id (un fil = 3
  clés, pas un objet unique).
- **Éditeur dédié dans le plugin** : pertinent mais hors scope v0.1. La
  friction actuelle (mode Source) est acceptable pour une MVP.
- **List parallèles** : rejeté pour fragilité (désynchronisation d'ordre,
  délétion d'un élément à synchroniser dans 3 listes).

## Référence

- ADR 0001 (données en markdown)
- ADR 0003 (format plat pour les beats de scène)
- Doc Obsidian Help, "Properties", section "Not supported : Nested
  properties"
