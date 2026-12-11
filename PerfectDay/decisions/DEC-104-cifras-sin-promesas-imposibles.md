---
id: DEC-104
type: decision
title: "Cifras sin promesas imposibles"
status: vigente
tags: [decision, combate, interfaz, pronostico, nivel-media]
relations:
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/src/game/prevision.ts, apps/client/src/game/senda/ficha.ts, apps/client/src/ui/senda/Compania.tsx]
  related: [DEC-079, DEC-095, DEC-096, DEC-098]
---
# DEC-104 — Cifras sin promesas imposibles

```text
ID:            DEC-104
Fecha:         2026-12-09
Nivel:         media
Título:        Cifras sin promesas imposibles
Decisión:      El pronóstico recorta el daño mostrado a la vida que le queda al objetivo («Quita 60 PV (de 135)»); el acierto solo se muestra si es menor del 100 % (con v2 desaparece «acierto 100 %» de la ficha y de la nota de aguante).
Razón:         Flecos de la ola 3: mostrar más daño del posible o un acierto seguro confundía. Es solo presentación (DEC-079). Pendiente: el menú de acciones aún muestra el daño sin recortar.
Trazabilidad:  Especificación: okf/plan/PENDIENTES-exp-cartucho.md, okf/plan/ANALISIS-feedback-y-dano.md
               Casos: TC-1030..TC-1032
               Código: apps/client/src/game/prevision.ts, apps/client/src/game/senda/ficha.ts, apps/client/src/ui/senda/Compania.tsx (rama perfectday/exp-ola31, integrada en perfectday/exp-cartucho)
Relacionadas:  [[DEC-079]], [[DEC-095]], [[DEC-096]], [[DEC-098]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
