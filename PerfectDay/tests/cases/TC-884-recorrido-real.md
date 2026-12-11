---
id: TC-884
type: test
title: "Recorrido real de una senda con los assets"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, exp-arte, recorrido]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-p.spec.ts]
  related: [DEC-089, DEC-090, DEC-087, DEC-086]
---

# TC-884 — Recorrido real de una senda con los assets

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]] (dirección «Cartucho isométrico» con los assets aprobados: [[DEC-089]], [[DEC-090]])
- **Datos de prueba:** Ninguno inyectado: senda nueva desde la portada (semilla fija), batalla jugada por la IA («IA juega por mí»).
- **Pasos:** Portada → La Senda → elegir compañía → mapa → marchar → despliegue → combate → tras la batalla y botín → mapa → descanso → reliquias → abandonar → fin.
- **Resultado esperado:** Todas las pantallas del recorrido se pintan con los assets aprobados y sin imágenes rotas.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-884/` (01-portada.png … 12-fin.png).
