# Plot Grid — Vision du plugin

## En une phrase

> Une grille visuelle qui superpose les scènes déjà écrites aux fils narratifs d'un roman, stockée à 100 % en markdown, conçue comme complément de Word-Smith et alternative plus libre à StoryLine, inspirée de Dabble.

## Pour qui

L'auteur·ice hybride, entre deux postures :

- **Plotter** : structure tout avant d'écrire (Découpe en trois actes, Save the Cat, fiches de personnages détaillées...).
- **Pantser** : écrit « by the seat of his pants », découvre l'histoire en l'écrivant.

Beaucoup d'auteurs réels oscillent : ils commencent par planter, découvrent en écrivant, reviennent structurer, repartent écrire. Les outils existants privilégient souvent un seul camp.

## Le manque à combler

### StoryLine (Jan Sandström) — `pixero.com`

Plugin Obsidian complet et structuré : corkboard, kanban, timeline, plotgrid, personnages, locations, codex, export DOCX/PDF, etc. **100 % plotter-friendly**.

Ce qui coince :

- Impose une structure forte (dossiers `Scenes/`, `Notes/`, projets dédiés).
- Wizard de projet, métadonnées obligatoires, pipeline de statut à six étapes.
- Pour qui veut juste brainstormer librement puis structurer tardivement, ça fait trop de cadre trop tôt.

### Word-Smith (Sadsnake1) — `github.com/Sadsnake1/word-smith`

Studio d'écriture léger, gratuit, desktop et mobile. Modes d'écriture (zen, typewriter, Hemingway), organisateur puissant (drag-and-drop, frontmatter éditable, stats), export PDF/DOCX/EPUB, prose checks, révisions.

Ici, c'est l'inverse : **zéro cadre narratif**. Le README le revendique :

> « No project wizard, no special "book folder". Your book lives wherever you put it. »

Parfait pour la liberté et la friction minimale, mais on n'a **aucun visuel pour développer l'histoire** : pas de vue des fils narratifs, pas de grille de répartitionscènes/intrigues, pas d'aide pour voir les arcs qui s'essoufflent.

### Dabble Writer — `dabblewriter.com`

Application web + desktop + mobile, payante ($15/mois et +). C'est le juste milieu que le projet cherche à imiter :

