import { Notice, Plugin, TFile } from "obsidian";
import { GridView } from "./views/GridView";
import { PlotGridSettingTab } from "./settings/PlotGridSettingTab";
import { PlotlineEditorModal } from "./views/PlotlineEditorModal";
import { PlotlinePickerModal } from "./views/PlotlinePickerModal";
import { readPlotlines } from "./views/readPlotlines";
import { removePlotline } from "./core/plotlineEditor";
import { DEFAULT_SETTINGS, type PlotGridSettings } from "./settings";
import { COMMAND_OPEN_PLOT_GRID, VIEW_TYPE_PLOT_GRID } from "./constants";

/**
 * Plot Grid — point d'entrée du plugin.
 *
 * Sous-étape 2 du jalon 3 : on ajoute la persistance des réglages (dossier
 * manuscrit + note de config) et un onglet de réglages.
 *
 * Voir :
 * - docs/VISION.md pour la vision
 * - docs/SPEC.md (US-04) pour les user stories du MVP
 * - docs/ROADMAP.md pour le découpage en jalons
 */
export default class PlotGridPlugin extends Plugin {
  /**
   * Réglages persistés du plugin, accessibles à la vue.
   *
   * `declare` : redéclare la propriété `settings` héritée de `Plugin` avec un
   * type plus précis. L'initialisation est faite dans `onload` via
   * `loadSettings`. Sans `declare`, TS strict exigerait un initializer ;
   * avec `declare`, on dit « fait-moi confiance, je l'initialise au runtime ».
   */
  declare settings: PlotGridSettings;

  override async onload(): Promise<void> {
    await this.loadSettings();

    // Enregistre la vue Plot Grid. Obsidian saura comment instancier GridView
    // quand on demandera à ouvrir une feuille de ce type.
    this.registerView(VIEW_TYPE_PLOT_GRID, (leaf) => new GridView(leaf, this));

    // Onglet de réglages.
    this.addSettingTab(new PlotGridSettingTab(this.app, this));

    // Icône ruban : ouvre la vue dans la feuille active.
    this.addRibbonIcon("layout-grid", "Plot Grid", () => {
      void this.openGridView();
    });

    // Commande palette : idem. L'id et le name ne répètent pas le nom du plugin,
    // Obsidian l'affiche déjà dans l'UI (cf. eslint-plugin-obsidianmd).
    this.addCommand({
      id: COMMAND_OPEN_PLOT_GRID,
      name: "Ouvrir",
      callback: () => {
        void this.openGridView();
      },
    });

    // UX-01 : commandes d'édition des fils narratifs.
    this.addCommand({
      id: "add-plotline",
      name: "Ajouter un fil narratif",
      callback: () => {
        new PlotlineEditorModal(this.app, this, "create", undefined, () => {
          void this.refreshOpenGridView();
        }).open();
      },
    });
    this.addCommand({
      id: "edit-plotline",
      name: "Modifier un fil narratif",
      callback: async () => {
        const result = await readPlotlines(this.app, this);
        if (!result.plotlines || result.plotlines.length === 0) {
          new Notice(`Plot Grid : aucun fil à modifier. ${result.errors.join(" ")}`);
          return;
        }
        new PlotlinePickerModal(
          this.app,
          result.plotlines,
          "Sélectionnez le fil narratif à modifier",
          (chosen) => {
            new PlotlineEditorModal(this.app, this, "edit", chosen, () => {
              void this.refreshOpenGridView();
            }).open();
          },
        ).open();
      },
    });
    this.addCommand({
      id: "delete-plotline",
      name: "Supprimer un fil narratif",
      callback: async () => {
        const result = await readPlotlines(this.app, this);
        if (!result.plotlines || result.plotlines.length === 0) {
          new Notice(`Plot Grid : aucun fil à supprimer. ${result.errors.join(" ")}`);
          return;
        }
        new PlotlinePickerModal(
          this.app,
          result.plotlines,
          "Sélectionnez le fil narratif à supprimer",
          (chosen) => {
            void this.confirmDeletePlotline(chosen);
          },
        ).open();
      },
    });
  }

  /** Demande confirmation puis supprime un fil narratif via vault.process. */
  private async confirmDeletePlotline(plotline: { id: string; name: string }): Promise<void> {
    const confirmed = window.confirm(
      `Supprimer le fil « ${plotline.name} » (${plotline.id}) ?\n\n` +
        `Les beats plotline-${plotline.id} présents dans les scènes NE SERONT PAS supprimés ` +
        `(vous pourrez les nettoyer à la main).`,
    );
    if (!confirmed) return;

    const { vault } = this.app;
    const { plotlinesNotePath } = this.settings;
    const file = vault.getAbstractFileByPath(plotlinesNotePath);
    if (!(file instanceof TFile)) {
      new Notice(`Plot Grid : note « ${plotlinesNotePath} » introuvable.`);
      return;
    }
    try {
      await vault.process(file, (data: string) => removePlotline(data, plotline.id));
      new Notice(`Fil « ${plotline.name} » supprimé.`);
      await this.refreshOpenGridView();
    } catch (err) {
      new Notice(`Plot Grid : ${String(err instanceof Error ? err.message : err)}`);
    }
  }

  override onunload(): void {
    // Les vues enregistrées sont automatiquement détachées par Obsidian à
    // onunload. Rien de plus à nettoyer pour l'instant.
  }

  /**
   * Demande à la vue Plot Grid ouverte (s'il y en a une) de se rafraîchir.
   * Utilisé après édition d'un fil narratif pour mettre à jour la grille.
   */
  private async refreshOpenGridView(): Promise<void> {
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_PLOT_GRID);
    for (const leaf of leaves) {
      const view = leaf.view;
      if (view instanceof GridView) {
        await view.refreshGrid();
      }
    }
  }

  /**
   * Ouvre la vue Plot Grid dans une feuille de l'espace de travail.
   *
   * Si une vue Plot Grid existe déjà, on l'active. Sinon on en crée une nouvelle
   * dans la feuille active. Comportement conforme aux conventions Obsidian.
   */
  private async openGridView(): Promise<void> {
    const { workspace } = this.app;
    const existing = workspace.getLeavesOfType(VIEW_TYPE_PLOT_GRID);
    if (existing.length > 0) {
      await workspace.revealLeaf(existing[0]);
      return;
    }
    const leaf = workspace.getLeaf(false);
    await leaf.setViewState({
      type: VIEW_TYPE_PLOT_GRID,
      active: true,
    });
    await workspace.revealLeaf(leaf);
  }

  /** Charge les réglages depuis data.json, en fusionnant avec les défauts. */
  async loadSettings(): Promise<void> {
    this.settings = { ...DEFAULT_SETTINGS, ...(await this.loadData()) as Partial<PlotGridSettings> };
  }

  /** Sauvegarde les réglages dans data.json. */
  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }
}
