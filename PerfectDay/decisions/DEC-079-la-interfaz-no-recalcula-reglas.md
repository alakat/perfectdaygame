---
id: DEC-079
type: decision
title: "La interfaz no recalcula reglas"
status: vigente
tags: [decision, interfaz, arquitectura, nivel-media]
relations:
  traces_to: [ESP-011, ESP-012, REQ-093, REQ-094, REQ-097, HU-062, HU-064]
  implemented_by: [packages/senda/src/index.ts, packages/senda/src/attrs.ts, packages/senda/src/clock.ts, packages/senda/src/battle.ts, apps/client/src/ui/senda]
  related: [DEC-054]
---

# DEC-079 — La interfaz no recalcula reglas

```text
ID:            DEC-079
Fecha:         2026-11-20
Nivel:         media
Título:        La interfaz no recalcula reglas
Decisión:      Desglose de atributos, previsualización de ascenso, llegada de marchas
               y descansos, precio de plazas y participación los expone
               `packages/senda`; el cliente solo los pinta. El rival tipo lo da
               `typicalRival` y es siempre un soldado de rango 1 (ESP-012 §4.4, regla
               16). Coherente con DEC-054.
Razón:         Evita que la interfaz y el núcleo diverjan (la previsualización del
               ascenso debe coincidir con el resultado).
Trazabilidad:  Especificación: ESP-011 §9; ESP-012 §4.3 y §4.4 (regla 16)
               Requisitos/HU: REQ-093, REQ-094, REQ-097, HU-062, HU-064
               Código: packages/senda/src/index.ts, packages/senda/src/attrs.ts,
               packages/senda/src/clock.ts, packages/senda/src/battle.ts,
               apps/client/src/ui/senda
Relacionadas:  [[DEC-054]]
Estado:        vigente (aprobada por Miki el 2026-11-20)
```
