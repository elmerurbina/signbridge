// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://signbridge.example",
  i18n: {
    defaultLocale: "en",
    locales: ["en", "es"],
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
