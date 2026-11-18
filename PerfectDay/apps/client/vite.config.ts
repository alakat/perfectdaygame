import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const server = process.env.PD_SERVER_URL ?? "http://localhost:2567";

export default defineConfig({
  plugins: [react()],
  // Phaser 4 ocupa ~1,2 MB minificado en su propio chunk (carga diferida al empezar partida).
  build: { chunkSizeWarningLimit: 1600 },
  server: {
    port: 5173,
    // Las pantallas de carga diferida se transforman al arrancar y no en la primera visita: sin esto, la primera
    // entrada a una sala tras levantar el servidor tarda varios segundos (TC-150 fallaba en frío).
    warmup: {
      clientFiles: [
        "./src/ui/online/LobbyScreen.tsx",
        "./src/ui/online/RoomScreen.tsx",
        "./src/ui/editor/UnitEditorScreen.tsx",
        "./src/ui/MatchScreen.tsx",
      ],
    },
    proxy: { "/api": { target: server, ws: true, rewrite: (p) => p.replace(/^\/api/, "") } },
  },
  preview: {
    port: 4173,
    proxy: { "/api": { target: server, ws: true, rewrite: (p) => p.replace(/^\/api/, "") } },
  },
});
