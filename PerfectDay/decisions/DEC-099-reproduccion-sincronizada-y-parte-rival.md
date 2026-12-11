---
id: DEC-099
type: decision
title: "Reproducción sincronizada, la IA espera al tablero y parte del turno rival"
status: vigente
tags: [decision, combate, interfaz, feedback, nivel-media]
relations:
  traces_to: [ESP-013]
  implemented_by: [apps/client/src/game/reproduccion.ts, apps/client/src/game/parteRival.ts, apps/client/src/ui/combate/ParteTurnoRival.tsx, apps/client/src/net/LocalConnection.ts]
  related: [DEC-053, DEC-084, DEC-098]
---
# DEC-099 — Reproducción sincronizada, la IA espera al tablero y parte del turno rival

```text
ID:            DEC-099
Fecha:         2026-12-09
Nivel:         media
Título:        Reproducción sincronizada, la IA espera al tablero y parte del turno rival
Decisión:      La pantalla muestra el estado que el tablero ya ha animado, evento a evento
               (paneles, barras, línea de tiempo, registro y avisos). La IA local espera a
               que el tablero termine cada acción (tope de 8 s) antes de su pausa
               habitual. Al volver el turno del jugador sale un parte compacto del turno
               rival, generado de los eventos, en la columna derecha; sin cierre por
               tiempo (×, Escape o al actuar). El modo rápido de los tests (anim=0) se
               mantiene.
Razón:         Hallazgos A-01 y A-02 del análisis (la IA actuaba cada 600 ms sin esperar a
               la animación y la interfaz cambiaba antes de verse el golpe). Miki se quejó
               antes de partes que tapan títulos: por eso va en la columna derecha y es
               descartable. Solo cambia cuándo juega la IA, no qué decide: no es mecánica
               y no lleva interruptor de reglas.
Trazabilidad:  Especificación: okf/plan/ANALISIS-feedback-y-dano.md
               Casos: TC-1008, TC-1009, TC-1011, TC-1016, TC-1017
               Código: game/reproduccion.ts, game/parteRival.ts,
               ui/combate/ParteTurnoRival.tsx, board/Board.ts, ui/BoardView.tsx,
               ui/useMatch.ts, net/LocalConnection.ts, net/DraftConnection.ts,
               net/GameConnection.ts (rama perfectday/exp-ola3)
Relacionadas:  [[DEC-053]], [[DEC-084]], [[DEC-098]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
