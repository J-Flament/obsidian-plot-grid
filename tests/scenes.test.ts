import { describe, it, expect } from "vitest";
import { parseScenes } from "../src/core/scenes";

/**
 * Tests du parseur de scènes.
 *
 * `parseScenes` prend une liste de (chemin, contenu markdown) et renvoie un
 * `Scene[]` trié par chemin, en utilisant `parseFrontmatter` pour extraire les
 * métadonnées. C'est la brique qui fait le pont entre `frontmatter.ts` et
 * `grid.ts`.
 *
 * Cas couverts :
 * - cas nominal : 3 scènes parsées et triées
 * - scène sans frontmatter plotlines : plotlines vide
 * - scène avec frontmatter invalide : signalée, plotlines vide
 * - tri par nom de fichier (ordre alphabétique)
 * - clé plotlines non objet : ignorée proprement
 */
describe("parseScenes", () => {
  it("parse et trie 3 scènes par chemin", () => {
    const files = [
      {
        path: "Manuscrit/02-pacte.md",
        content: `---
title: Le pacte
plotlines:
  romance: "Ils s'entraident"
---
Corps du pacte.`,
      },
      {
        path: "Manuscrit/01-confrontation.md",
        content: `---
title: La confrontation
plotlines:
  romance: "Première rencontre"
  enquete: "Indice volé"
---
Corps de la confrontation.`,
      },
      {
        path: "Manuscrit/03-silence.md",
        content: `---
title: Le silence de Théo
---
Corps du silence.`,
      },
    ];

    const scenes = parseScenes(files);

    expect(scenes).toHaveLength(3);
    // Tri alphabétique par chemin
    expect(scenes[0].path).toBe("Manuscrit/01-confrontation.md");
    expect(scenes[1].path).toBe("Manuscrit/02-pacte.md");
    expect(scenes[2].path).toBe("Manuscrit/03-silence.md");

    // Scène 1 : 2 beats
    expect(scenes[0].title).toBe("La confrontation");
    expect(scenes[0].plotlines).toEqual({
      romance: "Première rencontre",
      enquete: "Indice volé",
    });

    // Scène 2 : 1 beat
    expect(scenes[1].title).toBe("Le pacte");
    expect(scenes[1].plotlines).toEqual({ romance: "Ils s'entraident" });

    // Scène 3 : pas de plotlines
    expect(scenes[2].title).toBe("Le silence de Théo");
    expect(scenes[2].plotlines).toEqual({});
  });

  it("garde une scène avec frontmatter YAML invalide (plotlines vide)", () => {
    const files = [
      {
        path: "Manuscrit/broken.md",
        content: `---
title: [unclosed
\tplotlines: bad
---
Corps.`,
      },
    ];

    const scenes = parseScenes(files);

    expect(scenes).toHaveLength(1);
    expect(scenes[0].path).toBe("Manuscrit/broken.md");
    expect(scenes[0].plotlines).toEqual({});
  });

  it("ignore une clé plotlines qui n'est pas un objet (ex: tableau)", () => {
    const files = [
      {
        path: "Manuscrit/weird.md",
        content: `---
title: Weird
plotlines:
  - "pas un objet"
---
Corps.`,
      },
    ];

    const scenes = parseScenes(files);

    expect(scenes).toHaveLength(1);
    expect(scenes[0].plotlines).toEqual({});
  });

  it("ignore les valeurs non-chaînes dans plotlines (ex: nombre)", () => {
    const files = [
      {
        path: "Manuscrit/mixed.md",
        content: `---
title: Mixed
plotlines:
  romance: "valide"
  count: 42
---
Corps.`,
      },
    ];

    const scenes = parseScenes(files);

    expect(scenes[0].plotlines).toEqual({ romance: "valide" });
  });
});
