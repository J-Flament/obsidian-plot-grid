import type { Plotline, PlotlineId, Scene } from "./types";

/**
 * Détecte les fils narratifs utilisés dans une liste de scènes (UX-03).
 *
 * Utilisé par le bouton « Créer la note de config » pour pré-remplir la note
 * Plotlines avec les fils déjà présents dans les scènes (clés `plotline-xxx`
 * du frontmatter). Aligné avec la philosophie pantser : on structure a posteriori.
 *
 * Le module ne dépend pas de l'API Obsidian.
 */

/** Palette par défaut : 8 couleurs distinctes qui rendent bien en clair/sombre. */
const DEFAULT_PALETTE = [
  "#e05c5c", // rouge
  "#5c9ee0", // bleu
  "#5ce08a", // vert
  "#e0c95c", // jaune
  "#9e5ce0", // violet
  "#e08a5c", // orange
  "#5ce0d4", // turquoise
  "#c95ce0", // magenta
];

/**
 * Capitalise la première lettre d'un id pour générer un `name` par défaut.
 * Ex: "romance" → "Romance", "arc_perso" → "Arc_perso".
 */
function capitalize(id: string): string {
  if (id.length === 0) return id;
  return id.charAt(0).toUpperCase() + id.slice(1);
}

/**
 * Détecte les fils narratifs présents dans les scènes.
 *
 * @param scenes Scènes à scanner (typiquement issues de `parseScenes`).
 * @returns Liste de `Plotline` :
 *   - `id` = l'id trouvé dans les clés `plotline-xxx` ;
 *   - `name` = l'id capitalisé (l'utilisateur·ice peut renommer ensuite) ;
 *   - `color` = couleur de la palette, tournante (palette[i % palette.length]).
 *
 * Ordre : ordre de **première apparition** dans les scènes (scènes triées par
 * `parseScenes`, donc cohérent avec l'ordre du manuscrit).
 *
 * Renvoie une liste vide si aucune scène n'a de plotline.
 */
export function detectPlotlines(scenes: readonly Scene[]): Plotline[] {
  const seen = new Set<PlotlineId>();
  const orderedIds: PlotlineId[] = [];

  for (const scene of scenes) {
    for (const id of Object.keys(scene.plotlines)) {
      if (!seen.has(id)) {
        seen.add(id);
        orderedIds.push(id);
      }
    }
  }

  return orderedIds.map((id, idx) => ({
    id,
    name: capitalize(id),
    color: DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length],
  }));
}
