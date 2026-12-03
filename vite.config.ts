import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// Deux distributions depuis les mêmes sources :
// - mode par défaut : site GitHub Pages découpé en morceaux chargés à la demande (+ PWA, voir scripts/post-build.mjs) ;
// - mode "offline" : un seul fichier HTML autonome, ouvrable en file:// (imports dynamiques inlinés).
export default defineConfig(({ mode }) => {
  const offline = mode === "offline";
  return {
    base: "./",
    publicDir: offline ? false : "public",
    define: { __OFFLINE__: JSON.stringify(offline) },
    plugins: offline ? [viteSingleFile({ removeViteModuleLoader: true })] : [],
    build: {
      target: "es2022",
      outDir: offline ? "dist-offline" : "dist",
      emptyOutDir: true,
      chunkSizeWarningLimit: 1500,
      rollupOptions: offline ? { output: { inlineDynamicImports: true } } : {},
    },
    server: { port: 5180, strictPort: true },
    test: { environment: "node", include: ["src/**/*.test.ts"] },
  };
});
