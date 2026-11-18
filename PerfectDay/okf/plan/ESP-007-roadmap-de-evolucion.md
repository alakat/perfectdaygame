---
id: ESP-007
type: especificacion
title: Roadmap de evolución de PerfectDay — del motor al juego que apetece abrir cada día
status: borrador
tags: [plan, roadmap, evolucion, ola-1, experimento-fable]
relations:
  refines: [ESP-003]
  traces_to: [REQ-026, REQ-042, REQ-052]
  related: [DEC-008, DEC-012, DEC-014, DEC-016, DEC-019, DEC-020, DEC-028, DEC-036, DEC-037, DEC-038, DEC-039, DEC-041, DEC-042, DEC-043, DEC-044, DEC-045, DEC-046, DEC-047, DEC-048, DEC-049, DEC-050, DEC-051, DEC-052, DEC-053, ESP-006]
---

# ESP-007 — Roadmap de evolución de PerfectDay

Propuesta de mejora y crecimiento del juego, escrita y en parte implementada el 2026-11-18 en la rama experimental `perfectday/fable-creatividad` (separada de `perfectday/okf-iteracion0`; se puede incorporar entera, por partes o nada). Versión visual: [`ESP-007-roadmap-de-evolucion.html`](ESP-007-roadmap-de-evolucion.html).

## 1. La tesis en una frase

> **PerfectDay ya tiene lo difícil y lo invisible (un motor determinista, 1v1 en línea, un editor de unidades con point-buy). Le falta lo fácil y lo visible: que un golpe se note, que el tablero se lea, que haya un motivo para volver mañana y un sitio donde presumir.**

El juego al que apunta este roadmap: **el táctico donde las piezas las inventan los jugadores y cada día hay una partida que todo el mundo juega.**

## 2. Diagnóstico: qué hay hoy y qué espera un jugador de tácticos

| Lo que espera el jugador | Estado tras F4 (hito H4) | Lectura |
|---|---|---|
| Que el combate se sienta (impacto, sonido, ritmo) | Tablero mudo; el daño se lee en el registro de combate | Hueco grande y barato de cerrar |
| Información perfecta: saber dónde me pueden pegar | Alcances propios sí; amenaza enemiga no | La primera causa de «muerte injusta» |
| Aprender jugando | Sin tutorial; hay que leer fichas | Barrera de entrada |
| Algo que hacer solo | Práctica contra una IA única, siempre igual | Sin variedad ni progreso |
| Un motivo para volver | Ninguno | Sin hábito no hay comunidad |
| Competir | 1v1 en línea sin memoria: ganar no deja rastro | El ranking quedó fuera del MVP ([[DEC-012]]) |
| Crear y que se note | Editor y catálogo compartido ([[DEC-016]]), historial de publicaciones ([[DEC-041]]) | La mejor baza; falta el reconocimiento |

## 3. Las cuatro bazas que nadie más tiene

1. **Línea de tiempo en unidades de tiempo (UT)**: no hay turnos alternos; cada acción cuesta tiempo. Es la mecánica diferencial y hoy casi no se enseña.
2. **Motor determinista con semilla** ([[DEC-008]]): la misma semilla da la misma partida. De ahí salen gratis el reto diario, los puzles, las repeticiones, el juego por correspondencia y la validación antitrampas (el servidor reproduce la partida).
3. **Editor de unidades con coste mínimo calculado** ([[DEC-038]]): contenido infinito hecho por jugadores, con el balance vigilado por fórmula y por simulación.
4. **Todo en datos y dibujado por código** ([[DEC-039]]): sprites procedurales hoy, sonido procedural desde esta ola. Añadir contenido no cuesta arte.

## 4. Cinco pilares

| Pilar | Promesa al jugador | Indicador que lo mide |
|---|---|---|
| **Sentir** | Cada golpe, fallo y crítico se nota sin leer | Partidas terminadas / partidas empezadas |
| **Leer** | Nunca pierdo una unidad por algo que no pude ver | Bajas sufridas dentro de la zona de peligro ya mostrada |
| **Volver** | Hoy hay algo nuevo que ayer no había | Jugadores que repiten al día siguiente; racha media |
| **Crear** | Lo que invento lo usan otros, y me entero | Unidades publicadas por jugador activo; partidas con unidades de la comunidad |
| **Competir** | Ganar deja rastro | Partidas en línea por jugador y semana |

## 5. El camino: cinco olas

