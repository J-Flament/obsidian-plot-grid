import type { GridModel, PlotlineId, ScenePath } from "./types";

/**
 * Analyse les trous (gaps) d'une grille.
 *
 * Deux types de trous détectés pour la v0.1 (SPEC US-05) :
 * - **Fils vides** : plotlines qui n'ont aucun beat sur aucune scène. La colonne
 *   correspondante est entièrement vide. Signalée à l'utilisateur par un
 *   en-tête atténué + badge « 0 beat » (SPEC AC-05.2).
 * - **Scènes vides** : scènes qui n'ont aucun beat sur aucun fil. La ligne est
 *   entièrement vide. Signalée par un fond gris clair (SPEC AC-05.1).
 *
 * La détection plus fine (séquences consécutives sans avancée d'un fil) est
 * prévue pour la v0.3, hors scope v0.1 (SPEC §8).
 *
 * Voir docs/SPEC.md (US-05, AC-05.1, AC-05.2).
 */

/**
 * Résultat de l'analyse des trous.
 */
export interface Gaps {
  /** IDs des plotlines sans aucun beat. */
  readonly emptyPlotlines: readonly PlotlineId[];
  /** Chemins des scènes sans aucun beat. */
  readonly emptyScenes: readonly ScenePath[];
}

/**
 * Détecte les trous d'une grille.
 */
export function analyzeGaps(grid: GridModel): Gaps {
  const emptyPlotlines: PlotlineId[] = [];
  for (const plotline of grid.plotlines) {
    const hasAnyBeat = grid.rows.some(
      (row) => row.cells[plotline.id]?.text && row.cells[plotline.id].text.length > 0,
    );
    if (!hasAnyBeat) {
      emptyPlotlines.push(plotline.id);
    }
  }

  const emptyScenes: ScenePath[] = [];
  for (const row of grid.rows) {
    const hasAnyBeat = Object.values(row.cells).some(
      (cell) => cell.text.length > 0,
    );
    if (!hasAnyBeat) {
      emptyScenes.push(row.scene.path);
    }
  }

  return { emptyPlotlines, emptyScenes };
}
