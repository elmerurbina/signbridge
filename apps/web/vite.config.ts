import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Deployed on Vercel under /app (see vercel.json). Building into dist/app keeps
// request paths and file paths identical, so no path rewriting is needed.
export default defineConfig({
  base: "/app/",
  build: { outDir: "dist/app", emptyOutDir: true },
  plugins: [react(), tailwindcss()],
  server: { port: 3000, proxy: { "/api": "http://localhost:8000" } },
});
