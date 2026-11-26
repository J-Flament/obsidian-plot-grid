# ADR 0002 — Choix du gestionnaire de paquets : pnpm

**Statut** : Accepté
**Date** : 2026-11-26

## Contexte

Le projet a besoin d'un gestionnaire de paquets Node pour :

- installer les dépendances de développement (TypeScript, esbuild, ESLint, Vitest, le package `obsidian` qui fournit les types de l'API) ;
- exécuter les scripts `dev`, `build`, `test`, `lint`, `typecheck` ;
- préparer le workflow de release (build + attachement des artefacts à une GitHub Release).

Trois options sont apparues pendant le cadrage :

1. **bun** (déjà installé sur la machine de développement, version 1.4.1).
2. **pnpm** (à installer via corepack ; recommandé par le template officiel `obsidian-sample-plugin` et la majorité des plugins récents).
3. **npm** (livré avec Node, universel, mais plus lent et moins économe).

La machine de dév n'a pour l'instant **ni Node ni pnpm**, mais bun est présent. Le projet reste petit (peu de dépendances, build minimal).

## Décision

**Adopter pnpm comme gestionnaire de paquets officiel du projet.**

- `package.json` déclare `"packageManager": "pnpm@9.0.0"` (corepack le respecte).
- Les scripts npm utilisent `pnpm` (ex: `pnpm check`).
- Le lockfile est `pnpm-lock.yaml`.
- Le README et `TECHNICAL.md` documentent l'installation via `corepack enable`.

## Conséquences

### Positives

- **Conformité écosystème** : pnpm est le gestionnaire recommandé par le template officiel Obsidian et par les templates modernes (imaikosuke, Xevrion). Copier/coller de snippets de doc Obsidian fonctionne out-of-the-box.
- **Compatibilité CI** : GitHub Actions et tous les conteneurs de CI supportent pnpm sans friction particulière.
- **Économie de disque** : pnpm utilise un store global et des hardlinks, utile si d'autres projets Node s' accumulent sur la machine de dev.
- **Déterminisme** : `pnpm-lock.yaml` + champ `packageManager` garantissent que tout le monde (toi, CI, une éventuelle collaboration) utilise exactement la même version de pnpm.
- **Préinstallation corepack** : pnpm n'a pas besoin d'être installé manuellement, `corepack enable` suffit (livré avec Node ≥ 16.10).

### Négatives

- **Installation initiale** : il faut d'abord installer Node (APT sur Ubuntu noble → `nodejs 18.19.1`, ou NodeSource pour une version plus récente), puis activer corepack, puis `pnpm install`. Le `bun` déjà présent sur la machine aurait permis de commencer immédiatement.
- **Une techno de plus à apprendre** pour quelqu'un qui débute sur Node. Mais pnpm est très proche de npm (mêmes commandes) et ne demande pas d'effort spécifique.

### Mitigations

- Le `README` du projet inclura une section « Pré-requis » avec les commandes exactes d'installation.
- Si, à l'usage, pnpm pose un problème de friction significatif, on pourra réévaluer bun ; le choix est réversible (le code source ne dépend pas du gestionnaire de paquets).

## Alternatives rejetées

- **bun** : rejeté pour ce projet malgré sa présence sur la machine, principalement parce que l'écosystème Obsidian est quasi-exclusivement documenté autour de npm/pnpm, et qu'on préfère suivre les sentiers balisés pour un premier plugin ( Starting kit / template officiel). Bun reste pertinent et pourrait être adopté sur un projet ultérieur.
- **npm** : rejeté car pnpm le surpasse en vitesse et en économie de disque sans coût fonctionnel, et parce que le template officiel recommande pnpm.

## Référence

- `TECHNICAL.md` section Stack (à jour avec ce choix).
- `docs/VISION.md` : principe « Apprentissage des outils autour du code autant que du code lui-même » — choisir l'outil standard plutôt que le plus rapide est cohérent avec cet objectif.
