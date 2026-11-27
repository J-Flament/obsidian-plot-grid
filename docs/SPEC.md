# Plot Grid — Spécification fonctionnelle v0.1.0

**Statut** : Draft — jalon 1 du projet (cf. [`ROADMAP.md`](./ROADMAP.md))
**Version spec** : 0.1.0
**Date** : 2026-11-26

Cette spec décrit le périmètre du MVP. Tout ce qui n'est pas listé ici est explicitement hors scope (section 8). La spec est volontairement resserrée : elle doit tenir en quelques pages, rester lisible par une personne extérieure, et servir de contrat avec soit-même pendant le développement.

La spec est aussi l'occasion de formaliser les choix posés dans [`VISION.md`](./VISION.md) et [`TECHNICAL.md`](./TECHNICAL.md). En cas de divergence entre cette spec et les autres docs, la spec l'emporte sur le fonctionnel ; [`TECHICAL.md`](./TECHNICAL.md) l'emporte sur l'implémentation.

---

## 1. Personas

### P1 — L'auteur·ice hybride (cible principale)

Écrit des romans dans Obsidian avec Word-Smith. A déjà un ensemble de scènes (entre 10 et 200, ordre de grandeur). Connaît l'intrigue générale mais n'a pas tout planifié. Veut, à l'occasion ou en fin de brouillon, **visualiser la trame narrative** pour repérer les trous et les arcs qui s'essoufflent — sans se voir imposer un framework de structure (Save the Cat, trois actes...).

- À l'aise avec le markdown et le frontmatter (Word-Smith l'utilise). Accepte les étapes d'édition manuelle de métadonnées.
- Travaille sur desktop principalement, et une tablette en mobilité.

### P2 — Le·la plotter pur (usage secondaire, hors MVP)

Voudrait planifier toute la structure avant d'écrire. Pour la v0.1, ce persona est mal servi (pas de création de scène depuis la grille, pas de brainstorm standalone). C'est une cible explicite de la v0.2+.

### P3 — Le·la pantser pur (usage secondaire, partiel en MVP)

Découvre l'histoire en écrivant. Pour la v0.1, il peut quand même profiter de la grille une fois ses scènes existantes — mais le flux « brainstormer avant d'écrire » arrive en v0.2.

---

## 2. Objectif du MVP (statement)

> Permettre à un auteur disposant déjà de scènes en markdown de les visualiser, dans une grille, contre ses fils narratifs, et d'éditer le contenu de chaque cellule depuis la grille.

L'edition en ligne de la grille doit persister dans le frontmatter de la scène concernée. La grille se lit et s'actualise automatiquement quand les scènes changent.

**Ce que fait la v0.1** : lecture, visualisation, édition.

**Ce qu'elle ne fait pas** : création de scènes, réordonnancement, brainstorm libre, analyse poussée, export, collaboration.

---

## 3. Glossaire

