# ADR 0003 — Format plat `plotline-xxx` pour les beats

**Statut** : Accepté
**Date** : 2026-11-27

## Contexte

Le format initial (ADR 0001) stockait les beats d'une scène sous un objet
imbriqué dans le frontmatter :

```yaml
plotlines:
  romance: "Première rencontre"
  enquete: "Indice volé"
```

Ce format est valide YAML, mais le panneau **Properties** d'Obsidian ne sait
pas éditer les propriétés imbriquées (cf. doc officielle Obsidian Help,
section "Not supported : Nested properties"). L'utilisateur·ice qui ouvre
une scène hors de la grille Plot Grid ne peut donc pas éditer les beats depuis
l'UI standard d'Obsidian — seulement en mode Source.

## Décision

**Adopter le format plat `plotline-{filId}` pour les beats.** Chaque fil
narratif devient une clé Properties indépendante :

```yaml
plotline-romance: "Première rencontre"
plotline-enquete: "Indice volé"
```

- Préfixe `plotline-` pour éviter les collisions avec d'autres clés
  (ex: une clé `romance` seule pour un autre usage).
- `filId` = l'id stable défini dans la note de config (déjà en snake_case).
- Chaque clé est une chaîne (Text), type supporté nativement par Properties.

## Conséquences

### Positives

- **Édition native dans Properties** : chaque beat est un champ Text éditable
  dans le panneau Properties d'Obsidian. L'utilisateur·ice peut modifier un
  beat sans ouvrir la grille Plot Grid ni le mode Source.
- **Lisibilité YAML** : le frontmatter reste lisible, plus verbeux mais
  plus plat.
- **Robustesse** : pas d'objet imbriqué, moins de cas limites à gérer (YAML
  pour les sous-objets est plus fragile que les clés plates).
- **Composabilité** : les autres plugins / vues (Dataview, Bases) peuvent
  filtrer par `plotline-romance` comme n'importe quelle propriété.

### Négatives

- **Pollution visuelle** : si un manuscrit a 10 fils narratifs, le panneau
  Properties affichera 10 champs `plotline-xxx` sur chaque scène. Acceptable
  pour l'usage prévu (l'auteur·ice sait ce qu'elle fait).
- **Migration** : les notes existantes au format imbriqué doivent être
  migrées. Pour le MVP (vault de test + l'utilisateur n'a pas encore de
  manuscrit en production), on accepte la rupture : l'utilisateur·ice devra
  migrer à la main ou via un script de migration à venir (post-MVP).
- **Pas de relation explicite avec la note Plotlines** : les clés
  `plotline-xxx` ne portent pas le nom du fil, juste l'id. C'est cohérent
  avec le modèle (id stable), mais un peu moins auto-documenté que
  l'objet imbriqué.

### Détails d'implémentation

- **Frontmatter parsing** : `parseScenes` doit reconnaître les clés
  `plotline-{id}` et les agréger en `Scene.plotlines[id]`.
- **Frontmatter writing** : `setSceneBeat` doit écrire/supprimer la clé
  `plotline-{id}` directement (plus d'objet imbriqué à maintenir).
- **Round-trip** : les tests existants doivent être mis à jour pour le
  nouveau format. Le round-trip reste stable (cf. cycle TDD 7).
- **Gaps** : `analyzeGaps` ne change pas (il consomme le GridModel, pas
  le frontmatter).
- **Note de config des plotlines** : inchangée. La liste `plotlines: [{id,
  name, color}]` de la `Plotlines note` reste un objet imbriqué — c'est une
  seule note de configuration, éditée en mode Source, pas via Properties.

## Alternatives rejetées

- **Garder l'imbriqué** : rejeté car l'édition via Properties ne marche pas,
  et c'est un point d'UX important pour l'utilisateur·ice qui veut éditer
  une scène sans ouvrir la grille.
- **Liste de chaînes structurées** (`plotlines: ["romance:: texte", ...]`) :
  rejeté car fragile (parseur de `::` à écrire, et l'UI Properties affiche
  des chaînes absconses que l'utilisateur·ice doit éditer à la main avec
  risque d'erreur de syntaxe).

## Référence

- ADR 0001 (données en markdown) — toujours valable, ce ADR précise le
  format des clés pour les beats.
- Doc Obsidian Help, "Properties", section "Not supported : Nested
  properties".
