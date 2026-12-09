---
id: TC-1101
type: test
title: "Elige tu compañía con teclado: flechas, Intro y Esc"
status: vigente
tags: [test, happy-path, nivel-e2e, ola4, senda, nueva-senda, p-13, teclado]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola4-nueva-senda.spec.ts, apps/client/src/ui/senda/ElegirCompania.tsx]
  related: [DEC-110, DEC-094]
---

# TC-1101 — Elige tu compañía con teclado: flechas, Intro y Esc

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** P-13; navegación de consola como la pantalla de título ([[DEC-094]]).
- **Datos de prueba:** Crónica con el desbloqueo de la ascensión 1; semilla 77.
- **Pasos:** Senda nueva → Esc (vuelve al inicio) → Senda nueva → ↓ → → → Intro.
- **Resultado esperado:** Esc vuelve al inicio; ↓ elige Los Cazadores; → sube a la ascensión 1 (◀ ▶); Intro empieza la senda con Los Cazadores y ascensión 1.
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1101/`; `okf/arte/exp-arte/o4-TC-1101-01-teclado-cazadores-ascension-1.png`.
