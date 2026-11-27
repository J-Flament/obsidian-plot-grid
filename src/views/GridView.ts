import { ItemView, Notice, TFile, WorkspaceLeaf } from "obsidian";
import type PlotGridPlugin from "../main";
import { VIEW_TYPE_PLOT_GRID } from "../constants";
import { parseFrontmatter } from "../core/frontmatter";
import { parsePlotlines } from "../core/plotlines";
import { parseScenes, setSceneBeat, type SceneFile } from "../core/scenes";
import { buildGrid } from "../core/grid";
import { analyzeGaps, type Gaps } from "../core/gaps";
import { detectPlotlines } from "../core/plotlineDetector";
import { serializeFrontmatter } from "../core/frontmatter";
import { movePlotline, type MoveDirection } from "../core/plotlineEditor";
import {
  parseBrainstorm,
  addBeat,
  updateBeat,
  removeBeat,
  type BrainstormBeat,
  type ParsedBrainstorm,
} from "../core/brainstorm";
import type { GridModel } from "../core/types";

/**
 * Vue Plot Grid — panneau principal du plugin.
 *
 * Deux modes :
 * - mode manuscript (par défaut) : grille scène × fil, lue depuis le dossier
 *   manuscrit (settings.manuscriptFolder) et la note Plotlines.
 * - mode brainstorm (jalon 6) : beats libres empilés par colonne, lus depuis
 *   une note markdown unique avec `type: plot-grid-brainstorm`.
 *
 * Voir :
 * - docs/SPEC.md (US-02 pour l'affichage, US-05 pour la signalétique)
 * - docs/SPEC-jalon6.md (brainstorm standalone)
 * - docs/ROADMAP.md (jalon 3 et jalon 6)
 */
export class GridView extends ItemView {
  private grid: GridModel | null = null;
  private gaps: Gaps | null = null;
  /**
   * Chemin de la note brainstorm en cours d'affichage. `null` = mode
   * manuscript (comportement par défaut). Défini via l'état de la vue
   * (eState.brainstormPath) à l'ouverture par `openBrainstormView`.
   */
  private brainstormPath: string | null = null;

  constructor(leaf: WorkspaceLeaf, private readonly plugin: PlotGridPlugin) {
    super(leaf);
  }

  override getViewType(): string {
    return VIEW_TYPE_PLOT_GRID;
  }

  override getDisplayText(): string {
    return "Plot Grid";
  }

  override getIcon(): string {
    return "layout-grid";
  }

  override async onOpen(): Promise<void> {
    // L'état (brainstormPath) est défini via setState par openBrainstormView
    // avant que onOpen ne s'exécute. On lit l'état initial ici.
    const state = this.getState();
    if (typeof state.brainstormPath === "string") {
      this.brainstormPath = state.brainstormPath;
    }
    await this.refreshGrid();
    this.registerLiveEvents();
  }

  override async onClose(): Promise<void> {
    // Les écoutes enregistrées via this.registerEvent sont automatiquement
    // détachées par Obsidian à la fermeture de la vue. Rien à faire ici.
  }

  override getState(): Record<string, unknown> {
    return { ...super.getState(), brainstormPath: this.brainstormPath };
  }

  override async setState(state: unknown, result: import("obsidian").ViewStateResult): Promise<void> {
    if (state && typeof state === "object" && "brainstormPath" in state) {
      const path = (state as Record<string, unknown>).brainstormPath;
      this.brainstormPath = typeof path === "string" ? path : null;
    }
    await super.setState(state, result);
    result.history = true;
    await this.refreshGrid();
  }

