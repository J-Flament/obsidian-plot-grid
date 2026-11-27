import { parseDocument, Document } from "yaml";

/**
 * Parseur / sérialiseur de frontmatter YAML.
 *
 * Le frontmatter est le bloc YAML en tête d'une note markdown Obsidian, délimité
 * par deux lignes `---`. Cette couche est critique : c'est elle qui lit et écrit
 * les métadonnées des scènes (clés `plotline-*`) sans corrompre le corps markdown.
 *
 * Le module ne dépend pas de l'API Obsidian. Il accepte et renvoie des chaînes
 * de caractères, ce qui le rend 100 % testable en TDD.
 *
 * Implémentation : utilise le package `yaml` (eemeli/yaml) plutôt que `js-yaml`,
 * car il préserve le formatage source (quotes, ordre des clés, commentaires)
 * via l'AST `Document`. Voir ADR 0005 (à rédiger).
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
  /**
   * Document YAML parsé. Muté par les opérations d'écriture (setSceneBeat).
   * `null` si la note n'avait pas de frontmatter ou si le YAML était invalide.
   */
  readonly document: Document | null;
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
 * plotline-xxx: ...
 * ---
 * Corps de la note.
 * ```
 *
 * Si la note n'a pas de frontmatter, renvoie un `ParsedNote` avec `document: null`
 * et `body = note`.
 *
 * @param note Le contenu markdown brut d'une note.
 */
export function parseFrontmatter(note: string): ParsedNote {
  const match = note.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { document: null, frontmatter: {}, body: note, valid: true };
  }

  const yamlText = match[1];
  // Convention : `body` ne contient pas le saut de ligne qui sépare le
  // frontmatter du corps. On le strippe explicitement pour éviter de propager
  // ce détail dans toutes les opérations aval (comparaisons, réécriture).
  const body = match[2].replace(/^\n/, "");

  let document: Document | null;
  let frontmatter: Record<string, unknown>;
  let valid = true;
  try {
    document = parseDocument(yamlText);
    if (document.errors.length > 0) {
      // Erreurs de parse YAML.
      document = null;
      frontmatter = {};
      valid = false;
    } else {
      const parsed: unknown = document.toJS();
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        frontmatter = parsed as Record<string, unknown>;
      } else {
        // YAML valide mais pas un objet (ex: juste une chaîne, un tableau, un nombre).
        document = null;
        frontmatter = {};
        valid = false;
      }
    }
  } catch {
    // Cas défensif : parseDocument ne devrait pas jeter, mais par sécurité.
    document = null;
    frontmatter = {};
    valid = false;
  }

  return { document, frontmatter, body, valid };
}

/**
 * Reconstruit une note markdown à partir d'un Document YAML et d'un corps.
 *
 * Inverse de `parseFrontmatter` : le round-trip parse → modify → serialize doit
 * être stable, et préserve le formatage source (quotes, ordre des clés) quand
 * le `Document` original est réutilisé.
 *
 * @param document Document YAML (issu de parseFrontmatter). Peut être `null`
 *   si la note n'avait pas de frontmatter valide — dans ce cas un nouveau
 *   document est créé.
 * @param frontmatter Objet frontmatter modifié. Sert de source si `document`
 *   est null (fallback sans préservation du formatage).
 * @param body Corps markdown de la note.
 */
export function serializeFrontmatter(
  document: Document | null,
  frontmatter: Record<string, unknown>,
  body: string,
): string {
  if (Object.keys(frontmatter).length === 0 && !document) {
    return body;
  }

  let doc: Document;
  if (document) {
    doc = document;
  } else {
    // Pas de document original : on en crée un neuf à partir du frontmatter.
    // Pas de préservation du formatage dans ce cas (note sans frontmatter
    // initial, ou YAML invalide — on repart de zéro).
    doc = new Document(frontmatter);
  }

  const yaml = doc.toString().trimEnd();
  return `---\n${yaml}\n---\n${body}`;
}
