---
id: TC-667
type: test
title: "Toda unidad se pinta con su sprite en todos los modos; insignia de preparación"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-061, REQ-090, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077]
---

# TC-667 — Toda unidad se pinta con su sprite en todos los modos; insignia de preparación

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-061]], [[REQ-090]] (carril U, ESP-012 §7.1, tarea U1-05)
- **Datos de prueba:** práctica (semilla 7, y con el ejército druida, asesino y mago), hot-seat (semilla 7), tutorial (lección 1) y puzle «alcance», todos con `anim=0&ia=0`.
- **Pasos:** leer en cada modo el sprite con que se pinta cada unidad (`__pdFiguras`); en hot-seat, jugar hasta un ataque preparado y leer las insignias (`__pdPreparando`).
- **Resultado esperado:** toda unidad se pinta con un `sprite.*` (ninguna con inicial) y el druida con `sprite.druid.1`; quien prepara un ataque lleva la insignia de preparación.
- **Evidencia:** `tests/evidence/<fecha>/TC-667/`: capturas numeradas por paso (`NN-<paso>.png`).
