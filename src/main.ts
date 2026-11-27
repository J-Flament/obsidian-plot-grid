import { Notice, Plugin, TFile } from "obsidian";
import { GridView } from "./views/GridView";
import { PlotGridSettingTab } from "./settings/PlotGridSettingTab";
import { PlotlineEditorModal } from "./views/PlotlineEditorModal";
import { PlotlinePickerModal } from "./views/PlotlinePickerModal";
import { readPlotlines, readPlotlinesForNote } from "./views/readPlotlines";
import { removePlotline } from "./core/plotlineEditor";
import { parsePlotlines } from "./core/plotlines";
import { parseFrontmatter } from "./core/frontmatter";
import { BrainstormCreateModal } from "./views/BrainstormCreateModal";
import { openBrainstormCommand } from "./views/BrainstormOpenModal";
import { DEFAULT_SETTINGS, type PlotGridSettings } from "./settings";
import { COMMAND_OPEN_PLOT_GRID, VIEW_TYPE_PLOT_GRID } from "./constants";

/** ID de la balise <style> injectée pour colorer les Properties (UX-02/04). */
const STYLE_ELEMENT_ID = "plot-grid-property-styles";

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

    // Jalon 6 : commandes brainstorm standalone.
    this.addCommand({
      id: "create-brainstorm",
      name: "Créer un brainstorm",
      callback: () => {
        new BrainstormCreateModal(this.app, this).open();
      },
    });
    this.addCommand({
      id: "open-brainstorm",
      name: "Ouvrir un brainstorm",
      callback: () => {
        void openBrainstormCommand(this.app, this);
      },
    });

    // BS-08 : gestion des plotlines du brainstorm courant.
    // checkCallback : la commande ne s'affiche que si un brainstorm est ouvert.
    this.addCommand({
      id: "add-plotline-brainstorm",
      name: "Ajouter un fil au brainstorm",
      checkCallback: (checking): boolean | void => {
        const path = this.getOpenBrainstormPath();
        if (!path) return false;
        if (checking) return true;
        new PlotlineEditorModal(this.app, this, "create", undefined, () => {
          void this.refreshOpenGridView();
        }, path).open();
      },
    });
    this.addCommand({
      id: "edit-plotline-brainstorm",
      name: "Modifier un fil du brainstorm",
      checkCallback: (checking): boolean | void => {
        const path = this.getOpenBrainstormPath();
        if (!path) return false;
        if (checking) return true;
        void this.openEditPlotlinePickerForBrainstorm(path);
      },
    });
    this.addCommand({
      id: "delete-plotline-brainstorm",
      name: "Supprimer un fil du brainstorm",
      checkCallback: (checking): boolean | void => {
        const path = this.getOpenBrainstormPath();
        if (!path) return false;
        if (checking) return true;
        void this.openDeletePlotlinePickerForBrainstorm(path);
      },
    });

    // UX-02/04 : injecte du CSS pour colorer les Properties plotline-xxx dans
    // toutes les scènes. Réinjecte quand la note Plotlines change.
    await this.injectPlotlineStyles();
    this.registerEvent(
      this.app.metadataCache.on("changed", (file) => {
        if (file.path === this.settings.plotlinesNotePath) {
          void this.injectPlotlineStyles();
        }
      }),
    );
  }

  /** Demande confirmation puis supprime un fil narratif via vault.process. */
  private async confirmDeletePlotline(
    plotline: { id: string; name: string },
    targetPath?: string,
  ): Promise<void> {
    const confirmed = window.confirm(
      `Supprimer le fil « ${plotline.name} » (${plotline.id}) ?\n\n` +
        `Les beats rattachés NE SERONT PAS supprimés ` +
        `(vous pourrez les nettoyer à la main).`,
    );
    if (!confirmed) return;

    const { vault } = this.app;
    const path = targetPath ?? this.settings.plotlinesNotePath;
    const file = vault.getAbstractFileByPath(path);
    if (!(file instanceof TFile)) {
      new Notice(`Plot Grid : note « ${path} » introuvable.`);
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
    // onunload. On retire aussi la balise <style> injectée pour les Properties.
    document.getElementById(STYLE_ELEMENT_ID)?.remove();
  }

  /**
   * Lit la note Plotlines et injecte une balise <style> dans le <head> qui
   * colorise les champs Properties `plotline-xxx` dans toutes les scènes.
   *
   * UX-02/04 : utilise des sélecteurs CSS sur `data-property-key` (API non
   * officielle mais stable — cf. forum Obsidian + plugin Pretty Properties).
   */
  private async injectPlotlineStyles(): Promise<void> {
    const { vault } = this.app;
    const { plotlinesNotePath } = this.settings;
    const file = vault.getAbstractFileByPath(plotlinesNotePath);
    if (!(file instanceof TFile)) return;
    const content = await vault.read(file);
    const parsed = parsePlotlines(parseFrontmatter(content));
    if (parsed.plotlines.length === 0) return;

    // Génère une règle CSS par fil : bordure gauche colorée + léger fond.
    const rules = parsed.plotlines
      .map(
        (p) =>
          `.metadata-property[data-property-key="plotline-${p.id}"] {\n` +
          `  border-left: 3px solid ${p.color};\n` +
          `  padding-left: 6px;\n` +
          `}`,
      )
      .join("\n");

    // Injecte (ou remplace) la balise <style>. L'approche est volontairement
    // non officielle (l'API Obsidian ne fournit pas d'injection CSS dynamique),
    // et on nettoie au onunload. La règle obsidianmd/no-forbidden-elements est
    // désactivée globalement (cf. eslint.config.mjs) pour ce cas légitime.
    let style = document.getElementById(STYLE_ELEMENT_ID) as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement("style");
      style.id = STYLE_ELEMENT_ID;
      document.head.appendChild(style);
    }
    style.textContent = rules;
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
   * Renvoie le chemin du brainstorm affiché dans la vue Plot Grid ouverte,
   * ou null si aucune vue n'est ouverte ou si elle est en mode manuscript.
   * Utilisé par les commandes « Ajouter/Modifier/Supprimer un fil au brainstorm »
   * pour ne s'afficher que quand un brainstorm est actif.
   */
  private getOpenBrainstormPath(): string | null {
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_PLOT_GRID);
    for (const leaf of leaves) {
      const view = leaf.view;
      if (view instanceof GridView) {
        return view.brainstormPath;
      }
    }
    return null;
  }

  /** Ouvre le picker de fil à modifier pour le brainstorm courant. */
  private async openEditPlotlinePickerForBrainstorm(path: string): Promise<void> {
    const result = await readPlotlinesForNote(this.app, path);
    if (!result.plotlines || result.plotlines.length === 0) {
      new Notice(`Plot Grid : aucun fil à modifier. ${result.errors.join(" ")}`);
      return;
    }
    new PlotlinePickerModal(
      this.app,
      result.plotlines,
      "Sélectionnez le fil à modifier",
      (chosen) => {
        new PlotlineEditorModal(this.app, this, "edit", chosen, () => {
          void this.refreshOpenGridView();
        }, path).open();
      },
    ).open();
  }

  /** Ouvre le picker de fil à supprimer pour le brainstorm courant. */
  private async openDeletePlotlinePickerForBrainstorm(path: string): Promise<void> {
    const result = await readPlotlinesForNote(this.app, path);
    if (!result.plotlines || result.plotlines.length === 0) {
      new Notice(`Plot Grid : aucun fil à supprimer. ${result.errors.join(" ")}`);
      return;
    }
    new PlotlinePickerModal(
      this.app,
      result.plotlines,
      "Sélectionnez le fil à supprimer",
      (chosen) => {
        void this.confirmDeletePlotline(chosen, path);
      },
    ).open();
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

  /**
   * Ouvre la vue Plot Grid en mode brainstorm sur une note donnée (jalon 6).
   *
   * La même vue `GridView` sert aux deux modes (manuscrit et brainstorm). On
   * passe le fichier brainstorm via l'état de la vue (`eState`), et la vue
   * s'adapte en fonction de la présence ou non d'un brainstorm.
   */
  async openBrainstormView(file: TFile): Promise<void> {
    const { workspace } = this.app;
    const existing = workspace.getLeavesOfType(VIEW_TYPE_PLOT_GRID);
    let leaf = existing[0];
    if (!leaf) {
      leaf = workspace.getLeaf(false);
      await leaf.setViewState({
        type: VIEW_TYPE_PLOT_GRID,
        active: true,
        state: { brainstormPath: file.path },
      });
    } else {
      await leaf.setViewState({
        type: VIEW_TYPE_PLOT_GRID,
        active: true,
        state: { brainstormPath: file.path },
      });
    }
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
