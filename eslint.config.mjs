import js from "@eslint/js";
import tseslint from "typescript-eslint";
import obsidianmd from "eslint-plugin-obsidianmd";
import prettier from "eslint-config-prettier";

export default tseslint.config(
  // Fichiers à ignorer globalement
  {
    ignores: [
      "main.js",
      "main.js.bak",
      "node_modules/**",
      "**/*.d.ts",
      "manifest.json",
      "versions.json",
      "package.json",
      "package-lock.json",
      "pnpm-lock.yaml",
      "docs/**",
      // Fichiers de config racine : on ne les linte pas (pas inclus dans tsconfig,
      // le linting typé casserait). On accepte de ne pas les vérifier.
      "esbuild.config.mjs",
      "eslint.config.mjs",
      "vitest.config.ts",
      "tsconfig.json",
      ".prettierrc.json",
    ],
  },

  // Configs de base
  js.configs.recommended,
  ...tseslint.configs.recommended,

  // Règles spécifiques aux plugins Obsidian (modo fair-play)
  ...obsidianmd.configs.recommended,

  // Désactiver les règles en conflit avec Prettier
  prettier,

  // Réglages projet : active le linting typé (règles `@typescript-eslint/*` qui réclament les types)
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      parserOptions: {
        project: "./tsconfig.json",
      },
      globals: {
        // Variables globales disponibles dans Obsidian/Electron
        console: "readonly",
        window: "readonly",
        document: "readonly",
        NodeJS: "readonly",
      },
    },
    rules: {
      // Encourage du code explicite sans être oppressif
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      // Plot Grid injecte une balise <style> dynamique pour colorer les
      // Properties plotline-xxx selon les couleurs des fils (UX-02/04). C'est
      // légitime (couleurs dynamiques, nettoyé au onunload) et l'API Obsidian
      // ne fournit pas d'alternative officielle. On désactive la règle
      // obsidianmd/no-forbidden-elements pour autoriser ce pattern précis.
      "obsidianmd/no-forbidden-elements": "off",
    },
  },
);