```mermaid
timeline
  title Olas del roadmap
  Ola 1 · Que se note : Zona de peligro : Golpes con números, destello y sonido procedural : Reto diario con racha : Informe de batalla : Rivales con personalidad : Clasificación Elo : Unidades más usadas
  Ola 2 · Que enseñe : Tutorial jugable : Pronóstico de combate : Línea de tiempo predictiva : Deshacer : Enciclopedia : Puzles tácticos
  Ola 3 · Que enganche : La Senda (roguelite) : Misiones con objetivos : Mapas procedurales : Temporadas del reto diario : Logros
  Ola 4 · Que sea de ellos : Taller con valoraciones : Editor de mapas : Ligas con draft : Balance vivo por temporadas
  Ola 5 · Que se vea : Pixel art e isométrica : Repeticiones compartibles : Espectador y torneos : Móvil y correspondencia : Laboratorio de IA
```

### Ola 1 — «Que se note» (esta iteración; implementada en la rama)

Objetivo: que la misma partida de hoy parezca otro juego sin tocar una sola regla.

| ID | Mejora | Pilar | Carril | Decisión |
|---|---|---|---|---|
| O1-1 | **Zona de peligro**: conmutador (tecla P) que pinta las casillas que el enemigo puede atacar, ahora y tras mover | Leer | A | DEC-042 |
| O1-2 | **Golpes que se sienten**: números de daño flotantes, «Fallo», crítico destacado, destello y sacudida | Sentir | A | DEC-042 |
| O1-3 | **Sonido procedural**: sintetizador WebAudio con recetas en datos, sin ficheros de audio | Sentir | A | DEC-042 |
| O1-4 | **Reto diario**: la fecha es la semilla; mismo mapa, ejércitos y rival para todos; puntuación, racha y texto para compartir | Volver | B | DEC-043 |
| O1-5 | **Informe de batalla**: daño, bajas y curación por unidad, y la unidad más valiosa de cada bando | Sentir | B | DEC-044 |
| O1-6 | **Rivales con personalidad**: perfiles de IA con nombre; el reto diario trae «el rival del día» | Volver | B | DEC-045 |
| O1-7 | **Clasificación Elo**: ganar en línea puntúa; tabla en el lobby | Competir | C | DEC-046 |
| O1-8 | **Unidades más usadas**: el taller reconoce a los creadores cuyas unidades se juegan | Crear | C | DEC-047 |

El resultado real de cada una (hecha, parcial o fuera) está en §8.

### Ola 2 — «Que enseñe» (2 a 3 semanas)

| ID | Mejora | Por qué ahora |
|---|---|---|
| O2-1 | **Tutorial jugable** en cinco lecciones cortas (mover, atacar, la línea de tiempo, apoyos, hechizos), como misiones con guion sobre el motor | Sin él, cada jugador nuevo depende de leer fichas |
| O2-2 | **Pronóstico de combate**: antes de confirmar, probabilidad de acierto, daño esperado, contraataque y **en qué puesto de la línea de tiempo quedo** | Enseña la mecánica diferencial en cada acción |
| O2-3 | **Línea de tiempo predictiva**: al previsualizar una acción, la pila de activación se reordena en fantasma | Hace visible el coste en UT |
| O2-4 | **Deshacer** el movimiento antes de confirmar la acción (solo cliente, sin tocar el servidor autoritativo) | Quita la frustración del clic equivocado |
| O2-5 | **Enciclopedia autogenerada** del catálogo vigente ([[REQ-026]]), incluidas las unidades de la comunidad | Sale casi gratis de los datos |
| O2-6 | **Puzles tácticos** («gana en 2 activaciones»): posiciones fijas con solución comprobada por búsqueda exhaustiva sobre el motor | Solo posible con un motor determinista; contenido diario barato |

### Ola 3 — «Que enganche» (1 a 2 meses)

| ID | Mejora | Apoyo existente |
|---|---|---|
| O3-1 | **La Senda**: modo roguelite; encadenas batallas, reclutas entre combates, tus unidades suben de rango y la derrota termina la senda | `progression.ts`, rangos, perfiles de IA de la Ola 1 |
| O3-2 | **Misiones con objetivos**: capturar, escoltar, aguantar N UT ([[REQ-042]]) | Condiciones de victoria ya en datos (hoy solo aniquilación) |
| O3-3 | **Mapas procedurales con semilla** ([[REQ-052]]) | Terrenos en datos, tres mapas a mano |
| O3-4 | **Temporadas del reto diario**: clasificación semanal en servidor; el servidor **reproduce** la partida enviada para validarla | Repetición por hash ([[DEC-036]]); antitrampas gratis |
| O3-5 | **Logros** ligados a hechos del registro de eventos (primera victoria sin bajas, crítico decisivo…) | Informe de batalla de la Ola 1 |

### Ola 4 — «Que sea de ellos» (comunidad)

