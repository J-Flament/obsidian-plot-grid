import { Plugin, Notice } from "obsidian";

/**
 * Plot Grid — point d'entrée du plugin.
 *
 * Pour l'instant (jalon 1 de la roadmap), seul un squelette minimal est en place :
 * une commande + une icône ruban qui affichent un notice, afin de valider la
 * chaîne de build/ déploiement. La vue Plot Grid réelle arrive au jalon 3.
 *
 * Voir :
 * - docs/VISION.md pour la vision
 * - docs/SPEC.md pour les user stories du MVP
 * - docs/ROADMAP.md pour le découpage en jalons
 */
export default class PlotGridPlugin extends Plugin {
  override async onload(): Promise<void> {
    // Icône ribbon : ouvre un notice (placeholder). Au jalon 3, ouvrira la vue.
    this.addRibbonIcon("layout-grid", "Plot Grid", () => {
      new Notice("Plot Grid — vue à venir (jalon 3).");
    });

    // Commande palette : idem. L'id et le name ne répètent pas le nom du plugin,
    // Obsidian l'affiche déjà dans l'UI (cf. eslint-plugin-obsidianmd).
    this.addCommand({
      id: "open",
      name: "Ouvrir",
      callback: () => {
        new Notice("Plot Grid — vue à venir (jalon 3).");
      },
    });
  }

  override onunload(): void {
    // Nettoyage éventuel au jalon 3 (registerView, etc.). Rien pour l'instant.
  }
}
