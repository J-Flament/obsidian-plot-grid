import type { GridCell, GridModel, GridRow, Plotline, PlotlineId, Scene, ScenePath } from "./types";

/**
 * Assemble le GridModel : la structure consommée par la vue Plot Grid.
 *
 * `buildGrid` prend les scènes (issues de `parseScenes`) et les plotlines
 * (issues de `parsePlotlines`), et produit une grille avec :
 * - une ligne par scène, dans l'ordre fourni (les scènes sont déjà triées) ;
 * - une cellule par fil, dans l'ordre des plotlines ;
 * - les cellules vides sont présentes avec `text === ""` (pas undefined).
 *
 * Les plotlines d'une scène qui ne sont pas dans la config sont ignorées
 * silencieusement (SPEC AC-02.6 : "ignorées silencieusement").
 *
 * Voir docs/SPEC.md (US-02, AC-02.1 à AC-02.6).
 */

/**
 * Construit le GridModel à partir des scènes et des plotlines.
 */
export function buildGrid(
  scenes: readonly Scene[],
  plotlines: readonly Plotline[],
): GridModel {
  const rows = scenes.map((scene) => buildRow(scene, plotlines));
  return { plotlines, rows };
}

function buildRow(
  scene: Scene,
  plotlines: readonly Plotline[],
): GridRow {
  const cells: Record<PlotlineId, GridCell> = {};
  for (const plotline of plotlines) {
    const text = scene.plotlines[plotline.id] ?? "";
    cells[plotline.id] = { scene: scene.path, plotline: plotline.id, text };
  }
  return { scene, cells };
}

/**
 * Construit le chemin de clé frontmatter pour un beat donné.
 *
 * Ex : `plotlines.romance` pour la scène `01.md` et le fil `romance`.
 * Utilisé par la couche d'écriture (US-03) pour réécrire le frontmatter.
 */
export function cellFrontmatterPath(plotlineId: PlotlineId): string {
  return `plotlines.${plotlineId}`;
}

/**
 * Renvoie la scène correspondant à un chemin donné dans le GridModel.
 */
export function findSceneByPath(
  grid: GridModel,
  path: ScenePath,
): Scene | undefined {
  return grid.rows.find((row) => row.scene.path === path)?.scene;
}
