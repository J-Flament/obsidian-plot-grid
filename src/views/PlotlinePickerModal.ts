import { App, FuzzySuggestModal } from "obsidian";
import type { Plotline } from "../core/types";

/**
 * Sélecteur de fil narratif (UX-01 finalisation).
 *
 * Réutilisé pour les commandes « Modifier » et « Supprimer » : affiche un
 * FuzzySuggestModal qui liste les fils, l'utilisateur en choisit un, et un
 * callback reçoit le fil sélectionné.
 *
 * Permet de factoriser la logique de sélection hors de `PlotlineDeleteModal`
 * et `main.ts` (commande edit).
 */
export class PlotlinePickerModal extends FuzzySuggestModal<Plotline> {
  constructor(
    app: App,
    plotlines: Plotline[],
    placeholder: string,
    onChoose: (item: Plotline) => void,
  ) {
    super(app);
    this.setPlaceholder(placeholder);
    this.plotlines = plotlines;
    this.onChoose = onChoose;
  }

  private readonly plotlines: Plotline[];
  private readonly onChoose: (item: Plotline) => void;

  override getItems(): Plotline[] {
    return this.plotlines;
  }

  override getItemText(item: Plotline): string {
    return `${item.name} (${item.id})`;
  }

  override onChooseItem(item: Plotline): void {
    this.onChoose(item);
  }
}