| Terme | Définition |
|---|---|
| **Scène** | Une note markdown du dossier manuscrit, désigné dans les réglages. Le corps de la note est le texte de la scène ; son frontmatter porte les métadonnées utilisées par la grille. |
| **Fil narratif** (plotline) | Un fil de l'histoire (intrigue principale, romance, arc d'un personnage, mystery...). Défini dans la note de configuration par son `id`, `name` et `color`. |
| **Plotlines note** | La note de configuration qui liste les fils narratifs. Chemin configurable, par défaut `Plotlines.md` à la racine du vault. |
| **Beat** | Le contenu textuel d'une cellule : ce qui se passe sur ce fil dans cette scène. Texte court (une phrase à un paragraphe). Stocké sous `plotlines.{filId}` dans le frontmatter de la scène. |
| **Grille** (Plot Grid) | Vue tabulaire : 1 ligne par scène (triée par ordre alphad`ethetique du nom de fichier), 1 colonne par fil. |
| **Cellule vide** | Cellule dont la clé n'est pas présente dans le frontmatter de la scène (pas de beat sur ce fil pour cette scène). |
| **Trou** (gap) | Anomalie détectée par la grille (voir section 6) : fil sans aucun beat, scène sans fil d'aucune sorte, séquence consécutive sans avancée d'un fil. |

---

## 4. User stories

Chaque user story a un identifiant unique (`US-XX`) et référence ses critères d'acceptation (`AC-XX.Y`).

### US-01 — Ouvrir la grille Plot Grid

**En tant que** P1,
**je veux** ouvrir la grille Plot Grid depuis le ruban ou la palette de commandes,
**afin de** voir mes scènes alignées contre mes fils narratifs sans chercher où elle se trouve.

**Critères d'acceptation** :

- `AC-01.1` : une icône est affichée dans le ruban latéral gauche (desktop) ; au survol (desktop), tooltip « Plot Grid ».
- `AC-01.2` : une commande « Ouvrir Plot Grid » est disponible dans la palette de commandes.
- `AC-01.3` : activer l'icône ou la commande ouvre la vue Plot Grid dans le panneau actif (leaf existant remplacé, ou nouveau leaf si nécessaire) — conformément aux conventions Obsidian.
- `AC-01.4` : la vue est ouvrable aussi sur tablette (pas de crash, pas de desktop-only).

### US-02 — Voir la grille remplie à partir de mon manuscrit existant

**En tant que** P1,
**je veux** que la grille se remplisse automatiquement à partir de mes notes de scènes et de ma note de config des fils,
**afin de** voir la situation actuelle sans rien avoir à saisir.

**Prérequis** :

- Le chemin du dossier manuscrit est configuré (réglage plugin).
- Le chemin de la `Plotlines note` est configuré (réglage plugin).
- La `Plotlines note` existe, a un frontmatter avec une clé `plotlines` (liste d'objets `id`/`name`/`color`).
- Le dossier manuscrit contient au moins une note markdown.

**Critères d'acceptation** :

- `AC-02.1` : la grille affiche une colonne « Scène » à gauche, puis une colonne par fil défini dans la `Plotlines note`, dans l'ordre de la liste.
- `AC-02.2` : les lignes sont triées par ordre alphabétique du nom de fichier des scènes.
- `AC-02.3` : l'en-tête de chaque colonne fil affiche le `name` du fil et une bande de couleur = `color`.
- `AC-02.4` : chaque cellule (scène × fil) affiche le texte du beat lu dans `frontmatter.plotlines[filaId]` de la scène.
- `AC-02.5` : si la clé `plotlines` est absente du frontmatter d'une scène, toutes les cellules de la ligne sont vides (pas d'erreur).
- `AC-02.6` : si la clé `plotlines` d'une scène contient des clés de fil qui ne sont pas dans la `Plotlines note`, ces colonnes supplémentaires sont ignorées silencieusement (mais logguées en console).
- `AC-02.7` : cliquer sur le nom d'une scène ouvre la note correspondante dans l'éditeur.
- `AC-02.8` : la grille se met à jour automatiquement quand une scène est modifiée hors de la grille (édition dans l'éditeur Obsidian), sans avoir à recharger.

### US-03 — Éditer un beat depuis la grille

**En tant que** P1,
**je veux** cliquer sur une cellule et éditer le texte du beat,
**afin de** enrichir la structure narrative sans quitter la grille.

**Critères d'acceptation** :

- `AC-03.1` : un clic sur une cellule passe la cellule en mode édition (champ de texte).
- `AC-03.2` : la validation (Enter, ou clic ailleurs, ou bouton ✔) enregistre le texte saisi dans `frontmatter.plotlines[filaId]` de la scène.
- `AC-03.3` : l'annulation (Esc) referme la cellule sans écrire dans le fichier.
- `AC-03.4` : si la cellule était vide avant l'édition, créer la clé `plotlines` (objet) si elle n'existait pas, puis créer la sous-clé du fil.
- `AC-03.5` : si l'utilisateur vide la cellule et valide, le comportement est **laissé non spécifié pour la v0.1** (voir section 9, décision en suspens). Au minimum, on n'écrit pas une chaîne vide : on supprime la clé ou on ne l'écrit pas — choix implémentation à confirmer en dev.
- `AC-03.6` : après écriture, la cellule affiche le texte saisi, sans déclencher de ré-affichage global de la grille qui clignoterait.
- `AC-03.7` : si la note a été modifiée entre l'ouverture de la grille et la validation (édition concurrente dans un autre panneau), la grille réécrit via `vault.process` qui gère le retraitement sur le contenu le plus récent ; l'opération n'écrase pas les autres métadonnées de la scène (title, tags...).
- `AC-03.8` : si une erreur survient à l'écriture (frontmatter invalide, échec d'écriture), une `Notice` s'affiche ; aucune modification n'est faite sur la note.

### US-04 — Configurer le plugin (dossier manuscrit + note de config)

**En tant que** P1,
**je veux** désigner mon dossier manuscrit et ma note de config des fils,
**afin de** brancher Plot Grid sur mon organisation existante, sans avoir à déplacer mes fichiers.

**Critères d'acceptation** :

- `AC-04.1` : un onglet « Plot Grid » est présent dans les réglages d'Obsidian (Community plugins settings).
- `AC-04.2` : un champ de réglage « Dossier manuscrit » accepte un chemin relatif à la racine du vault (ex: `Roman/Chapitres`).
- `AC-04.3` : un champ de réglage « Note de configuration des fils » accepte un chemin relatif (ex: `Roman/Plotlines.md`).
- `AC-04.4` : un bouton « Chemin suggestion picker » propose les chemins existants du vault (utilise `FuzzySuggestModal` ou `AbstractInputSuggest`). Non bloquant pour le MVP, mais recommandé.
- `AC-04.5` : tant que les deux chemins ne sont pas valides, la vue Plot Grid affiche un message d'aide (« Configurez le dossier manuscrit et la note de config dans les réglages Plot Grid ») au lieu d'une grille vide.
- `AC-04.6` : les chemins invalides (inexistants, ou non-lisibles) sont signalés dans la grille par un message explicite distinct selon le cas (manuscrit introuvable / note de config introuvable / note de config sans frontmatter `plotlines`).

### US-05 — Signaler visuellement les trous

**En tant que** P1,
**je veux** que la grille mette en évidence les scènes sans aucun fil et les fils sans aucun beat,
**afin de** repérer rapidement les zones à retravailler.

**Critères d'acceptation** :

- `AC-05.1` : une ligne entière vide (toutes cellules vides) a un fond légèrement teinté (gris clair) et un petit indicateur à droite (« aucune intrigue associée »).
- `AC-05.2` : une colonne de fil entièrement vide a son en-tête affiché en atténué (opacité réduite) et un badge « 0 beat » sous le nom.
- La détection plus fine (séquences consécutives, gaps avancés) est **hors scope v0.1** et arrive en v0.3. Seuls ces deux signalements simples sont inclus.

### US-06 — Utiliser la grille sur tablette

**En tant que** P1 sur tablette,
**je veux** ouvrir et éditer la grille avec le tactile,
**afin de** structurer mon récit en mobilité.

**Critères d'acceptation** :

- `AC-06.1` : la grille s'ouvre sur tablette sans crash, sans desktop-only.
- `AC-06.2` : les cellules sont assez larges pour un toucher fiable (≥ 44px de hauteur, padding suffisant).
- `AC-06.3` : un tap simple sur une cellule ouvre l'édition ; le clavier logiciel apparaît.
- `AC-06.4` : la validation tactile fonctionne (tap en dehors de la cellule valide le contenu ; un bouton « ✔ » est visible pendant l'édition).
- `AC-06.5` : aucune API desktop (`fs`, `path`, `child_process`, `electron`) n'est appelée à l'exécution — `isDesktopOnly: false` dans le manifest.
- `AC-06.6` : la grille reste utilisable sur un manuscrit de ≥ 20 scènes et ≥ 4 fils, sans latence visible (ouvrir, défiler, éditer).

### US-07 — Persistance et robustesse des données

**En tant que** P1,
**je veux** que mes notes restent intactes et lisibles même si le plugin se comporte mal ou est désinstallé,
**afin de** ne jamais perdre mon travail.

**Critères d'acceptation** :

- `AC-07.1` : toutes les données sémantiques vivent dans le frontmatter markdown de mes notes (cf. [`ADR 0001`](./adr/0001-donnees-en-markdown.md)).
- `AC-07.2` : la désinstallation du plugin laisse toutes mes notes intactes et lisibles ; le frontmatter est du YAML valide (round-trip stable).
- `AC-07.3` : une scène avec un frontmatter YAML invalide n'empêche pas la grille de s'afficher : la ligne est affichée avec un avertissement (« frontmatter illisible »), les autres scènes sont chargées normalement.
- `AC-07.4` : la `Plotlines note` avec un frontmatter invalide affiche un message d'aide clair dans la grille, pas une stack trace.

---

## 5. Parcours utilisateur (happy path)

1. P1 installe Plot Grid via BRAT, l'active dans Community plugins.
2. P1 ouvre les réglages Plot Grid, indique `Roman/Chapitres` comme dossier manuscrit et `Roman/Plotlines.md` comme note de config.
3. P1 crée la note `Roman/Plotlines.md` avec deux fils (romance, enquete) dans le frontmatter.
4. P1 clique l'icône Plot Grid dans le ruban.
5. La grille s'affiche, listant toutes les scènes du dossier `Roman/Chapitres`, colonnes romance / enquete.
6. P1 voit que la scène « La confrontation au marché » a un beat romance mais pas sur enquete ; il clique la cellule et écrit « Théo repère l'indice volé ».
7. Le frontmatter de la note est mis à jour ; le texte apparaît dans la cellule.
8. P1 ferme Obsidian, le rouvre, la grille est identique.

**Parcours alternatif** (erreur) : si P1 n'a pas créé la note `Plotlines.md`, la grille affiche un message d'aide (« Note de config introuvable, créez-la et configurez vos fils. ») avec un lien vers les réglages.

---

## 6. Signaux visuels (récapitulatif)

| Élément | État normal | État signalé |
|---|---|---|
| En-tête de colonne fil | `name`, bande colorée | Fil sans aucun beat : opacité réduite + badge « 0 beat » |
| Ligne de scène | fond blanc/clair | Toutes cellules vides : fond gris clair + indicateur « aucune intrigue associée » |
| Cellule | texte du beat | Cellule vide : placeholder discret « + beat » |
| Panneau | grille | Erreur config : message d'aide explicite distinct selon le cas d'erreur |

Pas de couleurs rouges, pas d'icônes alarmistes : la tonalité reste discrète et向西 (l'auteur doit sentir où il y a du travail sans se sentir grillé).

---

## 7. Périmètre technique (synthèse)

Voir [`TECHNICAL.md`](./TECHNICAL.md) pour le détail. Synthèse :

- **Manifest** : `id: "plot-grid"`, `isDesktopOnly: false`, `minAppVersion: "1.5.0"` (à confirmer selon version courante d'Obsidian au moment du build).
- **Stockage** : frontmatter YAML (voir ADR 0001) + réglages UI dans `data.json`.
- **API Obsidian** : `Plugin`, `ItemView`, `registerView`, `addRibbonIcon`, `addCommand`, `addSettingTab`, `PluginSettingTab`, `Setting`, `Vault.read`, `Vault.process`, `MetadataCache.getFileCache`, `MetadataCache.on('changed')`, `workspace.getLeaf`/`openView`.
- **UI** : DOM vanilla (`<table>`) pour le MVP. Pas de framework UI en v0.1.
- **Cœur** : `src/core/` testé par Vitest (frontmatter, plotlines, grid, gaps).

---

## 8. Hors périmètre v0.1 (explicite)

Tout ce qui suit est **délibérément absent** de la v0.1. Chaque item est candidat pour une version ultérieure et n'engage à rien :

- Création de scène depuis la grille.
- Suppression de scène, réordonnancement (drag-and-drop), intégration à l'Organizer de Word-Smith.
- Création / suppression / renommage de fil depuis la grille (se fait en éditant la note de config à la main).
- Brainstorm standalone (grid sans scènes, beats libres flottants) — v0.2.
- Vue timeline, vue corkboard, vue kanban de statut.
- Profils de personnages, codex, lieux, entités narratrives.
- Templates de structure (Save the Cat, Hero's Journey, etc.).
- Analyse fine des trous (séquences consécutives, gaps avancés) — v0.3.
- Vue mobile dédiée (compact mode, modale d'édition) — la v0.1 se contente de marcher sur le tactile sans layout dédié.
- Export (PDF, DOCX, EPUB, Markdown) — Word-Smith le fait.
- Synchronisation propriétaire, co-écriture, collaboration temps réel.
- Mode focus / focus writing, modes d'écriture — Word-Smith le fait.
- Localisation (i18n) — UI en français pour la v0.1; l'anglais sera traité en v0.2+.

---

## 9. Questions ouvertes (à trancher en dev, pas maintenant)

Tenues au chaud pour ne pas bloquer la spec. On peut décider au moment du développement, en gardant une trace dans un ADR si la décision est structurante.

| ID | Question | Note |
|---|---|---|
| Q-01 | Effet d'un beat vidé puis validé : supprimer la clé du frontmatter, ou la laisser en chaîne vide ? | Tendre vers « supprimer la clé » (plus proche de l'esprit markdown). À décider en voyant le cas de tests réels. |
| Q-02 | Format YAML des beats longs : chaîne simple quotée, ou block scalar (`\|`/`>`) au-delà d'une certaine longueur ? | La lib YAML utilisée (probablement `js-yaml`) décidera. Pas de persomlisation fine pour la v0.1. |
| Q-03 | Comportement quand un fil est supprimé de la `Plotlines note` mais reste référencé dans des scènes ? | Scope v0.1 : ignoré silencieusement (colonne absente, données conservées). À documerter dans l'aide du plugin. |
| Q-04 | Règle exacte de tri des scènes : nom de fichier alphabétique pur, ou ordre naturel (`01-, 02-, 10-`)? | ✅ Tranché : tri naturel via `localeCompare({ numeric: true })`. Pas de réglage pour l'instant (tri naturel par défaut, cohérent avec l'usage Word-Smith). |
| Q-05 | Doit-on gérer un « dossier récursif » (sous-dossiers inclus) ou seulement les notes à la racine du dossier manuscrit ? | Inclure les sous-dossiers récursivement est plus souple et conformé à l'usage canonique Obsidian. À confirmer. |
| Q-06 | Sur mobile, doit-on désactiver la lecture des grand manusera par défaut (pagination)? | Pas pour la v0.1 ; on teste d'abord. |

---

## 10. Annexes

### 10.1. Exemple de `Plotlines note`

Voir [`TECHICAL.md` § modèle de données](./TECHNICAL.md#note-de-configuration-des-fils-narratifs-chemin-configurable).

### 10.2. Exemple de note de scène

Voir [`TECHNICAL.md` § modèle de données](./TECHNICAL.md#note-de-scène).

### 10.3. Validation d'acceptation (checklist de jalon 3)

Checklist pour valider la v0.1 en conditions réelles, à cocher main :

- [ ] Plugin activé dans un vault de test (pas le vault principal).
- [ ] Réglages : chemin manuscrit et note de config saisis.
- [ ] Note de config créée avec au moins 2 fils.
- [ ] Dossier manuscrit contenant ≥ 10 scènes, dont au moins 3 avec un frontmatter `plotlines`.
- [ ] Grille ouvre et affiche les 10 scènes.
- [ ] Clic sur une scène ouvre la note.
- [ ] Edition d'une cellule vide persiste (vérifier dans le fichier source).
- [ ] Edition d'une cellule existante remplace le contenu (vérifier).
- [ ] Modification d'une note hors de la grille se répercute dans la grille sans rechargement.
- [ ] Suppression d'un fil de la note de config fait disparaître la colonne.
- [ ] Ajout d'un fil dans la note de config le fait apparaître (même sur des scènes existantes, colonne vide).
- [ ] Sur tablette : ouverture, édition tactile, persistance bonus vérifiées.
- [ ] Désactivation puis réactivation du plugin réaffiche la grille identique.
- [ ] Désinstallation du plugin laisse les notes intactes (vérifier que le frontmatter reste du YAML valide).

---

## 11. Historique de la spec

| Version | Date | Changement |
|---|---|---|
| 0.1.0 (draft) | 2026-11-26 | Version initiale, périmètre MVP. |
