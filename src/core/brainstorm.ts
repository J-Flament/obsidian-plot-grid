import { parseFrontmatter, serializeFrontmatter } from "./frontmatter";
import { parsePlotlines } from "./plotlines";
import { YAMLMap, YAMLSeq } from "yaml";
import type { Plotline, PlotlineId } from "./types";

/**
 * Édition des brainstorms standalone (jalon 6).
 *
 * Un brainstorm est une note markdown avec :
 * - `type: plot-grid-brainstorm`
 * - `plotlines`: liste locale de {id, name, color}
 * - `beats`: liste de {id, plotline, text} où `plotline` référence un id local
 *
 * Le module ne dépend pas de l'API Obsidian. Il utilise le `Document` YAML
 * pour préserver le formatage (ADR 0005).
 *
 * Voir :
 * - docs/SPEC-jalon6.md
 * - docs/adr/0001-donnees-en-markdown.md
 * - docs/adr/0005-migration-yaml-package.md
 */

/** Type de note qui identifie un brainstorm (frontmatter `type`). */
export const BRAINSTORM_NOTE_TYPE = "plot-grid-brainstorm";

/** Un beat libre d'un brainstorm. */
export interface BrainstormBeat {
  readonly id: string;
  readonly plotline: PlotlineId;
  readonly text: string;
}

/** Résultat du parsing d'une note brainstorm. */
export interface ParsedBrainstorm {
  readonly valid: boolean;
  readonly errors: readonly string[];
  /** Titre optionnel du brainstorm. */
  readonly title: string | undefined;
  /** Fils narratifs locaux du brainstorm. */
  readonly plotlines: readonly Plotline[];
  /** Tous les beats (valides et orphelins). */
  readonly beats: readonly BrainstormBeat[];
  /** Sous-ensemble des beats dont le `plotline` ne correspond à aucun fil défini. */
  readonly orphanBeats: readonly BrainstormBeat[];
}

/**
 * Parse une note markdown en brainstorm.
 *
 * Renvoie `valid: false` si la note n'est pas un brainstorm (pas de
 * `type: plot-grid-brainstorm`) ou si le YAML est invalide.
 */
export function parseBrainstorm(note: string): ParsedBrainstorm {
  const parsed = parseFrontmatter(note);
  if (!parsed.valid) {
    return {
      valid: false,
      errors: ["Frontmatter YAML invalide."],
      title: undefined,
      plotlines: [],
      beats: [],
      orphanBeats: [],
    };
  }

  const fm = parsed.frontmatter;
  if (fm.type !== BRAINSTORM_NOTE_TYPE) {
    return {
      valid: false,
      errors: [`Note sans type "${BRAINSTORM_NOTE_TYPE}" : pas un brainstorm.`],
      title: undefined,
      plotlines: [],
      beats: [],
      orphanBeats: [],
    };
  }

  // Réutilise parsePlotlines pour valider les plotlines locales.
  const plotlinesResult = parsePlotlines(parsed);
  const plotlines = plotlinesResult.plotlines;
  const plotlineIds = new Set(plotlines.map((p) => p.id));

  const title = typeof fm.title === "string" ? fm.title : undefined;

  // Parse la liste beats.
  const rawBeats = fm.beats;
  if (!Array.isArray(rawBeats)) {
    return {
      valid: true,
      errors: plotlinesResult.errors,
      title,
      plotlines,
      beats: [],
      orphanBeats: [],
    };
  }

  const beats: BrainstormBeat[] = [];
  const orphanBeats: BrainstormBeat[] = [];
  const errors = [...plotlinesResult.errors];
  const seenIds = new Set<string>();

  rawBeats.forEach((entry, idx) => {
    const lineLabel = `beat #${idx + 1}`;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      errors.push(`${lineLabel} : n'est pas un objet.`);
      return;
    }
    const e = entry as Record<string, unknown>;
    const id = e.id;
    const plotline = e.plotline;
    const text = e.text;

    if (typeof id !== "string" || id.length === 0) {
      errors.push(`${lineLabel} : \`id\` manquant ou vide.`);
      return;
    }
    if (seenIds.has(id)) {
      errors.push(`${lineLabel} : \`id\` "${id}" en doublon.`);
      return;
    }
    if (typeof plotline !== "string" || plotline.length === 0) {
      errors.push(`${lineLabel} : \`plotline\` manquant ou vide.`);
      return;
    }
    if (typeof text !== "string") {
      errors.push(`${lineLabel} : \`text\` manquant ou pas une chaîne.`);
      return;
    }

    seenIds.add(id);
    const beat = { id, plotline, text };
    beats.push(beat);
    if (!plotlineIds.has(plotline)) {
      orphanBeats.push(beat);
    }
  });

  return {
    valid: true,
    errors,
    title,
    plotlines,
    beats,
    orphanBeats,
  };
}

