import { YAMLMap, YAMLSeq, type Document } from "yaml";
import { parseFrontmatter, serializeFrontmatter } from "./frontmatter";
import type { Plotline, PlotlineId } from "./types";

/**
 * Édition de la note de configuration des fils narratifs.
 *
 * Trois opérations (UX-01) :
 * - `addPlotline` : ajoute un fil à la note Plotlines.
 * - `updatePlotline` : modifie un fil existant (id, name, color).
 * - `removePlotline` : supprime un fil.
 *
 * Toutes utilisent le `Document` YAML (cf. ADR 0005) pour préserver le
 * formatage existant (quotes, ordre, commentaires) des autres fils.
 *
 * Validation :
 * - `id` en snake_case (`^[a-z][a-z0-9_]*$`), comme dans `parsePlotlines`.
 * - Pas de doublon d'id (à l'ajout, ou au changement d'id).
 * - La note doit avoir une clé `plotlines` qui est une liste (sinon erreur).
 *
 * Le module ne dépend pas de l'API Obsidian.
 */

/** Entrée pour l'ajout ou la modification d'un fil. */
export interface PlotlineInput {
  readonly id: PlotlineId;
  readonly name: string;
  readonly color: string;
}

/** Regex de validation d'id, identique à `parsePlotlines`. */
const ID_PATTERN = /^[a-z][a-z0-9_]*$/;

function validateId(id: string): void {
  if (!ID_PATTERN.test(id)) {
    throw new Error(
      `\`id\` "${id}" invalide (snake_case : lettres minuscules, chiffres, _ ; doit commencer par une lettre).`,
    );
  }
}

function validateName(name: string): void {
  if (name.length === 0) {
    throw new Error("`name` ne peut pas être vide.");
  }
}

function validateColor(color: string): void {
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color)) {
    throw new Error(`\`color\` "${color}" invalide (format hex #RGB ou #RRGGBB).`);
  }
}

/** Récupère la liste `plotlines` d'un Document, en la créant si absente. */
function getOrCreatePlotlinesSeq(doc: Document | null): YAMLSeq | null {
  if (!doc) return null;
  let seq = doc.get("plotlines");
  if (!seq) {
    // Crée une séquence YAML vide (pas un Array JS natif, sinon items est undefined).
    seq = new YAMLSeq();
    doc.set("plotlines", seq);
  }
  return seq as YAMLSeq;
}

/**
 * Ajoute un fil à la note Plotlines. Rejette si l'id est en doublon ou invalide.
 */
export function addPlotline(note: string, input: PlotlineInput): string {
  validateId(input.id);
  validateName(input.name);
  validateColor(input.color);

  const parsed = parseFrontmatter(note);
  const doc = parsed.document;

  if (!doc) {
    throw new Error("Note Plotlines invalide (frontmatter illisible).");
  }

  // Vérifie le doublon.
  const existing = (parsed.frontmatter.plotlines as Plotline[] | undefined) ?? [];
  if (existing.some((p) => p.id === input.id)) {
    throw new Error(`\`id\` "${input.id}" en doublon : ce fil existe déjà.`);
  }

  // Récupère ou crée la séquence.
  const seq = getOrCreatePlotlinesSeq(doc);
  if (!seq) {
    throw new Error("Clé `plotlines` n'est pas une liste dans la note de config.");
  }

  // Construit la nouvelle entrée comme une YAMLMap pour préserver le style.
  const newEntry = new YAMLMap();
  newEntry.set("id", input.id);
  newEntry.set("name", input.name);
  newEntry.set("color", input.color);
  seq.add(newEntry);

  return serializeFrontmatter(doc, parsed.frontmatter, parsed.body);
}

/**
 * Modifie un fil existant. Rejette si le fil n'existe pas, ou si le nouvel
 * id est en doublon avec un autre fil.
 */
