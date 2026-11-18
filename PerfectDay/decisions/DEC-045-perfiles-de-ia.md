---
id: DEC-045
type: decision
title: "Perfiles de IA con nombre como combinaciones de evaluadores"
status: vigente
tags: [decision, ia, perfil-de-ia, nivel-media]
relations:
  traces_to: [ESP-007]
  implemented_by: [packages/ai/src/profiles.ts, packages/ai/src/simulate.ts, apps/client/src/net/LocalConnection.ts, apps/client/src/game/setup.ts, apps/client/src/ui/RetoDiario.tsx]
  related: [DEC-028, DEC-038, DEC-043]
---

# DEC-045 — Perfiles de IA con nombre como combinaciones de evaluadores

```text
ID:            DEC-045
Fecha:         2026-11-18
Nivel:         media
Título:        Perfiles de IA con nombre como combinaciones de evaluadores
Decisión:      (1) packages/ai define cinco perfiles de IA con nombre; cada uno es
               DEFAULT_EVALUATORS más, como mucho, un evaluador propio: equilibrada «La
               Estratega» (ninguno: es la IA de siempre, el MISMO array), agresiva «La
               Furia» (neverHeal: nunca cura), prudente «La Guardiana» (healFirst: curar a
               un aliado herido va antes que golpear), cazadora «La Cazadora» (huntHealers:
               +3000 a golpear a quien sabe curar) y hechicera «La Hechicera»
               (preferSpells: los hechizos ofensivos van antes que las armas).
               (2) El comportamiento por defecto no cambia: chooseIntent() y simulate() sin
               opciones usan DEFAULT_EVALUATORS; profileById() con un id desconocido o
               ausente devuelve el perfil equilibrado. simulate() admite evaluatorsBySide
               (un perfil por bando) y LocalConnection admite aiEvaluators.
               (3) Los evaluadores de perfil solo puntúan o descartan ataques y hechizos;
               nunca premian moverse o esperar, para que ninguna partida se atasque.
               (4) El reto diario elige el rival del día con la semilla (DEC-043) y lo
               muestra en la portada y sobre el tablero; la práctica acepta ?rival=<perfil>
               (un valor desconocido se ignora: IA de siempre y sin cartel).
Razón:         La IA ya era una suma de evaluadores componibles (DEC-028): un perfil como
               lista de evaluadores no necesita motor nuevo y es testeable con una sola
               situación de tablero. Dar nombre al rival da variedad y relato al reto
               diario con muy poco código.
               Descartado: pesos numéricos por evaluador (los evaluadores actuales usan
               escalas fijas 10.000/9.000/3.000 que no se combinan bien al multiplicar;
               requeriría recalibrarlos y cambiaría el comportamiento por defecto);
               perfiles que alteran el movimiento (mantener distancia, huir), porque
               arriesgan partidas sin fin y piden un corte por empate que el núcleo no
               tiene.
Trazabilidad:  Especificación: okf/plan/ESP-007 (Ola 1, carril B)
               Código: packages/ai/src/profiles.ts, simulate.ts (evaluatorsBySide),
               apps/client/src/net/LocalConnection.ts (aiEvaluators),
               apps/client/src/game/setup.ts (?rival=), apps/client/src/ui/RetoDiario.tsx
               (RivalBanner)
               Tests: TC-364, TC-369, TC-360
Relacionadas:  [[DEC-028]], [[DEC-038]], [[DEC-043]]
Estado:        vigente (incorporada al integrar la rama experimental, 2026-11-18)
```
