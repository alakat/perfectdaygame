---
id: DEC-098
type: decision
title: "Intención enemiga visible contra la IA"
status: vigente
tags: [decision, combate, ia, feedback, nivel-media]
relations:
  traces_to: [ESP-013]
  implemented_by: [packages/ai/src/intencion.ts, packages/content/data/reglas.json, apps/client/src/game/intenciones.ts, apps/client/src/ui/combate/Timeline.tsx]
  related: [DEC-045, DEC-079, DEC-095, DEC-096]
---
# DEC-098 — Intención enemiga visible contra la IA

```text
ID:            DEC-098
Fecha:         2026-12-09
Nivel:         media
Título:        Intención enemiga visible contra la IA
Decisión:      El núcleo de la IA expone planIntent/planIntents, que repiten la misma
               decisión que tomará la IA con los evaluadores de su perfil; el daño sale
               de previewStrike. Se enseña en la ficha del rival en la línea de tiempo
               (retrato del objetivo y «−N») y con una pastilla sobre el RIVAL que
               actuará («→ Asesino −6», calavera si la derriba, «cae antes» si un rival
               anterior ya la derriba; daño recortado a la vida restante en orden de
               actuación). La unidad atacada no lleva marca (petición de Miki
               2026-12-09: sobre la atacada parecía un estado). Solo en el turno del jugador y con el tablero
               quieto. Oculta en línea (PvP y bot del servidor) y en hot-seat. Se apaga
               sin tocar las reglas con ayudas.intencionRival en reglas.json o con
               PD_INTENCION=0 / VITE_PD_INTENCION=0.
Razón:         Los perfiles de IA de La Senda y del modo clásico son deterministas dado el
               estado (TC-1006, ~450 situaciones con v1 y v2): la intención es la decisión
               real, no una estimación. No cambia lo que decide la IA; el interruptor
               existe por si cambia demasiado la dificultad (petición de Miki: rollback
               de todo cambio que afecte al juego). Propuesta D-5 del análisis de
               feedback, aprobada por Miki el 2026-12-08.
Trazabilidad:  Especificación: okf/plan/ANALISIS-feedback-y-dano.md
               Casos: TC-1006, TC-1007, TC-1010, TC-1014, TC-1015
               Código: packages/ai/src/intencion.ts, packages/content/src/reglas.ts,
               packages/content/data/reglas.json, apps/client/src/game/intenciones.ts,
               ui/combate/Timeline.tsx, ui/MatchScreen.tsx, net/LocalConnection.ts
               (rama perfectday/exp-ola3)
Relacionadas:  [[DEC-045]], [[DEC-079]], [[DEC-095]], [[DEC-096]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