| ID | Mejora | Nota |
|---|---|---|
| O4-1 | **Taller completo**: valorar unidades, seguir creadores, «unidad de la semana» | Continúa O1-8 y el historial de publicaciones |
| O4-2 | **Editor de mapas** con el mismo flujo de publicar y versionar | Reutiliza [[DEC-037]] |
| O4-3 | **Ligas con draft**: elegir y vetar del catálogo compartido antes de la partida | Convierte el catálogo en metajuego |
| O4-4 | **Balance vivo**: la tasa de victoria real de cada unidad y una liga nocturna simulada ajustan los coeficientes del point-buy por temporada | `duel()` y la calibración de [[DEC-038]] ya existen |
| O4-5 | **Moderación**: denunciar, retirar versiones (pendiente desde [[DEC-037]]) | Requisito para abrir el taller de verdad |

### Ola 5 — «Que se vea» (espectáculo)

| ID | Mejora | Nota |
|---|---|---|
| O5-1 | **Pixel art definitivo y vista isométrica** | Retoma [[DEC-019]] y [[DEC-020]]; las ids de sprite ya son estables |
| O5-2 | **Repeticiones compartibles** con enlace y visor con pausa y salto | El registro y la repetición ya existen |
| O5-3 | **Espectador y torneos automáticos** | Salas Colyseus ya admiten más clientes de solo lectura |
| O5-4 | **Móvil (PWA) y partidas por correspondencia** | El determinismo permite jugar a ratos |
| O5-5 | **Laboratorio de IA**: rivales entrenados por autojuego en el simulador, un agente que propone ajustes de balance con evidencias, y un cronista que narra las repeticiones | El terreno de Miki (IA y agentes); enlaza con OPP-010 |

## 6. Impacto frente a esfuerzo

| Mejora | Impacto | Esfuerzo | Veredicto |
|---|---|---|---|
| Zona de peligro, golpes, sonido (O1-1..3) | Alto | Bajo | Hacer ya (hecho en la Ola 1) |
| Reto diario (O1-4) | Alto | Bajo | Hacer ya (hecho en la Ola 1) |
| Clasificación Elo (O1-7) | Medio | Bajo | Hacer ya (hecho en la Ola 1) |
| Tutorial (O2-1), pronóstico (O2-2) | Alto | Medio | Siguiente |
| Puzles (O2-6) | Medio | Medio | Siguiente; apuesta diferencial |
| La Senda (O3-1) | Muy alto | Alto | La gran apuesta de contenido para un jugador |
| Balance vivo (O4-4) | Alto | Medio | Imprescindible antes de abrir el taller a mucha gente |
| Pixel art e isométrica (O5-1) | Alto | Alto | Después de validar que el juego engancha con arte procedural |
| Laboratorio de IA (O5-5) | Medio | Alto | Apuesta de aprendizaje; no bloquea nada |

## 7. Lo que este roadmap decide no hacer

- **Niebla de guerra**: contradice [[DEC-014]] (sin línea de visión) y el pilar «Leer».
- **3D**: descartado en [[DEC-020]].
- **Monetización que afecte al juego** (unidades de pago, potenciadores): rompe el taller y el point-buy.
- **Tiempo real**: la línea de tiempo en UT ya da tensión sin exigir reflejos.

## 8. Resultado de la Ola 1 en esta rama

Las ocho mejoras de la Ola 1 están implementadas e integradas en `perfectday/fable-creatividad` (2026-11-18), con 30 casos de test nuevos con evidencia (TC-350..TC-379 en `tests/evidence/2026-11-18/`).

| ID | Mejora | Estado | Dónde verlo | Notas |
|---|---|---|---|---|
| O1-1 | Zona de peligro | Hecha | Partida: botón «Zona de peligro» o tecla P | Alcance geométrico: incluye casillas intransitables; no descuenta PM ni UT del enemigo |
| O1-2 | Golpes que se sienten | Hecha | Partida: números flotantes, destello, sacudida en crítico y muerte | Con `anim=0` no se muestra nada; respeta `prefers-reduced-motion` |
| O1-3 | Sonido procedural | Hecha | Partida: botón «Sonido» | Diez recetas; **nadie las ha escuchado aún**: falta ajustar volúmenes y timbres a oído |
| O1-4 | Reto diario | Hecha | Portada: «Reto diario»; `?modo=reto&dia=AAAA-MM-DD` | Marca y racha solo locales (sin validar en servidor); dificultad sin calibrar con juego humano |
| O1-5 | Informe de batalla | Hecha | Fin de cualquier partida | En línea, tras una reconexión solo cubre los eventos desde el último estado completo |
| O1-6 | Rivales con personalidad | Hecha | `?modo=practica&rival=agresiva` (también `prudente`, `cazadora`, `hechicera`) y rival del día | La IA por defecto no cambia (mismo registro, mismo hash) |
| O1-7 | Clasificación Elo | Hecha | Lobby: «Clasificación» | Adelanta el ranking que [[DEC-012]] dejó fuera del MVP; la variación se ve al volver al lobby, no en el fin de partida |
| O1-8 | Unidades más usadas | Hecha | Lobby: «Unidades más usadas» | Las partidas contra la IA cuentan como uso (a revisar) |