  /**
   * Enregistre les écoutes pour rafraîchir la grille automatiquement quand
   * le contenu du vault change (SPEC AC-02.8).
   *
   * Événements écoutés :
   * - metadataCache.on('changed') : frontmatter modifié d'une note existante.
   * - vault.on('create') : nouvelle note dans le vault.
   * - vault.on('rename') : note déplacée/renommée (impacte le tri).
   * - vault.on('delete') : note supprimée (impacte les lignes).
   *
   * On filtre pour ne rafraîchir que si la note concerne le dossier manuscrit
   * ou la note de config des plotlines, sinon on rafraîchit trop souvent.
   */
  private registerLiveEvents(): void {
    const { app, plugin } = this;
    const { vault, metadataCache } = app;
    const settings = plugin.settings;

    const isRelevant = (filePath: string): boolean => {
      // En mode brainstorm : on rafraîchit seulement si le brainstorm change.
      if (this.brainstormPath) {
        return filePath === this.brainstormPath;
      }
      // En mode manuscript : plotlines + dossier manuscrit.
      if (filePath === settings.plotlinesNotePath) return true;
      const prefix = settings.manuscriptFolder
        ? (settings.manuscriptFolder.endsWith("/")
            ? settings.manuscriptFolder
            : `${settings.manuscriptFolder}/`)
        : "";
      return prefix === "" ? true : filePath.startsWith(prefix);
    };

    // Debounce léger : si plusieurs notes changent en peu de temps (ex: un
    // sync du vault), on évite de rafraîchir 10 fois. 200 ms est imperceptible
    // pour l'utilisateur mais regroupe les rafales.
    let pending: number | null = null;
    const scheduleRefresh = (): void => {
      if (pending !== null) {
        window.clearTimeout(pending);
      }
      pending = window.setTimeout(() => {
        pending = null;
        void this.refreshGrid();
      }, 200);
    };

    this.registerEvent(
      metadataCache.on("changed", (file) => {
        if (isRelevant(file.path)) scheduleRefresh();
      }),
    );
    this.registerEvent(
      vault.on("create", (file) => {
        if (file instanceof TFile && file.path.endsWith(".md") && isRelevant(file.path)) {
          scheduleRefresh();
        }
      }),
    );
    this.registerEvent(
      vault.on("rename", (file, oldPath) => {
        if (isRelevant((file as TFile).path) || isRelevant(oldPath)) {
          scheduleRefresh();
        }
      }),
    );
    this.registerEvent(
      vault.on("delete", (file) => {
        if (isRelevant(file.path)) scheduleRefresh();
      }),
    );
  }

  /**
   * Relit le dossier manuscrit et la note de config, reassemble le GridModel
   * et rafraîchit l'affichage. Appelé à l'ouverture et (plus tard) sur
   * metadataCache.on('changed').
   */
  async refreshGrid(): Promise<void> {
    const { vault } = this.app;

    // Mode brainstorm : si un chemin de brainstorm est défini, on affiche ce
    // brainstorm plutôt que le manuscrit.
    if (this.brainstormPath) {
      await this.refreshBrainstorm();
      return;
    }

    const { manuscriptFolder, plotlinesNotePath } = this.plugin.settings;

    // Lecture de la note de config des plotlines.
    const plotlinesFile = vault.getAbstractFileByPath(plotlinesNotePath);
    if (!(plotlinesFile instanceof TFile)) {
      this.renderError({
        message: `Note de config introuvable : « ${plotlinesNotePath} ». Créez-la et configurez vos fils narratifs.`,
        createConfigNote: true,
      });
      return;
    }
    const plotlinesContent = await vault.read(plotlinesFile);
    const parsedPlotlines = parsePlotlines(parseFrontmatter(plotlinesContent));
    if (parsedPlotlines.errors.length > 0 || parsedPlotlines.plotlines.length === 0) {
      this.renderError({
        message: `Note de config invalide : ${parsedPlotlines.errors.join(" ") || "aucun fil défini."}`,
        openConfigNote: true,
      });
      return;
    }

    // Lecture des scènes du dossier manuscrit (récursif).
    const sceneFiles = this.listSceneFiles(manuscriptFolder);
    if (sceneFiles.length === 0) {
      this.renderError({
        message: `Aucune scène trouvée dans « ${manuscriptFolder || "(racine du vault)"} ». Configurez le dossier manuscrit dans les réglages Plot Grid.`,
      });
      return;
    }

    // Lecture du contenu des scènes.
    const sceneContents: SceneFile[] = [];
    for (const file of sceneFiles) {
      const content = await vault.read(file);
      sceneContents.push({ path: file.path, content });
    }

    // Assemblage et affichage.
    const scenes = parseScenes(sceneContents);
    this.grid = buildGrid(scenes, parsedPlotlines.plotlines);
    this.gaps = analyzeGaps(this.grid);
    this.renderGrid();
  }

