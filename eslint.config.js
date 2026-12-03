import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist/", "dist-offline/", "evolab/", "public/", "node_modules/", "test-results/"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/no-non-null-assertion": "off",
      // typographie française : espaces insécables dans les textes et commentaires
      "no-irregular-whitespace": ["error", { skipComments: true, skipStrings: true, skipTemplates: true, skipRegExps: true, skipJSXText: true }],
    },
  },
  { files: ["scripts/**", "public/**"], languageOptions: { globals: Object.fromEntries(["process", "console", "URL", "navigator", "setTimeout", "document", "window", "localStorage"].map((g) => [g, "readonly"])) } },
);
