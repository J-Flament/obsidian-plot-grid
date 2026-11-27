import { describe, it, expect } from "vitest";
import {
  parseBrainstorm,
  addBeat,
  updateBeat,
  removeBeat,
  generateBeatId,
} from "../src/core/brainstorm";

/**
 * Tests du parseur / éditeur de brainstorms (jalon 6).
 *
 * Un brainstorm est une note markdown avec :
 * - type: plot-grid-brainstorm
 * - plotlines: [liste de {id, name, color}]
 * - beats: [liste de {id, plotline, text}]
 *
 * Cas couverts :
 * - parser un brainstorm valide
 * - brainstorm sans beats (vide mais valide)
 * - brainstorm sans plotlines (vide mais valide)
 * - note sans type brainstorm (pas un brainstorm)
 * - beat orphelin (plotline inexistante)
 * - addBeat : ajoute un beat avec id auto-généré
 * - updateBeat : modifie le texte d'un beat
 * - removeBeat : supprime un beat
 * - generateBeatId : incrémental, stable
 */
describe("parseBrainstorm", () => {
  it("parse un brainstorm valide avec plotlines et beats", () => {
    const note = `---
type: plot-grid-brainstorm
title: Brainstorm Acte I
plotlines:
  - id: romance
    name: Romance
    color: "#e05c5c"
beats:
  - id: beat-001
    plotline: romance
    text: "Première rencontre"
---
Corps libre.`;

    const result = parseBrainstorm(note);

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.title).toBe("Brainstorm Acte I");
    expect(result.plotlines).toEqual([
      { id: "romance", name: "Romance", color: "#e05c5c" },
    ]);
    expect(result.beats).toEqual([
      { id: "beat-001", plotline: "romance", text: "Première rencontre" },
    ]);
  });

  it("parse un brainstorm sans beats (vide mais valide)", () => {
    const note = `---
type: plot-grid-brainstorm
plotlines: []
beats: []
---
Corps.`;

    const result = parseBrainstorm(note);

    expect(result.valid).toBe(true);
    expect(result.plotlines).toEqual([]);
    expect(result.beats).toEqual([]);
  });

  it("rejette une note sans type plot-grid-brainstorm", () => {
    const note = `---
title: Note normale
---
Corps.`;

    const result = parseBrainstorm(note);

    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0]).toContain("brainstorm");
  });

  it("signale les beats orphelins (plotline inexistante)", () => {
    const note = `---
type: plot-grid-brainstorm
plotlines:
  - id: romance
    name: Romance
    color: "#e05c5c"
beats:
  - id: beat-001
    plotline: romance
    text: "OK"
  - id: beat-002
    plotline: mystere
    text: "Orphelin"
---
Corps.`;

    const result = parseBrainstorm(note);

    expect(result.valid).toBe(true);
    expect(result.orphanBeats).toEqual([
      { id: "beat-002", plotline: "mystere", text: "Orphelin" },
    ]);
    expect(result.beats).toHaveLength(2);
  });
});

describe("generateBeatId", () => {
  it("génère beat-001 si pas de beats existants", () => {
    expect(generateBeatId([])).toBe("beat-001");
  });

  it("incrémente à partir du plus grand id existant", () => {
    const beats = [
      { id: "beat-001", plotline: "x", text: "a" },
      { id: "beat-002", plotline: "x", text: "b" },
    ];
    expect(generateBeatId(beats)).toBe("beat-003");
  });

  it("gère les ids non séquentiels (trous)", () => {
    const beats = [
      { id: "beat-001", plotline: "x", text: "a" },
      { id: "beat-005", plotline: "x", text: "b" },
    ];
    expect(generateBeatId(beats)).toBe("beat-006");
  });
});

describe("addBeat", () => {
  it("ajoute un beat avec id auto-généré à la fin de la liste", () => {
    const note = `---
type: plot-grid-brainstorm
plotlines:
  - id: romance
    name: Romance
    color: "#e05c5c"
beats:
  - id: beat-001
    plotline: romance
    text: "Premier"
---
Corps.`;

    const updated = addBeat(note, "romance", "Deuxième idée");

    const reparsed = parseBrainstorm(updated);
    expect(reparsed.beats).toEqual([
      { id: "beat-001", plotline: "romance", text: "Premier" },
      { id: "beat-002", plotline: "romance", text: "Deuxième idée" },
    ]);
  });

  it("génère beat-001 pour un brainstorm sans beats", () => {
    const note = `---
type: plot-grid-brainstorm
plotlines:
  - id: romance
    name: Romance
    color: "#e05c5c"
beats: []
---
Corps.`;

    const updated = addBeat(note, "romance", "Première idée");

    const reparsed = parseBrainstorm(updated);
    expect(reparsed.beats).toEqual([
      { id: "beat-001", plotline: "romance", text: "Première idée" },
    ]);
  });
});

describe("updateBeat", () => {
  it("modifie le texte d'un beat existant", () => {
    const note = `---
type: plot-grid-brainstorm
plotlines: []
beats:
  - id: beat-001
    plotline: romance
    text: "Ancien"
---
Corps.`;

    const updated = updateBeat(note, "beat-001", "Nouveau texte");

    const reparsed = parseBrainstorm(updated);
    expect(reparsed.beats[0].text).toBe("Nouveau texte");
  });

  it("rejette un beat inexistant", () => {
    const note = `---
type: plot-grid-brainstorm
plotlines: []
beats: []
---
Corps.`;

    expect(() => updateBeat(note, "introuvable", "X")).toThrow(/introuvable|existe/i);
  });
});

describe("removeBeat", () => {
  it("supprime un beat existant", () => {
    const note = `---
type: plot-grid-brainstorm
plotlines: []
beats:
  - id: beat-001
    plotline: romance
    text: "À garder"
  - id: beat-002
    plotline: romance
    text: "À supprimer"
---
Corps.`;

    const updated = removeBeat(note, "beat-002");

    const reparsed = parseBrainstorm(updated);
    expect(reparsed.beats).toEqual([
      { id: "beat-001", plotline: "romance", text: "À garder" },
    ]);
  });

  it("rejette un beat inexistant", () => {
    const note = `---
type: plot-grid-brainstorm
plotlines: []
beats: []
---
Corps.`;

    expect(() => removeBeat(note, "introuvable")).toThrow(/introuvable|existe/i);
  });
});
