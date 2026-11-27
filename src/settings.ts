/**
 * Réglages du plugin Plot Grid.
 *
 * Seuls deux réglages pour la v0.1 (cf. SPEC AC-04.2 et AC-04.3) :
 * - `manuscriptFolder` : chemin du dossier manuscrit, relatif à la racine
 *   du vault. Contient les notes de scènes.
 * - `plotlinesNotePath` : chemin de la note de config des fils narratifs,
 *   relatif à la racine du vault. Porte le frontmatter `plotlines`.
 *
 * Voir :
 * - docs/SPEC.md (US-04, AC-04.x)
 * - docs/TECHNICAL.md (réglages stockés dans data.json, pas dans le markdown)
 * - docs/adr/0001-donnees-en-markdown.md
 */

/** Réglages persistés du plugin (dans data.json). */
export interface PlotGridSettings {
  /** Chemin du dossier manuscrit, relatif à la racine du vault. Ex: "Roman/Chapitres". */
  manuscriptFolder: string;
  /** Chemin de la note de config des fils narratifs. Ex: "Roman/Plotlines.md". */
  plotlinesNotePath: string;
}

/** Valeurs par défaut appliquées quand le plugin est installé sans réglages. */
export const DEFAULT_SETTINGS: PlotGridSettings = {
  manuscriptFolder: "",
  plotlinesNotePath: "Plotlines.md",
};
