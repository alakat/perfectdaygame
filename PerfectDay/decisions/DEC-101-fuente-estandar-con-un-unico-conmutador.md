---
id: DEC-101
type: decision
title: "Fuente estándar con un único conmutador"
status: vigente
tags: [decision, interfaz, tipografia, nivel-media]
relations:
  supersedes: [DEC-086]
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/src/ui/tokens.css, apps/client/src/ui/cartucho/cartucho.css, apps/client/src/board/Board.ts]
  related: [DEC-075, DEC-094]
---
# DEC-101 — Fuente estándar con un único conmutador

```text
ID:            DEC-101
Fecha:         2026-12-09
Nivel:         media
Título:        Fuente estándar con un único conmutador
Decisión:      Atkinson Hyperlegible en toda la interfaz mediante el token --pd-fuente-ui (también lo lee el texto del tablero), con cifras tabulares y nada por debajo de 12 px. La fuente pixelada queda solo en el logotipo en texto. Para volver atrás basta con apuntar el token a var(--pd-fuente-pixel).
Razón:         P-16: Miki, «la fuente se ve muy mal, todo se entiende confuso»; fuente estándar hasta fases finales. Sustituye a la comparativa de P-06 y en parte a DEC-086 (tipografía pixelada).
Trazabilidad:  Especificación: okf/plan/PENDIENTES-exp-cartucho.md, okf/plan/ANALISIS-feedback-y-dano.md
               Casos: TC-1022, TC-1023
               Código: apps/client/src/ui/tokens.css, apps/client/src/ui/cartucho/cartucho.css, apps/client/src/board/Board.ts (rama perfectday/exp-ola31, integrada en perfectday/exp-cartucho)
Sustituye a:   DEC-086 (en parte)
Relacionadas:  [[DEC-075]], [[DEC-094]]
Estado:        vigente; validada por Miki el 2026-12-10 («ahora el juego es legible, lo dejamos así por ahora»)
```
