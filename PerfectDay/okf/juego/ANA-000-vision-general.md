---
id: ANA-000
type: doc
title: Visión general del juego original
status: vigente
tags: [analisis, vision, ingenieria-inversa, perfectday-2015]
relations:
  related: [ANA-A, ANA-B, ANA-C, ANA-D, REQ-001, REQ-002, REQ-004, REQ-006, REQ-007, REQ-008, REQ-012, REQ-014, REQ-024, REQ-061, REQ-062, DEC-001, DEC-006, DEC-011, DEC-012]
---

# Visión general de PerfectDay (2015)

Síntesis de la ingeniería inversa del juego original. Este documento es la raíz de la sección de análisis: resume qué es el juego, cómo está organizado, qué funcionaba y qué merece conservarse en la reimplementación ([[DEC-001]]). El detalle está en los documentos ANA-001 a ANA-011 y en los informes fuente ANA-A a ANA-D.

## 1. Qué es

- **Género:** táctico de escaramuzas sobre un campo de batalla de casillas, para 1 o 2 jugadores.
- **Sin rondas:** el orden de actuación lo marca una pila de activación (`ActivationStack`): una cola ordenada por unidades de tiempo (UT). Cada acción cuesta UT y la siguiente activación de la unidad se programa en `tiempo actual + coste`. La iniciativa solo abarata ese coste. Ver [[ANA-002]].
- **Combate en dos fases:** la función de impacto usa ATQ−DEF y una tirada; la función de daño usa FUE + fuerza del arma − RES, con crítico y roce. Ver [[ANA-004]].
- **Formaciones:** las unidades (`Mini`) proyectan apoyos (`Support`), es decir, auras sobre las casillas adyacentes que bonifican a su ejército. Ver [[ANA-005]].
- **Ejércitos por puntos:** cada jugador compra unidades con un presupuesto. El coste en puntos es el coste base × el multiplicador del rango. Ver [[ANA-006]] y [[ANA-008]].
- **Tecnología:** Java 6 + Swing, Maven multimódulo, multijugador P2P sobre XMPP de Google Talk, motor 3D jPCT a medio hacer y web de foros en Google App Engine (GAE) con Python 2.5.
- **Versión impresa:** `PERFECTDAY 0.9.1` (DashBoard) y "pre Alfa 0.8.8" (ventana de partida).
- **Ambientación** (solo en la enciclopedia): relato firmado por "Almuric" con el puente del camino del Este, "Los leones de Osgrom" y los mercenarios de Kesh.

## 2. Módulos y tamaño

Tamaño total: **≈33,7k LOC Java en 354 ficheros**. `PerfectDay_Client` concentra **254 ficheros y 19,2k LOC**.

| Módulo | Rol | Estado |
|---|---|---|
| `PerfectDay_Client` | Núcleo: reglas, pila de activación, eventos, IA, red, UI Swing "dummy" | Compilable con JDK antiguo; es el corazón del juego |
| `PerfectDayGame/PerfectDay_DashBoard` | Lanzador: menú, login XMPP, lobby (*WarRoom*), preparación de partida, misiones | Ejecutable principal (`org.perfectday.dashboard.Main`) |
| `PerfectDay_MinisDatabase` | Catálogo de contenido en `.properties` (unidades, armas, hechizos, apoyos, estados, misiones) | JAR de datos; para añadir contenido hay que recompilarlo |
| `PerfectDayGame/PerfectDayHelp` | Enciclopedia (`helper.db`, serialización Java) y su editor | Funciona, con poco contenido |
| `PerfectDayGame/PerfectDay_IEngine` + `PerfectDay_IEngine3D` | Pasarela y motor 3D jPCT | Prototipo; no compila (faltan dependencias) ni está integrado |
| `PerfectDayGame/PerfectDay_MapTools`, `MapGenerator` | Generadores procedurales de mapas | Sin integrar |
| `perfectday-google-web` (= `PerfectDay_GoogleWeb`) | Foros en GAE con Python 2.5 | No arranca |

Arquitectura de ejecución, hilos y build: [[ANA-001]].

