import { load as yamlLoad } from "js-yaml";

/**
 * Parseur / sérialiseur de frontmatter YAML.
 *
 * Le frontmatter est le bloc YAML en tête d'une note markdown Obsidian, délimité
 * par deux lignes `---`. Cette couche est critique : c'est elle qui lit et écrit
 * les métadonnées des scènes (clé `plotlines`) sans corrompre le corps markdown.
 *
 * Le module ne dépend pas de l'API Obsidian. Il accepte et renvoie des chaînes
 * de caractères, ce qui le rend 100 % testable en TDD.
 *
 * Voir :
 * - docs/SPEC.md (US-03 pour l'écriture des cellules)
 * - docs/TECHNICAL.md (modèle de données, risques liés à la réécriture)
 * - docs/adr/0001-donnees-en-markdown.md
 */

/**
 * Résultat du parsing d'une note markdown.
 */
export interface ParsedNote {
  /** Contenu du frontmatter désérialisé en objet. `{}` si pas de frontmatter. */
  readonly frontmatter: Record<string, unknown>;
  /** Corps markdown de la note (tout ce qui suit le frontmatter). */
  readonly body: string;
}

/**
 * Extrait et parse le frontmatter d'une note markdown.
 *
 * Format attendu :
 * ```
 * ---
 * title: ...
 * plotlines: ...
 * ---
 * Corps de la note.
 * ```
 *
 * Si la note n'a pas de frontmatter, renvoie `{ frontmatter: {}, body: note }`.
 *
 * @param note Le contenu markdown brut d'une note.
 */
export function parseFrontmatter(note: string): ParsedNote {
  const match = note.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { frontmatter: {}, body: note };
  }

  const yamlText = match[1];
  // Convention : `body` ne contient pas le saut de ligne qui sépare le
  // frontmatter du corps. On le strippe explicitement pour éviter de propager
  // ce détail dans toutes les opérations aval (comparaisons, réécriture).
  const body = match[2].replace(/^\n/, "");

  let frontmatter: Record<string, unknown>;
  try {
    const parsed = yamlLoad(yamlText);
    frontmatter = parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    // YAML invalide : on renvoie un frontmatter vide pour ne pas planter la grille.
    // L'appelant pourra décider de signaler la note comme "frontmatter illisible".
    frontmatter = {};
  }

  return { frontmatter, body };
}
