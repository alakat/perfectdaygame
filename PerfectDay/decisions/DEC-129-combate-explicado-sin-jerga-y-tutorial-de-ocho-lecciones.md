---
id: DEC-129
type: decision
title: "Combate explicado y sin jerga; tutorial de ocho lecciones"
status: vigente
tags: [decision, combate, interfaz, nivel-media]
relations:
  traces_to: [PLAN-OLAS-5-8]
  implemented_by: [packages/rules-core/src/decide.ts, apps/client/src/game/textosCombate.ts, apps/client/src/game/combatLog.ts, apps/client/src/game/tutorial.ts, apps/client/src/ui/combate/LeyendaTablero.tsx]
  related: [DEC-014, DEC-052, DEC-084, DEC-098, DEC-100, DEC-102]
---
# DEC-129 — Combate explicado y sin jerga; tutorial de ocho lecciones

```text
ID:            DEC-129
Fecha:         2026-12-10
Nivel:         media
Título:        Combate explicado y sin jerga; tutorial de ocho lecciones
Decisión:      rules-core expone activationEndUt y chargeOdds (decide usa la misma función para Esperar y Terminar). Los textos de combate viven en un solo fichero (textosCombate.ts): bandos por color (azul y rojo), rechazos en palabras (el código queda en data-motivo), sin coordenadas (el destino va en data-destino), y terrenos derivados del catálogo (bocadillo en las casillas vacías de terreno no predominante, más la leyenda). Esperar dice «suma N UT»; Terminar, «sin actuar: como Esperar»; «¡A por ellos!», su probabilidad y su premio. El tutorial usa «cola de turnos» y suma las lecciones 6 (intención y peligro), 7 (estados) y 8 («¡A por ellos!»).
Razón:         Hallazgos A-11, A-12, A-13 y A-14: un solo vocabulario y una sola explicación por concepto. El terreno solo cambia el movimiento (DEC-014).
Trazabilidad:  Especificación: okf/plan/PLAN-olas-5-a-8.md (ola 6)
               Casos: TC-1402, TC-1404, TC-1405, TC-1411..TC-1413, TC-1416
               Código: packages/rules-core/src/decide.ts; apps/client/src/game/textosCombate.ts, combatLog.ts, tutorial.ts, ui/combate/acciones.ts, LeyendaTablero.tsx, MatchScreen.tsx (rama perfectday/exp-ola6)
Relacionadas:  [[DEC-014]], [[DEC-052]], [[DEC-084]], [[DEC-098]], [[DEC-100]], [[DEC-102]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
