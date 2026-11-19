---
id: REQ-INDEX
type: indice
title: Índice de requisitos
status: vigente
tags: [indice, requisitos]
relations:
  refines: [OKF-INDEX]
  related: [FEAT-001, ESP-003]
---

# Requisitos de la nueva versión de PerfectDay

Generado por `tools/gen_requisitos.py` (fuente de verdad: editar allí y regenerar).
Prioridad MoSCoW e iteración de desarrollo en cada requisito. Matriz de features: [[FEAT-001]].

## Núcleo de reglas

| ID | Título | Prioridad | Iteración |
|---|---|---|---|
| [REQ-001](REQ-001-linea-de-tiempo.md) | Línea de tiempo y pila de activación | Must | 1 |
| [REQ-002](REQ-002-coste-ut-iniciativa.md) | Coste en UT e iniciativa | Must | 1 |
| [REQ-003](REQ-003-movimiento.md) | Movimiento | Must | 1 |
| [REQ-004](REQ-004-combate-dos-fases.md) | Combate en dos fases | Must | 1 |
| [REQ-005](REQ-005-alcances-areas.md) | Alcances y áreas parametrizables | Must | 1 |
| [REQ-006](REQ-006-contraataque.md) | Contraataque | Must | 1 |
| [REQ-007](REQ-007-ataques-preparados.md) | Ataques preparados | Should | 1 |
| [REQ-008](REQ-008-apoyos.md) | Apoyos | Must | 1 |
| [REQ-009](REQ-009-estados-alterados.md) | Estados alterados | Must | 1 |
| [REQ-010](REQ-010-hechizos.md) | Hechizos | Should | 1 |
| [REQ-011](REQ-011-muerte-victoria.md) | Muerte y condiciones de victoria | Must | 1 |
| [REQ-012](REQ-012-a-por-ellos.md) | «¡A por ellos!» | Must | 1 |
| [REQ-013](REQ-013-aleatoriedad-semilla.md) | Aleatoriedad con semilla | Must | 1 |
| [REQ-014](REQ-014-progresion-rango.md) | Progresión por rango | Must | 1 |

## Contenido y creación de unidades

| ID | Título | Prioridad | Iteración |
|---|---|---|---|
| [REQ-020](REQ-020-catalogo-data-driven.md) | Catálogo de contenido data-driven | Must | 1 |
| [REQ-021](REQ-021-clase-unidad-datos.md) | Clase de unidad en datos | Must | 1 |
| [REQ-022](REQ-022-editor-unidades.md) | Editor de unidades | Must | 1 |
| [REQ-023](REQ-023-validacion-unidades-servidor.md) | Validación de unidades en servidor | Must | 1 |
| [REQ-024](REQ-024-coste-puntos.md) | Coste en puntos | Must | 1 |
| [REQ-025](REQ-025-migracion-contenido.md) | Migración del contenido original | Must | 1 |
| [REQ-026](REQ-026-ficha-enciclopedia.md) | Ficha de enciclopedia autogenerada | Could | 2 |

## Multijugador

| ID | Título | Prioridad | Iteración |
|---|---|---|---|
| [REQ-030](REQ-030-servidor-autoritativo.md) | Servidor autoritativo | Must | 1 |
| [REQ-031](REQ-031-lobby-salas.md) | Lobby y salas | Must | 1 |
| [REQ-032](REQ-032-preparacion-partida.md) | Preparación de partida | Must | 1 |
| [REQ-033](REQ-033-ejercito-validado.md) | Creación de ejército validada | Must | 1 |
| [REQ-034](REQ-034-despliegue-zonas.md) | Despliegue por zonas | Should | 1 |
| [REQ-035](REQ-035-protocolo-versionado.md) | Protocolo versionado | Must | 1 |
| [REQ-036](REQ-036-desconexion-reconexion.md) | Desconexión y reconexión | Must | 1 |
| [REQ-037](REQ-037-chat.md) | Chat | Should | 1 |
| [REQ-038](REQ-038-cuentas.md) | Cuentas | Must | 1 |
| [REQ-039](REQ-039-registro-eventos-repeticion.md) | Registro de eventos y repetición | Should | 1 |

## Un jugador e IA

| ID | Título | Prioridad | Iteración |
|---|---|---|---|
| [REQ-040](REQ-040-partida-contra-ia.md) | Partida contra IA | Must | 1 |
| [REQ-041](REQ-041-ia-heuristica.md) | IA heurística | Must | 1 |
| [REQ-042](REQ-042-misiones-datos.md) | Misiones en datos | Could | 2 |
| [REQ-075](REQ-075-la-senda.md) | La Senda (modo roguelite) | Should | 2 |

## Campo de batalla y mapas

| ID | Título | Prioridad | Iteración |
|---|---|---|---|
| [REQ-050](REQ-050-terreno-datos.md) | Terreno data-driven | Must | 1 |
| [REQ-051](REQ-051-mapas-tiled.md) | Mapas en formato Tiled | Must | 1 |
| [REQ-052](REQ-052-generador-procedural.md) | Generador procedural | Could | 2 |

## Interfaz de partida

| ID | Título | Prioridad | Iteración |
|---|---|---|---|
| [REQ-060](REQ-060-tablero-resaltados.md) | Tablero con resaltados | Must | 1 |
| [REQ-061](REQ-061-pila-visible.md) | Pila de activación visible | Must | 1 |
| [REQ-062](REQ-062-barra-coste-ut.md) | Barra de coste en UT | Should | 1 |
| [REQ-063](REQ-063-ficha-unidad.md) | Ficha de unidad | Must | 1 |
| [REQ-064](REQ-064-registro-combate.md) | Registro de combate no bloqueante | Must | 1 |
| [REQ-065](REQ-065-arte-pixel-art.md) | Arte pixel art generado con IA | Must | 1 |

## No funcionales

| ID | Título | Prioridad | Iteración |
|---|---|---|---|
| [REQ-070](REQ-070-web-sin-instalacion.md) | Web sin instalación | Must | 1 |
| [REQ-071](REQ-071-seguridad.md) | Seguridad | Must | 1 |
| [REQ-072](REQ-072-calidad-evidencias.md) | Calidad y evidencias | Must | 1 |
| [REQ-073](REQ-073-build-reproducible.md) | Build reproducible | Must | 1 |
| [REQ-074](REQ-074-despliegue-contenedores.md) | Despliegue en contenedores | Should | 1 |

## Resumen

- Total: 49 requisitos; iteración 1: 45; iteración 2: 4.
- Must: 38 · Should: 8 · Could: 3.
