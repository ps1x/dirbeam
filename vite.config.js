import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [preact(), tailwindcss()],
  root: "src/client",
  build: { outDir: "../../dist", emptyOutDir: true, target: "es2020" },
});
