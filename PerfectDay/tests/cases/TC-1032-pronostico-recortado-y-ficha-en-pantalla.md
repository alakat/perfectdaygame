---
id: TC-1032
type: test
title: "En pantalla: «Quita N PV (de M)» sobre un objetivo con poca vida y ficha sin «acierto 100 %»"
status: vigente
tags: [test, happy-path, nivel-e2e, ola31, flecos]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/ola31-flecos.spec.ts, apps/client/src/game/prevision.ts, apps/client/src/ui/senda/Compania.tsx]
  depends_on: [tests/e2e/combate-fixtures.ts]
  related: [TC-1030, TC-1031]
---

# TC-1032 — Pronóstico recortado y ficha en pantalla

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]]; flecos (a) y (b) de la ola 3.1.
- **Datos de prueba:** batalla de La Senda con el Asesino activo junto al Acechador (B1) dejado en 20 PV.
- **Pasos:** elegir «Daga envenenadora» → señalar al Acechador → leer el bocadillo → «Ficha completa» del Asesino.
- **Resultado esperado:** con v2, «Quita 20 PV (de N)», cifra 20 y «Lo derriba»; en la ficha ninguna arma dice «acierto 100 %», el rótulo es «Daño contra…» y el aguante no dice «100 %».
- **Evidencia:** `tests/evidence/<fecha>/OLA31/TC-1032/01-pronostico-recortado-1280x720.png`, `02-ficha-sin-acierto-1280x720.png`. Copia: `okf/arte/exp-arte/o31-TC-1032-*.png`.
