import { describe, it, expect } from "vitest";
import { buildGrid } from "../src/core/grid";
import type { Plotline, Scene } from "../src/core/types";

/**
 * Tests de buildGrid : assemble Scene[] + Plotline[] → GridModel.
 *
 * Le GridModel est la structure consommée par la vue Plot Grid : une ligne
 * par scène, une cellule par fil (même vide), dans l'ordre des plotlines.
 *
 * Cas couverts :
 * - cas nominal : 3 scènes × 2 fils, cellules vides et pleines
 * - ordre des colonnes = ordre des plotlines
 * - grille vide si pas de scènes
 * - grille vide si pas de plotlines (colonnes vides)
 * - scène avec plotlines non définis dans la config : ignorés silencieusement
 */
describe("buildGrid", () => {
  const plotlines: Plotline[] = [
    { id: "romance", name: "Romance", color: "#e05c5c" },
    { id: "enquete", name: "Enquête", color: "#5c9ee0" },
  ];

  const scenes: Scene[] = [
    {
      path: "01.md",
      title: "Confrontation",
      plotlines: { romance: "Première rencontre", enquete: "Indice volé" },
    },
    {
      path: "02.md",
      title: "Pacte",
      plotlines: { romance: "Ils s'entraident" },
    },
    {
      path: "03.md",
      title: "Silence",
      plotlines: {},
    },
  ];

  it("produit une grille avec une ligne par scène et une colonne par fil", () => {
    const grid = buildGrid(scenes, plotlines);

    expect(grid.plotlines).toEqual(plotlines);
    expect(grid.rows).toHaveLength(3);

    // Ligne 1 : 2 beats
    expect(grid.rows[0].scene.path).toBe("01.md");
    expect(grid.rows[0].cells.romance.text).toBe("Première rencontre");
    expect(grid.rows[0].cells.enquete.text).toBe("Indice volé");

    // Ligne 2 : 1 beat + 1 cellule vide
    expect(grid.rows[1].scene.path).toBe("02.md");
    expect(grid.rows[1].cells.romance.text).toBe("Ils s'entraident");
    expect(grid.rows[1].cells.enquete.text).toBe("");

    // Ligne 3 : 2 cellules vides
    expect(grid.rows[2].scene.path).toBe("03.md");
    expect(grid.rows[2].cells.romance.text).toBe("");
    expect(grid.rows[2].cells.enquete.text).toBe("");
  });

  it("l'ordre des colonnes suit l'ordre des plotlines", () => {
    const reversed = [...plotlines].reverse();
    const grid = buildGrid(scenes, reversed);

    expect(grid.plotlines).toEqual(reversed);
    expect(Object.keys(grid.rows[0].cells)).toEqual(["enquete", "romance"]);
  });

  it("renvoie une grille vide si pas de scènes", () => {
    const grid = buildGrid([], plotlines);

    expect(grid.plotlines).toEqual(plotlines);
    expect(grid.rows).toEqual([]);
  });

  it("renvoie des lignes sans colonnes si pas de plotlines", () => {
    const grid = buildGrid(scenes, []);

    expect(grid.plotlines).toEqual([]);
    expect(grid.rows).toHaveLength(3);
    expect(grid.rows[0].cells).toEqual({});
  });

  it("ignore les plotlines de scène non définis dans la config", () => {
    const sceneWithExtra: Scene = {
      path: "04.md",
      title: "Bonus",
      plotlines: { romance: "Valide", mystere: "Pas dans la config" },
    };

    const grid = buildGrid([sceneWithExtra], plotlines);

    expect(grid.rows[0].cells.romance.text).toBe("Valide");
    expect(grid.rows[0].cells.mystere).toBeUndefined();
    expect(Object.keys(grid.rows[0].cells)).toEqual(["romance", "enquete"]);
  });
});
