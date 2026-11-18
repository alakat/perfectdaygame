---
id: DEC-053
type: decision
title: "Movimiento en borrador con «Deshacer» (solo cliente)"
status: vigente
tags: [decision, cliente, movimiento, nivel-media]
relations:
  supersedes: [DEC-049]
  traces_to: [ESP-007, HU-033]
  implemented_by: [apps/client/src/game/draft.ts, apps/client/src/net/DraftConnection.ts, apps/client/src/net/GameConnection.ts, apps/client/src/ui/useMatch.ts, apps/client/src/ui/MatchScreen.tsx, apps/client/src/ui/ActionPanel.tsx, apps/client/src/ui/ActivationStack.tsx, apps/client/src/ui/BoardView.tsx, apps/client/src/board/Board.ts, apps/client/src/ui/ola2-pronostico.css]
  related: [DEC-003, DEC-042, DEC-048]
---

# DEC-053 — Movimiento en borrador con «Deshacer» (solo cliente)

```text
ID:            DEC-053
Fecha:         2026-11-18
Nivel:         media
Título:        Movimiento en borrador con «Deshacer» (solo cliente)
Decisión:      (1) El primer movimiento de cada activación del jugador humano
               es un «movimiento en borrador»: el clic en una casilla
               alcanzable no envía la intención Move. El cliente calcula el
               estado proyectado con step() de rules-core (el mismo núcleo que
               el servidor) y lo muestra; aparece el botón «Deshacer»
               (data-testid="deshacer"), que vuelve al estado real.
               (2) Una capa de conexión (DraftConnection) envuelve la conexión
               real sin tocar protocolo ni servidor: getState() devuelve el
               estado proyectado, así que tablero, resaltados (alcance de las
               armas desde el destino), zona de peligro, barra de coste,
               pronóstico y pila son coherentes por construcción. El borrador
               llega a la vista como un lote de eventos marcado `draft`
               (anima la ruta y añade la línea al registro); deshacer es una
               instantánea marcada `undo` (quita esa línea del registro).
               (3) Cola de dos pasos: la siguiente acción (atacar, lanzar,
               esperar, terminar, cargar) envía primero el Move y, si se
               acepta, la acción. Los eventos del Move confirmado que ya se
               mostraron no se repiten (`shown`). Si el servidor rechaza el
               Move, el borrador se deshace, la acción no se envía y se
               muestra el rechazo. Un evento ajeno con un borrador pendiente
               lo descarta. Un segundo movimiento (tras una carga) o un Move
               que cerrara la activación se envía directo.
               (4) La IA («Jugada de la IA», «IA juega por mí») envía directo
               (sendDirect), sin borrador.
               (5) Preferencia «Deshacer movimiento: sí/no»
               (data-testid="pref-borrador"), activada por defecto y guardada
               en localStorage (pd.borrador) con try/catch.
               (6) Modos: activado en práctica, hot-seat, reto diario y
               puzles; desactivado (y sin conmutador) en línea y en el
               tutorial.
               (7) Contadores observables: data-intenciones-enviadas cuenta
               las acciones del jugador o de la IA en la pantalla (un
               borrador cuenta al hacerlo); data-intenciones-confirmadas
               cuenta las intenciones enviadas de verdad a la conexión.
               (8) Pulido del pronóstico ([[DEC-048]]): el panel se superpone
               en una capa sin altura y la pila reserva el hueco de la fila
               fantasma, de modo que no desplazan los paneles de abajo; en
               táctil (pointerType "touch") el primer toque sobre un objetivo
               de arma o hechizo muestra el pronóstico y el segundo toque en
               la misma casilla confirma.
Razón:         El servidor es autoritativo (DEC-003) y un Move aceptado no se
               revierte; la única forma de deshacer sin cambiar protocolo es
               no enviarlo hasta confirmar (lo que DEC-049 dejó descrito).
               Envolver la conexión, en vez de añadir un estado proyectado a
               cada panel, deja una sola fuente de estado para toda la vista
               y no exige cambiar los paneles. En línea se desactiva porque
               el plazo de turno corre mientras el Move está en borrador y un
               vencimiento lo descartaría; el tutorial observa los eventos de
               la conexión real para avanzar de paso. Descartado: borrador
               desactivado por defecto (ocultaría la mejora; los E2E
               existentes siguen en verde con él activado) y un paso de
               confirmación «¿mover aquí?» (un clic más por movimiento).
               Riesgo conocido: si una regla futura reaccionara al movimiento
               (ataque de oportunidad), el estado proyectado seguiría siendo
               el del motor, pero con azar el borrador podría diferir de lo
               que resuelva el servidor.
Trazabilidad:  Especificación: okf/plan/ESP-007 (Ola 2, O2-4; pulido O2-2)
               Requisitos/HU: HU-033
               Código: apps/client/src/game/draft.ts,
               net/DraftConnection.ts, net/GameConnection.ts, ui/useMatch.ts,
               ui/MatchScreen.tsx, ui/ActionPanel.tsx, ui/ActivationStack.tsx,
               ui/BoardView.tsx, board/Board.ts, ui/ola2-pronostico.css
               Tests: TC-430..TC-438
Sustituye a:   DEC-049
Relacionadas:  [[DEC-003]], [[DEC-042]], [[DEC-048]]
Estado:        vigente (incorporada al integrar la rama experimental, 2026-11-18)
```
