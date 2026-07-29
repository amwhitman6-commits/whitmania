import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Listing globalIgnores replaces ESLint's own defaults, which is how
    // node_modules ended up being linted — 5,000 problems from other people's
    // code drowning out the handful in ours.
    "node_modules/**",
    // Recovered source from the old Viktor build: kept for reference, not ours
    // to fix.
    "salvage/**",
    // Vendored build artifact, copied in by scripts/copy-pdf-worker.mjs.
    "public/pdf.worker.min.mjs",
  ]),
]);

export default eslintConfig;