/**
 * Génère un id de beat incrémental : `beat-001`, `beat-002`, ...
 *
 * Trouve le numéro max parmi les ids existants (format `beat-NNN`) et
 * incrémente. Gère les trous (beat-001, beat-005 → beat-006).
 */
export function generateBeatId(existingBeats: readonly { id: string }[]): string {
  let max = 0;
  for (const beat of existingBeats) {
    const match = beat.id.match(/^beat-(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > max) max = n;
    }
  }
  return `beat-${String(max + 1).padStart(3, "0")}`;
}

/**
 * Ajoute un beat à un brainstorm.
 *
 * @param note Note brainstorm markdown.
 * @param plotline Id du fil auquel rattacher le beat.
 * @param text Texte libre du beat.
 * @returns La note modifiée.
 */
export function addBeat(note: string, plotline: PlotlineId, text: string): string {
  const parsed = parseBrainstorm(note);
  if (!parsed.valid) {
    throw new Error("Note brainstorm invalide.");
  }
  const newId = generateBeatId(parsed.beats);

  const frontmatter = parseFrontmatter(note);
  const doc = frontmatter.document;
  if (!doc) {
    throw new Error("Frontmatter illisible.");
  }

  // Récupère ou crée la séquence beats (YAMLSeq, pas un Array JS natif).
  let beatsSeq = doc.get("beats");
  if (!(beatsSeq instanceof YAMLSeq)) {
    beatsSeq = new YAMLSeq();
    doc.set("beats", beatsSeq);
  }
  const seq = beatsSeq as YAMLSeq;

  // Construit la nouvelle entrée comme une YAMLMap.
  const newEntry = new YAMLMap();
  newEntry.set("id", newId);
  newEntry.set("plotline", plotline);
  newEntry.set("text", text);
  seq.add(newEntry);

  return serializeFrontmatter(doc, frontmatter.frontmatter, frontmatter.body);
}

/**
 * Modifie le texte d'un beat existant.
 *
 * @param note Note brainstorm markdown.
 * @param beatId Id du beat à modifier.
 * @param text Nouveau texte.
 */
export function updateBeat(note: string, beatId: string, text: string): string {
  return mutateBeat(note, beatId, (entry) => {
    entry.set("text", text);
  });
}

/**
 * Supprime un beat existant.
 */
export function removeBeat(note: string, beatId: string): string {
  return mutateBeat(note, beatId, (_entry, items, idx) => {
    items.splice(idx, 1);
  });
}

/**
 * Helper : trouve un beat par id et applique une mutation sur le Document.
 */
function mutateBeat(
  note: string,
  beatId: string,
  mutate: (entry: YAMLMap, items: YAMLMap[], idx: number) => void,
): string {
  const frontmatter = parseFrontmatter(note);
  const doc = frontmatter.document;
  if (!doc) {
    throw new Error("Note brainstorm illisible.");
  }

  const beatsSeq = doc.get("beats");
  if (!(beatsSeq instanceof YAMLSeq)) {
    throw new Error(`Beat "${beatId}" introuvable (pas de liste beats).`);
  }

  const items = beatsSeq.items as YAMLMap[];
  const idx = items.findIndex((item) => item.get("id") === beatId);
  if (idx === -1) {
    throw new Error(`Beat "${beatId}" introuvable.`);
  }

  mutate(items[idx], items, idx);
  return serializeFrontmatter(doc, frontmatter.frontmatter, frontmatter.body);
}
