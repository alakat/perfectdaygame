---
id: DEC-046
type: decision
title: "Clasificación por puntuación Elo de las partidas en línea"
status: vigente
tags: [decision, servidor, cliente, lobby, clasificacion, ola-1, nivel-media]
relations:
  traces_to: [ESP-007]
  implemented_by: [packages/protocol/src/ranking.ts, packages/protocol/src/lobby.ts, apps/server/src/ranking/RankingService.ts, apps/server/src/ranking/routes.ts, apps/server/src/db/schema.ts, apps/server/src/match/MatchRoom.ts, apps/server/src/auth/routes.ts, apps/server/src/app.ts, apps/server/src/game-server.ts, apps/client/src/net/api.ts, apps/client/src/net/fake/FakeOnline.ts, apps/client/src/ui/online/RankingPanel.tsx, apps/client/src/ui/online/LobbyScreen.tsx, apps/client/src/ui/ola1-competir.css]
  related: [DEC-003, DEC-012, DEC-016, DEC-031, DEC-033, DEC-041, DEC-047]
---

# DEC-046 — Clasificación por puntuación Elo

```text
ID:            DEC-046
Fecha:         2026-11-18
Nivel:         media
Título:        Clasificación por puntuación Elo de las partidas en línea
Decisión:      (1) Cada cuenta tiene una puntuación Elo: inicial 1000, K = 32,
               fórmula estándar (escala 400) como función pura en
               packages/protocol/src/ranking.ts (eloExpected, eloDelta). Es de
               suma cero: se redondea la variación del bando A y la del B es su
               opuesta.
               (2) Puntúa SOLO una partida en línea terminada entre dos personas.
               Contra la IA no se puntúa. El abandono (salida voluntaria o
               ventana de reconexión agotada) es una derrota más. El empate
               reparte según Elo (0,5 para cada uno). Una preparación cancelada
               no es una partida y no puntúa.
               (3) Lo decide el servidor (DEC-003) en la sala de partida, en el
               mismo paso de la cola serie en que la partida termina, dentro de
               una transacción SQLite síncrona: o se anotan la partida y las dos
               puntuaciones, o nada.
               (4) Migración 4: tabla `ratings` (puntuación, victorias, derrotas,
               empates y partidas por cuenta) y tabla `rated_matches` (una fila
               por partida puntuada, con la variación y la puntuación resultante
               de cada bando). La clave primaria de rated_matches (el id de la
               partida) impide puntuar dos veces la misma partida.
               (5) Rutas: GET /ranking?limit=N pública (20 por defecto, 50 como
               máximo; posición, alias, puntuación, victorias, derrotas, empates
               y partidas; solo cuentas con alguna partida puntuada) y
               GET /ranking/me con sesión (fila propia, posición o null, y última
               partida puntuada con su variación). GET /me añade el campo
               OPCIONAL `rating`; el resto del contrato no cambia.
               (6) Cliente: panel «Clasificación» en el lobby con los primeros y
               la fila propia resaltada (en la tabla, o aparte si no entra en
               ella). La variación de la última partida puntuada («+16», «−16»)
               se muestra como aviso en ese panel al volver al lobby.
Razón:         Dar motivos para competir. DEC-012 dejó la clasificación fuera
               del MVP (iteración 2); esta rama experimental («Ola 1», carril C)
               la adelanta a propósito para evaluarla, sin cambiar el alcance
               aprobado hasta que Miki la revise.
               Tabla aparte y no columnas en users: solo tienen fila las cuentas
               que han jugado (la clasificación no se llena de cuentas a 1000),
               la tabla de cuentas (DEC-033) no se toca y la migración es solo
               de creación. rated_matches aparte de matches: matches se reescribe
               en cada guardado del registro (UPSERT, DEC-031) y su JSON es la
               fuente de la repetición; la idempotencia de la puntuación necesita
               una inserción única y además guarda la variación para mostrarla.
               Descartado: calcular la puntuación al vuelo desde matches (caro y
               dependiente del orden), puntuar en el cliente (DEC-003), mostrar
               la variación en la pantalla de fin de partida (obligaría a tocar
               MatchScreen/EndScreen y el protocolo de partida, que editan otros
               carriles: queda como mejora) y empujar la clasificación por la
               sala de lobby en tiempo real (basta cargarla al entrar y con
               «Actualizar», como el historial de DEC-041).
               Pública como el historial: los alias ya son visibles en el lobby
               (DEC-016).
Trazabilidad:  Especificación: okf/plan/ESP-007 (hoja de ruta de la Ola 1)
               Requisitos/HU: pendientes de redactar por el orquestador
               Código: packages/protocol/src/ranking.ts, lobby.ts (Me.rating),
               apps/server/src/ranking/, apps/server/src/db/schema.ts
               (migración 4), apps/server/src/match/MatchRoom.ts (compete),
               apps/server/src/auth/routes.ts, app.ts, game-server.ts,
               apps/client/src/net/api.ts, net/fake/FakeOnline.ts, net/backend.ts,
               apps/client/src/ui/online/RankingPanel.tsx, LobbyScreen.tsx,
               apps/client/src/ui/ola1-competir.css
               Tests: TC-370, TC-371, TC-372, TC-373, TC-374, TC-377, TC-378,
               TC-379
Relacionadas:  [[DEC-003]], [[DEC-012]], [[DEC-016]], [[DEC-031]], [[DEC-033]],
               [[DEC-041]], [[DEC-047]]
Estado:        vigente (incorporada al integrar la rama experimental, 2026-11-18)
```
