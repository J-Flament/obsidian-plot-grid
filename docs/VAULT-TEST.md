# Vault de test pour Plot Grid

Vault Obsidian dédié aux tests du plugin, situé hors du repo (dans `/tmp/opencode`). Le plugin est branché via un symlink pour que tes recompiles soient immédiatement visibles.

## Emplacement

```
/tmp/opencode/plot-grid-test-vault/
├── .obsidian/
│   ├── community-plugins.json     ← active "plot-grid" automatiquement
│   └── plugins/
│       └── plot-grid -> /home/jflament/scripts/obsidian-plot-grid   ← symlink vers le repo
├── Plotlines.md                   ← note de config des fils (cf. SPEC §4 / ADR 0001)
└── Manuscrit/                     ← dossier manuscrit factice (3 scènes)
    ├── 01-confrontation-marche.md
    ├── 02-pacte.md
    └── 03-silence-theo.md
```

## Comment l'utiliser

### 1. Lancer le watch du plugin

Dans le repo :

```bash
cd /home/jflament/scripts/obsidian-plot-grid
pnpm dev
```

esbuild recompile `main.js` à chaque sauvegarde d'un fichier `src/`.

### 2. Ouvrir le vault dans Obsidian

- Ouvre Obsidian, « Open folder as vault », choisis :
  ```
  /tmp/opencode/plot-grid-test-vault
  ```
- Si Obsidian te demande d'activer les community plugins, dis oui.
- Le plugin `Plot Grid` devrait déjà être activé (via `community-plugins.json`).

### 3. Voir le plugin en action (jalon 1 — placeholder)

- Clique l'icône `layout-grid` dans le ruban gauche, ou
- Palette de commandes → « Plot Grid: Ouvrir »
- Un notice « Plot Grid — vue à venir (jalon 3) » s'affiche.

### 4. Recharger après une modif

- Désactive puis réactive le plugin dans Settings → Community plugins, ou
- Palette de commandes → « Reload app without saving »
- Bonus : installer le plugin `Hot-Reload` (pjeby) pour recharger automatiquement.

## Notes

- **Ne mets jamais tes vraies notes dans ce vault**. C'est un vault de test, tu peux le détruire et le recréer sans risque.
- Le vault **n'est pas versionné** dans le repo. Seul le repo du plugin l'est.
- Si tu veux repartir d'un vault propre : `rm -rf /tmp/opencode/plot-grid-test-vault` puis recrée la structure (cf. ce README ou demande à l'agent).
- Le symlink est fragile sous certains OS / configs de sync. Sur la tablette (mobile), tu ne pourras pas utiliser cette technique — il faudra passer par BRAT pour installer le plugin.

## Ce qui est pré-configuré

- 2 fils narratifs (`romance`, `enquete`) dans `Plotlines.md`
- 3 scènes dans `Manuscrit/`, dont 2 avec un frontmatter `plotlines` (la 3e est volontairement « sans fil » pour tester la signalétique des trous au jalon 3)
