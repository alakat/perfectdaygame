---
id: DEC-122
type: decision
title: "La intención enemiga cuenta lo que resuelve la pila antes del turno del rival"
status: vigente
tags: [decision, combate, nucleo, ia, nivel-media]
relations:
  traces_to: [PLAN-OLAS-5-8]
  implemented_by: [packages/rules-core/src/match.ts, packages/ai/src/intencion.ts, apps/client/src/game/intenciones.ts, apps/client/src/game/timeline.ts]
  related: [DEC-079, DEC-098]
---
# DEC-122 — La intención enemiga cuenta lo que resuelve la pila antes del turno del rival

```text
ID:            DEC-122
Fecha:         2026-12-10
Nivel:         media
Título:        La intención enemiga cuenta lo que resuelve la pila antes del turno del rival
Decisión:      El núcleo expone stateAtActivation: resuelve los efectos de estado, el fin de los estados y los ataques preparados anteriores al turno del rival, y se salta las demás activaciones. planIntent decide sobre ese estado y gana el tipo «cae» (el rival cae antes de actuar). La pantalla toma del núcleo la vida que tendrá el objetivo cuando el rival actúe.
Razón:         La intención ignoraba el veneno: las cifras, «cae antes» y la calavera podían mentir. Sigue siendo la decisión real de la IA (TC-1006, TC-1303).
Trazabilidad:  Especificación: okf/plan/PLAN-olas-5-a-8.md (ola 5)
               Casos: TC-1302, TC-1303, TC-1304, TC-1313
               Código: packages/rules-core/src/match.ts, packages/rules-core/src/index.ts, packages/ai/src/intencion.ts, game/intenciones.ts, game/timeline.ts (rama perfectday/exp-ola5)
Relacionadas:  [[DEC-079]], [[DEC-098]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
