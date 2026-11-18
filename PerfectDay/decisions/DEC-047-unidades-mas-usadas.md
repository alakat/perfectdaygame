---
id: DEC-047
type: decision
title: "Unidades más usadas: recuento de usos de unidades publicadas en partidas en línea"
status: vigente
tags: [decision, servidor, cliente, lobby, editor, ola-1, nivel-media]
relations:
  traces_to: [ESP-007]
  implemented_by: [packages/protocol/src/units.ts, apps/server/src/units/UsageService.ts, apps/server/src/units/routes.ts, apps/server/src/db/schema.ts, apps/server/src/match/MatchRoom.ts, apps/server/src/game-server.ts, apps/client/src/net/api.ts, apps/client/src/net/fake/FakeOnline.ts, apps/client/src/ui/online/PopularUnits.tsx, apps/client/src/ui/online/LobbyScreen.tsx, apps/client/src/ui/ola1-competir.css]
  related: [DEC-016, DEC-036, DEC-037, DEC-041, DEC-046]
---

# DEC-047 — Unidades más usadas

```text
ID:            DEC-047
Fecha:         2026-11-18
Nivel:         media
Título:        Unidades más usadas: recuento de usos de unidades publicadas en
               partidas en línea
Decisión:      (1) Al empezar cada partida en línea (paso a EN_PARTIDA) el
               servidor anota en la tabla `unit_uses` (migración 4) qué unidades
               PUBLICADAS lleva el ejército de cada jugador humano: una fila por
               (partida, jugador, unidad). Publicada = tiene versiones en
               unit_versions (DEC-037); las unidades originales del catálogo base
               no se anotan. Llevar varias copias cuenta una vez y repetir la
               anotación de una partida no la duplica (clave primaria).
               (2) Cuenta también el ejército del jugador humano en una partida
               contra la IA (es una partida en línea); el ejército del bot no
               cuenta. El autor que usa su propia unidad cuenta como un jugador
               más.
               (3) Ruta pública GET /units/popular?limit=N (10 por defecto, 50
               como máximo): unidad, nombre, autor, versión vigente (la última
               publicada), número de partidas y número de jugadores distintos.
               Orden: más partidas, después más jugadores distintos, después el
               uso más reciente.
               (4) Cliente: panel «Unidades más usadas» en el lobby, junto al
               historial de publicaciones (DEC-041), con «Actualizar».
Razón:         Reconocimiento a quienes crean unidades: ver que otros juegan con
               lo que has publicado da ganas de crear. Tabla de usos y no un
               contador en unit_versions: las versiones son inmutables (un
               trigger impide UPDATE, DEC-037), y la tabla permite contar
               jugadores distintos y no inflar el recuento con copias o
               repeticiones. Se cuenta por unidad y no por versión: el
               reconocimiento es a la unidad y su autor; la versión mostrada es
               la vigente. Los dos números se muestran juntos porque el de
               jugadores distintos es el difícil de inflar jugando uno solo
               contra la IA. Descartado: deducir los usos leyendo el JSON de
               todos los registros de matches (caro; el registro es la fuente de
               la repetición, no un índice) y excluir las partidas contra la IA
               (dejaría sin reconocimiento el uso más frecuente mientras haya
               pocos jugadores; queda a revisión de Miki).
Trazabilidad:  Especificación: okf/plan/ESP-007 (hoja de ruta de la Ola 1)
               Requisitos/HU: pendientes de redactar por el orquestador
               Código: packages/protocol/src/units.ts (PopularUnit),
               apps/server/src/units/UsageService.ts, routes.ts,
               apps/server/src/db/schema.ts (migración 4),
               apps/server/src/match/MatchRoom.ts (compete), game-server.ts,
               apps/client/src/net/api.ts, net/fake/FakeOnline.ts,
               apps/client/src/ui/online/PopularUnits.tsx, LobbyScreen.tsx,
               apps/client/src/ui/ola1-competir.css
               Tests: TC-375, TC-376, TC-377, TC-378
Relacionadas:  [[DEC-016]], [[DEC-036]], [[DEC-037]], [[DEC-041]], [[DEC-046]]
Estado:        vigente (incorporada al integrar la rama experimental, 2026-11-18)
```
