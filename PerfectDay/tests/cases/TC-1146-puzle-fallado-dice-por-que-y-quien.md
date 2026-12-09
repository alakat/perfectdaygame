---
id: TC-1146
type: test
title: "Puzle fallado: dice por qué y quién sigue en pie, por su nombre"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, ola4, puzles, a-23]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola4-reto-puzles.spec.ts, apps/client/src/ui/Puzles.tsx]
  related: [DEC-115]
---

# TC-1146 — Puzle fallado: dice por qué y quién sigue en pie, por su nombre

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** A-23.
- **Datos de prueba:** Puzle «alcance».
- **Pasos:** Terminar la activación sin actuar.
- **Resultado esperado:** «No era por ahí» con el motivo («Se acabó tu única activación…») y «Sigue en pie: <nombre> (N de M PV)», sin códigos B1 en cabecera ni motivo.
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1146/`; `okf/arte/exp-arte/o4-TC-1146-01-puzle-motivo-1280.png` y `-960.png`.
