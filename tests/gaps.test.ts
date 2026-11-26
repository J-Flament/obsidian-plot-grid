import { describe, it, expect } from "vitest";
import { analyzeGaps } from "../src/core/gaps";
import type { GridModel, Plotline, Scene } from "../src/core/types";

/**
 * Tests de l'analyseur de trous (gaps).
 *
 * `analyzeGaps` parcourt un GridModel et renvoie :
 * - les fils qui n'ont aucun beat sur aucune scène (colonnes vides) ;
 * - les scènes qui n'ont aucun beat sur aucun fil (lignes vides).
 *
 * C'est la fonctionnalité différenciante du plugin (SPEC US-05).
 *
 * Cas couverts :
 * - grille sans trou
 * - fil sans aucun beat
 * - scène sans aucun fil
 * - mélange des deux
 * - grille vide
 */
describe("analyzeGaps", () => {
  const plotlines: Plotline[] = [
    { id: "romance", name: "Romance", color: "#e05c5c" },
    { id: "enquete", name: "Enquête", color: "#5c9ee0" },
  ];

  const makeScene = (path: string, plotlines: Record<string, string>): Scene => ({
    path,
    title: path,
    plotlines,
  });

  const makeGrid = (
    scenes: Scene[],
    plotlineList: Plotline[] = plotlines,
  ): GridModel => {
    const rows = scenes.map((scene) => {
      const cells: Record<string, { scene: string; plotline: string; text: string }> = {};
      for (const p of plotlineList) {
        cells[p.id] = {
          scene: scene.path,
          plotline: p.id,
          text: scene.plotlines[p.id] ?? "",
        };
      }
      return { scene, cells };
    });
    return { plotlines: plotlineList, rows };
  };

  it("ne signale rien sur une grille bien remplie", () => {
    const grid = makeGrid([
      makeScene("01.md", { romance: "beat", enquete: "beat" }),
      makeScene("02.md", { romance: "beat", enquete: "beat" }),
    ]);

    const gaps = analyzeGaps(grid);

    expect(gaps.emptyPlotlines).toEqual([]);
    expect(gaps.emptyScenes).toEqual([]);
  });

  it("signale un fil qui n'a aucun beat sur aucune scène", () => {
    const grid = makeGrid([
      makeScene("01.md", { romance: "beat" }), // enquete vide
      makeScene("02.md", { romance: "beat" }), // enquete vide
    ]);

    const gaps = analyzeGaps(grid);

    expect(gaps.emptyPlotlines).toEqual(["enquete"]);
    expect(gaps.emptyScenes).toEqual([]);
  });

  it("signale une scène qui n'a aucun beat sur aucun fil", () => {
    const grid = makeGrid([
      makeScene("01.md", { romance: "beat", enquete: "beat" }),
      makeScene("02.md", {}), // scène sans aucun fil
    ]);

    const gaps = analyzeGaps(grid);

    expect(gaps.emptyPlotlines).toEqual([]);
    expect(gaps.emptyScenes).toEqual(["02.md"]);
  });

  it("signale les deux types de trous en même temps", () => {
    const grid = makeGrid([
      makeScene("01.md", { romance: "beat" }), // enquete vide
      makeScene("02.md", {}), // scène vide + enquete vide
    ]);

    const gaps = analyzeGaps(grid);

    expect(gaps.emptyPlotlines).toEqual(["enquete"]);
    expect(gaps.emptyScenes).toEqual(["02.md"]);
  });

  it("sur une grille sans scènes, tous les fils sont vides", () => {
    const grid = makeGrid([], plotlines);

    const gaps = analyzeGaps(grid);

    expect(gaps.emptyPlotlines).toEqual(["romance", "enquete"]);
    expect(gaps.emptyScenes).toEqual([]);
  });

  it("ne signale pas de fil vide s'il n'y a pas de plotlines", () => {
    const grid = makeGrid([makeScene("01.md", {})], []);

    const gaps = analyzeGaps(grid);

    expect(gaps.emptyPlotlines).toEqual([]);
    expect(gaps.emptyScenes).toEqual(["01.md"]);
  });
});
