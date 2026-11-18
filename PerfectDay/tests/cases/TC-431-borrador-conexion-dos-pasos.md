---
id: TC-431
type: test
title: "Conexión con borrador: deshacer, cola de dos pasos y rechazo"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-2, borrador]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [apps/client/test/ola2-borrador.test.ts]
  related: [DEC-053]
---

# TC-431 — Conexión con borrador: deshacer, cola de dos pasos y rechazo

- **Tipo:** camino feliz y alternativos
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida hot-seat con semilla 7 (y la misma con `rechazar=Move`), envuelta en DraftConnection.
- **Pasos:** mover (borrador), deshacer, volver a mover y esperar; repetir con el rechazo del Move; con el borrador desactivado y con sendDirect; con un evento ajeno llegado durante el borrador.
- **Resultado esperado:** el Move no se envía hasta la siguiente acción (0 confirmadas), deshacer emite una instantánea `undo` y devuelve el estado real; al esperar se confirman 2 intenciones (Move y Wait) y el lote del Move llega sin los eventos ya mostrados; si el servidor rechaza el Move no se envía la acción y la vista vuelve al origen (rejected y snapshot); desactivado o con sendDirect se envía al instante; un evento ajeno descarta el borrador.
- **Evidencia:** `tests/evidence/<fecha>/TC-431/dos-pasos.json` y `rechazo.json`.
