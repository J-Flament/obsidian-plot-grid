import { describe, it, expect } from "vitest";
import { parseFrontmatter, serializeFrontmatter } from "../src/core/frontmatter";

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

  describe("tableau d'objets (Plotlines note)", () => {
    it("parse une liste d'objets avec id, name, color", () => {
      const note = `---
plotlines:
  - id: romance
    name: Romance Aella/Théo
    color: "#e05c5c"
  - id: enquete
    name: L'enquête
    color: "#5c9ee0"
---

Corps de la note de config.`;

      const result = parseFrontmatter(note);

      expect(result.frontmatter).toEqual({
        plotlines: [
          { id: "romance", name: "Romance Aella/Théo", color: "#e05c5c" },
          { id: "enquete", name: "L'enquête", color: "#5c9ee0" },
        ],
      });
      expect(result.body).toBe("Corps de la note de config.");
    });
  });

  describe("note sans frontmatter", () => {
    it("renvoie un frontmatter vide et le corps = note entière", () => {
      const note = `# Une scène sans frontmatter

Aella traverse le marché. Rien d'autre à dire.`;

      const result = parseFrontmatter(note);

      expect(result.frontmatter).toEqual({});
      expect(result.body).toBe(note);
      expect(result.valid).toBe(true);
    });
  });

  describe("frontmatter de scène (objet plotlines imbriqué)", () => {
    it("parse un frontmatter avec title + plotlines (objet clé→valeur)", () => {
      const note = `---
title: La confrontation au marché
plotlines:
  romance: "Première rencontre, tension évidente"
  enquete: "Théo repère l'indice volé"
---

Aella traverse le marché de Kassen.`;

      const result = parseFrontmatter(note);

      expect(result.frontmatter).toEqual({
        title: "La confrontation au marché",
        plotlines: {
          romance: "Première rencontre, tension évidente",
          enquete: "Théo repère l'indice volé",
        },
      });
      expect(result.body).toBe("Aella traverse le marché de Kassen.");
      expect(result.valid).toBe(true);
    });
  });

  describe("frontmatter YAML invalide", () => {
    it("renvoie un frontmatter vide, body quand même, et valid=false", () => {
      // YAML cassé : tabulation interdite en YAML, accolade non fermée
      const note = `---
title: [unclosed
\tplotlines: bad indent
---

Corps malgré le YAML cassé.`;

      const result = parseFrontmatter(note);

      expect(result.frontmatter).toEqual({});
      expect(result.valid).toBe(false);
      // Le corps est quand même récupéré (au pire, la note reste lisible).
      expect(result.body).toContain("Corps malgré le YAML cassé.");
    });
  });
});

describe("serializeFrontmatter", () => {
  describe("cas nominal (sans document, frontmatter neuf)", () => {
    it("reconstruit une note avec frontmatter + body", () => {
      const frontmatter = { title: "La confrontation" };
      const body = "Le corps de la note.";

      const note = serializeFrontmatter(null, frontmatter, body);

      expect(note).toBe("---\ntitle: La confrontation\n---\nLe corps de la note.");
    });
  });

  describe("round-trip parse → serialize → parse (avec document)", () => {
    it("préserve un frontmatter simple après round-trip", () => {
      const original = `---
title: La confrontation
---
Le corps de la note.`;

      const first = parseFrontmatter(original);
      const serialized = serializeFrontmatter(first.document, first.frontmatter, first.body);
      const second = parseFrontmatter(serialized);

      expect(second.frontmatter).toEqual(first.frontmatter);
      expect(second.body).toBe(first.body);
      expect(second.valid).toBe(true);
    });

    it("préserve un frontmatter de scène (objet plotlines imbriqué) après round-trip", () => {
      const original = `---
title: La confrontation au marché
plotline-romance: "Première rencontre, tension évidente"
plotline-enquete: "Théo repère l'indice volé"
---
Aella traverse le marché de Kassen.`;

      const first = parseFrontmatter(original);
      const serialized = serializeFrontmatter(first.document, first.frontmatter, first.body);
      const second = parseFrontmatter(serialized);

      expect(second.frontmatter).toEqual(first.frontmatter);
      expect(second.body).toBe(first.body);
    });

    it("préserve un frontmatter avec tableau (Plotlines note) après round-trip", () => {
      const original = `---
plotlines:
  - id: romance
    name: Romance Aella/Théo
    color: "#e05c5c"
  - id: enquete
    name: L'enquête
    color: "#5c9ee0"
---
Corps de la note de config.`;

      const first = parseFrontmatter(original);
      const serialized = serializeFrontmatter(first.document, first.frontmatter, first.body);
      const second = parseFrontmatter(serialized);

      expect(second.frontmatter).toEqual(first.frontmatter);
      expect(second.body).toBe(first.body);
    });

    it("préserve les quotes originales des valeurs non modifiées (TECH-01)", () => {
      // Cas clé de TECH-01 : si l'utilisateur a écrit `plotline-enquete: "Indice"`
      // avec des quotes, et qu'on modifie un autre beat, les quotes de l'autre
      // clé doivent être préservées.
      const original = `---
title: La confrontation
plotline-romance: "Première rencontre"
plotline-enquete: "Indice"
---
Corps.`;

      const first = parseFrontmatter(original);
      // On ne modifie rien — le round-trip doit préserver le formatage exact.
      const serialized = serializeFrontmatter(first.document, first.frontmatter, first.body);

      expect(serialized).toBe(original);
    });
  });
});
