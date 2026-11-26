import { parseFrontmatter } from "./frontmatter";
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
    .sort((a, b) => a.path.localeCompare(b.path));
}

function toScene(file: SceneFile): Scene {
  const parsed = parseFrontmatter(file.content);

  const title = typeof parsed.frontmatter.title === "string"
    ? parsed.frontmatter.title
    : undefined;

  return {
    path: file.path,
    title,
    plotlines: extractPlotlines(parsed.frontmatter.plotlines),
  };
}

/**
 * Extrait l'objet `plotlines` du frontmatter d'une scène.
 *
 * Accepte uniquement un objet plain (Record<string, string>). Tout autre type
 * (tableau, chaîne, nombre) est ignoré et renvoie un objet vide.
 */
function extractPlotlines(
  raw: unknown,
): Record<PlotlineId, string> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }

  const result: Record<PlotlineId, string> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === "string") {
      result[key] = value;
    }
    // Les valeurs non-chaînes sont ignorées silencieusement pour le MVP.
  }
  return result;
}
