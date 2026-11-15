---
id: FEAT-001
type: doc
title: Catálogo de features y capacidades
status: borrador
tags: [features, capacidades, requisitos]
relations:
  refines: [REQ-INDEX]
  related: [ANA-000, ESP-003, DEC-012, DEC-020, DEC-014, DEC-016, DEC-017, DEC-019]
---

# FEAT-001 — Features y capacidades del juego

Estado en el original: **F** = funcionaba · **P** = parcial o con bugs graves · **R** = roto o no ejecutable · **N** = no existía. Iteración: **1** = MVP ([[DEC-012]]) · **2** = siguiente · **—** = no se porta ([[DEC-011]]).

## 1. Partida (núcleo de reglas)

| Feature | Capacidad | Original | Nueva | REQ |
|---|---|:-:|:-:|---|
| Línea de tiempo sin rondas | Pila de activación por UT, sucesos visibles | F | 1 | [[REQ-001]] |
| Coste de acciones e iniciativa | Mover 10, combatir 12, esperar 5, conjurar 8; la INI abarata | F | 1 | [[REQ-002]] |
| Movimiento táctico | 4 vecinos, coste por terreno, casillas ocupadas bloquean | F | 1 | [[REQ-003]] |
| Combate en dos fases | Impacto ATQ−DEF + daño FUE+arma−RES, crítico y roce | F | 1 | [[REQ-004]] |
| Alcances y áreas | Cuerpo a cuerpo, lanza, arco, área de efecto | P (bug lanza) | 1 | [[REQ-005]] |
| Contraataque | Una respuesta, sin cadena, si el arma alcanza | F | 1 | [[REQ-006]] |
| Ataques preparados | Hacha y cañón: golpe diferido que puede anularse | P (cañón roto) | 1 | [[REQ-007]] |
| Apoyos posicionales | Auras +2 ATQ/DEF/FUE a casillas adyacentes | P (activos rotos) | 1 | [[REQ-008]] |
| Estados alterados | Parálisis (MOV −3), veneno (10 % VIT/10 UT) | P | 1 | [[REQ-009]] |
| Hechizos | Curación, proyectil mágico, fallo, PM | R | 1 (Should) | [[REQ-010]] |
| Fin de partida | Aniquilación; condiciones extensibles | P | 1 | [[REQ-011]] |
| «¡A por ellos!» | Carga con tirada decreciente (regla central, [[DEC-012]]) | P | 1 | [[REQ-012]] |
| Aleatoriedad reproducible | Semilla, tiradas registradas | N | 1 | [[REQ-013]] |
| Progresión por rango | 6 rangos, reparto ponderado por clase | F | 1 | [[REQ-014]] |

## 2. Contenido y creación de unidades

| Feature | Capacidad | Original | Nueva | REQ |
|---|---|:-:|:-:|---|
| Catálogo de contenido | Unidades, armas, hechizos, apoyos, estados, alcances, terrenos en datos validados | P (.properties + clases Java) | 1 | [[REQ-020]] |
| Clases de unidad abiertas | Crear arquetipos de progresión sin código | N (enum cerrado) | 1 | [[REQ-021]] |
| **Editor de unidades** | Crear/editar/duplicar unidades, armas y apoyos con previsualización; publicación en catálogo compartido ([[DEC-016]]) | N | **1** | [[REQ-022]] |
| Validación en servidor | Esquema, referencias, límites de balance | N | 1 | [[REQ-023]] |
| Coste en puntos | Base × rango; mínimo point-buy para unidades de jugador | P | 1 | [[REQ-024]] |
| Contenido original | 8 unidades, 8 armas, 2 hechizos, 3 apoyos, 2 estados migrados | F/P | 1 | [[REQ-025]] |
| Enciclopedia | Fichas automáticas + textos originales | P | 2 | [[REQ-026]] |

## 3. Multijugador

