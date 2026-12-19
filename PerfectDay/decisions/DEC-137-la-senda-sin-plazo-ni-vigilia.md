---
id: DEC-137
type: decision
title: "La senda no tiene plazo ni vigilia"
status: vigente
tags: [decision, senda, reloj, plazo, vigilia, nivel-alta]
relations:
  traces_to: [ESP-015, MACRO-SENDA-LARGA]
  supersedes: [DEC-112]
  refines: [DEC-065, DEC-125]
  related: [DEC-072, DEC-134, DEC-142, DEC-143, DEC-144, DEC-145, DEC-146]
---
# DEC-137 — La senda no tiene plazo ni vigilia

```text
ID:            DEC-137
Fecha:         2026-12-19
Nivel:         alta
Título:        La senda no tiene plazo ni vigilia
Decisión:      Se elimina del juego todo lo asociado al plazo (tiempo máximo para completar una senda, recargo de rivales al vencerlo, puntos por margen) y a la vigilia (Agotamiento de toda la compañía por llevar demasiado tiempo sin acampar). Agotamiento queda como una aflicción corriente. Qué pasa con los tramos de tiempo que cobran los eventos y con la subida de dificultad por día se decide en ESP-015 (§3.2 y §5).
Razón:         Miki (2026-12-19): simplificar el juego quitando esos dos conceptos.
Trazabilidad:  Especificación: okf/plan/ESP-015-motor-de-eventos-y-senda-sin-plazo.md §3
               Código: packages/content/data/senda.json (reloj.plazo, reloj.recargo, reloj.vigilia); packages/senda/src/clock.ts, core.ts, rival.ts, attrs.ts, prevision.ts, score.ts; apps/client/src/ui/senda/Cabecera.tsx, Mapa.tsx
Sustituye a:   DEC-112
Relacionadas:  [[DEC-065]], [[DEC-125]], [[DEC-112]], [[DEC-072]], [[DEC-134]], [[DEC-142]], [[DEC-143]], [[DEC-144]], [[DEC-145]], [[DEC-146]]
Estado:        vigente; implementada en PLAN-015a (2026-12-19). Deja sin efecto las partes de DEC-065 y DEC-125 que definen plazo, recargo y vigilia, y DEC-112 entera
```
