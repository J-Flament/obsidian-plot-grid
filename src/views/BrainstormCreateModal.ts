import { App, Modal, Notice, Setting, TFile } from "obsidian";
import type PlotGridPlugin from "../main";
import { serializeFrontmatter } from "../core/frontmatter";

/**
 * Modal de création d'un brainstorm (BS-01).
 *
 * Demande un nom (qui devient le `title` et le nom de fichier suggéré), crée
 * la note avec le frontmatter minimal, et l'ouvre dans l'éditeur.
 *
 * Un fil d'exemple « idee » est ajouté pour démarrer (AC-01.4).
 */
export class BrainstormCreateModal extends Modal {
  private name = "";

  constructor(app: App, private readonly plugin: PlotGridPlugin) {
    super(app);
  }

  override onOpen(): void {
    this.titleEl.setText("Créer un brainstorm");
    this.renderForm();
  }

  override onClose(): void {
    this.contentEl.empty();
  }

  private renderForm(): void {
    const { contentEl } = this;
    contentEl.empty();

    new Setting(contentEl)
      .setName("Nom du brainstorm")
      .setDesc("Sert de titre et de nom de fichier (sans l'extension .md).")
      .addText((text) =>
        text
          .setPlaceholder("Brainstorm Acte I")
          .setValue(this.name)
          .onChange((value) => {
            this.name = value;
          }),
      );

    new Setting(contentEl)
      .addButton((btn) =>
        btn.setButtonText("Annuler").onClick(() => {
          this.close();
        }),
      )
      .addButton((btn) =>
        btn
          .setButtonText("Créer")
          .setCta()
          .onClick(() => {
            void this.create();
          }),
      );
  }

  private async create(): Promise<void> {
    const name = this.name.trim();
    if (name.length === 0) {
      new Notice("Plot Grid : nom de brainstorm requis.");
      return;
    }

    // Nom de fichier : on slugifie le nom pour éviter les espaces/accents.
    // Pour le MVP on garde simple : on remplace les espaces par des tirets.
    const fileName = name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const path = `brainstorm-${fileName}.md`;

    // Vérifie que le fichier n'existe pas déjà.
    if (this.app.vault.getAbstractFileByPath(path) instanceof TFile) {
      new Notice(`Plot Grid : « ${path} » existe déjà.`);
      return;
    }

    // Construit le frontmatter minimal avec un fil d'exemple.
    const frontmatter = {
      type: "plot-grid-brainstorm",
      title: name,
      plotlines: [{ id: "idee", name: "Idée", color: "#5ce08a" }],
      beats: [],
    };
    const body = `# ${name}\n\nNotes libres sur ce brainstorm.\n`;
    const content = serializeFrontmatter(null, frontmatter, body);

    try {
      const file = await this.app.vault.create(path, content);
      new Notice(`Brainstorm « ${name} » créé.`);
      // Ouvre la note dans l'éditeur (AC-01.5).
      await this.app.workspace.openLinkText(path, "", false);
      this.close();
      void this.plugin.openBrainstormView(file);
    } catch (err) {
      new Notice(`Plot Grid : ${String(err instanceof Error ? err.message : err)}`);
    }
  }
}
