---
id: TC-393
type: test
title: "Gastar las activaciones sin cumplir el objetivo deja el puzle fallado y el reintento parte de lo mismo"
status: vigente
tags: [test, error, nivel-unitario, ola-2, puzles]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola2-puzles.test.ts]
  related: [DEC-050]
---

# TC-393 — Gastar las activaciones sin cumplir el objetivo deja el puzle fallado y el reintento parte de lo mismo

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest, conexión local)
- **Especificación:** [[ESP-007]] (Ola 2, O2-6, carril E)
- **Datos de prueba:** primer puzle empaquetado; el jugador termina cada activación sin actuar.
- **Pasos:** jugar terminando la activación hasta que haya veredicto; repetir desde cero.
- **Resultado esperado:** el veredicto pasa a «fallado» al empezar la activación propia siguiente al límite; el segundo intento parte de la misma posición y da la misma traza.
- **Evidencia:** `tests/evidence/<fecha>/TC-393/` (fallo-y-reintento.json).