## 3. Veredicto por subsistema

Leyenda:
- **funciona:** el camino se ejecuta de punta a punta en modo un jugador, con un JDK de la época.
- **parcial:** se ejecuta, pero con defectos que alteran reglas o le faltan piezas.
- **roto:** existe código, pero falla o no puede ejecutarse.
- **no existe:** ni siquiera hay código.

| Subsistema | Veredicto | Nota | Detalle |
|---|---|---|---|
| Pila de activación y UT | parcial | Funciona, pero el reloj global se adelanta por mutación compartida del `UnitTime` | [[ANA-002]] |
| Iniciativa y costes en UT | funciona | La fórmula está bien implementada | [[ANA-002]] |
| Movimiento | funciona | Coste en UT fijo; sin línea de visión ni bloqueo por terreno | [[ANA-003]] |
| «¡A por ellos!» | parcial | Botón cableado, pero la tirada es local, sin límite de intentos y sin IA | [[ANA-002]] |
| Combate simple (impacto y daño) | funciona | | [[ANA-004]] |
| Contraataque | funciona | | [[ANA-004]] |
| Ataques preparados | parcial | Alteran el reloj global; el alcance se mide desde la casilla original | [[ANA-004]] |
| Combate multiobjetivo (Cañón) | roto | El arma no se puede cargar | [[ANA-004]] |
| Apoyos pasivos | parcial | Los apoyos de los muertos se quedan; en multiobjetivo se aplican N veces | [[ANA-005]] |
| Apoyos activos | no existe | Clase vacía e inalcanzable | [[ANA-005]] |
| Estados alterados | parcial | Instancia compartida entre víctimas; las duraciones se acumulan | [[ANA-005]] |
| Hechizos | roto | Su procesador lanza `UnsupportedOperationException`; los PM nunca se descuentan | [[ANA-005]] |
| Progresión por rango y clase de unidad | funciona | Hay dos rutas con valores distintos | [[ANA-006]] |
| Catálogo data-driven | parcial | El Curandero y el Cañón no cargan; las fórmulas y los alcances están en Java | [[ANA-006]] |
| Condición de victoria | parcial | Solo aniquilación; el cliente remoto nunca conoce el final | [[ANA-004]] |
| IA | funciona | Trivial: se acerca y ataca con el arma primaria | [[ANA-009]] |
| UI Swing 2D | funciona | Los diálogos modales bloquean el bucle de eventos | [[ANA-009]] |
| Motor 3D jPCT | roto | No compila, no hay assets y no está integrado | [[ANA-010]] |
| Multijugador (XMPP) | roto | Google Talk está cerrado; además había desincronización | [[ANA-007]] |
| Lobby y chat del lobby | roto | Dependen de Google Talk | [[ANA-008]] |
| Chat en partida | no existe | | [[ANA-007]] |
| Desconexión y reconexión | no existe | | [[ANA-007]] |
| Preparación de partida (autómata) | parcial | Camino feliz completo; sin cancelación, rechazo ni timeout | [[ANA-008]] |
| Creación de ejército | parcial | El presupuesto solo se valida en la UI y se puede saltar | [[ANA-008]] |
| Despliegue manual | no existe | Solo hay despliegue automático, con bugs | [[ANA-008]] |
| Misiones | parcial | Las 3 son el mismo placeholder | [[ANA-008]] |
| Generadores de mapa | parcial | `SimpleMapGenerator` se usa, pero produce ruido; `SectorMapGenerator` está roto; MapTools no está integrado | [[ANA-003]] |
| Enciclopedia | funciona | Contenido mínimo, en dos copias divergentes | [[ANA-009]] |
| Guardado y repetición | roto | Esqueleto sin terminar | [[ANA-007]] |
| Web GAE | roto | Le faltan módulos y no arranca | [[ANA-008]] |
| Build | roto | Repositorios muertos, Java 1.6 y módulos fuera del reactor | [[ANA-001]] |

**Conclusión:** el modo un jugador contra la IA era jugable. El multijugador era un prototipo parcial y hoy es irrecuperable. Las reglas son la parte valiosa; la infraestructura (hilos, red, build y 3D) no se porta ([[DEC-011]]).

