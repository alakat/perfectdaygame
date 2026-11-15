---
id: OKF-JUEGO-INDEX
type: indice
title: Índice del análisis del juego original
status: vigente
tags: [indice, analisis, ingenieria-inversa]
relations:
  related: [ANA-000, ANA-001, ANA-002, ANA-003, ANA-004, ANA-005, ANA-006, ANA-007, ANA-008, ANA-009, ANA-010, ANA-011, ANA-A, ANA-B, ANA-C, ANA-D]
---

# Análisis del juego original (PerfectDay, 2015)

Sección de ANÁLISIS del OKF: ingeniería inversa del juego Java de 2015 que se reimplementa ([[DEC-001]]). Hay un documento de síntesis por concepto (ANA-0NN), cada uno refinando la visión general, y cuatro informes fuente con citas `fichero:línea` para el detalle.

## Síntesis

- [[ANA-000]] [Visión general del juego original](ANA-000-vision-general.md): qué es, módulos, veredicto por subsistema e identidad que se conserva.
  - Infraestructura
    - [[ANA-001]] [Arquitectura original](ANA-001-arquitectura-original.md): módulos Maven, grupos de hilos, bucle REQUEST/RESPONSE, factorías y configuración.
  - Reglas de juego
    - [[ANA-002]] [Tiempo, turnos e iniciativa](ANA-002-tiempo-turnos-iniciativa.md): pila de activación, sucesos, costes en UT, fórmula de la iniciativa y «¡A por ellos!».
    - [[ANA-003]] [Campo de batalla, terreno y mapas](ANA-003-campo-de-batalla-terreno-mapas.md): rejilla, movimiento, terreno, formato de mapa, los 4 generadores y auto-tiling.
    - [[ANA-004]] [Combate](ANA-004-combate.md): alcances, funciones de impacto y daño, crítico y roce, multiobjetivo, contraataque, ataques preparados y muerte.
    - [[ANA-005]] [Apoyos, estados alterados y hechizos](ANA-005-apoyos-estados-hechizos.md).
  - Contenido
    - [[ANA-006]] [Unidades y contenido](ANA-006-unidades-y-contenido.md): catálogo completo, progresión por rango y clase de unidad, coste en puntos, formato y extensibilidad.
  - Partida y jugadores
    - [[ANA-007]] [Multijugador original](ANA-007-multijugador-original.md): XMPP, formato de mensaje, *handshake*, autoridad, defectos y lecciones.
    - [[ANA-008]] [Lobby, ejércitos y misiones](ANA-008-lobby-ejercitos-misiones.md): menú, lobby, preparación de partida, creación de ejército, misiones y web GAE.
    - [[ANA-009]] [IA, interfaz y enciclopedia](ANA-009-ia-interfaz-enciclopedia.md).
  - Presentación
    - [[ANA-010]] [Gráficos y assets](ANA-010-graficos-y-assets.md): motor 3D jPCT, contrato de vista, cola de animaciones, assets y licencias.
  - Transversal
    - [[ANA-011]] [Deuda, bugs y riesgos](ANA-011-deuda-bugs-riesgos.md): 54 bugs consolidados (BUG-001..054), dependencias obsoletas y seguridad.

## Fuentes (informes de ingeniería inversa)

- [[ANA-A]] [Reglas de juego y modelo de datos](fuentes/ANA-A-reglas-y-datos.md). Lo sintetizan ANA-002, 003, 004, 005, 006, 008 y 011.
- [[ANA-B]] [Motor de ejecución, IA y red del cliente](fuentes/ANA-B-motor-ia-red.md). Lo sintetizan ANA-001, 002, 007, 009, 010 y 011.
- [[ANA-C]] [DashBoard, lobby, ejércitos, misiones, ayuda, web y build](fuentes/ANA-C-dashboard-lobby-web.md). Lo sintetizan ANA-001, 006, 007, 008, 009 y 011.
- [[ANA-D]] [Motores gráficos, generación de mapas y herramientas de mapas](fuentes/ANA-D-graficos-mapas.md). Lo sintetizan ANA-003, 010 y 011.

## Contradicciones entre fuentes resueltas en la síntesis

| Tema | Fuentes en conflicto | Resolución (verificada en el código) | Documento |
|---|---|---|---|
| Activación inicial | [[ANA-A]] no la localiza; [[ANA-B]] la sitúa en `Game` | `Game.initializedActivationState()`, `UT = trunc(10 − INI)` (`Game.java:457-470`) | [[ANA-002]] |
| «¡A por ellos!» | [[ANA-A]]: código muerto; [[ANA-B]]: cableado | Cableado: UI → `GoForAllCommand` → probabilidad, casillas extra y fallo de 22 UT | [[ANA-002]] |
| Uso de `SimpleMapGenerator` | [[ANA-D]]: nunca se invoca; [[ANA-B]] y [[ANA-C]]: lo usa el host | Lo usa `GameBuilderServer.sendingMap()` (17×17) | [[ANA-003]] |
| Despliegue | [[ANA-B]]: diálogo; [[ANA-C]]: automático | Automático: `showDeployDialog` delega en `dummyDeploy*` | [[ANA-008]] |
| `ThreadGroup` del EDT | [[ANA-B]]: hereda DashBoard; [[ANA-C]]: probablemente no | No resoluble de forma estática; el primer uso de Swing ocurre en `DashBoard-Main` (inclina hacia [[ANA-B]]) | [[ANA-001]] |