- **Plot Grid** : une colonne par fil narratif (intrigue principale, romance, arc d'un personnage...), une carte par beat dans chaque colonne. On lit « top to bottom » l'histoire de chaque fil.
- **Mode standalone** : grid flottant pour brainstormer avant de savoir où les beats atterrissent.
- **Mode lié** : on relie le grid à un livre, ce qui ajoute une colonne « Scènes » à gauche, et chaque beat se cale devant la scène qu'il concerne. Le manuscrit se réordonne, le grid suit.
- **Characters / Notebook** séparés du manuscript : on distingue ce qui sera publié du matériau de soutien.
- **Pas de template imposé** ; l'auteur structure (ou pas) à sa guise.
- **Sticky notes + comments + track changes** en phase de révision.

Ce qui manque chez Dabble (et qu'on peut améliorer) :

- Aucune aide à la structure proposée (un grid vide à remplir soimême).
- Format propriétaire, abonnement, données enfermées.
- Pas nëcessairement pensé pour le pantser pur (la grille reste un outil de planification).

## Le créneau de Plot Grid

|                       | StoryLine | Word-Smith | Dabble | **Plot Grid (ce projet)** |
|----------------------|-----------|------------|--------|---------------------------|
| Structure narrative visuelle | Riche, imposée   | Aucune     | Plot Grid souple   | Plot Grid souple, *optionnel* |
| Cadre / wizard       | Fort              | Aucun      | Moyen              | Minimal, lié à un dossier existant |
| Studio d'écriture    | Oui (manuscript view) | Oui très complet | Oui | **Non** — on écrit avec Word-Smith |
| Pantser-friendly     | Moyen             | Maximal    | Moyen              | **Maximal** — la structure est réversibile |
| Données en markdown  | Oui (vault Obsidian) | Oui    | Non (cloud/hosted) | **Oui**, et lisibles sans le plugin |
| Multi-machine        | via sync du vault  | via sync du vault | cloud propriétaire | via sync du vault |
| Gratuit / open source | Oui              | Oui        | Non (abonnement)   | Oui |

**Positionnement** :

- Complémentaire de Word-Smith : on n'empiète pas sur l'écriture, l'organisateur, les modes, l'export.
- Alternative plus libre à StoryLine : on n'impose pas de framework, pas de statut à six étapes, pas de wizard de projet.
- Inspiré de Dabble : le Plot Grid souple, mode standalone / mode relié au manuscrit.
- On peut mieux faire que Dabble sur l'aide à la structure (détection de trous, fils sans beats, scènes sans fil…), tout en restant libre et réversible.

## Principes de conception (lignes rouges du projet)

1. **Les données vivent dans le markdown, jamais dans un format propriétaire.**
   - Ordre des scènes, statut, lien au fil narratif, contenu des beats → dans le frontmatter (YAML) des notes.
   - Définition des fils narratifs → dans une note de config dédiée (ex: `Plotlines.md`).
   - Aucune base de données cachée dans `data.json` (sauf réglages UI du plugin : dossier manuscrit, chemin de la note de config).
   - Si le plugin disparaît, les notes restent lisibles et exploitables.

2. **La structure est optionnelle, tardive et réversible.** Le pantser peut écrire 20 scènes avec Word-Smith, puis brancher Plot Grid pour structurer le tout — ou jamais.

3. **On ne réinvente pas Word-Smith.** Pas de modes d'écriture, pas d'organisateur drag-and-drop de scènes, pas d'export. On lit l'ordre du dossier existant.

4. **Multi-machine natif.** Le vault est déjà synchronisé (Obsidian Sync, iCloud, git, syncthing, peu importe), le plugin n'a rien à synchroniser en plus. Mobile (tablette, téléphone) supporté dès la v0.1, sans API Node/Electron.

5. **Cœur testable, coquille fine.** Toute la logique métier (parsing frontmatter, modèle de grille, détection de trous) vit dans `src/core/`, ne dépend pas de l'API Obsidian, et est développée en TDD. La couche Obsidian (vues, glue main.ts) reste mince.

## Usages cibles (user stories pivot)

Pour le MVP v0.1 :

- **US-MVP-1** : *En tant qu'auteur hybride ayant déjà écrit N scènes avec Word-Smith, je veux les voir alignées contre mes fils narratifs dans une grille, afin de repérer les trous et les arcs qui s'essoufflent.*

Pour les versions suivantes :

- **US-2 (brainstorm)** : *En tant que pantser en phase de découverte, je veux un grid standalone sans lien aux scènes, où je balance des beats libres avant de savoir où ils atterrissent.*
- **US-3 (liaison tardive)** : *En tant que pantser qui a fini une première passe, je veux relier un grid standalone aux scènes existantes pour la place définitive des beats.*
- **US-4 (analyse)** : *En tant qu'auteur en révision, je veux une signalétique visuelle (fils vides, scènes sans fil, séquences consécutives sans avancée d'un fil) pour cibler les zones à retravailler.*

## Hors périmètre explicite (pour le MVP)

Pour rester focalisé et ne pas réinventer la roue :

- Modes d'écriture, focus mode, typewriter, Hemingway mode.
- Organisateur de scènes / drag-and-drop / réordonnancement global.
- Export (PDF, DOCX, EPUB).
- Profils de personnages, codex d'entités (lieux, objets).
- Timeline, corkboard, kanban de statut.
- Co-écriture, collaboration temps réel, synchronisation propriétaire.
- Templates de structure (Save the Cat, Hero's Journey...). L'auteur structure (ou pas) son histoire.

## Inspiration d'ensemble

- **Dabble** (UX Plot Grid, souplesse standalone / lié, philosophie « la grille est là quand on veut, absente quand on n'en veut pas »).
- **Word-Smith** (philosophie « pas de wizard, données en markdown, open source, desktop + mobile »).
- **StoryLine** (preuve qu'un Plot Grid est techniquement réalisable dans Obsidian ; code source disponible à étudier).

## Culture projet

Plugin maintenu en open source, gratuit, données appartenant à l'utilisateur·ice, pensé pour le travail multi-machine (y compris tablette mobile), et développement formateur : apprentissage de TypeScript, TDD, CI/CD, gestion de projet. Le processus compte autant que le livrable.
