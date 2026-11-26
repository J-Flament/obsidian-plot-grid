import { describe, it, expect } from "vitest";

/**
 * Test sanity check : vérifie que le chaîne de test fonctionne et que Vitest
 * est correctement configuré pour `tests/`. À supprimer dès que les premiers
 * vrais tests du cœur (`src/core/`) seront en place (jalon 2).
 */
describe("sanity check", () => {
  it("Vitest est correctement configuré", () => {
    expect(1 + 1).toBe(2);
  });
});
