import esbuild from "esbuild";
import process from "process";
import builtins from "builtin-modules";

const prod = process.argv[2] === "production";

esbuild
  .build({
    entryPoints: ["src/main.ts"],
    bundle: true,
    // Force esbuild to resolve mtg-crucible's `browser` export condition so we
    // bundle its browser build (Image/OffscreenCanvas/fetch) and NEVER pull in
    // the Node build's `@napi-rs/canvas` native addon. The bundle must work in
    // the mobile WebView, which has no Node APIs. Verify with:
    //   grep -E '@napi-rs|require\("(fs|dns|net)"\)|\.node' main.js  → no matches
    platform: "browser",
    conditions: ["browser"],
    external: [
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
      ...builtins,
      "@napi-rs/canvas",
      "@napi-rs/canvas-darwin-arm64",
    ],
    jsx: "automatic",
    format: "cjs",
    target: "es2018",
    logLevel: "info",
    sourcemap: prod ? false : "inline",
    treeShaking: true,
    outfile: "main.js",
  })
  .catch(() => process.exit(1));
