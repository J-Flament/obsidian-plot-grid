import esbuild from "esbuild";
import process from "node:process";

const watch = process.argv.includes("--watch");
const prod = process.argv.includes("--prod");

/** Modules fournis par Obsidian à l'exécution : ne pas les bundler. */
const external = [
  "obsidian",
  "electron",
  "@codemirror/autocomplete",
  "@codemirror/collab",
  "@codemirror/commands",
  "@codemirror/language",
  "@codemirror/lint",
  "@codemirror/search",
  "@codemirror/state",
  "@codemirror/view",
  "@lezer/common",
  "@lezer/highlight",
  "@lezer/lr",
];

/** Configuration commune au build et au watch. */
const buildOptions = {
  entryPoints: ["src/main.ts"],
  bundle: true,
  external,
  format: "cjs",
  target: "es2022",
  logLevel: "info",
  sourcemap: watch ? "inline" : false,
  treeShaking: true,
  outfile: "main.js",
  minify: prod,
};

async function main() {
  if (watch) {
    const ctx = await esbuild.context(buildOptions);
    await ctx.watch();
    console.log("[plot-grid] watching src/main.ts → main.js");
  } else {
    await esbuild.build(buildOptions);
    console.log("[plot-grid] build → main.js");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
