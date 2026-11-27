import { App, TFile } from "obsidian";
import type PlotGridPlugin from "../main";
import { parsePlotlines } from "../core/plotlines";
import { parseFrontmatter } from "../core/frontmatter";
import type { Plotline } from "../core/types";

/**
 * Helpers de lecture de la note Plotlines.
 *
 * Centralise la lecture (utilisée par les commandes « Modifier » et
 * « Supprimer » un fil narratif).
 */

export interface ReadPlotlinesResult {
  /** Liste des fils (vide si erreur). `null` si la note est introuvable. */
  plotlines: Plotline[] | null;
  /** Erreurs rencontrées (vide si tout va bien). */
  errors: string[];
}

export async function readPlotlines(
  app: App,
  plugin: PlotGridPlugin,
): Promise<ReadPlotlinesResult> {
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
