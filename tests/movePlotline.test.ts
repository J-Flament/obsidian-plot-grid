import { describe, it, expect } from "vitest";
import { parseFrontmatter } from "../src/core/frontmatter";
import { movePlotline } from "../src/core/plotlineEditor";

/**
 * Tests de movePlotline : réordonne la liste plotlines dans la note Plotlines.
 *
 * Cas couverts :
 * - monter un fil (swap avec le précédent)
 * - descendre un fil (swap avec le suivant)
 * - monter le premier fil (no-op)
 * - descendre le dernier fil (no-op)
 * - rejeter un fil inexistant
 * - préserve le formatage des autres fils (ADR 0005)
 */
describe("movePlotline", () => {
  const note3 = `---
plotlines:
  - id: romance
    name: Romance
    color: "#e05c5c"
  - id: enquete
    name: Enquête
    color: "#5c9ee0"
  - id: mystere
    name: Mystère
    color: "#9e5ce0"
---
Corps.`;

  it("monte un fil (swap avec le précédent)", () => {
    const updated = movePlotline(note3, "enquete", "up");
    const reparsed = parseFrontmatter(updated);
    expect(reparsed.frontmatter).toEqual({
      plotlines: [
        { id: "enquete", name: "Enquête", color: "#5c9ee0" },
        { id: "romance", name: "Romance", color: "#e05c5c" },
        { id: "mystere", name: "Mystère", color: "#9e5ce0" },
      ],
    });
  });

  it("descend un fil (swap avec le suivant)", () => {
    const updated = movePlotline(note3, "enquete", "down");
    const reparsed = parseFrontmatter(updated);
    expect(reparsed.frontmatter).toEqual({
      plotlines: [
        { id: "romance", name: "Romance", color: "#e05c5c" },
        { id: "mystere", name: "Mystère", color: "#9e5ce0" },
        { id: "enquete", name: "Enquête", color: "#5c9ee0" },
      ],
    });
  });

  it("monter le premier fil est un no-op", () => {
    const updated = movePlotline(note3, "romance", "up");
    expect(updated).toBe(note3);
  });

  it("descendre le dernier fil est un no-op", () => {
    const updated = movePlotline(note3, "mystere", "down");
    expect(updated).toBe(note3);
  });

  it("rejette un fil inexistant", () => {
    expect(() => movePlotline(note3, "introuvable", "up")).toThrow(/introuvable|existe/i);
  });

  it("rejette une note sans plotlines valide", () => {
    const note = `---\ntitle: X\n---\nCorps.`;
    expect(() => movePlotline(note, "romance", "up")).toThrow(/introuvable|pas une liste/i);
  });
});
