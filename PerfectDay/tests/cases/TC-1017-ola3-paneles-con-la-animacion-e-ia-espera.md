---
id: TC-1017
type: test
title: "Los paneles avanzan con la animación y la IA espera al tablero"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-ola3, reproduccion-sincronizada, a-01, a-02]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/ola3-feedback-combate.spec.ts, apps/client/src/ui/MatchScreen.tsx, apps/client/src/ui/BoardView.tsx, apps/client/src/board/Board.ts, apps/client/src/net/LocalConnection.ts]
  related: [DEC-053]
---

# TC-1017 — Los paneles avanzan con la animación y la IA espera al tablero

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]] (interfaz de combate); ola 3 del análisis de feedback (`okf/plan/ANALISIS-feedback-y-dano.md`: D-5, A-01, A-02, A-09).
- **Datos de prueba:** la escena de TC-1014 con animaciones lentas (`anim=2`) y la IA sin apenas pausa (`ia=40`).
- **Pasos:** terminar la activación y muestrear cada 25 ms lo mostrado (gancho `__pdReproduccion`), lo real, si el tablero anima y la UT de la línea de tiempo.
- **Resultado esperado:** la conexión va como mucho un lote por delante de la pantalla (la IA espera a que el tablero termine cada acción); hay muestras animando con los PV del Asesino aún sin el golpe en pantalla y ya restados en la conexión; la línea de tiempo nunca enseña una UT posterior a la real y a veces enseña una anterior; al terminar, lo mostrado y lo real coinciden.
- **Evidencia:** capturas y `muestras.json` en `tests/evidence/<fecha>/EXP-OLA3/TC-1017/` y copia en `okf/arte/exp-arte/o3-TC-1017-*.png`.
