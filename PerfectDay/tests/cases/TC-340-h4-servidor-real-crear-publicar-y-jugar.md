---
id: TC-340
type: test
title: "H4 contra el servidor real: una cuenta crea y publica una unidad con arma nueva y otra juega con ella"
status: vigente
tags: [test, happy-path, nivel-e2e, hito-H4, f4, servidor-real]
relations:
  traces_to: [HU-016, HU-017, HU-018, REQ-022, REQ-023, REQ-024, ESP-006]
  depends_on: [DS-340]
  implemented_by: [tests/e2e/f4-online.spec.ts]
  related: [DEC-041, DEC-036, DEC-037, DEC-038, DEC-039, DEC-040, TC-131]
---

# TC-340 — H4 contra el servidor real: crear, publicar y jugar con una unidad nueva

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, dos navegadores, servidor real con proveedor OAuth falso)
- **Historias de usuario:** [[HU-016]], [[HU-017]], [[HU-018]]
- **Requisitos:** [[REQ-022]], [[REQ-023]], [[REQ-024]]
- **Hito:** H4 — Creación de unidades (integración de F4)
- **Datos de prueba:** [[DS-340]].
- **Pasos:** Elena abre el editor, crea un soldado nuevo con el arma nueva «Sarisa», elige sprite, ve el coste mínimo (el del cliente coincide con el que devuelve `POST /units/validate`), ajusta el coste base y publica (`POST /api/units` → 201, versión 1). Crea una sala privada; Fede entra por código, ve la unidad con «Elena · v1» en la creación de ejército y la añade a su ejército. Mapa, despliegue automático, «Listo» en los dos; con «IA juega por mí» juegan hasta el final.
- **Resultado esperado:** id `unit.p<10 hex>_falangista_…`, versión 1 y coste mínimo igual al del editor; autoría visible para la otra cuenta sin reiniciar el servidor (catálogo vigente, DEC-036); la partida empieza con la unidad de Elena en el tablero de Fede dibujada con `sprite.soldier.2`; el registro de combate crece y la partida termina en los dos navegadores.
- **Evidencia:** `tests/evidence/<fecha>/TC-340/` (9 capturas: mis unidades, editor válido con coste mínimo, publicada, ejército de Fede, partida en los dos navegadores, combate y fin; `publicacion.json`).
- **Estado:** implementado (integración F4, 2026-11-17).

Añadido el 2026-11-18 ([[DEC-041]]): al entrar al lobby, Fede ve la publicación de Elena (autora, unidad y arma nueva «Sarisa») en el historial de publicaciones.