Verificación al integrar: formato, lint y tipos limpios; 295 de 295 tests unitarios y de integración; build correcto. E2E: en la primera pasada completa, 55 de 57 pasaron a la primera; TC-150 falló por una fragilidad de tiempos anterior a la Ola (corregida en esta rama) y TC-368 pasó al reintento. Una segunda pasada completa coincidió con la máquina saturada por procesos ajenos y no es representativa; repetidos en serie, los casos afectados pasan, salvo TC-167, que necesitó un reintento: queda **pendiente de repetir con la máquina libre** (su duración roza el límite de 120 s).

Decisiones propuestas: [[DEC-042]] a [[DEC-047]]. Cómo probarlo: `tests/README.md`, sección «Probarlo tú (Ola 1 del roadmap, rama experimental)».

### Resultado de la Ola 2 (misma rama, 2026-11-18)

Primera hora: pronóstico, línea de tiempo predictiva y enciclopedia hechos; tutorial y puzles parciales; deshacer fuera. Segunda tanda («acaba la Ola 2»): todo completado.

| ID | Mejora | Estado | Dónde verlo | Notas |
|---|---|---|---|---|
| O2-1 | Tutorial jugable | Hecha | Portada: «Tutorial jugable» | Cinco lecciones (mover y atacar; el tiempo es la moneda; la línea de tiempo; apoyos; hechizos), casilla objetivo resaltada y «Tutorial completado»; cada lección se juega entera en un test ([[DEC-052]]) |
| O2-2 | Pronóstico de combate | Hecha | Partida: panel al señalar un objetivo | Usa el propio motor sobre una malla de tiradas; comparado con 3000 resoluciones reales. Ya no desplaza los paneles; en táctil, primer toque muestra y segundo confirma ([[DEC-048]]) |
| O2-3 | Línea de tiempo predictiva | Hecha | Partida: fila fantasma en la pila | Si el objetivo muere, el puesto real puede ser anterior (el panel lo avisa) |
| O2-4 | Deshacer el movimiento | Hecha | Partida: «Deshacer» tras mover | Movimiento en borrador solo en el cliente, sin tocar protocolo ni servidor; activado en modos locales, desactivado en línea y en el tutorial ([[DEC-053]], sustituye a [[DEC-049]]) |
| O2-5 | Enciclopedia autogenerada | Hecha | Portada: «Enciclopedia» | Seis secciones, buscador y enlaces cruzados; incluye unidades de la comunidad con servidor ([[DEC-051]]) |
| O2-6 | Puzles tácticos | Hecha | Portada: «Puzles tácticos» | Cuatro puzles verificados (alcance, distancia, contraataque, concentrar): con solución, sin ella con una activación menos y con la idea comprobada como necesaria; solución precalculada, estrellas y «Puzle siguiente». El de aura se descartó: no se pudo demostrar que el aura fuera necesaria ([[DEC-050]]) |

Verificación al completar la Ola 2 (máquina libre): formato, lint y tipos limpios; 332 de 332 tests unitarios y de integración; build correcto; **batería E2E completa 87 de 87, sin inestables**. En una pasada completa anterior TC-436 (en línea sin borrador) falló en el intento y en el reintento; solo, junto a los demás E2E en línea y en la pasada final pasa, así que queda en observación.

**Hallazgo de reglas (para revisar fuera de esta rama):** el intento de «¡A por ellos!» gasta una tirada aunque falle, así que un jugador puede usarlo para cambiar las tiradas de sus golpes siguientes. El solucionador de puzles lo explotaba; los puzles lo prohíben en sus datos. Conviene revisarlo en rules-core.

## 9. Cómo incorporarlo (o no)

La rama `perfectday/fable-creatividad` parte de `perfectday/okf-iteracion0` (commit `269c39c`). Cada carril es un merge propio, así que se puede incorporar todo (`git merge perfectday/fable-creatividad`), un carril (`git merge perfectday/fable-a`, `-b` o `-c`) o solo este documento. Las ramas `perfectday/fable-d` a `-i` son los carriles de la Ola 2 (parten de la Ola 1 ya integrada). Las decisiones DEC-042..053 quedan en estado «propuesta».
