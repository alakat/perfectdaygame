---
id: HU-INDEX
type: indice
title: Índice de historias de usuario
status: vigente
tags: [indice, hu, iteracion-1]
relations:
  refines: [OKF-INDEX]
  related: [REQ-INDEX, ESP-003, FEAT-001]
---

# Historias de usuario de la iteración 1

Generado por `tools/gen_hu.py` (fuente de verdad: editar allí y regenerar). Tarea T0.3 de [[ESP-003]].
Cada HU traza a sus requisitos ([[REQ-INDEX]]), indica su hito (H1..H5) y tiene al menos un caso de test de camino feliz y otro de camino de error en `tests/cases/` (TC-100..TC-299, pendientes de implementación).

## Núcleo de reglas

| ID | Título | Actor | Requisitos | Hito | Casos de test |
|---|---|---|---|---|---|
| [HU-001](HU-001-jugar-segun-pila-de-activacion.md) | Jugar según la pila de activación | Jugador | REQ-001 | H1 | TC-100 (F), TC-101 (E) |
| [HU-002](HU-002-pagar-coste-ut-con-iniciativa.md) | Pagar el coste en UT con la iniciativa | Jugador | REQ-002 | H1 | TC-102 (F), TC-103 (E) |
| [HU-003](HU-003-tiradas-con-semilla-en-servidor.md) | Tiradas reproducibles con semilla en el servidor | Jugador | REQ-013 | H1 | TC-104 (F), TC-105 (E) |
| [HU-004](HU-004-mover-unidad.md) | Mover una unidad por el campo de batalla | Jugador | REQ-003 | H1 | TC-106 (F), TC-107 (E) |
| [HU-005](HU-005-atacar-unidad-enemiga.md) | Atacar a una unidad enemiga | Jugador | REQ-004, REQ-005 | H1 | TC-108 (F), TC-109 (F), TC-110 (E) |
| [HU-006](HU-006-contraatacar-automaticamente.md) | Contraatacar automáticamente | Jugador | REQ-006 | H1 | TC-111 (F), TC-112 (E) |
| [HU-007](HU-007-lanzar-ataque-preparado.md) | Lanzar un ataque preparado | Jugador | REQ-007 | H1 | TC-113 (F), TC-114 (E) |
| [HU-008](HU-008-beneficiarse-de-apoyos.md) | Beneficiarse de los apoyos del bando | Jugador | REQ-008 | H1 | TC-115 (F), TC-116 (E) |
| [HU-009](HU-009-sufrir-estados-alterados.md) | Aplicar y sufrir estados alterados | Jugador | REQ-009 | H1 | TC-117 (F), TC-118 (E) |
| [HU-010](HU-010-lanzar-hechizo.md) | Lanzar un hechizo | Jugador | REQ-010 | H4 | TC-119 (F), TC-120 (E) |
| [HU-011](HU-011-ganar-por-aniquilacion.md) | Ganar la partida por aniquilación | Jugador | REQ-011 | H1 | TC-121 (F), TC-122 (E) |
| [HU-012](HU-012-cargar-a-por-ellos.md) | Cargar con «¡A por ellos!» | Jugador | REQ-012 | H1 | TC-123 (F), TC-124 (E) |
| [HU-013](HU-013-progresar-por-rango-y-clase.md) | Progresar por rango según la clase de unidad | Jugador | REQ-014, REQ-021 | H1 | TC-125 (F), TC-126 (E) |

## Contenido y creación de unidades

| ID | Título | Actor | Requisitos | Hito | Casos de test |
|---|---|---|---|---|---|
| [HU-014](HU-014-cargar-catalogo-validado.md) | Cargar un catálogo de contenido validado | Desarrollador | REQ-020 | H1 | TC-127 (F), TC-128 (E) |
| [HU-015](HU-015-migrar-contenido-original.md) | Migrar el contenido original | Desarrollador | REQ-025 | H1 | TC-129 (F), TC-130 (E) |
| [HU-016](HU-016-crear-unidad-en-editor.md) | Crear una unidad en el editor de unidades | Creador de unidades | REQ-022 | H4 | TC-131 (F), TC-132 (E) |
| [HU-017](HU-017-publicar-unidad-validada.md) | Publicar una unidad validada en el catálogo compartido | Creador de unidades | REQ-023 | H4 | TC-133 (F), TC-134 (E) |
| [HU-018](HU-018-calcular-coste-en-puntos.md) | Calcular el coste en puntos con point-buy | Creador de unidades | REQ-024 | H4 | TC-135 (F), TC-136 (E) |

