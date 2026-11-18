---
id: DEC-050
type: decision
title: "Puzles tácticos «gana en N activaciones» con solución comprobada por búsqueda exhaustiva"
status: borrador
tags: [decision, cliente, ia, puzles, nivel-media]
relations:
  traces_to: [ESP-007]
  implemented_by: [packages/content/src/puzzle.ts, packages/ai/src/puzzle.ts, apps/client/src/game/puzzles/index.ts, apps/client/src/game/puzzles/puzzles.json, apps/client/src/ui/Puzles.tsx, apps/client/src/net/LocalConnection.ts, apps/client/src/game/setup.ts, apps/client/src/ui/App.tsx]
  related: [DEC-008, DEC-009, DEC-028, DEC-043]
---

# DEC-050 — Puzles tácticos «gana en N activaciones»

```text
ID:            DEC-050
Fecha:         2026-11-18
Nivel:         media
Título:        Puzles tácticos «gana en N activaciones» con solución comprobada por búsqueda
               exhaustiva
Decisión:      (1) Un puzle es un dato JSON validado con Zod (puzzleSchema, packages/content):
               id, título, enunciado, lección, mapa empaquetado, semilla, unidades de cada
               bando con posición fija, rango y PV iniciales opcionales, objetivo («elimina a
               todas» o «elimina a B1, B2…») y límite de activaciones propias. El jugador es
               siempre el bando A; el rival (B) lo mueve la IA por defecto.
               (2) El núcleo de reglas NO cambia: initMatch ya acepta posiciones arbitrarias.
               Los PV iniciales se fijan sobre el estado recién creado, antes de la primera
               activación (applyPuzzlePv; en el cliente, la opción «prepare» de
               LocalConnection, que sin indicar deja todo como estaba).
               (3) Veredicto (puzzleStatus): resuelto en cuanto se cumple el objetivo; fallado
               si la partida termina sin cumplirlo o si empieza una activación propia más allá
               del límite. Lo ya lanzado dentro del límite (golpe preparado, veneno,
               contraataque) sigue contando mientras no vuelva a tocarle al jugador.
               (4) Solucionador (solvePuzzle, packages/ai): búsqueda en profundidad sobre el
               motor real con tabla de transposición; enumera todas las intenciones del
               jugador (mover, atacar, lanzar, «¡A por ellos!», esperar, terminar) y hace
               responder al rival con chooseIntent. Devuelve si hay solución, cuántas
               secuencias distintas la consiguen y una de ellas. Dos intenciones que dejan
               exactamente la misma posición cuentan como una.
               (5) Todo puzle empaquetado se verifica en un test: tiene solución dentro del
               límite y no la tiene con una activación menos.
               (6) Modo local «puzle»: botón en la portada y URL ?modo=puzle&id=<id>; un id
               desconocido muestra la lista con un aviso. El progreso (id -> activaciones de
               la mejor resolución) se guarda en localStorage (clave perfectday.puzles.v1)
               con try/catch: sin almacenamiento se juega igual y se avisa al resolver.
               «Ver solución» ejecuta el solucionador en el navegador y la muestra en texto.
Razón:         Solo un motor determinista con semilla (DEC-008, DEC-009) permite garantizar
               que una posición tiene solución y que el límite es el mínimo: la tirada de cada
               golpe está fijada por la semilla, así que el puzle es de lectura, no de suerte.
               El solucionador vive en packages/ai porque necesita la IA del rival y no debe
               depender del cliente; el formato vive en packages/content, que ya tiene Zod.
               Descartado: una función nueva en rules-core para construir estados arbitrarios
               (no hace falta y abriría una vía de estados que no salen del registro de
               eventos); guardar la solución a mano en los datos (se desincroniza al cambiar
               el catálogo; el test la recalcula); contar como distintas las soluciones que
               solo difieren en esperar o terminar sin haber actuado (infla el número).
               Limitación asumida: los PV iniciales no están en el registro de eventos, así
               que la repetición por registro (replay) de un puzle no reproduce esos PV.
Trazabilidad:  Especificación: okf/plan/ESP-007 (Ola 2, O2-6, carril E)
               Código: packages/content/src/puzzle.ts, packages/ai/src/puzzle.ts,
               apps/client/src/game/puzzles/, apps/client/src/ui/Puzles.tsx, ola2-puzles.css,
               LocalConnection.ts (prepare), setup.ts (modo «puzle»), App.tsx
               Tests: TC-390, TC-391, TC-392, TC-393, TC-394, TC-395, TC-396, TC-397, TC-398
Relacionadas:  [[DEC-008]], [[DEC-009]], [[DEC-028]], [[DEC-043]]
Estado:        propuesta (pendiente de revisión de Miki)
```
