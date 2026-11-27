import { App, FuzzySuggestModal, Notice, TFile } from "obsidian";
import type PlotGridPlugin from "../main";
import { removePlotline } from "../core/plotlineEditor";
import { parsePlotlines } from "../core/plotlines";
import { parseFrontmatter } from "../core/frontmatter";
import type { Plotline } from "../core/types";

/**
 * Modal de sélection d'un fil narratif à supprimer (UX-01).
 *
 * Étapes :
 * 1. Lit la note Plotlines pour récupérer la liste des fils.
 * 2. Affiche un FuzzySuggestModal pour choisir un fil.
 * 3. Après choix, demande confirmation puis supprime via vault.process.
 */
export class PlotlineDeleteModal extends FuzzySuggestModal<Plotline> {
  constructor(
    app: App,
    private readonly plugin: PlotGridPlugin,
    private readonly plotlines: Plotline[],
    private readonly onDeleted?: () => void,
  ) {
    super(app);
    this.setPlaceholder("Sélectionnez le fil narratif à supprimer");
  }

  override getItems(): Plotline[] {
    return this.plotlines;
  }

  override getItemText(item: Plotline): string {
    return `${item.name} (${item.id})`;
  }

  override onChooseItem(item: Plotline): void {
    // Demande confirmation avant de supprimer.
    const confirmed = confirm(
      `Supprimer le fil « ${item.name} » (${item.id}) ?\n\n` +
        `Les beats plotline-${item.id} présents dans les scènes NE SERONT PAS supprimés ` +
        `(vous pourrez les nettoyer à la main).`,
    );
    if (!confirmed) return;
    void this.doDelete(item);
  }

  private async doDelete(item: Plotline): Promise<void> {
    const { vault } = this.app;
    const { plotlinesNotePath } = this.plugin.settings;
    const file = vault.getAbstractFileByPath(plotlinesNotePath);
    if (!(file instanceof TFile)) {
      new Notice(`Plot Grid : note « ${plotlinesNotePath} » introuvable.`);
      return;
    }

    try {
      await vault.process(file, (data: string) => removePlotline(data, item.id));
      new Notice(`Fil « ${item.name} » supprimé.`);
      this.onDeleted?.();
    } catch (err) {
      new Notice(`Plot Grid : ${String(err instanceof Error ? err.message : err)}`);
    }
  }
}

/**
 * Helper : lit la note Plotlines et renvoie la liste des fils.
 * Utilisé par les commandes "modifier" et "supprimer" pour afficher la liste.
 */
export async function readPlotlines(
  app: App,
  plugin: PlotGridPlugin,
): Promise<{ plotlines: Plotline[]; errors: string[] } | { plotlines: null; errors: string[] }> {
  const { vault } = app;
  const { plotlinesNotePath } = plugin.settings;
  const file = vault.getAbstractFileByPath(plotlinesNotePath);
  if (!(file instanceof TFile)) {
    return { plotlines: null, errors: [`Note « ${plotlinesNotePath} » introuvable.`] };
  }
  const content = await vault.read(file);
  const parsed = parsePlotlines(parseFrontmatter(content));
  return { plotlines: [...parsed.plotlines], errors: [...parsed.errors] };
}
