import { describe, it, expect } from "vitest";
import { parsePlotlines } from "../src/core/plotlines";
import type { ParsedNote } from "../src/core/frontmatter";

/**
 * Tests du parseur de la note de configuration des fils narratifs.
 *
 * `parsePlotlines` prend un `ParsedNote` (résultat de parseFrontmatter sur la
 * `Plotlines note`) et renvoie un `Plotline[]` validé + une liste d'erreurs.
 *
 * Règles de validation (cf. SPEC et types.ts) :
 * - `id` : non vide, snake_case (lettres minuscules, chiffres, underscores).
 * - `name` : non vide.
 * - `color` : hex valide (#RRGGBB ou #RGB).
 * - Pas de doublon d'id.
 * - Les erreurs ne font pas jeter : on renvoie ce qu'on peut + une liste de
 *   problèmes pour l'appelant (SPEC AC-04.6 : message d'aide distinct selon
 *   le cas d'erreur).
 */
describe("parsePlotlines", () => {
  /** Helper : construit un ParsedNote minimal. */
  const makeNote = (frontmatter: Record<string, unknown>): ParsedNote => ({
    document: null,
    frontmatter,
    body: "",
    valid: true,
  });

  describe("cas nominal", () => {
    it("valide une note avec deux fils corrects", () => {
      const note = makeNote({
        plotlines: [
          { id: "romance", name: "Romance Aella/Théo", color: "#e05c5c" },
          { id: "enquete", name: "L'enquête", color: "#5c9ee0" },
        ],
      });

      const result = parsePlotlines(note);

      expect(result.plotlines).toEqual([
        { id: "romance", name: "Romance Aella/Théo", color: "#e05c5c" },
        { id: "enquete", name: "L'enquête", color: "#5c9ee0" },
      ]);
      expect(result.errors).toEqual([]);
    });
  });

  describe("note invalide", () => {
    it("signale un frontmatter invalide (note entière)", () => {
      const result = parsePlotlines({
        document: null,
        frontmatter: {},
        body: "",
        valid: false,
      });

      expect(result.plotlines).toEqual([]);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toContain("invalide");
    });

    it("signale une clé plotlines absente", () => {
      const result = parsePlotlines(makeNote({ title: "pas de plotlines" }));

      expect(result.plotlines).toEqual([]);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toContain("`plotlines`");
    });

    it("signale une clé plotlines qui n'est pas une liste", () => {
      const result = parsePlotlines(makeNote({ plotlines: "pas une liste" }));

      expect(result.plotlines).toEqual([]);
      expect(result.errors).toHaveLength(1);
    });
  });

  describe("erreurs par fil", () => {
    it("signale un id manquant", () => {
      const result = parsePlotlines(
        makeNote({
          plotlines: [{ name: "X", color: "#000000" }],
        }),
      );

      expect(result.plotlines).toEqual([]);
      expect(result.errors).toEqual([expect.stringContaining("`id` manquant")]);
    });

    it("signale un id en mauvais format (espaces, majuscules)", () => {
      const result = parsePlotlines(
        makeNote({
          plotlines: [{ id: "Romance Aella", name: "X", color: "#000000" }],
        }),
      );

      expect(result.plotlines).toEqual([]);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toContain("`id`");
      expect(result.errors[0]).toContain("invalide");
    });

    it("signale un id en doublon", () => {
      const result = parsePlotlines(
        makeNote({
          plotlines: [
            { id: "romance", name: "X", color: "#000000" },
            { id: "romance", name: "Y", color: "#111111" },
          ],
        }),
      );

      expect(result.plotlines).toHaveLength(1);
      expect(result.plotlines[0].name).toBe("X");
      expect(result.errors).toEqual([expect.stringContaining("doublon")]);
    });

    it("signale un name manquant", () => {
      const result = parsePlotlines(
        makeNote({
          plotlines: [{ id: "x", color: "#000000" }],
        }),
      );

      expect(result.plotlines).toEqual([]);
      expect(result.errors).toEqual([expect.stringContaining("`name`")]);
    });

    it("signale une color en mauvais format", () => {
      const result = parsePlotlines(
        makeNote({
          plotlines: [{ id: "x", name: "X", color: "rouge" }],
        }),
      );

      expect(result.plotlines).toEqual([]);
      expect(result.errors).toEqual([expect.stringContaining("`color`")]);
    });

    it("accepte une color en format court #RGB", () => {
      const result = parsePlotlines(
        makeNote({
          plotlines: [{ id: "x", name: "X", color: "#f00" }],
        }),
      );

      expect(result.plotlines).toEqual([{ id: "x", name: "X", color: "#f00" }]);
      expect(result.errors).toEqual([]);
    });
  });

  describe("robustesse : on garde les fils valides parmi les cassés", () => {
    it("renvoie le fil valide et signale le fil cassé", () => {
      const result = parsePlotlines(
        makeNote({
          plotlines: [
            { id: "valide", name: "Bon fil", color: "#000000" },
            { id: "BAD", name: "Mauvais", color: "#111111" },
          ],
        }),
      );

      expect(result.plotlines).toEqual([
        { id: "valide", name: "Bon fil", color: "#000000" },
      ]);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toContain("`id`");
      expect(result.errors[0]).toContain("invalide");
    });
  });
});
