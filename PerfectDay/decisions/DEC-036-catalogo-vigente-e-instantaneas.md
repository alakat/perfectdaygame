---
id: DEC-036
type: decision
title: "Catálogo vigente dinámico e instantánea de catálogo por partida"
status: borrador
tags: [decision, contenido, multijugador, catalogo, f4, nivel-media]
relations:
  traces_to: [ESP-006, REQ-022, REQ-023, REQ-024, HU-016, HU-017, HU-022]
  implemented_by:
    [
      apps/server/src/units/CatalogService.ts,
      apps/server/src/units/routes.ts,
      apps/server/src/match/PrepSession.ts,
      apps/server/src/match/MatchRoom.ts,
      apps/server/src/db/schema.ts,
      packages/protocol/src/units.ts,
    ]
  related: [DEC-016, DEC-025, DEC-031, DEC-034, DEC-037, DEC-038]
---

# DEC-036 — Catálogo vigente dinámico e instantánea de catálogo por partida

```text
ID:            DEC-036
Fecha:         2026-11-17
Nivel:         media
Título:        Catálogo vigente dinámico e instantánea de catálogo por partida
Decisión:      El servidor sirve un catálogo vigente = catálogo base (catalog.json)
               + última versión de cada unidad publicada (con sus armas, hechizos y
               apoyos), recalculado al publicar sin reiniciar y con hash sha256
               (CatalogService). GET /catalog lo devuelve con ETag = hash (304 con
               If-None-Match). Cada sala de partida fija una instantánea de catálogo
               al crearse su preparación (PrepSession), la guarda en
               catalog_snapshots (hash PK, json; idempotente) y anuncia catalogHash
               en el estado de preparación. Ejércitos, despliegue, bot de IA y
               partida usan esa instantánea; la partida registra su hash y la
               repetición resuelve el catálogo por hash desde catalog_snapshots
               (comprobando el hash). El servidor revalida los ejércitos contra la
               instantánea al enviarlos y al empezar la partida (REQ-023): reglas de
               la sala y, para unidades publicadas, límites de balance y baseCost >=
               coste mínimo; si falla, rechazo UNIDAD_MANIPULADA (al enviar) o
               cancelación de la preparación (al empezar). Las originales llevan
               authorAlias "PerfectDay" ya en catalog.json, de modo que sin unidades
               publicadas el catálogo vigente es el base (mismo hash que el embebido
               en el cliente para los modos locales).
Razón:         Publicar sin reiniciar es requisito de H4; fijar la instantánea al
               empezar la preparación hace la partida determinista y reproducible
               aunque se publiquen versiones nuevas durante ella. Se toma al crear la
               sala (no al entrar en EJERCITOS) por coherencia con «al empezar la
               preparación» de ESP-006: una unidad publicada después solo está en
               salas nuevas. Las originales no pasan la integridad point-buy porque
               su coste es histórico (DEC-038: a ±15 %, no siempre por encima).
               Alternativa descartada: excluir del catálogo vigente las filas
               inválidas de la base de datos; se prefiere rechazarlas al usarlas con
               un motivo explícito.
Trazabilidad:  Especificación: okf/plan/ESP-006 §2, §3.2, §4 (T4.5)
               Requisitos/HU: REQ-022, REQ-023, REQ-024, HU-016, HU-017, HU-022
               Código: apps/server/src/units/CatalogService.ts,
               apps/server/src/units/routes.ts, apps/server/src/match/PrepSession.ts,
               apps/server/src/match/MatchRoom.ts, apps/server/src/db/schema.ts
               (migración 2), packages/protocol/src/units.ts (F4_PREP_ERRORS)
               Tests: TC-302, TC-303, TC-304, TC-310, TC-311
Relacionadas:  [[DEC-016]], [[DEC-025]], [[DEC-031]], [[DEC-034]], [[DEC-037]], [[DEC-038]]
Estado:        propuesta (pendiente de revisión de Miki)
```
