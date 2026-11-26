import { Plugin } from "obsidian";
import { GridView } from "./views/GridView";
import { COMMAND_OPEN_PLOT_GRID, VIEW_TYPE_PLOT_GRID } from "./constants";

/**
 * Plot Grid — point d'entrée du plugin.
 *
 * Sous-étape 1 du jalon 3 : enregistre la vue Plot Grid, l'ouvre depuis le
 * ribbon et la palette de commandes. La vue affiche un placeholder pour
 * l'instant ; elle sera remplie dans les sous-étapes suivantes.
 *
 * Voir :
 * - docs/VISION.md pour la vision
 * - docs/SPEC.md pour les user stories du MVP
 * - docs/ROADMAP.md pour le découpage en jalons
 */
export default class PlotGridPlugin extends Plugin {
  override async onload(): Promise<void> {
    // Enregistre la vue Plot Grid. Obsidian saura comment instancier GridView
    // quand on demandera à ouvrir une feuille de ce type.
    this.registerView(VIEW_TYPE_PLOT_GRID, (leaf) => new GridView(leaf));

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
  }

  override onunload(): void {
    // Les vues enregistrées sont automatiquement détachées par Obsidian à
    // onunload. Rien de plus à nettoyer pour l'instant.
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
}
