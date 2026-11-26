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

  // Pour l'instant, on parse le YAML à la main pour les cas simples.
  // Une vraie implémentation utilisera `js-yaml` (ajouté en dépendance plus tard).
  const yamlText = match[1];
  const body = match[2];
  const frontmatter = parseSimpleYaml(yamlText);

  return { frontmatter, body };
}

/**
 * Parseur YAML minimal : gère les paires `clé: valeur` simples (chaînes non quotées).
 *
 * Cette implémentation volontairement limitée couvre le premier test. On la
 * remplacera par `js-yaml` au prochain cycle, quand on aura un test qui nécessite
 * les tableaux et objets imbriqués.
 */
function parseSimpleYaml(yaml: string): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const line of yaml.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx === -1) continue;
    const key = trimmed.slice(0, colonIdx).trim();
    const value = trimmed.slice(colonIdx + 1).trim();
    result[key] = value;
  }
  return result;
}