## Campo de batalla y mapas

| ID | Título | Actor | Requisitos | Hito | Casos de test |
|---|---|---|---|---|---|
| [HU-019](HU-019-definir-terreno-en-datos.md) | Definir terrenos en datos | Desarrollador | REQ-050 | H1 | TC-137 (F), TC-138 (E) |
| [HU-020](HU-020-jugar-en-mapas-tiled.md) | Jugar en mapas Tiled | Jugador | REQ-051 | H3 | TC-139 (F), TC-140 (E) |

## Multijugador

| ID | Título | Actor | Requisitos | Hito | Casos de test |
|---|---|---|---|---|---|
| [HU-021](HU-021-enviar-intencion-al-servidor.md) | Enviar intenciones al servidor autoritativo | Jugador | REQ-030, REQ-035 | H2 | TC-141 (F), TC-142 (E), TC-143 (E) |
| [HU-022](HU-022-repetir-partida-desde-registro.md) | Repetir una partida desde su registro de eventos | Jugador | REQ-039 | H2 | TC-144 (F), TC-145 (E) |
| [HU-023](HU-023-reconectar-a-la-partida.md) | Reconectar a una partida en curso | Jugador | REQ-036 | H2 | TC-146 (F), TC-147 (E) |
| [HU-024](HU-024-iniciar-sesion-oauth.md) | Iniciar sesión con OAuth | Jugador | REQ-038 | H3 | TC-148 (F), TC-149 (E) |
| [HU-025](HU-025-usar-lobby-y-salas.md) | Usar el lobby y las salas | Jugador | REQ-031 | H3 | TC-150 (F), TC-151 (E) |
| [HU-026](HU-026-preparar-partida.md) | Preparar la partida hasta empezar | Jugador | REQ-032 | H3 | TC-152 (F), TC-153 (E) |
| [HU-027](HU-027-componer-ejercito.md) | Componer un ejército validado | Jugador | REQ-033, REQ-024 | H3 | TC-154 (F), TC-155 (E) |
| [HU-028](HU-028-desplegar-por-zonas.md) | Desplegar unidades por zonas | Jugador | REQ-034 | H3 | TC-156 (F), TC-157 (E) |
| [HU-029](HU-029-chatear-en-lobby-y-partida.md) | Chatear en el lobby y en la partida | Jugador | REQ-037 | H3 | TC-158 (F), TC-159 (E) |

## Un jugador e IA

