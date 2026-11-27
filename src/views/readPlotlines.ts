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
  return readPlotlinesForPath(app, plugin.settings.plotlinesNotePath);
}

/**
 * Lit les plotlines d'une note spécifique (brainstorm ou note globale).
 * Utilisé par les commandes brainstorm qui ciblent la note brainstorm courante.
 */
export async function readPlotlinesForNote(
  app: App,
  notePath: string,
): Promise<ReadPlotlinesResult> {
  return readPlotlinesForPath(app, notePath);
}

async function readPlotlinesForPath(
  app: App,
  notePath: string,
): Promise<ReadPlotlinesResult> {
  const { vault } = app;
  const file = vault.getAbstractFileByPath(notePath);
  if (!(file instanceof TFile)) {
    return { plotlines: null, errors: [`Note « ${notePath} » introuvable.`] };
  }
  const content = await vault.read(file);
  const parsed = parsePlotlines(parseFrontmatter(content));
  return { plotlines: [...parsed.plotlines], errors: [...parsed.errors] };
}
