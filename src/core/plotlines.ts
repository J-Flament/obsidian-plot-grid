import type { ParsedNote } from "./frontmatter";
import type { Plotline, PlotlineId } from "./types";

/**
 * Parseur / validateur de la note de configuration des fils narratifs.
 *
 * La `Plotlines note` (chemin configurable) contient un frontmatter avec une
 * clé `plotlines` (liste d'objets `id`/`name`/`color`). `parsePlotlines` valide
 * cette structure et renvoie un `Plotline[]` exploitable par le reste du plugin.
 *
 * Le module ne dépend pas de l'API Obsidian.
 *
 * Voir :
 * - docs/SPEC.md (US-04, AC-04.6)
 * - docs/TECHNICAL.md (modèle de données)
 */

/**
 * Résultat du parsing de la note de config.
 */
export interface ParsedPlotlines {
  /** Liste des fils valides. Peut être vide si tout est cassé. */
  readonly plotlines: readonly Plotline[];
  /**
   * Erreurs de validation détectées. Vide si tout allait bien.
   * L'appelant peut afficher ces messages à l'utilisateur (SPEC AC-04.6).
   */
  readonly errors: readonly string[];
}

/**
 * Valide et normalise un `ParsedNote` en `Plotline[]`.
 *
 * Erreurs non fatales : on renvoie les fils qu'on a pu valider + une liste
 * d'erreurs pour ceux qui posent problème. Une erreur fatale (note sans
 * frontmatter valide, clé `plotlines` absente) renvoie un tableau vide et
 * un message explicite dans `errors`.
 */
export function parsePlotlines(note: ParsedNote): ParsedPlotlines {
  if (!note.valid) {
    return {
      plotlines: [],
      errors: ["Le frontmatter de la note de config est invalide."],
    };
  }

  const raw = note.frontmatter.plotlines;
  if (!Array.isArray(raw)) {
    return {
      plotlines: [],
      errors: ["Clé `plotlines` absente ou pas une liste dans la note de config."],
    };
  }

  const plotlines: Plotline[] = [];
  const errors: string[] = [];
  const seenIds = new Set<PlotlineId>();

  raw.forEach((entry, idx) => {
    const lineLabel = `fils #${idx + 1}`;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      errors.push(`${lineLabel} : n'est pas un objet.`);
      return;
    }
    const e = entry as Record<string, unknown>;

    // id
    const id = e.id;
    if (typeof id !== "string" || id.length === 0) {
      errors.push(`${lineLabel} : \`id\` manquant ou vide.`);
      return;
    }
    if (!/^[a-z][a-z0-9_]*$/.test(id)) {
      errors.push(
        `${lineLabel} : \`id\` "${id}" invalide (snake_case : lettres minuscules, chiffres, _ ; doit commencer par une lettre).`,
      );
      return;
    }
    if (seenIds.has(id)) {
      errors.push(`${lineLabel} : \`id\` "${id}" en doublon.`);
      return;
    }

    // name
    const name = e.name;
    if (typeof name !== "string" || name.length === 0) {
      errors.push(`${lineLabel} : \`name\` manquant ou vide.`);
      return;
    }

    // color
    const color = e.color;
    if (typeof color !== "string" || !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color)) {
      errors.push(
        `${lineLabel} : \`color\` "${String(color)}" invalide (format hex #RGB ou #RRGGBB).`,
      );
      return;
    }

    seenIds.add(id);
    plotlines.push({ id, name, color });
  });

  return { plotlines, errors };
}
