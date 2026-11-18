---
id: DEC-041
type: decision
title: "Historial de publicaciones en el lobby y descripción de armas y hechizos"
status: borrador
tags: [decision, servidor, cliente, lobby, editor, nivel-media]
relations:
  traces_to: [ESP-006, REQ-022, REQ-024, HU-017, HU-018]
  implemented_by: [apps/server/src/units/routes.ts, apps/server/src/units/CatalogService.ts, apps/server/src/db/schema.ts, packages/protocol/src/units.ts, packages/content/src/schema.ts, packages/content/src/unitBundle.ts, packages/content/src/unitValidation.ts, apps/client/src/ui/online/PublicationHistory.tsx, apps/client/src/ui/online/LobbyScreen.tsx, apps/client/src/ui/editor/UnitEditorScreen.tsx]
  related: [DEC-016, DEC-036, DEC-037, DEC-040]
---

# DEC-041 — Historial de publicaciones en el lobby

```text
ID:            DEC-041
Fecha:         2026-11-18
Nivel:         media
Título:        Historial de publicaciones en el lobby y descripción de armas y hechizos
Decisión:      (1) El lobby muestra el historial de publicaciones: las últimas
               versiones publicadas de todos los autores (lo más reciente
               primero), con autor, fecha, la unidad y las armas, hechizos y
               apoyos nuevos de su paquete de unidad, cada uno con una
               descripción breve (120 caracteres; la completa en el title).
               Ruta pública GET /units/history?limit=N (20 por defecto, 50 como
               máximo), derivada de unit_versions: no hay tabla nueva.
               (2) Armas y hechizos admiten descripción opcional (como ya la
               tenían unidades y apoyos), con el mismo límite de balance y
               filtro de textos. Las descripciones de armas, hechizos y apoyos
               NO entran en el catálogo resuelto: se guardan aparte, en la
               columna notes_json de unit_versions (migración 3), por id
               definitivo.
               (3) «Editar unidad» tiene botón de salida («Volver al lobby» o
               «Volver a la portada», según de dónde se entró) que pide
               confirmación porque el borrador sin publicar se pierde.
Razón:         Petición de Miki al probar F4 (2026-11-18): saber quién ha creado
               cada unidad, arma, hechizo o apoyo, con una breve descripción, sin
               entrar en la creación de ejército; y poder salir del formulario
               sin pasar por «Cancelar». Fuera del catálogo resuelto porque el
               catálogo base ya resuelve los apoyos sin descripción: meterla
               cambiaría el hash del catálogo base y rompería la repetición de
               partidas anteriores guardadas solo con ese hash (DEC-036).
               Público como GET /units/:id/versions: la autoría es visible por
               diseño (DEC-016). Descartado: tabla de eventos aparte (duplicaría
               unit_versions, que ya es inmutable y ordenable por fecha) y
               empujar el historial por la sala de lobby en tiempo real (más
               complejidad; basta con cargarlo al entrar y con «Actualizar»).
Trazabilidad:  Especificación: okf/plan/ESP-006 §3.2 (ruta añadida) y §5
               Requisitos/HU: REQ-022, REQ-024, HU-017, HU-018
               Código: apps/server/src/units/, apps/server/src/db/schema.ts,
               packages/protocol/src/units.ts, packages/content/src/schema.ts,
               packages/content/src/unitBundle.ts, unitValidation.ts,
               apps/client/src/ui/online/PublicationHistory.tsx, LobbyScreen.tsx,
               apps/client/src/ui/editor/UnitEditorScreen.tsx, App.tsx
               Tests: TC-343, TC-344, TC-345, TC-346, TC-340
Relacionadas:  [[DEC-016]], [[DEC-036]], [[DEC-037]], [[DEC-040]]
Estado:        propuesta (pendiente de revisión de Miki)
```
