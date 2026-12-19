---
id: DEC-132
type: decision
title: "Tirada, elección y coste en encuentros y encrucijadas"
status: vigente
tags: [decision, senda, eventos, nivel-alta]
relations:
  traces_to: [MACRO-SENDA-LARGA, ESP-014]
  refines: [DEC-130]
  related: [DEC-131, DEC-133, DEC-134]
---
# DEC-132 — Tirada, elección y coste en encuentros y encrucijadas

```text
ID:            DEC-132
Fecha:         2026-12-16
Nivel:         alta
Título:        Tirada, elección y coste en encuentros y encrucijadas
Decisión:      ENCUENTRO: algo que le ocurre a la compañía y escapa a su control. Siempre lleva una tirada y no siempre da opción. Sin opción, la tirada se ejecuta antes de presentarlo y se muestra ya resuelto (la interfaz puede retrasar el resultado para dar dramatismo). Con opción, el jugador elige y después se lanza la tirada. ENCRUCIJADA: decisión del jugador, siempre con elección; por norma pesa más que un encuentro; la elección determina el recurso al que afecta y una opción puede tener un coste para permitir premios potentes (subir de rango a cambio de provisiones, de sacrificar otra unidad o de que la unidad se ausente). Las probabilidades son siempre ocultas para el jugador. Se mantienen los repartos y tamaños de DEC-130 (30 y 15; 20/20/60 y 70/25/5).
Razón:         Instrucciones de Miki (2026-12-16) al rehacer las 45 fichas borrador. El encuentro debe sentirse como azar que cae encima; la encrucijada, como decisión con peso. Ocultar las probabilidades evita que la decisión se reduzca a una cuenta.
Trazabilidad:  Especificación: okf/plan/ESP-014-eventos-de-la-senda-diseno.md §1 y §4
               Código: packages/content/data/senda.json (esquema de eventos, pendiente), interfaz de la senda (pendiente)
Relacionadas:  [[DEC-130]], [[DEC-131]], [[DEC-133]], [[DEC-134]]
Estado:        vigente; pendiente de implementar
```
