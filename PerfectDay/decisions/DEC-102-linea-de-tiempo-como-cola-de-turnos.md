---
id: DEC-102
type: decision
title: "La línea de tiempo pasa a cola de turnos"
status: vigente
tags: [decision, combate, interfaz, nivel-media]
relations:
  supersedes: [DEC-086]
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/src/ui/combate/Timeline.tsx, apps/client/src/ui/combate/cola-turnos.css, apps/client/src/game/timeline.ts, apps/client/src/ui/MatchScreen.tsx]
  related: [DEC-048, DEC-053, DEC-077, DEC-084, DEC-098]
---
# DEC-102 — La línea de tiempo pasa a cola de turnos

```text
ID:            DEC-102
Fecha:         2026-12-09
Nivel:         media
Título:        La línea de tiempo pasa a cola de turnos
Decisión:      La regla de +0 a +30 UT pasa a una lista vertical en orden de actuación: número, sprite, nombre, «en N UT» y vida. La activa va primera, grande y dorada («AHORA»); aliado azul, rival rojo; intención del rival con el texto de su pastilla; ataque preparado con barra de carga; fila discontinua «Tu acción te pondrá aquí»; lo posterior a +30 UT tras «más tarde». Plegable a una tira de sprites.
Razón:         P-14 (urgente, ola 3.1): leer posiciones en un eje no se entendía de un vistazo; una lista con la UT como cifra es más sencilla. Se mantiene el modelo de la pila del núcleo.
Trazabilidad:  Especificación: okf/plan/PENDIENTES-exp-cartucho.md, okf/plan/ANALISIS-feedback-y-dano.md
               Casos: TC-1025..TC-1029
               Código: apps/client/src/ui/combate/Timeline.tsx, apps/client/src/ui/combate/cola-turnos.css, apps/client/src/game/timeline.ts, apps/client/src/ui/MatchScreen.tsx (rama perfectday/exp-ola31, integrada en perfectday/exp-cartucho)
Sustituye a:   DEC-086 (en parte)
Relacionadas:  [[DEC-048]], [[DEC-053]], [[DEC-077]], [[DEC-084]], [[DEC-098]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
