import { describe, it, expect } from "vitest";
import { parseFrontmatter } from "../src/core/frontmatter";

/**
 * Tests du parseur de frontmatter.
 *
 * Le frontmatter est le bloc YAML en tête d'une note markdown Obsidian, délimité
 * par deux lignes `---`. Le parseur doit :
 * - extraire le YAML du markdown,
 * - le parser en un objet JavaScript,
 * - préserver le reste du document (corps markdown).
 *
 * Cas de test couverts (à compléter au fur et à mesure) :
 * - note avec frontmatter simple
 * - note sans frontmatter
 * - note avec frontmatter invalide
 * - frontmatter avec tableau (plotlines)
 * - frontmatter avec objet imbriqué (plotlines scène)
 * - round-trip parse → serialize → parse stable
 */
describe("parseFrontmatter", () => {
  describe("cas nominal", () => {
    it("extrait un frontmatter simple avec une clé chaîne", () => {
      const note = `---
title: La confrontation
---
Le corps de la note.`;

      const result = parseFrontmatter(note);

      expect(result.frontmatter).toEqual({ title: "La confrontation" });
      expect(result.body).toBe("Le corps de la note.");
    });
  });
});
