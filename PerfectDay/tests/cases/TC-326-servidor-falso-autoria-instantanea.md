---
id: TC-326
type: test
title: "Servidor falso: autoría, instantánea de catálogo y rival con la unidad publicada"
status: vigente
tags: [test, happy-path, nivel-unitario, hito-H4, f4]
relations:
  traces_to: [HU-017, REQ-022, ESP-006]
  depends_on: [DS-006]
  implemented_by: [apps/client/test/f4-editor.test.ts]
  related: [DEC-039, DEC-040]
---

# TC-326 — Servidor falso: autoría, instantánea de catálogo y rival con la unidad publicada

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Historia de usuario:** [[HU-017]]
- **Hito:** H4 — Creación de unidades (F4, carril C)
- **Datos de prueba:** Servidor falso con reloj virtual + [[DS-006]].
- **Pasos:** Catálogo inicial; publicar una unidad; crear sala, aceptar y llegar a EJERCITOS.
- **Resultado esperado:** El catálogo trae la unidad de Carla con autor y versión; el estado de preparación lleva `catalogHash` igual al devuelto al publicar; el rival simulado usa la unidad publicada.
- **Evidencia:** `tests/evidence/<fecha>/TC-326/` (JSON/TXT generados por el test, cuando aplica).