| ID | Título | Actor | Requisitos | Hito | Casos de test |
|---|---|---|---|---|---|
| [HU-030](HU-030-simular-ia-contra-ia.md) | Simular partidas IA contra IA | Desarrollador | REQ-041, REQ-013 | H1 | TC-160 (F), TC-161 (E) |
| [HU-031](HU-031-jugar-contra-la-ia.md) | Jugar una partida contra la IA | Jugador | REQ-040, REQ-041 | H3 | TC-162 (F), TC-163 (E) |
| [HU-041](HU-041-empezar-una-senda.md) | Empezar una senda | Jugador | REQ-075 | S | TC-440..TC-579 |
| [HU-042](HU-042-recorrer-el-mapa-de-la-senda.md) | Recorrer el mapa de la senda | Jugador | REQ-075 | S | TC-440..TC-579 |
| [HU-043](HU-043-combatir-con-la-compania.md) | Combatir con la compañía | Jugador | REQ-075 | S | TC-440..TC-579 |
| [HU-044](HU-044-hacer-crecer-la-compania.md) | Hacer crecer la compañía | Jugador | REQ-075 | S | TC-440..TC-579 |
| [HU-045](HU-045-administrar-el-reloj-de-la-senda.md) | Administrar el reloj de la senda | Jugador | REQ-075 | S | TC-440..TC-579 |
| [HU-046](HU-046-terminar-puntuar-y-continuar-una-senda.md) | Terminar, puntuar y continuar una senda | Jugador | REQ-075 | S | TC-440..TC-579 |
| [HU-047](HU-047-jugar-con-la-luz.md) | Jugar con la luz | Jugador | REQ-075 | S | TC-440..TC-579 |
| [HU-048](HU-048-afrontar-penalizaciones.md) | Afrontar penalizaciones | Jugador | REQ-075 | S | TC-440..TC-579 |
| [HU-049](HU-049-planificar-el-dia-por-tramos.md) | Planificar el día por tramos | Jugador | REQ-076 | S2 | TC-580..TC-829 |
| [HU-050](HU-050-ganar-experiencia-participando.md) | Ganar experiencia participando | Jugador | REQ-077 | S2 | TC-580..TC-829 |
| [HU-051](HU-051-comprar-una-plaza-de-despliegue.md) | Comprar una plaza de despliegue | Jugador | REQ-080 | S2 | TC-580..TC-829 |
| [HU-052](HU-052-afrontar-un-encuentro-desequilibrado.md) | Afrontar un encuentro desequilibrado | Jugador | REQ-078, REQ-079 | S2 | TC-580..TC-829 |
| [HU-053](HU-053-jugar-con-muerte-permanente.md) | Jugar con muerte permanente | Jugador | REQ-081 | S2 | TC-580..TC-829 |
| [HU-060](HU-060-leer-la-linea-de-tiempo-del-combate.md) | Leer la línea de tiempo del combate | Jugador | REQ-091 | S2 | TC-580..TC-829 |
| [HU-061](HU-061-ver-el-alcance-en-el-tablero.md) | Ver el alcance en el tablero | Jugador | REQ-092 | S2 | TC-580..TC-829 |
| [HU-062](HU-062-consultar-la-ficha-de-una-unidad.md) | Consultar la ficha de una unidad | Jugador | REQ-093 | S2 | TC-580..TC-829 |
| [HU-063](HU-063-saber-para-que-sirve-cada-atributo-e-icono.md) | Saber para qué sirve cada atributo e icono | Jugador | REQ-090 | S2 | TC-580..TC-829 |
| [HU-064](HU-064-ascender-viendo-que-cambia.md) | Ascender viendo qué cambia | Jugador | REQ-094 | S2 | TC-580..TC-829 |
| [HU-065](HU-065-leer-el-tiempo-de-la-senda-en-la-cabecera.md) | Leer el tiempo de la senda en la cabecera | Jugador | REQ-095 | S2 | TC-580..TC-829 |
| [HU-066](HU-066-consultar-reliquias-pactos-y-maldiciones.md) | Consultar reliquias, pactos y maldiciones | Jugador | REQ-096 | S2 | TC-580..TC-829 |
| [HU-067](HU-067-comprar-plazas-y-desplegar.md) | Comprar plazas y desplegar | Jugador | REQ-080, REQ-097 | S2 | TC-580..TC-829 |
| [HU-068](HU-068-ver-la-experiencia-ganada-y-elegir-el-botin.md) | Ver la Experiencia ganada y elegir el botín | Jugador | REQ-077, REQ-098 | S2 | TC-580..TC-829 |
| [HU-069](HU-069-comprar-y-descansar-con-el-coste-a-la-vista.md) | Comprar y descansar con el coste a la vista | Jugador | REQ-098 | S2 | TC-580..TC-829 |

## Interfaz de partida

| ID | Título | Actor | Requisitos | Hito | Casos de test |
|---|---|---|---|---|---|
| [HU-032](HU-032-ver-pila-de-activacion.md) | Ver la pila de activación | Jugador | REQ-061 | H2 | TC-164 (F), TC-165 (E) |
| [HU-033](HU-033-usar-tablero-con-resaltados.md) | Usar el tablero con resaltados | Jugador | REQ-060 | H2 | TC-166 (F), TC-167 (E) |
| [HU-034](HU-034-previsualizar-coste-ut.md) | Previsualizar el coste en UT | Jugador | REQ-062 | H3 | TC-168 (F), TC-169 (E) |
| [HU-035](HU-035-consultar-ficha-de-unidad.md) | Consultar la ficha de unidad | Jugador | REQ-063 | H3 | TC-170 (F), TC-171 (E) |
| [HU-036](HU-036-aprobar-y-usar-arte-pixel-art.md) | Aprobar y usar el arte pixel art | Miki | REQ-065 | H3 | TC-172 (F), TC-173 (E) |
| [HU-037](HU-037-leer-registro-de-combate.md) | Leer el registro de combate | Jugador | REQ-064 | H3 | TC-174 (F), TC-175 (E) |

## Plataforma y calidad

| ID | Título | Actor | Requisitos | Hito | Casos de test |
|---|---|---|---|---|---|
| [HU-038](HU-038-jugar-desde-el-navegador.md) | Jugar desde el navegador sin instalar nada | Jugador | REQ-070 | H5 | TC-176 (F), TC-177 (E) |
| [HU-039](HU-039-protegerse-de-entradas-maliciosas.md) | Protegerse de entradas maliciosas | Jugador | REQ-071 | H5 | TC-178 (F), TC-179 (E) |
| [HU-040](HU-040-construir-probar-y-desplegar.md) | Construir, probar y desplegar de forma reproducible | Desarrollador | REQ-072, REQ-073, REQ-074 | H5 | TC-180 (F), TC-181 (F), TC-182 (E) |

