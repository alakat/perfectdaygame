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
Fecha:         2026-11-18 (ampliada en el carril H el mismo día)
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
               «Ver solución» muestra en texto la solución precalculada (punto 8).
               Carril H (completa O2-6):
               (7) Solucionador con dos opciones nuevas, sin tocar el modo por defecto:
               «firstOnly» (para en la primera solución, probando antes atacar y lanzar y
               después mover de más cerca a más lejos de los objetivos; una respuesta
               negativa sigue siendo exhaustiva) y «forbid» (intenciones prohibidas, para
               comprobar que la idea del puzle es necesaria). El recuento exhaustivo da los
               mismos números que antes (test con el antiguo «dos-golpes» como referencia).
               (8) La solución se PRECALCULA y se guarda en los datos del puzle (campo
               opcional «solved»: solución, nº de soluciones y posiciones exploradas). Un
               test la recalcula y exige que coincida; con PD_PUZLES_ESCRIBIR=1 la regenera.
               «Ver solución» solo la reproduce sobre el motor para describirla (unas pocas
               intenciones): no busca en el hilo principal del navegador.
               (9) Cada puzle tiene en test la comprobación de que su idea es necesaria (una
               variante o prohibición sin la idea no tiene solución) y de que se resuelve sin
               «¡A por ellos!».
               (10) «dos-golpes» se sustituye por «distancia» (Arquero contra Soldado entero en
               2 activaciones: sin disparar a distancia no hay solución).
               (12) Un puzle puede declarar en sus datos intenciones prohibidas (campo
               opcional «prohibidas»: «Charge» y/o «Wait»). El solucionador no las explora
               (puzzleForbidden) y la conexión local del modo puzle las rechaza con código
               INTENCION_PROHIBIDA y un motivo claro («En este puzle no se puede cargar»),
               que se muestra como cualquier rechazo; no se tocan ActionPanel, selection ni
               MatchScreen. El enunciado lo dice. Nuevos: «contraataque» (Lancero tocado y
               Arquero contra un Soldado: sin golpear a distancia no hay solución) y
               «concentrar» (dos Arqueros contra un Goliath de 120 PV: si cualquiera de los
               dos no puede atacar, no hay solución); ambos prohíben «Charge».
               (11) Dificultad en 1-3 estrellas por posiciones exploradas (<100, <2000, resto)
               y botón «Puzle siguiente» al resolver.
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
               Carril H, precalcular frente a Web Worker: precalcular cuesta cero en el
               navegador, no añade un segundo bundle ni mensajería, y la desincronización
               que se temía en el carril E la evita el test que exige igualdad con el
               solucionador (falla si cambian el catálogo o las reglas). Un Worker seguiría
               gastando segundos de CPU en el dispositivo del jugador para un resultado fijo.
               «firstOnly» descartado como sustituto del recuento: el número de soluciones se
               muestra al jugador y mide la dificultad.
               Hallazgo del carril H: «¡A por ellos!» consume una tirada aunque falle, así
               que cambia las tiradas de los golpes siguientes; el solucionador lo usa para
               «elegir» tirada (por eso «dos-golpes» pasaba por la carga, y los diseños de
               apoyo con aura y de concentrar daño probados solo eran resolubles así). Por
               eso cada puzle exige además solución sin la carga. Para los puzles en los que
               la carga estropea la idea, se prohíbe en los datos (punto 12): mismas reglas
               para el solucionador y para el jugador, y el núcleo no cambia.
               HALLAZGO PARA REVISAR EN rules-core (no cambiado): como la tirada de la carga
               se consume aunque falle, un jugador puede usar «¡A por ellos!» en cualquier
               partida para cambiar las tiradas de sus golpes siguientes. Es un riesgo de
               reglas, no solo de puzles.
               Descartado en el carril H: un puzle de aura de apoyo (+2 ATQ del Soldado).
               En todas las posiciones probadas (Arquero o Lancero con Soldado o Mago,
               contra Soldado, Curandero, Arquero, Mago o Druida) o bastaba un disparo sin
               aura, o el rival moría al atacar al Soldado de apoyo por su contraataque, o
               la diferencia con la variante sin aura venía de que la IA rival se movía de
               otra forma, no del aura. No se publica un puzle cuya idea no se puede
               demostrar en test.
               Limitación asumida: los PV iniciales no están en el registro de eventos, así
               que la repetición por registro (replay) de un puzle no reproduce esos PV.
Trazabilidad:  Especificación: okf/plan/ESP-007 (Ola 2, O2-6, carril E)
               Código: packages/content/src/puzzle.ts, packages/ai/src/puzzle.ts,
               apps/client/src/game/puzzles/, apps/client/src/ui/Puzles.tsx, ola2-puzles.css,
               LocalConnection.ts (prepare), setup.ts (modo «puzle»), App.tsx
               Tests: TC-390, TC-391, TC-392, TC-393, TC-394, TC-395, TC-396, TC-397, TC-398,
               TC-420, TC-421, TC-422, TC-423, TC-424, TC-425, TC-426
Relacionadas:  [[DEC-008]], [[DEC-009]], [[DEC-028]], [[DEC-043]]
Estado:        propuesta (pendiente de revisión de Miki)
```
