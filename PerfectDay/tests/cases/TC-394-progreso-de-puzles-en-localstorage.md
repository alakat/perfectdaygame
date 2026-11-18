---
id: TC-394
type: test
title: "Progreso de puzles: mejor marca, datos corruptos y almacenamiento no disponible"
status: vigente
tags: [test, error, nivel-unitario, ola-2, puzles]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola2-puzles.test.ts]
  related: [DEC-050]
---

# TC-394 — Progreso de puzles: mejor marca, datos corruptos y almacenamiento no disponible

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest)
- **Especificación:** [[ESP-007]] (Ola 2, O2-6, carril E)
- **Datos de prueba:** almacenamiento en memoria, almacenamiento que lanza y almacenamiento nulo; URL `?modo=puzle&id=alcance`.
- **Pasos:** apuntar varias resoluciones; corromper lo guardado; usar un almacenamiento que lanza; leer las opciones de la URL.
- **Resultado esperado:** se conserva la mejor marca por puzle; lo corrupto se ignora; sin almacenamiento no se lanza y se informa de que no se guardó; la URL da el modo «puzle» y su id.
- **Evidencia:** `tests/evidence/<fecha>/TC-394/` (progreso.json).
