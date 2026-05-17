import { defineConfig } from "vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";

/**
 * Build de librería del widget distribuible.
 *
 * Genera un único archivo IIFE autoejecutable (`dist-widget/newsletter-widget.js`)
 * con React y el CSS embebidos. El integrador solo incrusta ese `<script>`.
 */
export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  // React comprueba `process.env.NODE_ENV`; sin esto fallaría en el navegador.
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  // El widget es autocontenido (SVGs inline): no se copian assets de `public/`.
  publicDir: false,
  build: {
    outDir: "dist-widget",
    emptyOutDir: true,
    lib: {
      entry: "src/widget.tsx",
      name: "NewsletterWidget",
      formats: ["iife"],
      fileName: () => "newsletter-widget.js",
    },
  },
});
