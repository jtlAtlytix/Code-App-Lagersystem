import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  server: { host: "::", port: 8080, hmr: { overlay: false } },   // dev only
  preview: { host: true, port: 4173 },                           // local preview
  build: {
    outDir: "dist",
    assetsDir: "assets",
    sourcemap: false,
    modulePreload: false,                     // <- vigtigt
    rollupOptions: {
      output: {
        inlineDynamicImports: true,           // <- ét bundle, nemt for hosten
        manualChunks: undefined               // <- ingen splitting
      }
    }
  }
}));
