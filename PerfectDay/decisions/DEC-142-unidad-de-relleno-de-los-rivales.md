---
id: DEC-142
type: decision
title: "Unidad de relleno de los rivales (rivales.unidadDeRelleno)"
status: vigente
tags: [decision, senda, rivales, datos, nivel-media]
relations:
  traces_to: [ESP-015, DEC-137]
  refines: [DEC-137]
  implemented_by: [packages/content/data/senda.json, packages/content/src/senda.ts, packages/senda/src/rival.ts, packages/senda/src/run.ts]
  related: [DEC-072, DEC-125, DEC-139]
---
# DEC-142 — Unidad de relleno de los rivales (rivales.unidadDeRelleno)

```text
ID:            DEC-142
Fecha:         2026-12-19
Nivel:         media
Título:        Unidad de relleno de los rivales (rivales.unidadDeRelleno)
Decisión:      La clave `rivales.unidadDeRelleno` sustituye a `reloj.recargo.unidad`. Es la unidad rival de rango 1 (morralla) que rellena los mínimos de un asalto, los huecos de una cantera vacía y la unidad extra del modificador «Refuerzos». `createRun` la valida contra el catálogo de rivales.
Razón:         Al retirar el recargo del plazo (DEC-137), `reloj.recargo.unidad` desapareció con él, pero esa unidad se usaba también fuera del plazo. Moverla a `rivales` la deja donde corresponde y evita conservar un bloque `reloj.recargo` solo por ella. Descartado dejar `reloj.recargo` reducido a un campo.
Trazabilidad:  Especificación: okf/plan/ESP-015-motor-de-eventos-y-senda-sin-plazo.md; okf/plan/PLAN-015a-senda-sin-plazo-y-reliquias.md
               Código: packages/content/data/senda.json, packages/content/src/senda.ts, packages/senda/src/rival.ts, packages/senda/src/run.ts (informe de la tarea 3 a 5 de PLAN-015a)
Relacionadas:  [[DEC-137]], [[DEC-072]], [[DEC-125]], [[DEC-139]]
Estado:        vigente
```
