---
id: DEC-139
type: decision
title: "El tiempo mueve la luz: la noche es más dura que el día y cada día más que el anterior"
status: vigente
tags: [decision, senda, reloj, luz, dificultad, nivel-alta]
relations:
  traces_to: [ESP-015, MACRO-SENDA-LARGA]
  refines: [DEC-137]
  related: [DEC-065, DEC-125, DEC-134, DEC-138]
---
# DEC-139 — El tiempo mueve la luz: la noche es más dura que el día y cada día más que el anterior

```text
ID:            DEC-139
Fecha:         2026-12-19
Nivel:         alta
Título:        El tiempo mueve la luz: la noche es más dura que el día y cada día más que el anterior
Decisión:      Sin plazo, los tramos de tiempo que cobran los eventos y las marchas siguen existiendo y mueven el reloj de día y noche; las cifras de las fichas no cambian. Los rivales son más fuertes de noche que de día, y cada día más fuertes que el anterior. Además la dificultad sube con el avance en la senda.
Razón:         Miki: opción A a la pregunta de qué hacer con los 44 efectos de tiempo de 19 fichas aprobadas, y «día más débil que noche, día 1 más débil que día 2». Descartado cambiar esos costes por otros recursos (obligaba a rehacer y revalidar las fichas).
Trazabilidad:  Especificación: okf/plan/ESP-015-motor-de-eventos-y-senda-sin-plazo.md §3.2, §4.3 y §5
               Código: packages/senda/src/clock.ts, rival.ts, refuerzo.ts
Relacionadas:  [[DEC-137]], [[DEC-065]], [[DEC-125]], [[DEC-134]], [[DEC-138]]
Estado:        vigente; pendiente de implementar
```
