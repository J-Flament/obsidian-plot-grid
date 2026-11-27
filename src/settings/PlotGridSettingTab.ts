import { App, PluginSettingTab, Setting } from "obsidian";
import type PlotGridPlugin from "../main";
import { DEFAULT_SETTINGS } from "../settings";

/**
 * Onglet de réglages de Plot Grid.
 *
 * Pour la v0.1, deux champs :
 * - dossier manuscrit (chemin relatif au vault) ;
 * - note de config des fils narratifs (chemin relatif au vault).
 *
 * Voir docs/SPEC.md (US-04, AC-04.1 à AC-04.4).
 */
export class PlotGridSettingTab extends PluginSettingTab {
  constructor(app: App, private readonly plugin: PlotGridPlugin) {
    super(app, plugin);
  }

  override display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl).setHeading();
    new Setting(containerEl).setDesc(
      "Configurez où se trouvent votre manuscrit et votre note de définition des fils narratifs. Les chemins sont relatifs à la racine du vault.",
    );

    new Setting(containerEl)
      .setName("Dossier manuscrit")
      .setDesc("Dossier contenant vos notes de scènes. Ex: \"Roman/Chapitres\". Laisser vide pour utiliser la racine du vault.")
      .addText((text) =>
        text
          .setPlaceholder("Roman/Chapitres")
          .setValue(this.plugin.settings.manuscriptFolder)
          .onChange((value) => {
            this.plugin.settings.manuscriptFolder = value;
            void this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Note de configuration des fils narratifs")
      .setDesc("Note markdown contenant le frontmatter `plotlines` (liste de {id, name, color}). Ex: \"Roman/Plotlines.md\".")
      .addText((text) =>
        text
          .setPlaceholder("Plotlines.md")
          .setValue(this.plugin.settings.plotlinesNotePath)
          .onChange((value) => {
            this.plugin.settings.plotlinesNotePath = value;
            void this.plugin.saveSettings();
          }),
      );

    // Bouton de réinitialisation aux valeurs par défaut. Pratique pendant le dev.
    new Setting(containerEl)
      .setName("Réinitialiser")
      .setDesc("Restaure les valeurs par défaut.")
      .addButton((btn) =>
        btn
          .setButtonText("Restaurer les valeurs par défaut")
          .onClick(() => {
            this.plugin.settings = { ...DEFAULT_SETTINGS };
            void this.plugin.saveSettings();
            this.display(); // rafraîchit l'onglet
          }),
      );
  }
}
