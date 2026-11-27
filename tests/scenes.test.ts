import { describe, it, expect } from "vitest";
import { parseFrontmatter } from "../src/core/frontmatter";
import { parseScenes, setSceneBeat } from "../src/core/scenes";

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

/**
 * Tests de setSceneBeat : modifie le texte d'un beat dans une note markdown.
 *
 * setSceneBeat est l'inverse read-then-write de parseScenes : à partir d'une
 * note markdown brute, d'un id de fil et d'un nouveau texte, renvoie la note
 * avec le frontmatter mis à jour.
 *
 * Cas couverts :
 * - remplacement d'un beat existant
 * - ajout d'un beat sur un fil absent de l'objet plotlines
 * - ajout d'un beat sur une note sans frontmatter plotlines (création de la clé)
 * - ajout d'un beat sur une note sans frontmatter du tout
 * - effacement d'un beat (texte vide → supprimer la clé)
 * - préserve le corps markdown et les autres clés du frontmatter
 */
describe("setSceneBeat", () => {
  it("remplace le texte d'un beat existant", () => {
    const note = `---
title: La confrontation
plotlines:
  romance: "Ancien texte"
  enquete: "Indice"
---
Corps de la note.`;

    const updated = setSceneBeat(note, "romance", "Nouveau texte");

    // js-yaml normalise les quotes : on teste les données parsées, pas le
    // formatage exact. Le round-trip est stable au sens des données (cycle 7).
    const reparsed = parseFrontmatter(updated);
    expect(reparsed.frontmatter).toEqual({
      title: "La confrontation",
      plotlines: { romance: "Nouveau texte", enquete: "Indice" },
    });
    expect(reparsed.body).toBe("Corps de la note.");
  });

  it("ajoute un beat sur un fil absent de l'objet plotlines", () => {
    const note = `---
title: La confrontation
plotlines:
  romance: "Première rencontre"
---
Corps de la note.`;

    const updated = setSceneBeat(note, "enquete", "Indice volé");

    const reparsed = parseFrontmatter(updated);
    expect(reparsed.frontmatter).toEqual({
      title: "La confrontation",
      plotlines: { romance: "Première rencontre", enquete: "Indice volé" },
    });
  });

  it("crée la clé plotlines si elle n'existait pas", () => {
    const note = `---
title: Le silence
---
Corps de la note.`;

    const updated = setSceneBeat(note, "romance", "Beat nouveau");

    const reparsed = parseFrontmatter(updated);
    expect(reparsed.frontmatter).toEqual({
      title: "Le silence",
      plotlines: { romance: "Beat nouveau" },
    });
  });

  it("crée un frontmatter si la note n'en avait pas", () => {
    const note = `# Sans frontmatter

Corps.`;

    const updated = setSceneBeat(note, "romance", "Beat nouveau");

    const reparsed = parseFrontmatter(updated);
    expect(reparsed.frontmatter).toEqual({
      plotlines: { romance: "Beat nouveau" },
    });
    expect(reparsed.body).toBe("# Sans frontmatter\n\nCorps.");
  });

  it("efface un beat quand le texte est vide (supprime la clé du fil)", () => {
    const note = `---
title: La confrontation
plotlines:
  romance: "Première rencontre"
  enquete: "Indice"
---
Corps de la note.`;

    const updated = setSceneBeat(note, "romance", "");

    const reparsed = parseFrontmatter(updated);
    expect(reparsed.frontmatter).toEqual({
      title: "La confrontation",
      plotlines: { enquete: "Indice" },
    });
  });

  it("efface la clé plotlines si elle devient vide", () => {
    const note = `---
title: La confrontation
plotlines:
  romance: "Première rencontre"
---
Corps de la note.`;

    const updated = setSceneBeat(note, "romance", "");

    const reparsed = parseFrontmatter(updated);
    expect(reparsed.frontmatter).toEqual({ title: "La confrontation" });
    expect("plotlines" in reparsed.frontmatter).toBe(false);
  });

  it("préserve les autres clés du frontmatter (tableau tags)", () => {
    const note = `---
title: La confrontation
tags:
  - fiction
  - scene
plotlines:
  romance: "Première rencontre"
---
Corps de la note.`;

    const updated = setSceneBeat(note, "enquete", "Indice volé");

    const reparsed = parseFrontmatter(updated);
    expect(reparsed.frontmatter).toEqual({
      title: "La confrontation",
      tags: ["fiction", "scene"],
      plotlines: { romance: "Première rencontre", enquete: "Indice volé" },
    });
  });
});
