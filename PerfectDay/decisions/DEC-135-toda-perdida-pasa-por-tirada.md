---
id: DEC-135
type: decision
title: "Toda pérdida de una opción pasa por tirada"
status: vigente
tags: [decision, senda, eventos, nivel-media]
relations:
  traces_to: [MACRO-SENDA-LARGA, ESP-014]
  refines: [DEC-132]
  implemented_by: [okf/plan/senda/eventos/tools/eventos.py]
---
# DEC-135 — Toda pérdida de una opción pasa por tirada

```text
ID:            DEC-135
Fecha:         2026-12-17
Nivel:         media
Título:        Toda pérdida de una opción pasa por tirada
Decisión:      Una opción de encrucijada solo puede ir sin tirada si no hace perder nada al jugador (coste pagado al elegir y ganancia segura). Si la opción puede hacer perder algo, lleva tirada siempre y la pérdida vive en los resultados de la tirada, nunca fija en la opción. Excepción: la opción que lanza un combate, que se resuelve en la batalla. Afina DEC-132, que permitía opciones de resultado fijo con pérdida.
Razón:         Indicación de Miki al validar «El vado cerrado» (2026-12-17): una opción sin tirada en la que el jugador pierde algo debe llevar tirada siempre. Una pérdida segura y sin azar se lee como un peaje, no como una decisión.
Trazabilidad:  Especificación: okf/plan/ESP-014-eventos-de-la-senda-diseno.md §4
               Código: okf/plan/senda/eventos/tools/eventos.py (validar)
Relacionadas:  [[DEC-132]], [[DEC-134]]
Estado:        vigente
```
