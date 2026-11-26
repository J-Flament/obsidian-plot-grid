/**
 * Types partagés par le cœur (`src/core/`) et la couche UI.
 *
 * Ces types décrivent le modèle de données métier du plugin. Ils sont délibérément
 * libres de toute dépendance à l'API Obsidian : ils représentent des structures
 * de données pures (frontmatter dé-sérialisé, modèle de grille...).
 *
 * Voir docs/SPEC.md (glossaire) et docs/TECHNICAL.md (modèle de données).
 */

/** Identifiant interne stable d'un fil narratif. Snake-case. Ex: "romance". */
export type PlotlineId = string;

/** Définition d'un fil narratif, lue dans la `Plotlines note` (frontmatter). */
export interface Plotline {
  readonly id: PlotlineId;
  readonly name: string;
  readonly color: string; // hex, ex: "#e05c5c"
}

/** Chemin d'une note de scène dans le vault (relatif à la racine du vault). */
export type ScenePath = string;

/** Une scène, déjà parsée depuis son frontmatter. */
export interface Scene {
  readonly path: ScenePath;
  readonly title: string | undefined;
  /**
   * Contenu des cellules de la scène : clé = id du fil, valeur = texte du beat.
   * Une scène sans aucun beat a `plotlines` vide.
   */
  readonly plotlines: Readonly<Record<PlotlineId, string>>;
}

/** Une cellule de la grille (intersection scène × fil). */
export interface GridCell {
  readonly scene: ScenePath;
  readonly plotline: PlotlineId;
  readonly text: string; // chaîne vide = cellule vide
}

/** Ligne de la grille = une scène, avec une cellule par fil (m ême si vide). */
export interface GridRow {
  readonly scene: Scene;
  readonly cells: Readonly<Record<PlotlineId, GridCell>>;
}

/** Grille complète, prête à être affichée. */
export interface GridModel {
  readonly plotlines: readonly Plotline[];
  readonly rows: readonly GridRow[];
}
