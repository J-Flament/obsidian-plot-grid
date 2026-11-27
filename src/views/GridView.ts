import { ItemView, TFile, WorkspaceLeaf } from "obsidian";
import type PlotGridPlugin from "../main";
import { VIEW_TYPE_PLOT_GRID } from "../constants";
import { parseFrontmatter } from "../core/frontmatter";
import { parsePlotlines } from "../core/plotlines";
import { parseScenes, type SceneFile } from "../core/scenes";
import { buildGrid } from "../core/grid";
import { analyzeGaps, type Gaps } from "../core/gaps";
import type { GridModel } from "../core/types";

/**
 * Vue Plot Grid — panneau principal du plugin.
 *
 * Affiche une grille scène × fil narratif. La grille est lue depuis le dossier
 * manuscrit (settings.manuscriptFolder) et la note de config des plotlines
 * (settings.plotlinesNotePath), puis assemblée via le cœur (src/core/).
 *
 * Voir :
 * - docs/SPEC.md (US-02 pour l'affichage, US-05 pour la signalétique)
 * - docs/ROADMAP.md (jalon 3, sous-étape 3)
 */
export class GridView extends ItemView {
  private grid: GridModel | null = null;
  private gaps: Gaps | null = null;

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
    await this.refreshGrid();
  }

  override async onClose(): Promise<void> {
    // Les écoutes d'événements (metadataCache) seront enregistrées via
    // this.registerEvent dans la sous-étape 6. Rien à nettoyer pour l'instant.
  }

  /**
   * Relit le dossier manuscrit et la note de config, reassemble le GridModel
   * et rafraîchit l'affichage. Appelé à l'ouverture et (plus tard) sur
   * metadataCache.on('changed').
   */
  async refreshGrid(): Promise<void> {
    const { vault } = this.app;
    const { manuscriptFolder, plotlinesNotePath } = this.plugin.settings;

    // Lecture de la note de config des plotlines.
    const plotlinesFile = vault.getAbstractFileByPath(plotlinesNotePath);
    if (!(plotlinesFile instanceof TFile)) {
      this.renderError(
        `Note de config introuvable : « ${plotlinesNotePath} ». Créez-la et configurez vos fils narratifs.`,
      );
      return;
    }
    const plotlinesContent = await vault.read(plotlinesFile);
    const parsedPlotlines = parsePlotlines(parseFrontmatter(plotlinesContent));
    if (parsedPlotlines.errors.length > 0 || parsedPlotlines.plotlines.length === 0) {
      this.renderError(
        `Note de config invalide : ${parsedPlotlines.errors.join(" ") || "aucun fil défini."}`,
      );
      return;
    }

    // Lecture des scènes du dossier manuscrit (récursif).
    const sceneFiles = this.listSceneFiles(manuscriptFolder);
    if (sceneFiles.length === 0) {
      this.renderError(
        `Aucune scène trouvée dans « ${manuscriptFolder || "(racine du vault)"} ». Configurez le dossier manuscrit dans les réglages Plot Grid.`,
      );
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

    const table = container.createEl("table");
    table.addClass("plot-grid-table");

    // En-tête
    const thead = table.createEl("thead");
    const headerRow = thead.createEl("tr");
    headerRow.createEl("th", { text: "Scène" });
    for (const plotline of this.grid.plotlines) {
      const th = headerRow.createEl("th", { text: plotline.name });
      // Bande de couleur sous le nom (couleur métier du fil, pas thème Obsidian)
      th.style.borderBottom = `4px solid ${plotline.color}`;
      // Signalétique : fil vide (AC-05.2)
      if (this.gaps?.emptyPlotlines.includes(plotline.id)) {
        th.addClass("plot-grid-empty-plotline");
        th.createSpan({ text: " (0 beat)", cls: "plot-grid-badge" });
      }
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
        const td = tr.createEl("td", { text: cell.text });
        if (!cell.text) {
          td.addClass("plot-grid-empty-cell");
        }
      }
    }
  }

  /**
   * Affiche un message d'erreur à la place de la grille.
   */
  private renderError(message: string): void {
    const container = this.containerEl.children[1] as HTMLElement;
    container.empty();
    container.createEl("p", { text: message, cls: "plot-grid-error" });
    // On évite les Notice bruyantes en cas de config manquante : l'utilisateur
    // voit le message directement dans la vue. Une Notice reste utile pour
    // les erreurs fatales inattendues, mais pas pour ce cas nominal.
  }
}
