import { ItemView } from "obsidian";
import { VIEW_TYPE_PLOT_GRID } from "../constants";

/**
 * Vue Plot Grid — panneau principal du plugin.
 *
 * Affiche une grille scène × fil narratif. Pour la sous-étape 1 du jalon 3,
 * cette vue ne fait qu'afficher un placeholder ; elle sera remplie progressivement
 * (lecture, affichage, édition) dans les sous-étapes suivantes.
 *
 * Voir :
 * - docs/SPEC.md (US-01, US-02)
 * - docs/ROADMAP.md (jalon 3)
 */
export class GridView extends ItemView {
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
    const container = this.containerEl.children[1] as HTMLElement;
    container.empty();
    container.createEl("h2", { text: "Plot Grid" });
    container.createEl("p", {
      text: "Vue à venir : grille des scènes × fils narratifs (sous-étape 1/6 du jalon 3).",
    });
  }

  override async onClose(): Promise<void> {
    // Rien à nettoyer pour l'instant. Les écoutes d'événements (metadataCache,
    // etc.) seront enregistrées via this.registerEvent dans les sous-étapes 3+.
  }
}
