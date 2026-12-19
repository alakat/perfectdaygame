---
id: DEC-147
type: decision
title: "Formato de fichas: extensiones de la validación"
status: vigente
tags: [decision, senda, eventos, fichas, nivel-media]
relations:
  traces_to: [ESP-015, ESP-014]
  refines: [DEC-140, DEC-135]
  implemented_by: [packages/content/src/senda.ts, packages/senda/src/effects.ts, packages/senda/src/stops.ts, okf/plan/senda/eventos]
  related: [DEC-132, DEC-134]
---
# DEC-147 — Formato de fichas: extensiones de la validación

```text
ID:            DEC-147
Fecha:         2026-12-19
Nivel:         media
Título:        Formato de fichas: extensiones de la validación
Decisión:      El formato de las fichas de evento admite cinco extensiones que pidieron las fichas validadas por Miki: (1) opción `alternativa`: efectos que se aplican cuando fallan las `condiciones` de la opción (Ysolde). (2) Resultado `sustitutoSiLlena`: lo que se da si la compañía está llena (el Lobo mítico). (3) Provisiones `"todas"` con acción `quitar`. (4) `herir` con `base: actual` y `a: misma`. (5) Una opción de encuentro sin tirada si lleva `costeEfectos` (los ladrones), coherente con DEC-135.
Razón:         Las fichas ya validadas no se podían expresar con el formato de DEC-140; ampliar el formato cuesta menos que reescribir fichas que Miki ya aprobó. La quinta extensión no contradice DEC-135 (toda pérdida pasa por tirada): la pérdida va en `costeEfectos`, que es el coste elegido, no una consecuencia de la opción.
Trazabilidad:  Especificación: okf/plan/ESP-015-motor-de-eventos-y-senda-sin-plazo.md; okf/plan/PLAN-015a-senda-sin-plazo-y-reliquias.md
               Código: packages/content/src/senda.ts, packages/senda/src/effects.ts, packages/senda/src/stops.ts; fichas en okf/plan/senda/eventos
Relacionadas:  [[DEC-140]], [[DEC-135]], [[DEC-132]], [[DEC-134]]
Estado:        vigente
```
