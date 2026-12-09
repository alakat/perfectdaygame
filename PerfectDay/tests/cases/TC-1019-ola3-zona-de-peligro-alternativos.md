---
id: TC-1019
type: test
title: "Zona de peligro: fuera de «Ajustes», casilla sin amenazas y con un arma elegida"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-ola3, zona-de-peligro, a-09]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/ola3-feedback-combate.spec.ts, apps/client/src/ui/MatchScreen.tsx]
  related: [DEC-092]
---

# TC-1019 — Zona de peligro: fuera de «Ajustes», casilla sin amenazas y con un arma elegida

- **Tipo:** alternativo
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]] (interfaz de combate); ola 3 del análisis de feedback (`okf/plan/ANALISIS-feedback-y-dano.md`: D-5, A-01, A-02, A-09).
- **Datos de prueba:** la escena de TC-1014.
- **Pasos:** abrir «Ajustes»; encender la zona con P; señalar una casilla a la que nadie llega; elegir un arma y señalar una casilla.
- **Resultado esperado:** «Ajustes» ya no tiene el conmutador de la zona; en una casilla sin amenazas no hay detalle; con un arma elegida manda el pronóstico y no sale el detalle de peligro.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA3/TC-1019/` y copia en `okf/arte/exp-arte/o3-TC-1019-*.png`.
