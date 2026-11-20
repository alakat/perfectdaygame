---
id: DEC-080
type: decision
title: "La Senda: muerte permanente por defecto"
status: vigente
tags: [decision, roguelite, reglas, nivel-alta]
relations:
  traces_to: [ESP-010, ESP-011, ESP-012, REQ-075, REQ-081, HU-043, HU-046, HU-053]
  implemented_by: [packages/content/data/senda.json, packages/content/src/senda.ts, packages/senda/src/battle.ts, packages/senda/src/run.ts, packages/senda/src/score.ts, apps/client/src/ui/senda/Inicio.tsx, apps/client/src/game/senda/cronica.ts]
  related: [DEC-056]
---

# DEC-080 — La Senda: muerte permanente por defecto

```text
ID:            DEC-080
Fecha:         2026-11-20
Nivel:         alta
Título:        La Senda: muerte permanente por defecto
Decisión:      La senda tiene dos modos, elegibles al empezarla: con muerte
               permanente (por defecto), la unidad que cae en una batalla ganada
               muere y deja la compañía; sin ella se aplican las caídas, cicatrices y
               muerte de DEC-056. Perder una batalla termina la senda en los dos. El
               modo se guarda con la senda, multiplica la puntuación (× 1,5) y se ve
               en el inicio, la cabecera, la crónica y el texto para compartir. Con
               muerte permanente el campamento ofrece un recluta. Sustituye
               parcialmente a DEC-056 (su regla de caídas pasa a ser la del modo
               clásico); modifica REQ-075.
Razón:         Decisión de Miki del 2026-11-20: la muerte permanente es seña de
               identidad del juego. Da valor a la reserva, a los reclutas y a las
               plazas.
Trazabilidad:  Especificación: ESP-010 §4.7 y §4.8; ESP-011 §5.10; ESP-012 §4.4
               (regla 7)
               Requisitos/HU: REQ-075, REQ-081, HU-043, HU-046, HU-053
               Código: packages/content/data/senda.json,
               packages/content/src/senda.ts, packages/senda/src/battle.ts,
               packages/senda/src/run.ts, packages/senda/src/score.ts,
               apps/client/src/ui/senda/Inicio.tsx,
               apps/client/src/game/senda/cronica.ts
Relacionadas:  [[DEC-056]]
Estado:        vigente (aprobada por Miki el 2026-11-20)
```