F = camino feliz · E = camino de error.

## Matriz de trazabilidad REQ ↔ HU

Requisitos de la iteración 1 y los de la iteración 2 que tienen HU (La Senda: REQ-075 y los de La Senda v2); el resto de la iteración 2 queda fuera.

| Requisito | Título | Historias de usuario | Hito |
|---|---|---|---|
| [REQ-001](../requisitos/REQ-001-linea-de-tiempo.md) | Línea de tiempo y pila de activación | [HU-001](HU-001-jugar-segun-pila-de-activacion.md) | H1 |
| [REQ-002](../requisitos/REQ-002-coste-ut-iniciativa.md) | Coste en UT e iniciativa | [HU-002](HU-002-pagar-coste-ut-con-iniciativa.md) | H1 |
| [REQ-003](../requisitos/REQ-003-movimiento.md) | Movimiento | [HU-004](HU-004-mover-unidad.md) | H1 |
| [REQ-004](../requisitos/REQ-004-combate-dos-fases.md) | Combate en dos fases | [HU-005](HU-005-atacar-unidad-enemiga.md) | H1 |
| [REQ-005](../requisitos/REQ-005-alcances-areas.md) | Alcances y áreas parametrizables | [HU-005](HU-005-atacar-unidad-enemiga.md) | H1 |
| [REQ-006](../requisitos/REQ-006-contraataque.md) | Contraataque | [HU-006](HU-006-contraatacar-automaticamente.md) | H1 |
| [REQ-007](../requisitos/REQ-007-ataques-preparados.md) | Ataques preparados | [HU-007](HU-007-lanzar-ataque-preparado.md) | H1 |
| [REQ-008](../requisitos/REQ-008-apoyos.md) | Apoyos | [HU-008](HU-008-beneficiarse-de-apoyos.md) | H1 |
| [REQ-009](../requisitos/REQ-009-estados-alterados.md) | Estados alterados | [HU-009](HU-009-sufrir-estados-alterados.md) | H1 |
| [REQ-010](../requisitos/REQ-010-hechizos.md) | Hechizos | [HU-010](HU-010-lanzar-hechizo.md) | H4 |
| [REQ-011](../requisitos/REQ-011-muerte-victoria.md) | Muerte y condiciones de victoria | [HU-011](HU-011-ganar-por-aniquilacion.md) | H1 |
| [REQ-012](../requisitos/REQ-012-a-por-ellos.md) | «¡A por ellos!» | [HU-012](HU-012-cargar-a-por-ellos.md) | H1 |
| [REQ-013](../requisitos/REQ-013-aleatoriedad-semilla.md) | Aleatoriedad con semilla | [HU-003](HU-003-tiradas-con-semilla-en-servidor.md), [HU-030](HU-030-simular-ia-contra-ia.md) | H1 |
| [REQ-014](../requisitos/REQ-014-progresion-rango.md) | Progresión por rango | [HU-013](HU-013-progresar-por-rango-y-clase.md) | H1 |
| [REQ-020](../requisitos/REQ-020-catalogo-data-driven.md) | Catálogo de contenido data-driven | [HU-014](HU-014-cargar-catalogo-validado.md) | H1 |
| [REQ-021](../requisitos/REQ-021-clase-unidad-datos.md) | Clase de unidad en datos | [HU-013](HU-013-progresar-por-rango-y-clase.md) | H1 |
| [REQ-022](../requisitos/REQ-022-editor-unidades.md) | Editor de unidades | [HU-016](HU-016-crear-unidad-en-editor.md) | H4 |
| [REQ-023](../requisitos/REQ-023-validacion-unidades-servidor.md) | Validación de unidades en servidor | [HU-017](HU-017-publicar-unidad-validada.md) | H4 |
| [REQ-024](../requisitos/REQ-024-coste-puntos.md) | Coste en puntos | [HU-018](HU-018-calcular-coste-en-puntos.md), [HU-027](HU-027-componer-ejercito.md) | H3, H4 |
| [REQ-025](../requisitos/REQ-025-migracion-contenido.md) | Migración del contenido original | [HU-015](HU-015-migrar-contenido-original.md) | H1 |
| [REQ-030](../requisitos/REQ-030-servidor-autoritativo.md) | Servidor autoritativo | [HU-021](HU-021-enviar-intencion-al-servidor.md) | H2 |
| [REQ-031](../requisitos/REQ-031-lobby-salas.md) | Lobby y salas | [HU-025](HU-025-usar-lobby-y-salas.md) | H3 |
| [REQ-032](../requisitos/REQ-032-preparacion-partida.md) | Preparación de partida | [HU-026](HU-026-preparar-partida.md) | H3 |
| [REQ-033](../requisitos/REQ-033-ejercito-validado.md) | Creación de ejército validada | [HU-027](HU-027-componer-ejercito.md) | H3 |
| [REQ-034](../requisitos/REQ-034-despliegue-zonas.md) | Despliegue por zonas | [HU-028](HU-028-desplegar-por-zonas.md) | H3 |
| [REQ-035](../requisitos/REQ-035-protocolo-versionado.md) | Protocolo versionado | [HU-021](HU-021-enviar-intencion-al-servidor.md) | H2 |
| [REQ-036](../requisitos/REQ-036-desconexion-reconexion.md) | Desconexión y reconexión | [HU-023](HU-023-reconectar-a-la-partida.md) | H2 |
| [REQ-037](../requisitos/REQ-037-chat.md) | Chat | [HU-029](HU-029-chatear-en-lobby-y-partida.md) | H3 |
| [REQ-038](../requisitos/REQ-038-cuentas.md) | Cuentas | [HU-024](HU-024-iniciar-sesion-oauth.md) | H3 |
| [REQ-039](../requisitos/REQ-039-registro-eventos-repeticion.md) | Registro de eventos y repetición | [HU-022](HU-022-repetir-partida-desde-registro.md) | H2 |
| [REQ-040](../requisitos/REQ-040-partida-contra-ia.md) | Partida contra IA | [HU-031](HU-031-jugar-contra-la-ia.md) | H3 |
| [REQ-041](../requisitos/REQ-041-ia-heuristica.md) | IA heurística | [HU-030](HU-030-simular-ia-contra-ia.md), [HU-031](HU-031-jugar-contra-la-ia.md) | H1, H3 |
| [REQ-050](../requisitos/REQ-050-terreno-datos.md) | Terreno data-driven | [HU-019](HU-019-definir-terreno-en-datos.md) | H1 |
| [REQ-051](../requisitos/REQ-051-mapas-tiled.md) | Mapas en formato Tiled | [HU-020](HU-020-jugar-en-mapas-tiled.md) | H3 |
| [REQ-060](../requisitos/REQ-060-tablero-resaltados.md) | Tablero con resaltados | [HU-033](HU-033-usar-tablero-con-resaltados.md) | H2 |
| [REQ-061](../requisitos/REQ-061-pila-visible.md) | Pila de activación visible | [HU-032](HU-032-ver-pila-de-activacion.md) | H2 |
| [REQ-062](../requisitos/REQ-062-barra-coste-ut.md) | Barra de coste en UT | [HU-034](HU-034-previsualizar-coste-ut.md) | H3 |
| [REQ-063](../requisitos/REQ-063-ficha-unidad.md) | Ficha de unidad | [HU-035](HU-035-consultar-ficha-de-unidad.md) | H3 |
| [REQ-064](../requisitos/REQ-064-registro-combate.md) | Registro de combate no bloqueante | [HU-037](HU-037-leer-registro-de-combate.md) | H3 |
| [REQ-065](../requisitos/REQ-065-arte-pixel-art.md) | Arte pixel art generado con IA | [HU-036](HU-036-aprobar-y-usar-arte-pixel-art.md) | H3 |
| [REQ-070](../requisitos/REQ-070-web-sin-instalacion.md) | Web sin instalación | [HU-038](HU-038-jugar-desde-el-navegador.md) | H5 |
| [REQ-071](../requisitos/REQ-071-seguridad.md) | Seguridad | [HU-039](HU-039-protegerse-de-entradas-maliciosas.md) | H5 |
| [REQ-072](../requisitos/REQ-072-calidad-evidencias.md) | Calidad y evidencias | [HU-040](HU-040-construir-probar-y-desplegar.md) | H5 |
| [REQ-073](../requisitos/REQ-073-build-reproducible.md) | Build reproducible | [HU-040](HU-040-construir-probar-y-desplegar.md) | H5 |
| [REQ-074](../requisitos/REQ-074-despliegue-contenedores.md) | Despliegue en contenedores | [HU-040](HU-040-construir-probar-y-desplegar.md) | H5 |
| [REQ-075](../requisitos/REQ-075-la-senda.md) | La Senda (modo roguelite) | [HU-041](HU-041-empezar-una-senda.md), [HU-042](HU-042-recorrer-el-mapa-de-la-senda.md), [HU-043](HU-043-combatir-con-la-compania.md), [HU-044](HU-044-hacer-crecer-la-compania.md), [HU-045](HU-045-administrar-el-reloj-de-la-senda.md), [HU-046](HU-046-terminar-puntuar-y-continuar-una-senda.md), [HU-047](HU-047-jugar-con-la-luz.md), [HU-048](HU-048-afrontar-penalizaciones.md) | S |
| [REQ-076](../requisitos/REQ-076-reloj-por-tramos.md) | Reloj de la senda por tramos | [HU-049](HU-049-planificar-el-dia-por-tramos.md) | S2 |
| [REQ-077](../requisitos/REQ-077-experiencia-por-participacion.md) | Experiencia por participación y curva de ascensos | [HU-050](HU-050-ganar-experiencia-participando.md), [HU-068](HU-068-ver-la-experiencia-ganada-y-elegir-el-botin.md) | S2 |
| [REQ-078](../requisitos/REQ-078-catalogo-de-rivales.md) | Catálogo de rivales de la senda | [HU-052](HU-052-afrontar-un-encuentro-desequilibrado.md) | S2 |
| [REQ-079](../requisitos/REQ-079-encuentros-plantillas-asaltos.md) | Encuentros por plantilla, asaltos y escalado | [HU-052](HU-052-afrontar-un-encuentro-desequilibrado.md) | S2 |
| [REQ-080](../requisitos/REQ-080-plazas-de-despliegue.md) | Plazas de despliegue de pago | [HU-051](HU-051-comprar-una-plaza-de-despliegue.md), [HU-067](HU-067-comprar-plazas-y-desplegar.md) | S2 |
| [REQ-081](../requisitos/REQ-081-muerte-permanente.md) | Modo de muerte permanente | [HU-053](HU-053-jugar-con-muerte-permanente.md) | S2 |
| [REQ-090](../requisitos/REQ-090-iconos-ayuda-leyenda.md) | Iconos con ayuda y leyenda | [HU-063](HU-063-saber-para-que-sirve-cada-atributo-e-icono.md) | S2 |
| [REQ-091](../requisitos/REQ-091-linea-de-tiempo-horizontal.md) | Línea de tiempo de combate horizontal | [HU-060](HU-060-leer-la-linea-de-tiempo-del-combate.md) | S2 |
| [REQ-092](../requisitos/REQ-092-tablero-centrado-con-marco.md) | Tablero centrado, con marco y alcance diferenciado | [HU-061](HU-061-ver-el-alcance-en-el-tablero.md) | S2 |
| [REQ-093](../requisitos/REQ-093-ficha-de-unidad-popup.md) | Ficha de unidad en popup | [HU-062](HU-062-consultar-la-ficha-de-una-unidad.md) | S2 |
| [REQ-094](../requisitos/REQ-094-ascenso-con-previsualizacion.md) | Ascenso con previsualización | [HU-064](HU-064-ascender-viendo-que-cambia.md) | S2 |
| [REQ-095](../requisitos/REQ-095-cabecera-franjas-tramos.md) | Cabecera de la senda por franjas y tramos | [HU-065](HU-065-leer-el-tiempo-de-la-senda-en-la-cabecera.md) | S2 |
| [REQ-096](../requisitos/REQ-096-inventario-de-reliquias.md) | Inventario de reliquias, pactos y maldiciones | [HU-066](HU-066-consultar-reliquias-pactos-y-maldiciones.md) | S2 |
| [REQ-097](../requisitos/REQ-097-plazas-compra-y-despliegue.md) | Plazas de despliegue: compra y despliegue | [HU-067](HU-067-comprar-plazas-y-desplegar.md) | S2 |
| [REQ-098](../requisitos/REQ-098-botin-mercado-descanso-visuales.md) | Botín, Experiencia, mercado y descanso visuales | [HU-068](HU-068-ver-la-experiencia-ganada-y-elegir-el-botin.md), [HU-069](HU-069-comprar-y-descansar-con-el-coste-a-la-vista.md) | S2 |

