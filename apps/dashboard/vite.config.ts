import path from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    // Bind mounts de Docker en Windows no siempre disparan eventos nativos
    // de filesystem — sin polling, Vite nunca se entera de los cambios.
    watch: {
      usePolling: true,
    },
  },
});
