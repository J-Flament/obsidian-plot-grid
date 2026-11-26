import { load as yamlLoad, dump as yamlDump } from "js-yaml";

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
  /** Contenu du frontmatter désérialisé en objet. `{}` si pas de frontmatter ou YAML invalide. */
  readonly frontmatter: Record<string, unknown>;
  /** Corps markdown de la note (tout ce qui suit le frontmatter). */
  readonly body: string;
  /**
   * `true` si la note n'avait pas de frontmatter, ou si le YAML était valide.
   * `false` si un bloc frontmatter était présent mais que le YAML était invalide.
   * L'appelant peut utiliser ce flag pour signaler la note comme « illisible ».
   */
  readonly valid: boolean;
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
    return { frontmatter: {}, body: note, valid: true };
  }

  const yamlText = match[1];
  // Convention : `body` ne contient pas le saut de ligne qui sépare le
  // frontmatter du corps. On le strippe explicitement pour éviter de propager
  // ce détail dans toutes les opérations aval (comparaisons, réécriture).
  const body = match[2].replace(/^\n/, "");

  let frontmatter: Record<string, unknown>;
  let valid = true;
  try {
    const parsed = yamlLoad(yamlText);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      frontmatter = parsed as Record<string, unknown>;
    } else {
      // YAML valide mais pas un objet (ex: juste une chaîne, un tableau, un nombre).
      // Cas théoriquement possible mais peu utile ; on traite comme invalide.
      frontmatter = {};
      valid = false;
    }
  } catch {
    // YAML invalide : on renvoie un frontmatter vide pour ne pas planter la grille.
    // L'appelant pourra décider de signaler la note comme "frontmatter illisible".
    frontmatter = {};
    valid = false;
  }

  return { frontmatter, body, valid };
}

/**
 * Reconstruit une note markdown à partir d'un frontmatter et d'un corps.
 *
 * Inverse de `parseFrontmatter` : le round-trip parse → serialize → parse doit
 * être stable (à l'exception des détails de formatage YAML que js-yaml peut
 * normaliser, ex: ordre des clés).
 *
 * @param frontmatter Objet à sérialiser en YAML. Un objet vide ne produit pas de
 *   bloc frontmatter (renvoie juste le body).
 * @param body Corps markdown de la note.
 */
export function serializeFrontmatter(
  frontmatter: Record<string, unknown>,
  body: string,
): string {
  if (Object.keys(frontmatter).length === 0) {
    return body;
  }
  // yamlDump produit un YAML sans le trailing newline final. On l'ajoute pour
  // respecter le format `---\n<yaml>\n---\n<body>`.
  // lineWidth: -1 désactive le wrapping (sinon js-yaml coupe les chaînes longues).
  const yaml = yamlDump(frontmatter, { lineWidth: -1 }).trimEnd();
  return `---\n${yaml}\n---\n${body}`;
}