export function updatePlotline(
  note: string,
  oldId: PlotlineId,
  input: PlotlineInput,
): string {
  validateId(input.id);
  validateName(input.name);
  validateColor(input.color);

  const parsed = parseFrontmatter(note);
  const doc = parsed.document;
  if (!doc) {
    throw new Error("Note Plotlines invalide (frontmatter illisible).");
  }

  const seq = doc.get("plotlines");
  if (!seq || !(seq instanceof YAMLSeq)) {
    throw new Error("Clé `plotlines` n'est pas une liste dans la note de config.");
  }

  const items = seq.items as YAMLMap[];
  const targetIndex = items.findIndex((item) => item.get("id") === oldId);
  if (targetIndex === -1) {
    throw new Error(`Fil "${oldId}" introuvable dans la note de config.`);
  }

  // Vérifie le doublon d'id (sauf pour le fil lui-même).
  if (input.id !== oldId) {
    const exists = items.some((item) => item.get("id") === input.id);
    if (exists) {
      throw new Error(`\`id\` "${input.id}" en doublon : un autre fil a déjà cet id.`);
    }
  }

  // Met à jour les trois champs. Préserve le reste du formatage.
  const target = items[targetIndex];
  target.set("id", input.id);
  target.set("name", input.name);
  target.set("color", input.color);

  return serializeFrontmatter(doc, parsed.frontmatter, parsed.body);
}

/**
 * Supprime un fil existant. Rejette si le fil n'existe pas.
 *
 * NB : ne supprime PAS les `plotline-{id}` des scènes — c'est volontaire
 * (l'utilisateur·ice peut vouloir récupérer les beats). On peut fournir
 * une option de nettoyage plus tard.
 */
export function removePlotline(note: string, id: PlotlineId): string {
  const parsed = parseFrontmatter(note);
  const doc = parsed.document;
  if (!doc) {
    throw new Error("Note Plotlines invalide (frontmatter illisible).");
  }

  const seq = doc.get("plotlines");
  if (!seq || !(seq instanceof YAMLSeq)) {
    throw new Error("Clé `plotlines` n'est pas une liste dans la note de config.");
  }

  const items = seq.items as YAMLMap[];
  const targetIndex = items.findIndex((item) => item.get("id") === id);
  if (targetIndex === -1) {
    throw new Error(`Fil "${id}" introuvable dans la note de config.`);
  }

  items.splice(targetIndex, 1);

  // Si la liste devient vide, on supprime la clé plotlines pour ne pas
  // laisser une liste vide dans le frontmatter.
  if (items.length === 0) {
    doc.delete("plotlines");
  }

  return serializeFrontmatter(doc, parsed.frontmatter, parsed.body);
}

/** Direction de déplacement d'un fil dans la liste plotlines (UX-06). */
export type MoveDirection = "up" | "down";

/**
 * Réordonne un fil dans la liste `plotlines` de la note Plotlines (UX-06).
 *
 * - `up` : swap avec le fil précédent (no-op si déjà premier).
 * - `down` : swap avec le fil suivant (no-op si déjà dernier).
 *
 * Préserve le formatage des autres fils (ADR 0005) via la manipulation du
 * Document YAML.
 */
export function movePlotline(note: string, id: PlotlineId, direction: MoveDirection): string {
  const parsed = parseFrontmatter(note);
  const doc = parsed.document;
  if (!doc) {
    throw new Error("Note Plotlines invalide (frontmatter illisible).");
  }

  const seq = doc.get("plotlines");
  if (!(seq instanceof YAMLSeq)) {
    throw new Error("Clé `plotlines` n'est pas une liste dans la note de config.");
  }

  const items = seq.items as YAMLMap[];
  const idx = items.findIndex((item) => item.get("id") === id);
  if (idx === -1) {
    throw new Error(`Fil "${id}" introuvable dans la note de config.`);
  }

  const targetIdx = direction === "up" ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= items.length) {
    // No-op : on renvoie la note inchangée.
    return note;
  }

  // Swap les deux items. On manipule le tableau items en place (YAMLSeq.items
  // est mutable), ce qui préserve le formatage des items eux-mêmes.
  const tmp = items[idx];
  items[idx] = items[targetIdx];
  items[targetIdx] = tmp;

  return serializeFrontmatter(doc, parsed.frontmatter, parsed.body);
}
