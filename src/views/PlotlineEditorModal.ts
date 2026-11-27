import { App, Modal, Notice, Setting, TFile } from "obsidian";
import type PlotGridPlugin from "../main";
import { addPlotline, updatePlotline, type PlotlineInput } from "../core/plotlineEditor";
import type { Plotline } from "../core/types";

/**
 * Modal d'édition d'un fil narratif (UX-01).
 *
 * Utilisé pour :
 * - ajouter un fil (mode "create", pas de `existing`)
 * - modifier un fil existant (mode "edit", `existing` fourni)
 *
 * L'UI :
 * - Champ `id` (texte, snake_case, validé à la validation)
 * - Champ `name` (texte libre)
 * - Champ `color` : `<input type="color">` natif HTML (color picker du
 *   navigateur) + champ texte hex pour afficher/copier le code
 *
 * À la validation, réécrit la note Plotlines via `vault.process` + les
 * fonctions du cœur (`addPlotline` / `updatePlotline`), en préservant le
 * formatage (ADR 0005).
 */
export class PlotlineEditorModal extends Modal {
  private id = "";
  private name = "";
  private color = "#5c9ee0"; // bleu par défaut

  constructor(
    app: App,
    private readonly plugin: PlotGridPlugin,
    private readonly mode: "create" | "edit",
    private readonly existing?: Plotline,
    private readonly onSaved?: () => void,
    /**
     * Chemin de la note cible pour la modification. Par défaut, la note
     * Plotlines globale (settings.plotlinesNotePath). Pour les brainstorms,
     * on passe le chemin de la note brainstorm courante.
     */
    private readonly targetNotePath?: string,
  ) {
    super(app);
    if (mode === "edit" && existing) {
      this.id = existing.id;
      this.name = existing.name;
      this.color = existing.color;
    }
  }

  override onOpen(): void {
    this.titleEl.setText(
      this.mode === "create" ? "Ajouter un fil narratif" : "Modifier le fil",
    );
    this.renderForm();
  }

  override onClose(): void {
    this.contentEl.empty();
  }

  private renderForm(): void {
    const { contentEl } = this;
    contentEl.empty();

    // Champ id
    new Setting(contentEl)
      .setName("Identifiant")
      .setDesc("Snake_case : lettres minuscules, chiffres, underscores. Doit commencer par une lettre. Ex: romance, arc_perso.")
      .addText((text) =>
        text
          .setPlaceholder("romance")
          .setValue(this.id)
          .onChange((value) => {
            this.id = value;
          }),
      );

    // Champ name
    new Setting(contentEl)
      .setName("Nom affiché")
      .setDesc("Libellé affiché en tête de colonne dans la grille.")
      .addText((text) =>
        text
          .setPlaceholder("Romance Aella/Théo")
          .setValue(this.name)
          .onChange((value) => {
            this.name = value;
          }),
      );

    // Champ color : color picker natif + champ hex
    new Setting(contentEl)
      .setName("Couleur")
      .setDesc("Couleur de la colonne dans la grille.")
      .addColorPicker((picker) =>
        picker
          .setValue(this.color)
          .onChange((value) => {
            this.color = value;
            this.refreshHexField();
          }),
      )
      .addText((text) =>
        text
          .setPlaceholder("#5c9ee0")
          .setValue(this.color)
          .onChange((value) => {
            // Met à jour le color picker si la valeur est un hex valide.
            if (/^#[0-9a-f]{6}$/i.test(value)) {
              this.color = value;
              this.refreshColorPicker();
            }
          }),
      );

    // Boutons d'action
    new Setting(contentEl)
      .addButton((btn) =>
        btn
          .setButtonText("Annuler")
          .onClick(() => {
            this.close();
          }),
      )
      .addButton((btn) =>
        btn
          .setButtonText(this.mode === "create" ? "Ajouter" : "Enregistrer")
          .setCta()
          .onClick(() => {
            void this.save();
          }),
      );
  }

  /** Rafraîchit le champ hex après changement via le color picker. */
  private refreshHexField(): void {
    const input = this.contentEl.querySelector<HTMLInputElement>(
      'input[placeholder="#5c9ee0"]',
    );
    if (input) input.value = this.color;
  }

  /** Rafraîchit le color picker après édition manuelle du hex. */
  private refreshColorPicker(): void {
    const picker = this.contentEl.querySelector<HTMLInputElement>('input[type="color"]');
    if (picker) picker.value = this.color;
  }

  private async save(): Promise<void> {
    const input: PlotlineInput = { id: this.id, name: this.name, color: this.color };
    const { vault } = this.app;
    // targetNotePath (brainstorm) ou note Plotlines globale par défaut.
    const targetPath = this.targetNotePath ?? this.plugin.settings.plotlinesNotePath;

    const file = vault.getAbstractFileByPath(targetPath);
    if (!(file instanceof TFile)) {
      new Notice(`Plot Grid : note « ${targetPath} » introuvable.`);
      return;
    }

    try {
      await vault.process(file, (data: string) => {
        if (this.mode === "create") {
          return addPlotline(data, input);
        }
        // Mode edit : existing est forcément défini (cf. constructeur).
        return updatePlotline(data, this.existing!.id, input);
      });
      new Notice(this.mode === "create" ? "Fil ajouté." : "Fil modifié.");
      this.onSaved?.();
      this.close();
    } catch (err) {
      new Notice(`Plot Grid : ${String(err instanceof Error ? err.message : err)}`);
    }
  }
}
