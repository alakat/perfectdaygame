---
id: DEC-113
type: decision
title: "Relevo explicado y puntuación a la vista"
status: vigente
tags: [decision, senda, interfaz, nivel-media]
relations:
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/src/game/senda/relevo.ts, apps/client/src/ui/senda/AvisoRelevo.tsx, apps/client/src/ui/senda/Fases.tsx]
  related: [DEC-066, DEC-068]
---
# DEC-113 — Relevo explicado y puntuación a la vista

```text
ID:            DEC-113
Fecha:         2026-12-09
Nivel:         media
Título:        Relevo explicado y puntuación a la vista
Decisión:      En el relevo se ve «Asalto N de M: la parada sigue», qué se arrastra (PV, caídas, rivales heridos, participantes) y cuándo se cobra el premio. El desglose de la puntuación se ve en el fin de senda sin abrir la ventana «Crónica».
Razón:         A-19 y A-20: el relevo y la puntuación no se entendían.
Trazabilidad:  Especificación: okf/plan/PENDIENTES-exp-cartucho.md, okf/plan/ANALISIS-feedback-y-dano.md
               Casos: TC-1125..TC-1127
               Código: apps/client/src/game/senda/relevo.ts, apps/client/src/ui/senda/AvisoRelevo.tsx, apps/client/src/ui/senda/Fases.tsx (rama perfectday/exp-ola4, integrada en perfectday/exp-cartucho)
Relacionadas:  [[DEC-066]], [[DEC-068]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