## Resumen por hito

| Hito | Nombre | HU | Casos de test |
|---|---|---:|---:|
| H1 | Simulación determinista | 16 | 33 |
| H2 | Vertical slice | 5 | 11 |
| H3 | Alfa jugable | 12 | 24 |
| H4 | Creación de unidades | 4 | 8 |
| H5 | Iteración cerrada | 3 | 7 |
| S | La Senda | 8 | 0 |
| S2 | La Senda v2 | 15 | 0 |

- Total: 63 HU y 83 casos de test (42 de camino feliz, 41 de camino de error).
- Niveles: 34 unitarios, 25 de integración, 24 E2E.

## Grafo de dependencias

Flecha continua: dependencia obligatoria (Mandatory, `depends_on`); discontinua: dependencia débil (Weak). La flecha va de la HU requerida a la que la necesita.

```mermaid
graph LR
  subgraph H1["H1 Simulación determinista"]
    HU001["HU-001 Jugar según la pila de activación"]
    HU002["HU-002 Pagar el coste en UT con la iniciativa"]
    HU003["HU-003 Tiradas reproducibles con semilla en el servidor"]
    HU004["HU-004 Mover una unidad por el campo de batalla"]
    HU005["HU-005 Atacar a una unidad enemiga"]
    HU006["HU-006 Contraatacar automáticamente"]
    HU007["HU-007 Lanzar un ataque preparado"]
    HU008["HU-008 Beneficiarse de los apoyos del bando"]
    HU009["HU-009 Aplicar y sufrir estados alterados"]
    HU011["HU-011 Ganar la partida por aniquilación"]
    HU012["HU-012 Cargar con «¡A por ellos!»"]
    HU013["HU-013 Progresar por rango según la clase de unidad"]
    HU014["HU-014 Cargar un catálogo de contenido validado"]
    HU015["HU-015 Migrar el contenido original"]
    HU019["HU-019 Definir terrenos en datos"]
    HU030["HU-030 Simular partidas IA contra IA"]
  end
  subgraph H2["H2 Vertical slice"]
    HU021["HU-021 Enviar intenciones al servidor autoritativo"]
    HU022["HU-022 Repetir una partida desde su registro de eventos"]
    HU023["HU-023 Reconectar a una partida en curso"]
    HU032["HU-032 Ver la pila de activación"]
    HU033["HU-033 Usar el tablero con resaltados"]
  end
  subgraph H3["H3 Alfa jugable"]
    HU020["HU-020 Jugar en mapas Tiled"]
    HU024["HU-024 Iniciar sesión con OAuth"]
    HU025["HU-025 Usar el lobby y las salas"]
    HU026["HU-026 Preparar la partida hasta empezar"]
    HU027["HU-027 Componer un ejército validado"]
    HU028["HU-028 Desplegar unidades por zonas"]
    HU029["HU-029 Chatear en el lobby y en la partida"]
    HU031["HU-031 Jugar una partida contra la IA"]
    HU034["HU-034 Previsualizar el coste en UT"]
    HU035["HU-035 Consultar la ficha de unidad"]
    HU036["HU-036 Aprobar y usar el arte pixel art"]
    HU037["HU-037 Leer el registro de combate"]
  end
  subgraph H4["H4 Creación de unidades"]
    HU010["HU-010 Lanzar un hechizo"]
    HU016["HU-016 Crear una unidad en el editor de unidades"]
    HU017["HU-017 Publicar una unidad validada en el catálogo compartido"]
    HU018["HU-018 Calcular el coste en puntos con point-buy"]
  end
  subgraph H5["H5 Iteración cerrada"]
    HU038["HU-038 Jugar desde el navegador sin instalar nada"]
    HU039["HU-039 Protegerse de entradas maliciosas"]
    HU040["HU-040 Construir, probar y desplegar de forma reproducible"]
  end
  subgraph S["S La Senda"]
    HU041["HU-041 Empezar una senda"]
    HU042["HU-042 Recorrer el mapa de la senda"]
    HU043["HU-043 Combatir con la compañía"]
    HU044["HU-044 Hacer crecer la compañía"]
    HU045["HU-045 Administrar el reloj de la senda"]
    HU046["HU-046 Terminar, puntuar y continuar una senda"]
    HU047["HU-047 Jugar con la luz"]
    HU048["HU-048 Afrontar penalizaciones"]
  end
  subgraph S2["S2 La Senda v2"]
    HU049["HU-049 Planificar el día por tramos"]
    HU050["HU-050 Ganar experiencia participando"]
    HU051["HU-051 Comprar una plaza de despliegue"]
    HU052["HU-052 Afrontar un encuentro desequilibrado"]
    HU053["HU-053 Jugar con muerte permanente"]
    HU060["HU-060 Leer la línea de tiempo del combate"]
    HU061["HU-061 Ver el alcance en el tablero"]
    HU062["HU-062 Consultar la ficha de una unidad"]
    HU063["HU-063 Saber para qué sirve cada atributo e icono"]
    HU064["HU-064 Ascender viendo qué cambia"]
    HU065["HU-065 Leer el tiempo de la senda en la cabecera"]
    HU066["HU-066 Consultar reliquias, pactos y maldiciones"]
    HU067["HU-067 Comprar plazas y desplegar"]
    HU068["HU-068 Ver la Experiencia ganada y elegir el botín"]
    HU069["HU-069 Comprar y descansar con el coste a la vista"]
  end
  HU001 --> HU002
  HU001 --> HU004
  HU002 --> HU004
  HU019 --> HU004
  HU001 --> HU005
  HU003 --> HU005
  HU014 --> HU005
  HU005 --> HU006
  HU001 --> HU007
  HU005 --> HU007
  HU032 -.-> HU007
  HU005 --> HU008
  HU001 --> HU009
  HU014 --> HU009
  HU005 --> HU010
  HU009 --> HU010
  HU005 --> HU011
  HU009 -.-> HU011
  HU003 --> HU012
  HU004 --> HU012
  HU003 --> HU013
  HU014 --> HU013
  HU016 -.-> HU013
  HU014 --> HU015
  HU014 --> HU016
  HU017 --> HU016
  HU018 --> HU016
  HU024 --> HU016
  HU036 -.-> HU016
  HU013 -.-> HU016
  HU014 --> HU017
  HU024 --> HU017
  HU014 --> HU018
  HU014 --> HU019
  HU019 --> HU020
  HU001 --> HU021
  HU003 --> HU021
  HU004 --> HU021
  HU005 --> HU021
  HU003 --> HU022
  HU021 --> HU022
  HU021 --> HU023
  HU022 --> HU023
  HU021 --> HU025
  HU024 --> HU025
  HU025 --> HU026
  HU026 --> HU027
  HU014 --> HU027
  HU018 -.-> HU027
  HU013 -.-> HU027
  HU026 --> HU028
  HU020 --> HU028
  HU025 --> HU029
  HU004 --> HU030
  HU005 --> HU030
  HU011 --> HU030
  HU015 --> HU030
  HU021 --> HU031
  HU026 --> HU031
  HU030 --> HU031
  HU001 --> HU032
  HU033 --> HU032
  HU004 --> HU033
  HU005 --> HU033
  HU021 --> HU033
  HU002 --> HU034
  HU033 --> HU034
  HU033 --> HU035
  HU009 -.-> HU035
  HU008 -.-> HU035
  HU033 -.-> HU036
  HU016 -.-> HU036
  HU005 --> HU037
  HU033 --> HU037
  HU006 -.-> HU037
  HU021 --> HU038
  HU024 --> HU038
  HU033 --> HU038
  HU021 --> HU039
  HU024 --> HU039
  HU017 --> HU039
  HU031 --> HU041
  HU027 -.-> HU041
  HU041 --> HU042
  HU042 --> HU043
  HU031 --> HU043
  HU028 -.-> HU043
  HU043 --> HU044
  HU018 -.-> HU044
  HU042 --> HU045
  HU049 --> HU045
  HU048 -.-> HU045
  HU043 --> HU046
  HU022 -.-> HU046
  HU045 --> HU047
  HU044 -.-> HU047
  HU045 --> HU048
  HU044 -.-> HU048
  HU042 --> HU049
  HU047 -.-> HU049
  HU043 --> HU050
  HU044 -.-> HU050
  HU044 --> HU051
  HU043 -.-> HU051
  HU043 --> HU052
  HU047 -.-> HU052
  HU051 -.-> HU052
  HU041 --> HU053
  HU043 --> HU053
  HU046 -.-> HU053
  HU051 -.-> HU053
  HU043 --> HU060
  HU063 -.-> HU060
  HU043 --> HU061
  HU063 --> HU062
  HU066 -.-> HU062
  HU041 --> HU063
  HU044 --> HU064
  HU062 --> HU064
  HU046 --> HU065
  HU047 -.-> HU065
  HU065 --> HU066
  HU048 -.-> HU066
  HU043 --> HU067
  HU065 --> HU067
  HU062 -.-> HU067
  HU044 --> HU068
  HU064 -.-> HU068
  HU065 --> HU069
  HU066 -.-> HU069
  HU067 -.-> HU069
```
