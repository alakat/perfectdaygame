---
id: TC-425
type: test
title: "El puzle declara intenciones prohibidas: el solucionador no las usa y la conexión local las rechaza"
status: vigente
tags: [test, error-path, nivel-unitario, ola-2, puzles]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola2-puzles.test.ts]
  related: [DEC-050]
---

# TC-425 — El puzle declara intenciones prohibidas: el solucionador no las usa y la conexión local las rechaza

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest, motor real)
- **Especificación:** [[ESP-007]] (Ola 2, O2-6, carril H)
- **Datos de prueba:** puzle `concentrar` (`prohibidas: ["Charge"]`); puzle `alcance` (sin prohibidas); variantes con `prohibidas` inválidas.
- **Pasos:** consultar el motivo de cada intención; resolver sin la prohibición; validar las variantes; enviar «¡A por ellos!» por la conexión local del puzle.
- **Resultado esperado:** «Charge» está prohibida con el motivo «En este puzle no se puede cargar («¡A por ellos!»)» y «Wait» no; en `alcance` no hay prohibidas; la solución guardada no carga; `["Attack"]` y `[]` no pasan el esquema; la conexión rechaza la carga con INTENCION_PROHIBIDA y ese motivo, sin añadir eventos.
- **Evidencia:** `tests/evidence/<fecha>/TC-425/` (prohibida.json).