  /**
   * Liste les fichiers markdown du dossier manuscrit, récursivement.
   * Si manuscriptFolder est vide, on prend la racine du vault.
   */
  private listSceneFiles(folder: string): TFile[] {
    const { vault } = this.app;
    const allMarkdown = vault.getMarkdownFiles();
    if (!folder) {
      return allMarkdown.filter((f) => !f.path.startsWith(this.plugin.settings.plotlinesNotePath));
    }
    const prefix = folder.endsWith("/") ? folder : `${folder}/`;
    return allMarkdown.filter((f) => f.path.startsWith(prefix) && f.path.endsWith(".md"));
  }

  /**
   * Affiche la grille (read-only pour la sous-étape 3).
   */
  private renderGrid(): void {
    if (!this.grid) return;
    const container = this.containerEl.children[1] as HTMLElement;
    container.empty();

    // UX-07 : wrapper scrollable pour permettre sticky header + sticky colonne
    // Scène + scroll horizontal sur mobile / petit écran.
    const scroll = container.createDiv({ cls: "plot-grid-scroll" });
    const table = scroll.createEl("table");
    table.addClass("plot-grid-table");

    // En-tête
    const thead = table.createEl("thead");
    const headerRow = thead.createEl("tr");
    headerRow.createEl("th", { text: "Scène" });
    for (const [idx, plotline] of this.grid.plotlines.entries()) {
      const th = headerRow.createEl("th");
      // Bande de couleur sous le nom (couleur métier du fil, pas thème Obsidian)
      th.style.borderBottom = `4px solid ${plotline.color}`;
      // Conteneur flex : nom à gauche, boutons ↑/↓ à droite (UX-06).
      const headerContent = th.createDiv({ cls: "plot-grid-plotline-header" });
      headerContent.createSpan({ text: plotline.name });
      // Signalétique : fil vide (AC-05.2)
      if (this.gaps?.emptyPlotlines.includes(plotline.id)) {
        headerContent.createSpan({ text: " (0 beat)", cls: "plot-grid-badge" });
        th.addClass("plot-grid-empty-plotline");
      }
      const buttons = headerContent.createDiv({ cls: "plot-grid-plotline-buttons" });
      buttons.createEl(
        "button",
        { text: "←", cls: "plot-grid-arrow", attr: { title: "Reculer ce fil (vers la gauche)" } },
        (btn) => {
          btn.disabled = idx === 0;
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            void this.movePlotlineInNote(plotline.id, "up");
          });
        },
      );
      buttons.createEl(
        "button",
        { text: "→", cls: "plot-grid-arrow", attr: { title: "Avancer ce fil (vers la droite)" } },
        (btn) => {
          btn.disabled = idx === this.grid!.plotlines.length - 1;
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            void this.movePlotlineInNote(plotline.id, "down");
          });
        },
      );
    }

    // Corps
    const tbody = table.createEl("tbody");
    for (const row of this.grid.rows) {
      const tr = tbody.createEl("tr");
      // Signalétique : scène sans aucun fil (AC-05.1)
      if (this.gaps?.emptyScenes.includes(row.scene.path)) {
        tr.addClass("plot-grid-empty-scene");
      }
      const th = tr.createEl("th", { text: row.scene.title ?? row.scene.path });
      th.addClass("plot-grid-scene-name");
      // Cliquer sur le nom ouvre la note (AC-02.7)
      th.onClickEvent(() => {
        void this.app.workspace.openLinkText(row.scene.path, "", false);
      });
      for (const plotline of this.grid.plotlines) {
        const cell = row.cells[plotline.id];
        const td = tr.createEl("td");
        if (cell.text) {
          td.setText(cell.text);
        } else {
          td.addClass("plot-grid-empty-cell");
        }
        // Édition inline (AC-03.1 à AC-03.7)
        this.attachCellEditor(td, row.scene.path, plotline.id);
      }
    }
  }

  /**
   * Branche l'édition inline sur une cellule.
   *
   * Premier clic → remplace le contenu par un textarea. Validation (Enter,
   * clic ailleurs) → écrit via vault.process + setSceneBeat. Annulation (Esc).
   *
   * vault.process est crucial : il relit le fichier au moment d'appliquer la
   * transformation, évitant d'écraser une édition concurrente (SPEC AC-03.7).
   */
  /**
   * Réordonne un fil narratif dans la note Plotlines (UX-06) puis rafraîchit.
   * Appelé par les boutons ↑/↓ dans les en-têtes de colonne.
   */
  private async movePlotlineInNote(id: string, direction: MoveDirection): Promise<void> {
    const { vault } = this.app;
    const { plotlinesNotePath } = this.plugin.settings;
    const file = vault.getAbstractFileByPath(plotlinesNotePath);
    if (!(file instanceof TFile)) {
      new Notice(`Plot Grid : note « ${plotlinesNotePath} » introuvable.`);
      return;
    }
    try {
      await vault.process(file, (data: string) => movePlotline(data, id, direction));
      // Le live update rafraîchira la grille automatiquement via metadataCache.
    } catch (err) {
      new Notice(`Plot Grid : ${String(err instanceof Error ? err.message : err)}`);
    }
  }

  /**
   * Rafraîchit la grille en mode brainstorm (jalon 6).
   * Lit la note brainstorm et l'affiche en colonnes de beats.
   */
  private async refreshBrainstorm(): Promise<void> {
    if (!this.brainstormPath) return;
    const file = this.app.vault.getAbstractFileByPath(this.brainstormPath);
    if (!(file instanceof TFile)) {
      this.renderError({
        message: `Brainstorm introuvable : « ${this.brainstormPath} ».`,
      });
      return;
    }
    const content = await this.app.vault.read(file);
    const parsed = parseBrainstorm(content);
    if (!parsed.valid) {
      this.renderError({
        message: `Note brainstorm invalide : ${parsed.errors.join(" ")}`,
      });
      return;
    }
    this.renderBrainstorm(parsed);
  }

  /**
   * Affiche le brainstorm : colonnes de beats, pas de colonne Scène.
   */
  private renderBrainstorm(parsed: ParsedBrainstorm): void {
    const container = this.containerEl.children[1] as HTMLElement;
    container.empty();

    // Titre du brainstorm
    if (parsed.title) {
      container.createEl("h3", { text: parsed.title, cls: "plot-grid-brainstorm-title" });
    }

    if (parsed.plotlines.length === 0) {
      container.createEl("p", {
        text: "Aucun fil narratif. Utilisez « Plot Grid: Ajouter un fil au brainstorm » pour en créer un.",
        cls: "plot-grid-error",
      });
      return;
    }

    // Conteneur des colonnes (flex horizontal, scroll si débordement).
    const columns = container.createDiv({ cls: "plot-grid-brainstorm-columns" });

    // Une colonne par fil, + une colonne « Orphelins » si nécessaire.
    for (const [idx, plotline] of parsed.plotlines.entries()) {
      this.renderBrainstormColumn(columns, parsed, plotline, idx);
    }

    // Colonne « Sans fil » pour les beats orphelins (Q-BS-02).
    if (parsed.orphanBeats.length > 0) {
      this.renderOrphanColumn(columns, parsed);
    }
  }

  /** Affiche une colonne de beats pour un fil donné. */
  private renderBrainstormColumn(
    parent: HTMLElement,
    parsed: ParsedBrainstorm,
    plotline: { id: string; name: string; color: string },
    idx: number,
  ): void {
    const column = parent.createDiv({ cls: "plot-grid-brainstorm-column" });
    column.style.borderTop = `4px solid ${plotline.color}`;

    // En-tête : nom + boutons ←/→ (réutilise UX-06).
    const header = column.createDiv({ cls: "plot-grid-plotline-header" });
    header.createSpan({ text: plotline.name });
    const buttons = header.createDiv({ cls: "plot-grid-plotline-buttons" });
    buttons.createEl(
      "button",
      { text: "←", cls: "plot-grid-arrow", attr: { title: "Reculer ce fil" } },
      (btn) => {
        btn.disabled = idx === 0;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          void this.movePlotlineInBrainstorm(plotline.id, "up");
        });
      },
    );
    buttons.createEl(
      "button",
      { text: "→", cls: "plot-grid-arrow", attr: { title: "Avancer ce fil" } },
      (btn) => {
        btn.disabled = idx === parsed.plotlines.length - 1;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          void this.movePlotlineInBrainstorm(plotline.id, "down");
        });
      },
    );

    // Beats de ce fil (dans l'ordre du frontmatter).
    const beats = parsed.beats.filter((b) => b.plotline === plotline.id);
    const beatsList = column.createDiv({ cls: "plot-grid-brainstorm-beats" });
    for (const beat of beats) {
      this.renderBeatCard(beatsList, beat);
    }

    // Bouton « + » en bas de colonne (BS-05).
    column.createEl("button", { text: "+ Ajouter un beat", cls: "plot-grid-add-beat" }, (btn) => {
      btn.addEventListener("click", () => {
        void this.addBeatToBrainstorm(plotline.id);
      });
    });
  }

  /** Affiche la colonne « Sans fil » pour les beats orphelins. */
  private renderOrphanColumn(parent: HTMLElement, parsed: ParsedBrainstorm): void {
    const column = parent.createDiv({ cls: "plot-grid-brainstorm-column plot-grid-orphans" });
    const header = column.createDiv({ cls: "plot-grid-plotline-header" });
    header.createSpan({ text: "Sans fil", cls: "plot-grid-badge" });
    const beatsList = column.createDiv({ cls: "plot-grid-brainstorm-beats" });
    for (const beat of parsed.orphanBeats) {
      this.renderBeatCard(beatsList, beat);
    }
  }

  /** Affiche une carte de beat (texte éditable + bouton ✕). */
  private renderBeatCard(parent: HTMLElement, beat: BrainstormBeat): void {
    const card = parent.createDiv({ cls: "plot-grid-beat-card" });
    const text = card.createDiv({ cls: "plot-grid-beat-text", text: beat.text });
    // Édition inline (BS-04)
    text.addEventListener("click", () => {
      this.editBeatCard(text, beat.id);
    });
    // Bouton ✕ (BS-06)
    card.createEl("button", { text: "✕", cls: "plot-grid-beat-remove" }, (btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        void this.removeBeatFromBrainstorm(beat.id);
      });
    });
  }

  /** Édition inline d'un beat (BS-04). */
  private editBeatCard(textEl: HTMLElement, beatId: string): void {
    const currentText = textEl.getText();
    const parent = textEl.parentElement;
    if (!parent) return;
    parent.empty();
    const textarea = parent.createEl("textarea", { cls: "plot-grid-editor" });
    textarea.value = currentText;
    textarea.focus();
    textarea.select();

    const commit = async () => {
      const newText = textarea.value;
      if (newText !== currentText) {
        await this.updateBeatInBrainstorm(beatId, newText);
      } else {
        await this.refreshBrainstorm();
      }
    };

    textarea.addEventListener("keydown", (ev: KeyboardEvent) => {
      if (ev.key === "Enter" && !ev.shiftKey) {
        ev.preventDefault();
        void commit();
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        void this.refreshBrainstorm();
      }
    });
    textarea.addEventListener("blur", () => {
      void commit();
    });
  }

  /** Ajoute un beat à un fil du brainstorm (BS-05). */
  private async addBeatToBrainstorm(plotlineId: string): Promise<void> {
    if (!this.brainstormPath) return;
    const file = this.app.vault.getAbstractFileByPath(this.brainstormPath);
    if (!(file instanceof TFile)) return;
    try {
      // Ajoute un beat vide, l'utilisateur l'éditera ensuite.
      await this.app.vault.process(file, (data) =>
        addBeat(data, plotlineId, "Nouveau beat"),
      );
    } catch (err) {
      new Notice(`Plot Grid : ${String(err instanceof Error ? err.message : err)}`);
    }
  }

  /** Modifie le texte d'un beat (BS-04). */
  private async updateBeatInBrainstorm(beatId: string, text: string): Promise<void> {
    if (!this.brainstormPath) return;
    const file = this.app.vault.getAbstractFileByPath(this.brainstormPath);
    if (!(file instanceof TFile)) return;
    try {
      await this.app.vault.process(file, (data) => updateBeat(data, beatId, text));
    } catch (err) {
      new Notice(`Plot Grid : ${String(err instanceof Error ? err.message : err)}`);
    }
  }

  /** Supprime un beat (BS-06). */
  private async removeBeatFromBrainstorm(beatId: string): Promise<void> {
    if (!this.brainstormPath) return;
    const file = this.app.vault.getAbstractFileByPath(this.brainstormPath);
    if (!(file instanceof TFile)) return;
    try {
      await this.app.vault.process(file, (data) => removeBeat(data, beatId));
    } catch (err) {
      new Notice(`Plot Grid : ${String(err instanceof Error ? err.message : err)}`);
    }
  }

  /** Réordonne un fil dans le brainstorm (BS-07, réutilise movePlotline). */
  private async movePlotlineInBrainstorm(id: string, direction: MoveDirection): Promise<void> {
    if (!this.brainstormPath) return;
    const file = this.app.vault.getAbstractFileByPath(this.brainstormPath);
    if (!(file instanceof TFile)) return;
    try {
      await this.app.vault.process(file, (data) => movePlotline(data, id, direction));
    } catch (err) {
      new Notice(`Plot Grid : ${String(err instanceof Error ? err.message : err)}`);
    }
  }

  private attachCellEditor(td: HTMLTableCellElement, scenePath: string, plotlineId: string): void {
    let editing = false;

    const startEditing = () => {
      if (editing) return;
      editing = true;
      const currentText = td.hasClass("plot-grid-empty-cell") ? "" : td.getText();
      td.empty();
      td.removeClass("plot-grid-empty-cell");
      const textarea = td.createEl("textarea", { cls: "plot-grid-editor" });
      textarea.value = currentText;
      textarea.focus();
      textarea.select();

      const commit = async () => {
        if (!editing) return;
        editing = false;
        const newText = textarea.value;

        const file = this.app.vault.getAbstractFileByPath(scenePath);
        if (!(file instanceof TFile)) {
          new Notice(`Plot Grid : scène introuvable « ${scenePath} ».`);
          this.renderGrid();
          return;
        }
        try {
          // vault.process : la fonction reçoit le contenu le plus récent du
          // fichier et renvoie le nouveau contenu. Sémantique atomique.
          await this.app.vault.process(file, (data: string) =>
            setSceneBeat(data, plotlineId, newText),
          );
          // Le rafraîchissement automatique se fera via metadataCache.on('changed')
          // en sous-étape 6 ; pour l'instant on rafraîchit manuellement.
          await this.refreshGrid();
        } catch (err) {
          new Notice(`Plot Grid : erreur d'écriture — ${String(err)}`);
          // Reaffiche l'ancien état.
          this.renderGrid();
        }
      };

      const cancel = () => {
        if (!editing) return;
        editing = false;
        this.renderGrid();
      };

      // Enter (sans Shift) valide ; Esc annule.
      textarea.addEventListener("keydown", (ev: KeyboardEvent) => {
        if (ev.key === "Enter" && !ev.shiftKey) {
          ev.preventDefault();
          void commit();
        } else if (ev.key === "Escape") {
          ev.preventDefault();
          cancel();
        }
      });
      // Clic ailleurs = validation. On utilise blur, mais en différé pour
      // éviter la course avec le click initial sur la cellule.
      textarea.addEventListener("blur", () => {
        // Petit délai : si l'utilisateur a cliqué ailleurs dans la grille,
        // une autre cellule peut commencer à s'éditer ; on ne veut pas
        // interrompre l'édition en cours.
        setTimeout(() => {
          if (editing) void commit();
        }, 100);
      });
    };

    td.onClickEvent(startEditing);
  }

  /**
   * Affiche un message d'erreur à la place de la grille, avec des boutons
   * actionnables selon le cas (UX-03).
   */
  private renderError(state: {
    message: string;
    /** Bouton pour créer la note de config (quand elle est absente). */
    createConfigNote?: boolean;
    /** Bouton pour ouvrir la note de config (quand elle est invalide). */
    openConfigNote?: boolean;
  }): void {
    const container = this.containerEl.children[1] as HTMLElement;
    container.empty();
    container.createEl("p", { text: state.message, cls: "plot-grid-error" });

    const actions = container.createDiv({ cls: "plot-grid-error-actions" });

    if (state.createConfigNote) {
      actions.createEl("button", { text: "Créer la note de config" }, (btn) => {
        btn.addEventListener("click", () => void this.createConfigNote());
      });
    }
    if (state.openConfigNote) {
      actions.createEl("button", { text: "Ouvrir la note de config" }, (btn) => {
        btn.addEventListener("click", () => {
          void this.app.workspace.openLinkText(this.plugin.settings.plotlinesNotePath, "", false);
        });
      });
    }
    // Bouton toujours présent : ouvrir les réglages Plot Grid.
    actions.createEl("button", { text: "Ouvrir les réglages" }, (btn) => {
      btn.addEventListener("click", () => {
        // API non officielle (app.setting n'est pas dans obsidian.d.ts) mais
        // utilisée par la communauté (cf. forum Obsidian). Cast prudent.
        const setting = (this.app as unknown as { setting: { openTabById: (id: string) => void } }).setting;
        setting.openTabById("plot-grid");
      });
    });
  }

  /**
   * Crée la note de config Plotlines.md en scannant les scènes existantes pour
   * auto-détecter les fils déjà utilisés (UX-03, philosophie pantser).
   *
   * Si aucune scène n'utilise de `plotline-xxx`, on crée un modèle minimal avec
   * un fil d'exemple « romance ».
   */
  private async createConfigNote(): Promise<void> {
    const { vault } = this.app;
    const { plotlinesNotePath, manuscriptFolder } = this.plugin.settings;

    // Scan des scènes pour détecter les fils déjà présents.
    let detectedPlotlines: { id: string; name: string; color: string }[] = [];
    try {
      const sceneFiles = this.listSceneFiles(manuscriptFolder);
      const sceneContents: SceneFile[] = [];
      for (const file of sceneFiles) {
        sceneContents.push({ path: file.path, content: await vault.read(file) });
      }
      const scenes = parseScenes(sceneContents);
      detectedPlotlines = detectPlotlines(scenes).map((p) => ({ ...p }));
    } catch {
      // Si le scan échoue (ex: dossier manuscrit invalide), on retombe sur le
      // modèle minimal. Pas grave, l'utilisateur corrigerait ensuite.
    }

    // Fallback : modèle minimal si rien détecté.
    if (detectedPlotlines.length === 0) {
      detectedPlotlines = [{ id: "romance", name: "Romance", color: "#e05c5c" }];
    }

    // Construit le contenu de la note via serializeFrontmatter (préserve les
    // quotes/ordres attendus par défaut du Document neuf).
    const frontmatter = { plotlines: detectedPlotlines };
    const body = `# Plotlines

Note de configuration des fils narratifs. Éditez-la via les commandes
« Plot Grid: Ajouter / Modifier / Supprimer un fil narratif », ou en mode
Source si vous préférez.
`;
    const content = serializeFrontmatter(null, frontmatter, body);

    try {
      await vault.create(plotlinesNotePath, content);
      new Notice(`Note « ${plotlinesNotePath} » créée (${detectedPlotlines.length} fil(s) détecté(s)).`);
      await this.refreshGrid();
    } catch (err) {
      new Notice(`Plot Grid : ${String(err instanceof Error ? err.message : err)}`);
    }
  }
}
