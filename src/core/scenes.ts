import { parseFrontmatter, serializeFrontmatter } from "./frontmatter";
import type { PlotlineId, Scene, ScenePath } from "./types";

/**
 * Lecture et normalisation des scènes du dossier manuscrit.
 *
 * Une scène = une note markdown dont le frontmatter porte potentiellement
 * un objet `plotlines` (clé = id du fil, valeur = texte du beat). Cette fonction
 * transforme une liste de fichiers bruts en `Scene[]` trié et prêt à être
 * consommé par `grid.ts`.
 *
 * Le module ne dépend pas de l'API Obsidian : il accepte les contenus déjà lus
 * par l'appelant, ce qui le rend 100 % testable.
 *
 * Voir :
 * - docs/SPEC.md (US-02, AC-02.5 pour les scènes sans plotlines)
 * - docs/TECHNICAL.md (modèle de données)
 * - docs/adr/0001-donnees-en-markdown.md
 */

/** Entrée brute : chemin + contenu markdown d'une note du dossier manuscrit. */
export interface SceneFile {
  readonly path: ScenePath;
  readonly content: string;
}

/**
 * Transforme une liste de fichiers en `Scene[]` trié par chemin.
 *
 * - Tri par ordre alphabétique du chemin (SPEC AC-02.2 ; Q-04 sur le tri
 *   naturel est ouvert mais non tranché pour le MVP).
 * - Une scène sans frontmatter `plotlines` a `plotlines` vide (AC-02.5).
 * - Une scène avec frontmatter invalide a `plotlines` vide (et pourra être
 *   signalée plus tard par la couche UI via le champ `valid` de ParsedNote).
 * - Si `plotlines` n'est pas un objet (ex: un tableau, une chaîne), on l'ignore
 *   silencieusement et `plotlines` est vide.
 */
export function parseScenes(files: readonly SceneFile[]): Scene[] {
  return files
    .map(toScene)
    // Tri naturel (Q-04 de la SPEC) : `numeric: true` fait que "01-" < "02-"
    // < "10-" même si certains environnements font du tri alphabétique pur.
    // Cohérent avec l'usage Word-Smith (préfixes numériques de fichiers).
    .sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }));
}

function toScene(file: SceneFile): Scene {
  const parsed = parseFrontmatter(file.content);

  const title = typeof parsed.frontmatter.title === "string"
    ? parsed.frontmatter.title
    : undefined;

  return {
    path: file.path,
    title,
    plotlines: extractPlotlines(parsed.frontmatter),
  };
}

/**
 * Modifie le texte d'un beat dans une note markdown.
 *
 * Renvoie la note avec le frontmatter mis à jour :
 * - si `text` n'est pas vide, `frontmatter.plotlines[plotlineId] = text`
 *   (en créant l'objet `plotlines` s'il n'existait pas) ;
 * - si `text` est vide, supprime la clé `plotlineId` de `frontmatter.plotlines`
 *   (et supprime `plotlines` lui-même s'il devient vide).
 *
 * Le corps markdown et les autres clés du frontmatter sont préservés.
 *
 * Utilisé par la couche UI (GridView) pour éditer une cellule de la grille
 * via `vault.process` (SPEC US-03, AC-03.2 à AC-03.7).
 *
 * @param note Contenu markdown brut de la note à modifier.
 * @param plotlineId Id du fil concerné.
 * @param text Nouveau texte du beat. Chaîne vide → supprimer le beat.
 * @returns La note modifiée. Si la note n'avait pas de frontmatter valide,
 *   un frontmatter est créé.
 */
export function setSceneBeat(
  note: string,
  plotlineId: PlotlineId,
  text: string,
): string {
  const parsed = parseFrontmatter(note);
  const key = `${PLOTLINE_KEY_PREFIX}${plotlineId}`;

  // Cas 1 : on a un Document original → on le modifie en place pour préserver
  // le formatage des autres clés (quotes, ordre, commentaires). C'est la voie
  // privilégiée pour TECH-01.
  if (parsed.document) {
    if (text.length === 0) {
      parsed.document.delete(key);
    } else {
      parsed.document.set(key, text);
    }
    return serializeFrontmatter(parsed.document, parsed.frontmatter, parsed.body);
  }

  // Cas 2 : pas de Document (note sans frontmatter, ou YAML invalide).
  // On reconstruit un frontmatter à partir de l'objet frontmatter existant.
  const fm: Record<string, unknown> = { ...parsed.frontmatter };
  if (text.length === 0) {
    delete fm[key];
  } else {
    fm[key] = text;
  }
  return serializeFrontmatter(null, fm, parsed.body);
}

/** Préfixe des clés de beat dans le frontmatter. Voir ADR 0003. */
const PLOTLINE_KEY_PREFIX = "plotline-";

/**
 * Extrait les beats d'une scène depuis le frontmatter.
 *
 * Format (ADR 0003) : clés plates `plotline-{filId}` au niveau racine du
 * frontmatter, une par fil narratif présent dans la scène.
 *
 *   plotline-romance: "Première rencontre"
 *   plotline-enquete: "Indice volé"
 *
 * Les autres clés (title, tags...) sont ignorées. Les clés `plotline-` dont
 * la valeur n'est pas une chaîne sont ignorées silencieusement.
 */
function extractPlotlines(
  frontmatter: Record<string, unknown>,
): Record<PlotlineId, string> {
  const result: Record<PlotlineId, string> = {};
  for (const [key, value] of Object.entries(frontmatter)) {
    if (key.startsWith(PLOTLINE_KEY_PREFIX) && typeof value === "string") {
      const id = key.slice(PLOTLINE_KEY_PREFIX.length);
      if (id.length > 0) {
        result[id] = value;
      }
    }
  }
  return result;
}
