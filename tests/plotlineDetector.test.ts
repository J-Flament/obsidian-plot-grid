import { describe, it, expect } from "vitest";
import type { Scene } from "../src/core/types";
import { detectPlotlines } from "../src/core/plotlineDetector";

/**
 * Tests de detectPlotlines : infère la liste des fils narratifs à partir des
 * scènes existantes, en scannant les clés `plotline-xxx` du frontmatter.
 *
 * Cas couverts :
 * - cas nominal : 3 scènes avec 2 fils distincts → 2 plotlines détectées
 * - scènes sans aucun plotline → liste vide
 * - pas de scènes → liste vide
 * - couleurs générées à partir d'une palette
 * - ordre des fils = ordre de première apparition
 */
describe("detectPlotlines", () => {
  it("détecte les fils utilisés dans les scènes, ordre de première apparition", () => {
    const scenes: Scene[] = [
      {
        path: "01.md",
        title: "Scène 1",
        plotlines: { romance: "beat", enquete: "beat" },
      },
      {
        path: "02.md",
        title: "Scène 2",
        plotlines: { romance: "beat" },
      },
      {
        path: "03.md",
        title: "Scène 3",
        plotlines: { mystere: "beat" },
      },
    ];

    const plotlines = detectPlotlines(scenes);

    expect(plotlines).toHaveLength(3);
    expect(plotlines[0].id).toBe("romance");
    expect(plotlines[1].id).toBe("enquete");
    expect(plotlines[2].id).toBe("mystere");
  });

  it("renvoie une liste vide si aucune scène n'a de plotline", () => {
    const scenes: Scene[] = [
      { path: "01.md", title: "S1", plotlines: {} },
      { path: "02.md", title: "S2", plotlines: {} },
    ];

    expect(detectPlotlines(scenes)).toEqual([]);
  });

  it("renvoie une liste vide si pas de scènes", () => {
    expect(detectPlotlines([])).toEqual([]);
  });

  it("génère une couleur valide pour chaque fil (palette tournante)", () => {
    const scenes: Scene[] = [
      { path: "01.md", title: "S1", plotlines: { a: "x", b: "y", c: "z" } },
    ];

    const plotlines = detectPlotlines(scenes);

    expect(plotlines).toHaveLength(3);
    for (const p of plotlines) {
      expect(p.color).toMatch(/^#[0-9a-f]{6}$/i);
    }
    // Couleurs distinctes (palette differentielle).
    const colors = plotlines.map((p) => p.color);
    expect(new Set(colors).size).toBe(3);
  });

  it("utilise l'id comme name par défaut (capitalisé)", () => {
    const scenes: Scene[] = [
      { path: "01.md", title: "S1", plotlines: { romance: "x" } },
    ];

    const plotlines = detectPlotlines(scenes);

    expect(plotlines[0].name).toBe("Romance");
  });
});
