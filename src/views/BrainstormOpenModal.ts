import { App, FuzzySuggestModal, Notice, TFile } from "obsidian";
import type PlotGridPlugin from "../main";

/**
 * Modal de sélection d'un brainstorm à ouvrir (BS-02).
 *
 * Liste toutes les notes du vault avec `type: plot-grid-brainstorm` dans le
 * frontmatter, et ouvre la vue brainstorm sur la note choisie.
 *
 * Si aucune note brainstorm n'existe, suggère d'en créer une via un message.
 */
export class BrainstormOpenModal extends FuzzySuggestModal<TFile> {
  constructor(
    app: App,
    private readonly plugin: PlotGridPlugin,
    private readonly files: TFile[],
  ) {
    super(app);
    this.setPlaceholder("Sélectionnez un brainstorm à ouvrir");
  }

  override getItems(): TFile[] {
    return this.files;
  }

  override getItemText(file: TFile): string {
    return file.basename;
  }

  override onChooseItem(file: TFile): void {
    void this.plugin.openBrainstormView(file);
  }
}

/**
 * Helper : scanne le vault pour trouver toutes les notes brainstorm.
 *
 * On utilise `metadataCache.getFileCache(file)` pour éviter de lire le
 * contenu de chaque fichier — on lit juste le frontmatter mis en cache par
 * Obsidian. Beaucoup plus rapide que `vault.read()` sur un gros vault.
 */
export async function listBrainstormNotes(
  app: App,
  _plugin: PlotGridPlugin,
): Promise<TFile[]> {
  const result: TFile[] = [];
  const markdownFiles = app.vault.getMarkdownFiles();
  for (const file of markdownFiles) {
    const cache = app.metadataCache.getFileCache(file);
    if (cache?.frontmatter?.["type"] === "plot-grid-brainstorm") {
      result.push(file);
    }
  }
  return result;
}

/**
 * Helper : ouvre un brainstorm via la commande palette.
 *
 * Si aucun brainstorm n'existe, affiche un message d'aide suggérant d'en
 * créer un. Évite l'import circulaire avec main.ts.
 */
export async function openBrainstormCommand(
  app: App,
  plugin: PlotGridPlugin,
): Promise<void> {
  const files = await listBrainstormNotes(app, plugin);
  if (files.length === 0) {
    new Notice(
      "Plot Grid : aucun brainstorm trouvé. Utilisez « Plot Grid: Créer un brainstorm » pour en démarrer un.",
    );
    return;
  }
  new BrainstormOpenModal(app, plugin, files).open();
}