## 4. Identidad del juego que merece conservarse

1. **Línea de tiempo continua con pila de activación y coste en UT por acción**, con la iniciativa como reductor de coste. Es la mecánica diferencial ([[DEC-006]], [[REQ-001]], [[REQ-002]]).
2. **Daño en dos fases** con suerte acotada: el impacto nunca falla del todo (mínimo 0.1) y la fuerza neta tiene mínimo 1. Además, crítico y roce ([[REQ-004]]).
3. **Apoyos como auras posicionales** que premian las formaciones ([[REQ-008]]).
4. **Ataques preparados diferidos** (hacha, cañón) que se anulan si el objetivo se aleja o muere ([[REQ-007]]).
5. **Contraataque** limitado por el alcance del arma de contraataque y sin cadenas ([[REQ-006]]).
6. **«¡A por ellos!»:** apuesta de movimiento extra con probabilidad decreciente ([[REQ-012]]).
7. **Progresión aleatoria ponderada por clase de unidad** y coste por multiplicador de rango ([[REQ-014]], [[REQ-024]]).
8. **UX:** pila de activación visible con *hover*, barra de coste en UT con previsualización, y alcance y apoyo visibles al pasar el ratón ([[REQ-061]], [[REQ-062]]).
9. **Catálogo base:** 7 unidades jugables (8 con el Curandero), 8 armas, 2 hechizos, 3 apoyos y 2 estados ([[ANA-006]]).

## 5. Mapa de la sección de análisis

```mermaid
graph TD
  A0[ANA-000 Visión general]
  A0 --> A1[ANA-001 Arquitectura original]
  A0 --> A2[ANA-002 Tiempo, turnos e iniciativa]
  A0 --> A3[ANA-003 Campo de batalla, terreno y mapas]
  A0 --> A4[ANA-004 Combate]
  A0 --> A5[ANA-005 Apoyos, estados y hechizos]
  A0 --> A6[ANA-006 Unidades y contenido]
  A0 --> A7[ANA-007 Multijugador original]
  A0 --> A8[ANA-008 Lobby, ejércitos y misiones]
  A0 --> A9[ANA-009 IA, interfaz y enciclopedia]
  A0 --> A10[ANA-010 Gráficos y assets]
  A0 --> A11[ANA-011 Deuda, bugs y riesgos]
  FA[ANA-A Reglas y datos] -.-> A2 & A4 & A5 & A6
  FB[ANA-B Motor, IA y red] -.-> A1 & A7 & A9
  FC[ANA-C DashBoard, lobby y web] -.-> A8 & A6
  FD[ANA-D Gráficos y mapas] -.-> A3 & A10
```

| Documento | Responde a |
|---|---|
| [[ANA-001]] | ¿Cómo se ejecutaba? Módulos, hilos, bucle de eventos, factorías |
| [[ANA-002]] | ¿Quién actúa y cuándo? Pila de activación, sucesos, costes |
| [[ANA-003]] | ¿Dónde se juega? Rejilla, movimiento, terreno, mapas, generadores |
| [[ANA-004]] | ¿Cómo se resuelve un ataque? |
| [[ANA-005]] | Auras, efectos temporales y magia |
| [[ANA-006]] | Catálogo completo y cómo se define una unidad nueva |
| [[ANA-007]] | Cómo funcionaba (y fallaba) la red |
| [[ANA-008]] | Lo que rodea a la partida: menú, lobby, ejército, misiones, web |
| [[ANA-009]] | IA, pantallas y enciclopedia |
| [[ANA-010]] | Motor 3D y assets reutilizables |
| [[ANA-011]] | Bugs consolidados, dependencias y seguridad |

Fuentes con citas `fichero:línea`: [[ANA-A]] (reglas y datos), [[ANA-B]] (motor, IA y red), [[ANA-C]] (DashBoard, lobby y web) y [[ANA-D]] (gráficos y mapas). Las deducciones no verificadas en el código se marcan como "(inferido)". El alcance del MVP de la nueva versión se fija en [[DEC-012]].
