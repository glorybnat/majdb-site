import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Native flat config (Next 16). The old FlatCompat bridge pulled in
// @eslint/eslintrc, which breaks under the minimatch@10 security override.
export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // eslint-plugin-react's version auto-detect calls an API ESLint 10 removed
  { settings: { react: { version: "19.2" } } },
  globalIgnores([
    "node_modules/**",
    ".next/**",
    "out/**",
    "build/**",
    "graphify-out/**",
    "next-env.d.ts",
  ]),
]);
