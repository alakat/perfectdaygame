---
id: DEC-145
type: decision
title: "Guardado run.v3, descarte de run.v2 y compatibilidad con crónicas e iconos"
status: vigente
tags: [decision, senda, guardado, cliente, nivel-media]
relations:
  traces_to: [ESP-015, DEC-137]
  refines: [DEC-137]
  implemented_by: [apps/client/src/game/senda/storage.ts, packages/senda/src/score.ts, packages/senda/src/run.ts, apps/client/src/game/art/ui.ts]
  related: [DEC-111]
---
# DEC-145 — Guardado run.v3, descarte de run.v2 y compatibilidad con crónicas e iconos

```text
ID:            DEC-145
Fecha:         2026-12-19
Nivel:         media
Título:        Guardado run.v3, descarte de run.v2 y compatibilidad con crónicas e iconos
Decisión:      (1) La clave de guardado pasa a `perfectday.senda.run.v3` y el estado de la senda a `version: 3` (sin `ultimaAcampada`). Una senda guardada en `run.v2` no se migra: se descarta con su registro de batalla y se avisa con el aviso de descarte. (2) Se conserva la etiqueta `tramoDeMargen` en los textos de la crónica para poder leer las crónicas compartidas antes del cambio. (3) Los iconos de plazo y vigilia salen de `ui.ts`, pero sus PNG siguen en `arte-manifiesto.json`.
Razón:         Migrar un guardado v2 exigiría inventar qué hacer con plazo, vigilia y ultimaAcampada a mitad de una senda; descartarlo avisando es más simple y honesto. Las crónicas compartidas viven en enlaces ya publicados (DEC-111) y deben seguir leyéndose. Los PNG se conservan para no tocar el manifiesto de arte (DEC-089) en este plan.
Trazabilidad:  Especificación: okf/plan/ESP-015-motor-de-eventos-y-senda-sin-plazo.md; okf/plan/PLAN-015a-senda-sin-plazo-y-reliquias.md
               Código: apps/client/src/game/senda/storage.ts, packages/senda/src/score.ts, packages/senda/src/run.ts, apps/client/src/game/art/ui.ts, arte-manifiesto.json
Relacionadas:  [[DEC-137]], [[DEC-111]]
Estado:        vigente
```
