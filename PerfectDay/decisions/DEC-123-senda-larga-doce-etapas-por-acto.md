---
id: DEC-123
type: decision
title: "Senda larga: 12 etapas por acto"
status: vigente
tags: [decision, senda, balance, nivel-alta]
relations:
  traces_to: [PLAN-OLAS-5-8, MACRO-SENDA-LARGA]
  implemented_by: [packages/senda/src/map.ts, packages/senda/src/score.ts, apps/client/src/ui/senda/Mapa.tsx, apps/client/src/game/senda/storage.ts]
  related: [DEC-058, DEC-118, DEC-130]
---
# DEC-123 — Senda larga: 12 etapas por acto

```text
ID:            DEC-123
Fecha:         2026-12-10
Nivel:         alta
Título:        Senda larga: 12 etapas por acto
Decisión:      Cada acto tiene 12 etapas (actos[].etapas = 12). Pesos del generador: batalla 40, élite 10, encrucijada 35, campamento 4, mercado 11. Los encuentros siguen siendo el castigo de la noche con su probabilidad de antes (0,4 al marchar de noche, 0,5 al acampar al raso); su tope por acto pasa de 2 a 5. El mapa se desplaza dentro de su escenario. Una senda guardada con otra estructura de actos da ACTOS_DISTINTOS: no se carga ni se borra.
Razón:         Petición de Miki (DEC-118: «cada acto 4 combates, es poco»). Se alinea con DEC-130: lo que se vuelve frecuente es la encrucijada, y los encuentros no pasan a ser paradas fijas.
Trazabilidad:  Especificación: okf/plan/MACRO-senda-larga-y-encuentros.md (MACRO-01), okf/plan/PLAN-olas-5-a-8.md (ola 7)
               Casos: TC-1340, TC-1345, TC-1346, TC-1350..TC-1353
               Código: packages/senda/src/map.ts, score.ts, apps/client/src/ui/senda/Mapa.tsx, cartucho-senda-b.css, Inicio.tsx, game/senda/storage.ts (rama perfectday/exp-ola7)
Relacionadas:  [[DEC-058]], [[DEC-118]], [[DEC-130]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