| Feature | Capacidad | Original | Nueva | REQ |
|---|---|:-:|:-:|---|
| **Servidor autoritativo** | Valida todo; clientes envían intenciones | N (P2P sobre Google Talk) | **1** | [[REQ-030]] |
| Lobby y salas | Salas públicas/privadas, código de invitación, presencia | P (roster de Gmail) | 1 | [[REQ-031]] |
| Preparación de partida | Máquina de estados con cancelación y timeout | P | 1 | [[REQ-032]] |
| Ejército con presupuesto | 100 puntos, reglas de composición, validación en servidor | P (solo UI) | 1 | [[REQ-033]] |
| Despliegue | Manual por zonas o automático | P | 1 | [[REQ-034]] |
| Protocolo seguro | WebSocket + esquema versionado | R (XStream, RCE) | 1 | [[REQ-035]] |
| Reconexión | Ventana de reconexión, instantánea + eventos | N | 1 | [[REQ-036]] |
| Chat | Lobby y partida | P (solo 1:1 fuera de partida) | 1 | [[REQ-037]] |
| Cuentas | OAuth Google y Discord ([[DEC-017]]) | R (Gmail) | 1 | [[REQ-038]] |
| Registro y repetición | Registro de eventos de partida, repetición determinista | N | 1 | [[REQ-039]] |

## 4. Un jugador, mapas e interfaz

| Feature | Capacidad | Original | Nueva | REQ |
|---|---|:-:|:-:|---|
| Partida contra IA | Mismo servidor, IA como cliente | F (ruta propia) | 1 | [[REQ-040]] |
| IA heurística | Atacar al más débil, acercarse al más cercano | F | 1 | [[REQ-041]] |
| Misiones | Escenarios con mapa, ejércitos, victoria, textos | P (3 placeholders) | 2 | [[REQ-042]] |
| Terreno en datos | Coste, transitable, etiquetas (sin línea de visión, [[DEC-014]]) | P | 1 | [[REQ-050]] |
| Mapas Tiled | Multicapa, no cuadrados, zonas de despliegue | P (.properties 10×10) | 1 | [[REQ-051]] |
| Generador procedural | MapTools + BFS + semilla | P (solo el generador simple en uso, sin garantías de jugabilidad) | 2 | [[REQ-052]] |
| Tablero con resaltados | Alcanzables, alcance de arma, aura | F | 1 | [[REQ-060]] |
| Pila de activación visible | 5 próximos sucesos con hover | F | 1 | [[REQ-061]] |
| Barra de coste en UT | Gastado, previsto, máximo | F | 1 | [[REQ-062]] |
| Ficha de unidad | Atributos efectivos, estados, acciones | F | 1 | [[REQ-063]] |
| Registro de combate | Log no bloqueante | P (diálogo modal) | 1 | [[REQ-064]] |
| Arte pixel art con IA | Tiles, sprites por clase y bando, iconos, biblioteca para el editor | N (sprites ajenos duplicados) | 1 | [[REQ-065]] |

## 5. Plataforma y calidad

| Feature | Capacidad | Original | Nueva | REQ |
|---|---|:-:|:-:|---|
| Web sin instalación | Navegador de escritorio | N (Swing Java 6) | 1 | [[REQ-070]] |
| Seguridad | Validación de entradas, hash de credenciales | R | 1 | [[REQ-071]] |
| Tests con evidencias | Unitarios, determinismo, protocolo, E2E con capturas | N | 1 | [[REQ-072]] |
| Build reproducible y CI | Un comando, dependencias fijadas | R | 1 | [[REQ-073]] |
| Despliegue | Docker Compose | N | 1 | [[REQ-074]] |
| Motor 3D, web de foros, sprites originales | — | R | — | [[DEC-011]] (nunca 3D: [[DEC-020]]; el arte se rehace: [[DEC-019]]) |
| Vista isométrica 2D | Proyección isométrica del tablero sobre la rejilla lógica | N | 2 | [[DEC-020]] |

## 6. Resumen

- 48 requisitos: 45 en la iteración 1 (38 Must, 7 Should) y 3 en la iteración 2 (Could).
- Del original funcionaban sobre todo las reglas centrales y la UI de partida en un jugador; el multijugador, los hechizos, la validación y la creación de contenido estaban rotos o no existían.
