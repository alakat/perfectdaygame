---
id: DEC-117
type: decision
title: "Reglas de La Senda generadas de la configuración"
status: vigente
tags: [decision, senda, ayuda, nivel-media]
relations:
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/src/game/senda/reglasSenda.ts, apps/client/src/ui/senda/EnciclopediaSenda.tsx]
  related: [DEC-051, DEC-078, DEC-079]
---
# DEC-117 — Reglas de La Senda generadas de la configuración

```text
ID:            DEC-117
Fecha:         2026-12-09
Nivel:         media
Título:        Reglas de La Senda generadas de la configuración
Decisión:      Las reglas de La Senda (16 entradas) se generan de senda.json y de las reglas activas; se ven en la pestaña «La Senda» de la enciclopedia y en un popup único con buscador, abierto desde «Reglas» del mapa y desde el inicio de La Senda, que además resume «Cómo se juega».
Razón:         A-22 y parte de A-11: textos de ayuda que nunca se desfasan de la configuración. DEC-116 queda libre (salto de numeración del agente).
Trazabilidad:  Especificación: okf/plan/PENDIENTES-exp-cartucho.md, okf/plan/ANALISIS-feedback-y-dano.md
               Casos: TC-1150..TC-1157, TC-1128
               Código: apps/client/src/game/senda/reglasSenda.ts, apps/client/src/ui/senda/EnciclopediaSenda.tsx (rama perfectday/exp-ola4, integrada en perfectday/exp-cartucho)
Relacionadas:  [[DEC-051]], [[DEC-078]], [[DEC-079]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
