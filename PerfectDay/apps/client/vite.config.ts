import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const server = process.env.PD_SERVER_URL ?? "http://localhost:2567";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { "/api": { target: server, rewrite: (p) => p.replace(/^\/api/, "") } },
  },
  preview: {
    port: 4173,
    proxy: { "/api": { target: server, rewrite: (p) => p.replace(/^\/api/, "") } },
  },
});
