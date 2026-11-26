import { defineConfig } from "vitest/config";

// Vitest ne teste que `src/core/` (logique pure, sans dépendance à Obsidian).
// La couche views/main.ts est testée manuellement (cf. SPEC §10.3).
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    reporters: "default",
  },
});
