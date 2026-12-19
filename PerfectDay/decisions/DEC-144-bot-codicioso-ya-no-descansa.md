---
id: DEC-144
type: decision
title: "El bot codicioso ya no descansa y la calibración anterior deja de ser comparable"
status: vigente
tags: [decision, senda, bots, calibracion, nivel-media]
relations:
  traces_to: [ESP-015, DEC-137, ESP-013]
  refines: [DEC-137]
  implemented_by: [packages/senda/src/bots/politicas.ts, packages/senda/src/bots/informe.ts]
  related: [DEC-082, DEC-127]
---
# DEC-144 — El bot codicioso ya no descansa y la calibración anterior deja de ser comparable

```text
ID:            DEC-144
Fecha:         2026-12-19
Nivel:         media
Título:        El bot codicioso ya no descansa y la calibración anterior deja de ser comparable
Decisión:      El bot «codicioso» no descansa nunca en el mapa: antes solo acampaba cuando entraba en vigilia, y sin vigilia no hay motivo. Las cifras de calibración anteriores (DS-OLA7, ESP-013) dejan de ser comparables con las nuevas. La recalibración se hace en el plan 015d. El indicador 30 queda «Días que dura una senda ganada» con objetivo 6,5-9 días en los dos modos.
Razón:         Dar al codicioso una regla de descanso nueva lo habría convertido en otro bot; mantener su definición («no descansa salvo obligado») es lo coherente. Recalibrar ahora no tiene sentido porque el mapa, los eventos y las reliquias cambian en los planes 015b a 015d.
Trazabilidad:  Especificación: okf/plan/ESP-015-motor-de-eventos-y-senda-sin-plazo.md; okf/plan/PLAN-015a-senda-sin-plazo-y-reliquias.md
               Código: packages/senda/src/bots/politicas.ts, packages/senda/src/bots/informe.ts; datos de referencia: DS-OLA7, ESP-013
Relacionadas:  [[DEC-137]], [[DEC-082]], [[DEC-127]]
Estado:        vigente
```
