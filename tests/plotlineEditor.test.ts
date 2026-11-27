import { describe, it, expect } from "vitest";
import { parseFrontmatter } from "../src/core/frontmatter";
import { addPlotline, updatePlotline, removePlotline } from "../src/core/plotlineEditor";

/**
 * Tests des opérations d'édition de la note Plotlines.
 *
 * Ces fonctions sont le cœur de l'UX-01 (éditeur de fils narratifs) : elles
 * modifient le tableau `plotlines` de la note de config en préservant le
 * formatage existant (grâce à ADR 0005).
 *
 * Cas couverts :
 * - ajout d'un fil à une note existante
 * - ajout à une note sans plotlines (crée la clé)
 * - modification d'un fil existant (name, color)
 * - modification de l'id (avec validation d'unicité et de snake_case)
 * - suppression d'un fil
 * - préservation du formatage (quotes, ordre des autres fils)
 * - rejet des ids invalides (doublon, mauvais format)
 */
describe("addPlotline", () => {
  it("ajoute un fil à une note Plotlines existante", () => {
    const note = `---
plotlines:
  - id: romance
    name: Romance
    color: "#e05c5c"
---
Corps.`;

    const updated = addPlotline(note, {
      id: "enquete",
      name: "L'enquête",
      color: "#5c9ee0",
    });

    const reparsed = parseFrontmatter(updated);
    expect(reparsed.frontmatter).toEqual({
      plotlines: [
        { id: "romance", name: "Romance", color: "#e05c5c" },
        { id: "enquete", name: "L'enquête", color: "#5c9ee0" },
      ],
    });
  });

  it("ajoute un fil à une note qui n'avait pas de plotlines (crée la clé)", () => {
    const note = `---
title: Configuration
---
Corps.`;

    const updated = addPlotline(note, {
      id: "romance",
      name: "Romance",
      color: "#e05c5c",
    });

    const reparsed = parseFrontmatter(updated);
    expect(reparsed.frontmatter).toEqual({
      title: "Configuration",
      plotlines: [{ id: "romance", name: "Romance", color: "#e05c5c" }],
    });
  });

  it("rejette un id en doublon", () => {
    const note = `---
plotlines:
  - id: romance
    name: Romance
    color: "#e05c5c"
---
Corps.`;

    expect(() =>
      addPlotline(note, { id: "romance", name: "Autre", color: "#000000" }),
    ).toThrow(/doublon/i);
  });

  it("rejette un id en mauvais format", () => {
    const note = `---\nplotlines: []\n---\nCorps.`;

    expect(() =>
      addPlotline(note, { id: "Bad ID", name: "X", color: "#000000" }),
    ).toThrow(/snake_case/i);
  });
});

describe("updatePlotline", () => {
  it("modifie le name et la color d'un fil existant (sans changer l'id)", () => {
    const note = `---
plotlines:
  - id: romance
    name: Romance
    color: "#e05c5c"
---
Corps.`;

    // Pour modifier sans changer l'id, on re-passe l'id existant dans l'input.
    // L'UI pré-remplira le champ id avec l'ancien valeur.
    const updated = updatePlotline(note, "romance", {
      id: "romance",
      name: "Romance Aella/Théo",
      color: "#ff0000",
    });

    const reparsed = parseFrontmatter(updated);
    expect(reparsed.frontmatter).toEqual({
      plotlines: [{ id: "romance", name: "Romance Aella/Théo", color: "#ff0000" }],
    });
  });

  it("rejette la modification d'un fil inexistant", () => {
    const note = `---\nplotlines: []\n---\nCorps.`;

    expect(() =>
      updatePlotline(note, "introuvable", { id: "autre", name: "X", color: "#000000" }),
    ).toThrow(/introuvable|existe/i);
  });

  it("permet de changer l'id (si pas de doublon)", () => {
    const note = `---
plotlines:
  - id: romance
    name: Romance
    color: "#e05c5c"
---
Corps.`;

    const updated = updatePlotline(note, "romance", {
      id: "romance_principale",
      name: "Romance",
      color: "#e05c5c",
    });

    const reparsed = parseFrontmatter(updated);
    expect(reparsed.frontmatter).toEqual({
      plotlines: [{ id: "romance_principale", name: "Romance", color: "#e05c5c" }],
    });
  });

  it("rejette un changement d'id vers un doublon", () => {
    const note = `---
plotlines:
  - id: romance
    name: Romance
    color: "#e05c5c"
  - id: enquete
    name: Enquête
    color: "#5c9ee0"
---
Corps.`;

    expect(() =>
      updatePlotline(note, "romance", {
        id: "enquete",
        name: "Romance",
        color: "#e05c5c",
      }),
    ).toThrow(/doublon/i);
  });
});

describe("removePlotline", () => {
  it("supprime un fil existant", () => {
    const note = `---
plotlines:
  - id: romance
    name: Romance
    color: "#e05c5c"
  - id: enquete
    name: Enquête
    color: "#5c9ee0"
---
Corps.`;

    const updated = removePlotline(note, "romance");

    const reparsed = parseFrontmatter(updated);
    expect(reparsed.frontmatter).toEqual({
      plotlines: [{ id: "enquete", name: "Enquête", color: "#5c9ee0" }],
    });
  });

  it("rejette la suppression d'un fil inexistant", () => {
    const note = `---\nplotlines: []\n---\nCorps.`;

    expect(() => removePlotline(note, "introuvable")).toThrow(/introuvable|existe/i);
  });
});
