---
id: GLOSARIO
type: glosario
title: Glosario de PerfectDay
status: vigente
tags: [glosario, dominio]
relations:
  related: [OKF-INDEX]
---

# Glosario de PerfectDay

Término canónico único por concepto. Entre paréntesis, el identificador del código Java original (2015) cuando ayuda a localizarlo. Fuente: análisis de la iteración 1 ([[ANA-000]]).

## Dominio de juego

### Unidad
- **Definición:** pieza que controla un jugador en el campo de batalla, con atributos, armas, apoyo y, opcionalmente, hechizos (`Mini`).
- **Sinónimos detectados:** mini, minis, miniatura, unidades (en la petición de Miki: "crear unidades nuevas").
- **No confundir con:** clase de unidad (la plantilla de progresión), unidad de tiempo (UT).

### Clase de unidad
- **Definición:** arquetipo que fija cómo se reparten los puntos de atributo al subir de rango (pesos por atributo). En el original era un enum cerrado de 6 valores (`MiniType`: SOLDIER, LANCER, ARCHER, GOLIATH, MAGICAN, ASSASAIN); en la nueva versión se define en datos ([[DEC-005]]).
- **Sinónimos detectados:** tipo de mini, MiniType.
- **No confundir con:** unidad (instancia concreta), rango.

### Rango
- **Definición:** nivel de veteranía de una unidad; determina los puntos de atributo extra y el multiplicador de coste (`MiniLevel`: SIMPLE_SOLDIER 1.0, SARGENT 1.2, CENTURION 1.6, CAPTAIN 1.8, HERO 2.0, LEGENDARY_HERO 2.5).
- **Sinónimos detectados:** nivel, MiniLevel.
- **No confundir con:** clase de unidad.

### Atributos
- **Definición:** estadísticas de una unidad: ATQ (ataque/precisión), DEF (defensa), FUE (fuerza), RES (resistencia), VIT (vitalidad = vida máxima), INI (iniciativa), AM (afinidad mágica; da los PM = AM×100), MOV (movimiento).
- **Sinónimos detectados:** stats, atak/atack, defense, strength, resistance, vitality, iniciative, magicAfinity, moviment/skill ("Destreza").
- **No confundir con:** daño acumulado (que se compara con VIT).

### Ejército
- **Definición:** conjunto de unidades que un jugador lleva a una partida, comprado con un presupuesto de puntos.
- **Sinónimos detectados:** banda, band, army, bando.
- **No confundir con:** jugador (quien controla el ejército).

### Coste en puntos
- **Definición:** precio de una unidad al componer un ejército = coste base de la unidad × multiplicador del rango.
- **Sinónimos detectados:** cost, points.
- **No confundir con:** coste en UT (tiempo de una acción), PM.

### Presupuesto de ejército
- **Definición:** máximo de puntos para componer un ejército (100 por defecto en el original; 40 en las misiones).
- **Sinónimos detectados:** puntos máximos, points (quest).

### Arma
- **Definición:** acción de ataque físico de una unidad: fuerza, alcance, área, funciones de impacto y daño, preparación y estado que inflige (`CombatActionMini`).
- **Sinónimos detectados:** weapon, ataque primario/secundario (cuando se refieren a la ranura).
- **No confundir con:** hechizo.

### Hechizo
- **Definición:** acción mágica con coste en PM, probabilidad de fallo, efecto, efecto de fallo, alcance, área y estado (`Spell`). En el original no llegaba a resolverse en ejecución.
- **Sinónimos detectados:** conjuro, spell.

### PM
- **Definición:** puntos de magia = AM × 100; se gastan al lanzar hechizos (en el original nunca se descontaban).
- **Sinónimos detectados:** pointMagic.

### Alcance
- **Definición:** patrón de casillas que una acción o un apoyo alcanza desde una casilla origen (`CombatKeep`: close_combat, spear, bow).
- **Sinónimos detectados:** combatkeep, keep, rango de ataque, zona de influencia (para apoyos).
- **No confundir con:** área de efecto.

### Área de efecto
- **Definición:** casillas afectadas alrededor del objetivo de una acción multiobjetivo (`affected_area`).
- **Sinónimos detectados:** effectArea, affected_area.

### Función de impacto
- **Definición:** calcula el multiplicador de calidad del ataque a partir de ATQ−DEF y una tirada (`HitFunction`).
- **Sinónimos detectados:** hit function.

### Función de daño
- **Definición:** calcula el daño a partir de FUE + fuerza del arma − RES, el multiplicador de impacto y la tirada de crítico/roce (`DamageFunction`).
- **Sinónimos detectados:** damage function.

### Crítico
- **Definición:** resultado de tirada de daño ≥ 0.9 que multiplica el daño (×2, o ×4 en la función `high`).
- **Sinónimos detectados:** critic.
- **No confundir con:** roce.

### Roce
- **Definición:** resultado de tirada de daño ≤ 0.1 que reduce el daño (×0.5, o ×0.1 en `high`).
- **Sinónimos detectados:** golpe leve, weigh atack.

### Contraataque
- **Definición:** respuesta automática del defensor con su arma de contraataque si el atacante está a su alcance; nunca encadena otro contraataque.
- **Sinónimos detectados:** conter_atack, ConterAtack.

### Ataque preparado
- **Definición:** ataque de un arma con preparación que se resuelve más tarde en la línea de tiempo; se anula si atacante o defensor mueren o el defensor sale del alcance (`OffensiveAction`).
- **Sinónimos detectados:** need_preparation, OffensiveAction.

### Apoyo
- **Definición:** aura posicional que una unidad proyecta sobre su zona de influencia; da bonificaciones (ATQ, DEF, FUE...) en combate a su bando (`Support`). El ofensivo se aplica a los aliados que atacan desde su zona; el defensivo, a los que son atacados en ella; nunca a quien lo lleva. En la interfaz se explica siempre con qué da, a quién y cuándo; una unidad cubierta ahora por un apoyo aliado lleva la insignia de apoyo en el tablero y «Con apoyo» en su panel, y en cada golpe las que apoyan laten con un halo y una línea hasta la apoyada ([[DEC-084]]).
- **Sinónimos detectados:** support, aura.

### Estado alterado
- **Definición:** efecto temporal sobre una unidad: pasivo (modifica un atributo durante X UT, p. ej. parálisis) o periódico (efecto cada N UT, p. ej. veneno) (`State`, `PasiveState`, `ActiveState`).
- **Sinónimos detectados:** estado, state, paralized, poisoned.

### «¡A por ellos!»
- **Definición:** carga: tirada para obtener movimiento extra con probabilidad decreciente; si falla penaliza en UT y termina la activación. Cada intento gasta una tirada aunque falle (regla intencionada, no un fallo); el botón lo explica al jugador. Parcialmente implementada en el original.
- **Sinónimos detectados:** APorEllos, GoForAll, carga.

### Unidad de tiempo (UT)
- **Definición:** medida del tiempo de juego. Cada acción cuesta UT (mover 10, combatir 12, esperar 5, conjurar 8) y la siguiente activación de la unidad se programa en tiempo actual + coste.
- **Sinónimos detectados:** UnitTime, LongUnitTime.
- **No confundir con:** turno (no hay rondas).

### Iniciativa
- **Definición:** atributo que reduce el coste en UT de las acciones: `coste = trunc(base/2 + max(0, base/2 − (INI<2 ? 0 : floor(INI))))`.
- **Sinónimos detectados:** INI, iniciative.

### Pila de activación
- **Definición:** cola ordenada por UT de los sucesos futuros; determina quién actúa y cuándo (`ActivationStack`).
- **Sinónimos detectados:** activation stack, cola de turnos, línea de tiempo (en el núcleo de reglas).
- **No confundir con:** línea de tiempo de combate (el componente de la interfaz que la dibuja, [[DEC-077]]).

### Suceso
- **Definición:** entrada de la pila de activación: activación de unidad, ataque preparado, tick o fin de estado, hechizo pendiente (`Accident`).
- **Sinónimos detectados:** accident, accidente.

### Activación
- **Definición:** turno de una unidad: momento en que la pila le da el control y puede mover y actuar (`Activation`).
- **Sinónimos detectados:** turno (de una unidad).

### Campo de batalla
- **Definición:** rejilla de casillas con terreno sobre la que se juega (`BattelField`).
- **Sinónimos detectados:** tablero, mapa, battlefield.

### Casilla
- **Definición:** celda del campo de batalla con un terreno y, como mucho, una unidad (`Field`).
- **Sinónimos detectados:** field, celda.

### Terreno
- **Definición:** tipo de casilla con propiedades de juego (coste de paso, bloqueo, línea de visión...). En el original: GRASS 1, TREE 1, ROCK 3 (`TypeField`). En PerfectDay el terreno solo cambia el movimiento: no tapa ni protege (DEC-014). Se explica en el bocadillo de la casilla y en la leyenda del tablero ([[DEC-129]]).
- **Sinónimos detectados:** TypeField, Terrain.

### Zona de despliegue
- **Definición:** casillas donde cada jugador coloca su ejército al empezar.
- **Sinónimos detectados:** deployment zone.

### Condición de victoria
- **Definición:** regla que decide el final de la partida. El original solo tenía aniquilación (`SEARCH_AND_DESTROY`).
- **Sinónimos detectados:** Mission, misión (en el sentido de código).
- **No confundir con:** misión (escenario).

### Misión
- **Definición:** escenario predefinido de un jugador: mapa, ejércitos, condición de victoria, presupuesto y textos (`Quest`).
- **Sinónimos detectados:** quest, escenario.
- **No confundir con:** condición de victoria.

### Enciclopedia
- **Definición:** ayuda contextual del juego con fichas de unidades, acciones y ambientación (`PerfectDayHelp`, `helper.db`).
- **Sinónimos detectados:** ayuda, helper.

### Escaramuza
- **Definición:** partida rápida fuera de misión, con ejércitos creados por los jugadores y un mapa elegido o generado (`playSimpleSoloGame` en el original, sin uso). Desde el 2026-12-03 es también la entrada «ESCARAMUZA» del menú resumido de la pantalla de título (aprobado por Miki), que agrupa práctica contra la IA, hot-seat y puzles tácticos.
- **Sinónimos detectados:** partida rápida.
- **No confundir con:** misión ni La Senda.

### Pantalla de título
- **Definición:** primera pantalla del juego (componente `Portada`), con logotipo, escena y menú. Miki pidió el 2026-12-03 que pareciera la de un videojuego y no una web; su menú pasa a seis entradas: Continuar, Nueva senda, Reto diario, Escaramuza, En línea y Opciones. El 2026-12-08 eligió el diseño «mesa de guerra — más oscuro» (DEC-094): fondo `escena-titulo-mesa`, logotipo vivo sobre el estandarte y menú de placas a la izquierda; Escaramuza y Opciones abren submenús.
- **Sinónimos detectados:** pantalla inicial (Miki), portada.
- **No confundir con:** escena de portada (el fondo `escena-portada`, un asset).

### Mockup
- **Definición:** imagen de una pantalla completa tal como se vería en el juego, para elegir una dirección antes de implementarla. Los de la pantalla de título se generan con el mismo proceso que los assets (tipo `mockup` del inventario: descripción puntuada, generación con ChatGPT, validación y revisión de Miki).
- **Sinónimos detectados:** maqueta.
- **No confundir con:** asset (pieza que se usa tal cual en el juego).

### Línea de visión
- **Definición:** regla que impide atacar a través de casillas que bloquean la visión. Desactivada en el original (`isBlock()` siempre falso) y también en la nueva versión ([[DEC-014]]).
- **Sinónimos detectados:** LdV, line of sight.

### Reloj de partida
- **Definición:** UT del suceso que se está procesando (`actualTime`); avanza al sacar sucesos de la pila de activación.
- **Sinónimos detectados:** tiempo actual, actualTime.
- **No confundir con:** tiempo de activación.

### Tiempo de activación
- **Definición:** UT acumuladas por la unidad durante su activación en curso (`turnTime`); al cerrarla se programa su siguiente activación en reloj de partida + tiempo de activación.
- **Sinónimos detectados:** turnTime, tiempo de turno, fin de turno (cierre de la activación).

### Generador procedural
- **Definición:** algoritmo que crea campos de batalla a partir de una semilla. En el original había 4 (SimpleMapGenerator en uso para multijugador, SectorMapGenerator, MapTools, cargador Mappy); la nueva versión parte de MapTools ([[REQ-052]]).
- **Sinónimos detectados:** generador de mapas.

### Mapa Tiled
- **Definición:** fichero JSON del editor Tiled con capas de terreno, objetos y zonas de despliegue; formato de campo de batalla de la nueva versión ([[DEC-010]]).
- **Sinónimos detectados:** TMX, mapa multicapa, Mappy (formato equivalente del original).

### Asesino
- **Definición:** unidad del catálogo (`unit.assassin`) de la clase asesino (`class.assassin`): rápida (sube INI y ATQ), de cuchillos, nocturna en La Senda. Los arquetipos de rival hostigador y acechador de La Senda usan su clase.
- **Sinónimos detectados:** assassin, ASSASAIN (original), «asesiones» (errata de Miki, 2026-11-21).
- **No confundir con:** clase de unidad (el asesino es una de ellas).

### Clase sanador
- **Definición:** clase de unidad nueva creada al migrar el contenido para el druida y el curandero, que en el original subían de rango como soldado o mago ([[DEC-018]]).
- **Sinónimos detectados:** healer.

### PV
- **Definición:** puntos de vida: VIT y daño expresados como enteros en escala ×100 (VIT 2 = 200 PV). La interfaz siempre muestra enteros (121, nunca 1,21) ([[DEC-018]]).
- **Sinónimos detectados:** vida, escala ×100.
- **No confundir con:** PM.

## Arquitectura de la nueva versión

### Núcleo de reglas
- **Definición:** paquete puro y determinista que implementa las reglas (sin red ni UI), compartido por servidor y cliente ([[DEC-009]]).
- **Sinónimos detectados:** rules-core, motor de reglas, lógica.

### Servidor autoritativo
- **Definición:** proceso que custodia el estado real de la partida, valida las intenciones y tira los dados ([[DEC-003]]).
- **Sinónimos detectados:** servidor de juego.
- **No confundir con:** rol host/"servidor" del original (el cliente que lanzaba el reto; el otro era el invitado o "cliente").

### Intención
- **Definición:** mensaje del cliente que pide una acción (mover, atacar, esperar...); el servidor la valida y la acepta o rechaza.
- **Sinónimos detectados:** intent, comando del jugador.

### Evento de dominio
- **Definición:** hecho ya decidido por el servidor (UnidadMovida, AtaqueResuelto, UnidadMuerta...) que se aplica al estado y se guarda en el registro de eventos.
- **Sinónimos detectados:** evento RESPONSE (original), domain event.

### Registro de eventos de partida
- **Definición:** secuencia ordenada de eventos de dominio de una partida; permite repetición, auditoría y reconexión.
- **Sinónimos detectados:** event log, replay log.

### Sala
- **Definición:** instancia de partida en el servidor a la que se unen jugadores (Colyseus Room).
- **Sinónimos detectados:** room, partida (en el contexto de red).

### Lobby
- **Definición:** espacio previo a la partida para ver salas, invitar, chatear y crear partidas.
- **Sinónimos detectados:** WarRoom (original), sala de espera, roster (lista de contactos que hacía de lobby en el original).

### Preparación de partida
- **Definición:** fases desde la invitación hasta el inicio (aceptar, crear ejércitos, mapa, despliegue, listos), como máquina de estados en el servidor (`GameBuilder` en el original).
- **Sinónimos detectados:** GameBuilder, autómata de preparación.

### Catálogo de contenido
- **Definición:** conjunto versionado de definiciones de datos (clases de unidad, unidades, armas, hechizos, estados, apoyos, alcances, terrenos, misiones) validado por esquema.
- **Sinónimos detectados:** catálogo, base de datos de minis, MinisDatabase.

### Esquema de contenido
- **Definición:** contrato formal (Zod/JSON Schema) que valida cada definición del catálogo y sus referencias cruzadas.
- **Sinónimos detectados:** schema.

### Primitiva parametrizable
- **Definición:** comportamiento genérico del núcleo de reglas configurado por datos (forma de alcance, fórmula de daño con coeficientes, efecto periódico...), que sustituye a las clases Java por tipo.
- **Sinónimos detectados:** efecto parametrizable.

### Catálogo compartido
- **Definición:** parte del catálogo de contenido con las unidades publicadas por los jugadores; cualquier jugador puede usarlas; cada una tiene autor y versiones inmutables ([[DEC-016]]).
- **Sinónimos detectados:** unidades compartidas, catálogo de jugadores.
- **No confundir con:** catálogo base (contenido original migrado).

### Proveedor OAuth
- **Definición:** servicio externo de identidad con el que el jugador inicia sesión (Google, Discord); en test se usa un proveedor falso ([[DEC-017]]).
- **Sinónimos detectados:** login social, OAuth.

### Biblioteca de arte
- **Definición:** conjunto versionado de tiles, sprites e iconos pixel art del juego, con manifiesto (id, ruta, uso); el editor de unidades elige sprite e icono de ella ([[DEC-019]], [[REQ-065]]).
- **Sinónimos detectados:** assets, manifiesto de arte.

### Hoja de estilo
- **Definición:** especificación visual del pixel art (paleta, tamaño de tile, perspectiva, contorno) que Miki aprueba antes de producir arte en serie.
- **Sinónimos detectados:** guía de estilo, art bible.

### Editor de unidades
- **Definición:** herramienta del juego para crear y editar unidades (y sus armas, apoyos y hechizos) sobre el esquema de contenido, con validación en servidor. En el cliente son las pantallas Mis unidades, Editar unidad, armas/hechizos/apoyo nuevos con rejilla 9×9 y calculadora de daño, y ficha; el formulario se genera desde el esquema Zod del paquete de unidad ([[DEC-040]]).
- **Sinónimos detectados:** editor.
- **No confundir con:** creador de unidades (el rol del jugador que lo usa).

### IA
- **Definición:** jugador automático que se conecta al servidor como un cliente más y envía intenciones (`Brain` en el original: Game/Motion/Action brain).
- **Sinónimos detectados:** cerebro, brain, bot.

### Proyección de estado
- **Definición:** copia del estado de la partida que el servidor sincroniza a los clientes (Colyseus Schema) para pintar; no es la fuente de verdad ni sirve como historial ([[DEC-009]]).
- **Sinónimos detectados:** estado sincronizado, Schema.
- **No confundir con:** registro de eventos de partida.

### Point-buy
- **Definición:** fórmula de datos que deriva el coste mínimo en puntos de una unidad a partir de sus atributos, acciones y apoyo; impide declarar unidades baratas y poderosas ([[REQ-024]]).
- **Sinónimos detectados:** coste derivado, coste mínimo.
- **No confundir con:** coste en puntos (el precio final = coste base × multiplicador de rango).

### Ficha de unidad
- **Definición:** panel de la interfaz con atributos efectivos y base, daño/VIT, PM, estados, acciones y apoyo de una unidad ([[REQ-063]]). Desde La Senda v2 es un popup único para unidades propias y rivales, dentro y fuera del combate, en todos los modos; el editor de unidades conserva su ficha incrustada ([[DEC-078]]).
- **Sinónimos detectados:** JMiniInfo, info de mini.

### Barra de coste en UT
- **Definición:** indicador del tiempo de activación gastado, el coste previsto de la acción seleccionada y el máximo de referencia ([[REQ-062]]).
- **Sinónimos detectados:** barra de tiempo, DummyGraphicsUnitTimeComponent.

### Registro de combate
- **Definición:** lista desplazable de resultados de combate (tiradas, impacto, daño, crítico/roce, contraataque) que no bloquea la partida ([[REQ-064]]). Desde [[DEC-084]] va bajo el tablero, a todo el ancho, con icono por categoría, nombres en el color de su bando y PV en negrita.
- **Sinónimos detectados:** log de combate, Log (Miki), informe de combate, Journalist/CombatInformationDialog (original, modal).
- **No confundir con:** registro de eventos de partida.

### Cola de animaciones
- **Definición:** cola de la vista que reproduce eventos de dominio como animaciones en modo bloqueante o concurrente por actor; idea conservada del motor 3D original (`AnimationStack`).
- **Sinónimos detectados:** AnimationStack.

### Auto-tiling
- **Definición:** selección automática de la variante de tile según los vecinos para dibujar transiciones de terreno (por cuadrantes en el original, `TerrainTextureHelper`).
- **Sinónimos detectados:** autotile, terrain sets.

## Gestión del proyecto

### Iteración
- **Definición:** ciclo de trabajo con alcance cerrado. Iteración 0 = análisis y plan (2026-11-07); iteración 1 = MVP de desarrollo ([[DEC-012]]); iteración 2 = siguiente.
- **Sinónimos detectados:** primera iteración (Miki la usa para el primer ciclo de desarrollo, que aquí es la iteración 1).

### MVP
- **Definición:** alcance de la iteración 1 de desarrollo: multijugador 1v1 online, creación de unidades y partida contra IA ([[DEC-012]]).
- **Sinónimos detectados:** producto mínimo viable.

### Vertical slice
- **Definición:** primer corte jugable de punta a punta (dos navegadores, servidor autoritativo, 2 unidades fijas por bando, reconexión y repetición) que valida la arquitectura antes de ampliar (hito H2 de [[ESP-003]]).
- **Sinónimos detectados:** corte vertical.

### Spike
- **Definición:** prueba técnica corta y acotada en el tiempo para decidir entre alternativas (p. ej. Colyseus frente a Nakama, tarea T2.0).
- **Sinónimos detectados:** prueba de concepto.

### Hito
- **Definición:** punto de control con criterio de "hecho" probado y con evidencias (H1-H5 de [[ESP-003]]).
- **Sinónimos detectados:** milestone.

## Documentación

### OKF
- **Definición:** base de conocimiento del proyecto en Markdown + frontmatter YAML con relaciones tipadas; un concepto por fichero; entrada en `okf/INDEX.md`.
- **Sinónimos detectados:** Open Knowledge Format, base de conocimiento.

### Registro de acciones
- **Definición:** bitácora en el OKF de las acciones que se hacen sobre el proyecto (iteraciones, hitos, cambios de rumbo), con enlace a decisiones.
- **Sinónimos detectados:** futuras acciones, bitácora.

### Vista cenital
- **Definición:** presentación del tablero en 2D vista desde arriba sobre la rejilla ortogonal, con sprites sencillos; es la vista del MVP ([[DEC-020]]).
- **Sinónimos detectados:** 2D, vista ortogonal, top-down.
- **No confundir con:** vista isométrica; rejilla lógica.

### Vista isométrica
- **Definición:** proyección 2D isométrica del mismo tablero, objetivo final de presentación posterior al MVP; solo cambia el render del cliente, no reglas, protocolo ni mapas ([[DEC-020]]).
- **Sinónimos detectados:** 2D isométrico.
- **No confundir con:** 3D (descartado en cualquier caso).

### Rejilla lógica
- **Definición:** rejilla ortogonal de casillas con coordenadas x a la derecha e y hacia abajo sobre la que trabajan reglas, protocolo y mapas, independiente de la vista ([[DEC-010]], [[DEC-020]]).
- **Sinónimos detectados:** tablero lógico, coordenadas de casilla.

### Historia de usuario (HU)
- **Definición:** caso de uso del juego contado desde un actor (plantilla HU: actor, acción, beneficio, escenario, happy path, errores, criterios y dependencias Mandatory/Weak), trazado a requisitos y asignado a un hito; vive en `okf/hu/` y lo genera `tools/gen_hu.py`.
- **Sinónimos detectados:** HU, caso de uso, user story.
- **No confundir con:** requisito (qué debe cumplir el sistema), caso de test (cómo se verifica).

### Épica
- **Definición:** agrupación de historias de usuario por área funcional (reglas, contenido, mapas, multijugador, un jugador e IA, interfaz, plataforma); coincide con las áreas de los requisitos.
- **Sinónimos detectados:** área, grupo de HU.
- **No confundir con:** hito (agrupación temporal por entregable).

### Caso de test (TC)
- **Definición:** definición verificable de una prueba (`tests/cases/TC-NNN-<slug>.md`, type: test) con camino, nivel, datos, pasos y resultado esperado; TC-001..099 validan el OKF y TC-100..299 verifican las HU (pendientes de implementación hasta su fase).
- **Sinónimos detectados:** TC, caso de prueba, test.
- **No confundir con:** data set (los datos que usa) y evidencia (el resultado de ejecutarlo).

### Camino feliz y camino de error
- **Definición:** clasificación de un caso de test: el camino feliz verifica el flujo cuando todo va bien (tag `happy-path`); el camino de error, el comportamiento ante fallos o entradas inválidas (tag `error-path`). Cada HU tiene al menos uno de cada.
- **Sinónimos detectados:** happy path, caminos alternativos, error path.

### Nivel de test
- **Definición:** alcance técnico de un caso de test: unitario (Vitest sobre un paquete, sin red ni UI), integración (servidor real en memoria con cliente falso de protocolo) o E2E (Playwright con dos navegadores y proveedor OAuth falso).
- **Sinónimos detectados:** tipo de test.

### Data set
- **Definición:** conjunto de datos de prueba de un caso de test, en `tests/data/DS-NNN-<slug>/` con su descriptor `DS-NNN-<slug>.md` (type: dataset); los TC de las HU describen sus datos dentro del propio caso salvo que sean reutilizables.
- **Sinónimos detectados:** DS, datos de prueba, dataset.

### Evidencia
- **Definición:** resultado guardado de ejecutar un caso de test (capturas sobre todo, logs, JSON) en `tests/evidence/<AAAA-MM-DD>/<TC>/`, fuera de git; un caso sin evidencia no cuenta como probado.
- **Sinónimos detectados:** evidencias de pruebas, capturas.

### Jugador
- **Definición:** persona identificada con un proveedor OAuth que juega partidas online o contra la IA; actor principal de las historias de usuario.
- **Sinónimos detectados:** usuario.
- **No confundir con:** creador de unidades (el mismo jugador cuando usa el editor de unidades), IA.

### Creador de unidades
- **Definición:** rol del jugador cuando crea, edita y publica unidades en el editor de unidades y el catálogo compartido ([[DEC-016]]).
- **Sinónimos detectados:** autor de unidades.
- **No confundir con:** desarrollador (que define el catálogo base en datos).

### Desarrollador
- **Definición:** quien construye y mantiene el juego (Miki o un agente): define el catálogo base, ejecuta migraciones, simulaciones, tests y despliegues; actor de las HU de plataforma.
- **Sinónimos detectados:** mantenedor, agente de desarrollo.

### Monorepo
- **Definición:** repositorio de código único de PerfectDay con varias aplicaciones (`apps/`) y paquetes compartidos (`packages/`) gestionados con pnpm workspaces ([[DEC-002]], [[DEC-022]]).
- **Sinónimos detectados:** workspace.

### Integración continua
- **Definición:** ejecución automática de formato, lint, tipos, tests y build en GitHub Actions al cambiar PerfectDay/ ([[DEC-022]]).
- **Sinónimos detectados:** CI.

### No ejecutado
- **Definición:** resultado de un caso de test que no se pudo lanzar por falta de entorno (p. ej. Docker parado); no cuenta como PASS ni como FAIL ([[DEC-023]]).
- **No confundir con:** pendiente de implementación (caso definido sin código todavía).

### Catálogo de autoría
- **Definición:** forma escrita del catálogo de contenido (`packages/content/data/catalog.json`): colecciones indexadas por id, referencias reutilizables `{ref, override}` a presets y marcas de migración. `loadCatalog` la valida y la convierte en el catálogo resuelto que consume el núcleo de reglas ([[ESP-004]]).
- **Sinónimos detectados:** catalog.json, esquema de autoría.
- **No confundir con:** catálogo resuelto (contrato `types.ts`, sin referencias ni metadatos).

### Preset
- **Definición:** primitiva parametrizable con nombre (`shape.*`, `hit.*`, `damage.*`) declarada en `presets` del catálogo de autoría y reutilizada por referencia con sobrescritura parcial opcional (`{ref: "damage.simple", override: {critMult: 2.5}}`).
- **Sinónimos detectados:** referencia reutilizable, fórmula de referencia.

### Hash del catálogo
- **Definición:** huella `sha256:<hex>` del JSON canónico (claves ordenadas) del catálogo resuelto; la partida la registra para fijar con qué contenido se jugó ([[ESP-004]] §4).
- **Sinónimos detectados:** catalogHash, versión de contenido.

### Informe de migración
- **Definición:** informe de diferencias original → nuevo que genera `migrate-properties` (recuentos, correcciones de [[DEC-007]]/[[DEC-018]], tablas por entidad y valores legacy descartados); se guarda como evidencia en `tests/evidence/<fecha>/`.
- **Sinónimos detectados:** informe de diferencias.

## Núcleo de reglas (F1, carril B)

### Atributos efectivos
- **Definición:** atributos que usa una regla en un momento dado: atributos de la unidad (base + puntos de rango) más los modificadores de sus estados alterados y, en combate, de los apoyos aplicables; se calculan como capas derivadas, con suelo en 0, sin mutar nunca la base ([[DEC-007]]).
- **Sinónimos detectados:** atributos modificados, ATQ efectivo.
- **No confundir con:** atributos base.

### Desempate total
- **Definición:** orden estricto de la pila de activación por (UT, prioridad, secuencia de inserción); el fin de un estado alterado tiene prioridad 1 y se procesa tras los ticks del mismo UT ([[DEC-006]]).
- **Sinónimos detectados:** orden (ut, seq), desempate estable.

### Paso de carga
- **Definición:** movimiento gratuito (0 UT) a una casilla ortogonal adyacente libre que concede cada intento con éxito de «¡A por ellos!» dentro de la activación en curso.
- **Sinónimos detectados:** movimiento extra, casillas de «¡A por ellos!».
- **No confundir con:** movimiento normal (coste fijo en UT, una vez por activación).

### Guion de tiradas
- **Definición:** estado del generador con una lista fija de tiradas (`scriptedRng`) para tests golden y herramientas; el servidor usa siempre el generador con semilla ([[DEC-008]]).
- **Sinónimos detectados:** tiradas fijadas, scripted RNG.
- **No confundir con:** semilla de partida.

## Servidor de salas (F2, spike T2.0)

### Resincronización
- **Definición:** petición del cliente con `fromSeq`, el índice del primer evento de dominio que le falta; el servidor responde con la instantánea más reciente (si la hay posterior) y los eventos que faltan, y reenvía lo terminal (fin de partida). Se usa tras cualquier reconexión o al detectar un hueco en los índices ([[ESP-005]]).
- **Sinónimos detectados:** resync, puesta al día, catch-up.
- **No confundir con:** reconexión (restablecer la conexión a la sala; la resincronización viene después).

### Ventana de reconexión
- **Definición:** tiempo durante el que el servidor guarda el asiento de un jugador caído; si vuelve dentro de la ventana recupera su bando, si no se considera abandono (en Colyseus, `allowReconnection(cliente, segundos)`).
- **Sinónimos detectados:** ventana, tiempo de gracia.

### Cliente falso
- **Definición:** cliente Node sin interfaz que se conecta al servidor real, reconstruye el estado solo con eventos de dominio y juega con la IA; se usa en tests de integración, carga y E2E de protocolo ([[ESP-005]]).
- **Sinónimos detectados:** fake client, cliente de prueba, FakePlayer.
- **No confundir con:** IA (el bot del servidor que decide intenciones; el cliente falso la usa, pero es una herramienta de prueba).

### Tasa de tick
- **Definición:** número de veces por segundo que un servidor por ticks (Nakama) procesa los mensajes de una partida; acota la latencia de cada intención a 1/tasa segundos. Colyseus, en cambio, procesa cada mensaje al llegar.
- **Sinónimos detectados:** tickRate, ticks.

## Cliente (F2, T2.3)

### Conexión de partida
- **Definición:** interfaz de transporte del cliente (`GameConnection`): estado actual, suscripción a eventos de dominio, instantáneas y rechazos, y `send(intención)` que devuelve aceptada o rechazada con motivo. La vista solo conoce esta interfaz; la implementación local y la remota (servidor autoritativo, T2.2) son intercambiables.
- **Sinónimos detectados:** GameConnection, transporte, conexión.
- **No confundir con:** sala (la partida en el servidor).

### Conexión local
- **Definición:** implementación de la conexión de partida que ejecuta el núcleo de reglas en el navegador (`LocalConnection`) y hace de servidor: valida el turno, aplica `step()` y hace jugar a la IA en los bandos que no son humanos. Sirve para el modo práctica, el hot-seat y los tests sin servidor.
- **Sinónimos detectados:** LocalConnection, modo local.
- **No confundir con:** servidor autoritativo.

### Modo práctica
- **Definición:** partida local en la que el jugador manda el bando A y la IA el bando B, sobre la conexión local.
- **Sinónimos detectados:** práctica contra la IA.
- **No confundir con:** partida contra la IA en el servidor ([[REQ-040]]), que llegará con la sala.

### Hot-seat
- **Definición:** partida local en la que los dos bandos se juegan desde el mismo navegador, por turnos.
- **Sinónimos detectados:** dos jugadores en un navegador.

### Resaltado
- **Definición:** marca visual sobre casillas del campo de batalla calculada con el núcleo de reglas: alcanzables (mover), objetivos válidos (arma o hechizo) y alcance del arma seleccionada; un clic fuera de lo resaltado no envía intención ([[REQ-060]]).
- **Sinónimos detectados:** casillas iluminadas, highlights.

### Proyección de vista
- **Definición:** módulo del cliente que traduce casillas de la rejilla lógica a coordenadas de pantalla y viceversa (cenital ahora, isométrica después) sin tocar reglas, protocolo ni mapas ([[DEC-020]]).
- **Sinónimos detectados:** projection.
- **No confundir con:** proyección de estado (copia sincronizada del estado de la partida).

### IA juega por mí
- **Definición:** opción del cliente (desarrollo y E2E) que deja a la IA proponer las intenciones del jugador; viajan por la conexión de partida como cualquier otra intención.
- **Sinónimos detectados:** autoplay, jugada de la IA.

## Sala autoritativa (F2, T2.2)

### Evento de sala
- **Definición:** hecho decidido por la sala y no por el núcleo de reglas que se añade al registro de eventos de partida con su índice, como un evento de dominio más; hoy solo `MatchAbandoned` (derrota por abandono). El reductor `applyMatchEvent` de `packages/protocol` lo aplica junto a los eventos de dominio.
- **Sinónimos detectados:** room event.
- **No confundir con:** evento de dominio (lo produce `rules-core`).

### Derrota por abandono
- **Definición:** fin de partida que aplica la sala cuando expira la ventana de reconexión de un jugador o este sale voluntariamente con la partida en juego: gana el rival con motivo `abandono` ([[HU-023]]).
- **Sinónimos detectados:** abandono, PartidaTerminada con motivo abandono.

### Instantánea
- **Definición:** copia del estado de la partida tras N eventos que guarda la sala para que quien vuelve no tenga que reaplicar todo el registro; en la resincronización se envía la más reciente posterior al índice del cliente y después los eventos que faltan. No sustituye al registro.
- **Sinónimos detectados:** snapshot.
- **No confundir con:** instantánea de catálogo (F4).

### Asiento
- **Definición:** puesto de un jugador en la sala (bando A o B) con su nombre, su último `seq` aceptado y su estado de conexión; se conserva durante la ventana de reconexión.
- **Sinónimos detectados:** seat.

### Idempotencia por seq
- **Definición:** una intención con `seq` menor o igual que el último aceptado de su asiento no se reaplica: la sala responde `accepted {duplicate: true, lastSeq}` sin tocar el estado.
- **Sinónimos detectados:** duplicado, mensaje repetido.

### Presencia
- **Definición:** aviso `presence {side, connected, playerName}` que la sala envía al rival cuando un jugador entra, se cae o vuelve ([[HU-023]]: «desconectado» visible para el rival).
- **Sinónimos detectados:** estado de conexión, conectado/desconectado.

### Registro de partida (volcado)
- **Definición:** fichero JSON por partida (`<matchId>.json` en `PD_MATCH_LOG_DIR`) con semilla, versión y hash del catálogo, mapa, ejércitos, intenciones aceptadas, eventos y resultado; es lo que reproduce la repetición (errores `CATALOGO_NO_DISPONIBLE` y `REGISTRO_CORRUPTO`). SQLite lo sustituirá en F3.
- **Sinónimos detectados:** match record, registro en disco.
- **No confundir con:** registro de eventos de partida (solo la secuencia de eventos; forma parte de este volcado).

## Cuentas, lobby y preparación (F3, carril servidor)

### Sesión
- **Definición:** inicio de sesión vigente de un jugador en el servidor ([[REQ-038]]): cookie httpOnly firmada `pd_session` con un identificador opaco cuyo hash se guarda en SQLite junto a su caducidad (7 días por defecto). Se cierra con `POST /auth/logout`.
- **Sinónimos detectados:** cookie de sesión, login.
- **No confundir con:** token de juego (credencial corta para entrar en salas).

### Token de juego
- **Definición:** credencial corta (5 min por defecto) firmada con HMAC que el cliente pide con `GET /me/game-token` y envía en las opciones de entrada a las salas Colyseus (`{token}`); la sala la verifica en `onAuth` y responde `NO_AUTENTICADO` si falta, está manipulada o ha caducado.
- **Sinónimos detectados:** game token, token de sala.
- **No confundir con:** sesión; token de reconexión de Colyseus (vuelve al mismo asiento tras una caída).

### Alias
- **Definición:** nombre visible y único (sin distinguir mayúsculas) que elige el jugador (3-20 caracteres); al crear la cuenta se asigna uno provisional a partir del nombre del proveedor (`aliasChosen: false`) hasta que el jugador lo cambia con `PUT /me/alias`.
- **Sinónimos detectados:** nombre de jugador, playerName (F2).

### Proveedor de identidad falso
- **Definición:** proveedor OAuth de pruebas (`POST /auth/fake/login {name}`) que solo existe con `PD_AUTH_FAKE=1`; el servidor no arranca si se combina con `NODE_ENV=production` ([[DEC-017]]). Se usa en los tests de integración, los E2E y el override de desarrollo de Docker (`compose.dev.yaml`).
- **Sinónimos detectados:** proveedor falso, fake login, proveedor OAuth falso.
- **No confundir con:** proveedor OAuth (Google, Discord).

### Código de sala
- **Definición:** identificador de una sala `match` (= su roomId = `matchId` del sobre) que se comparte para que el rival entre en una sala privada con `joinById(código, {token})`.
- **Sinónimos detectados:** código de invitación, código.

### Sala pública y sala privada
- **Definición:** visibilidad de una sala `match`: la pública aparece en el lobby mientras espera rival (fase LOBBY); la privada no se lista y solo se entra por código. Las partidas contra la IA nunca se listan.
- **Sinónimos detectados:** visibility publica/privada.

### Partida activa
- **Definición:** asiento ocupado en una sala `match` desde que se entra hasta que la preparación se cancela o la partida llega a TERMINADA; un jugador no puede tener dos ([[REQ-031]], error `YA_EN_PARTIDA`).
- **Sinónimos detectados:** estar en partida, inMatch.

### Tiempo límite de fase
- **Definición:** plazo de cada fase de la preparación de partida (`deadline` en el mensaje `prep`, configurable con `PD_PREP_<FASE>_S`). Al vencer: LOBBY, INVITADO, EJERCITOS y DESPLIEGUE cancelan y devuelven a ambos al lobby; MAPA elige el mapa por defecto; LISTOS empieza la partida.
- **Sinónimos detectados:** timeout, plazo.

### Despliegue automático
- **Definición:** colocación determinista que calcula el servidor (y puede previsualizar el cliente con `autoDeploy` de `packages/protocol`): casillas transitables de la zona de despliegue propia más cercanas al frente y al centro.
- **Sinónimos detectados:** autoDeploy.

### Bot de IA
- **Definición:** cliente de sala que vive en el proceso del servidor y ocupa el asiento B en las partidas contra la IA; solo recibe los mensajes que vería un cliente y solo actúa con sobres que pasan la misma validación que los de un humano ([[DEC-003]]).
- **Sinónimos detectados:** bot, jugador IA, AiBot.
- **No confundir con:** IA (el algoritmo de `packages/ai` que el bot usa para decidir).

### Registro de partida en SQLite
- **Definición:** desde F3 el registro de partida (mismo JSON que el volcado de T2.2) se guarda en la tabla `matches` de SQLite junto a las cuentas de cada asiento y el ganador; la repetición lo valida igual antes de reproducirlo.
- **Sinónimos detectados:** registro de partida, matches.
- **No confundir con:** registro de partida (volcado), el fichero JSON por partida de T2.2.

## Cliente (F3, T3.4)

### Conexión de lobby
- **Definición:** interfaz de transporte del cliente para el lobby (`LobbyConnection`): estado del lobby (salas públicas y jugadores conectados), chat del lobby, crear partida y unirse por código. La implementan la conexión Colyseus (sala `lobby`) y el servidor falso.
- **Sinónimos detectados:** LobbyConnection.
- **No confundir con:** lobby (la pantalla y el concepto de juego).

### Conexión de preparación
- **Definición:** interfaz de transporte del cliente para una sala de partida antes y durante el juego (`PrepConnection`): estado de preparación (`PrepState`), chat de partida, rechazos y envío de los mensajes de preparación en sobres con `seq` creciente; al llegar a EN_PARTIDA entrega la conexión de partida sobre la misma sala.
- **Sinónimos detectados:** PrepConnection, conexión de sala.
- **No confundir con:** conexión de partida (solo el juego, F2).

### Servidor falso
- **Definición:** implementación en memoria de la API de cuentas, el lobby y la preparación (`FakeOnline`, `?falso=1`) con un rival simulado y la partida en una conexión local; sirve para desarrollar y probar la interfaz sin servidor. Imita el contrato, no es la autoridad.
- **Sinónimos detectados:** FakeOnline, modo falso, backend falso.
- **No confundir con:** cliente falso (cliente Node contra el servidor real) ni proveedor OAuth falso (identidad de pruebas del servidor real).

### Previsualización de ejército
- **Definición:** cálculo en el cliente del coste en puntos (coste base × multiplicador del rango, redondeado por unidad) y de los errores de composición contra las reglas de la sala; orienta al jugador, pero quien decide es el servidor (`submitArmy`). Provisional en `armyPreview.ts` hasta compartir el módulo con el servidor.
- **Sinónimos detectados:** armyPreview, coste previsto.
- **No confundir con:** validación de ejército en el servidor.

## Creación de unidades (F4)

### Catálogo vigente
- **Definición:** catálogo resuelto que el servidor ofrece en cada momento: catálogo base más la última versión de cada unidad publicada en el catálogo compartido. Se recalcula al publicar, sin reiniciar ([[DEC-036]]).
- **Sinónimos detectados:** catálogo dinámico.
- **No confundir con:** catálogo de autoría (fichero `catalog.json`); instantánea de catálogo.

### Instantánea de catálogo
- **Definición:** copia del catálogo vigente (resuelto + hash) que fija una preparación de partida al empezar; la partida y su repetición usan siempre esa copia aunque después se publiquen versiones nuevas. Se guarda en `catalog_snapshots`.
- **No confundir con:** instantánea (copia del estado de la partida para la resincronización).

### Historial de publicaciones
- **Definición:** lista del lobby con las últimas versiones publicadas de todos los autores: quién publicó qué unidad, cuándo, y qué armas, hechizos y apoyos nuevos traía su paquete de unidad, con una descripción breve de cada cosa ([[DEC-041]]).
- **Sinónimos detectados:** histórico, histórico del lobby.
- **No confundir con:** versiones de una unidad (la lista de versiones de UNA unidad en «Mis unidades»); repetición (de una partida).

### Paquete de unidad
- **Definición:** lo que publica un creador de unidades: la unidad y las armas, apoyos y hechizos nuevos que usa, validados y versionados juntos. Los ids definitivos los asigna el servidor ([[DEC-037]]).
- **Sinónimos detectados:** bundle, UnitBundle.

### Coste mínimo
- **Definición:** coste base más bajo que puede declarar una unidad, calculado por la fórmula point-buy con coeficientes en datos; el servidor rechaza `baseCost` menor ([[DEC-038]]).
- **Sinónimos detectados:** minCost, coste mínimo point-buy.
- **No confundir con:** coste en puntos (coste base × multiplicador del rango).

### Límites de balance
- **Definición:** topes en datos (`rules.balance`) que acota cualquier unidad publicada: máximo por atributo, suma de atributos, fuerza de arma, número de acciones, tamaño de alcance y área, longitud de nombre y descripción.

### Borrador de unidad
- **Definición:** paquete de unidad aún no publicado que edita el editor de unidades; sus armas, hechizos y apoyos nuevos llevan ids locales `draft.<slug>` que el servidor sustituye al publicar.
- **No confundir con:** paquete de unidad publicado (versión inmutable).

### Proveedor de catálogo
- **Definición:** pieza del cliente que da el catálogo actual: el embebido en los modos locales y, en línea, el catálogo vigente de `GET /catalog`, que se vuelve a pedir si la preparación anuncia otro `catalogHash` (instantánea de catálogo).

### Biblioteca de sprites procedural
- **Definición:** sprites e iconos dibujados por código (3 variantes por clase, ids `sprite.<clase>.<n>` e `icon.<clase>.<n>`) que se eligen en el editor de unidades y usa el tablero mientras el pixel art siga aparcado ([[DEC-039]]).
- **Sinónimos detectados:** biblioteca de arte (provisional), sprites procedurales.
- **No confundir con:** biblioteca de arte pixel art de [[DEC-019]] (la sustituirá sin cambiar los ids).

### Rejilla 9×9
- **Definición:** previsualización del editor con la unidad en el centro que muestra el alcance de un arma, hechizo o apoyo y el área sobre el objetivo elegido.

### Calculadora de daño esperado
- **Definición:** herramienta del editor que calcula el daño medio por golpe (y mínimo, máximo, crítico, roce y golpes para derribar) de un arma o hechizo de daño frente a una unidad de referencia, con las fórmulas de rules-core.

### Carril
- **Definición:** línea de trabajo paralela de una fase (p. ej. S servidor, C cliente), ejecutada por un agente en su propio worktree sobre un contrato común y que se integra al cerrar el hito.

### Borrador
- **Definición:** arma, hechizo o apoyo nuevo dentro de un paquete de unidad, con id local `draft.<slug>` y primitivas en línea. Al publicar, el servidor le asigna el id definitivo derivado de su unidad (`weapon.p<autor>_<unidad>_<slug>`) y lo versiona con ella ([[DEC-037]]).
- **Sinónimos detectados:** draft.
- **No confundir con:** borrador local del editor (unidad aún no publicada).

### Clave de autor
- **Definición:** fragmento `p` + 10 hexadecimales del id del jugador que prefija los ids de sus unidades publicadas y de sus borradores (`unit.p<autor>_<slug>`), para que no choquen con el catálogo base ni entre autores ([[DEC-037]]).

### Unidad manipulada
- **Definición:** unidad publicada que, en la instantánea de catálogo, ya no supera la revalidación (límites de balance o coste base inferior al coste mínimo), p. ej. por una edición directa de la base de datos. El servidor rechaza el ejército que la usa con `UNIDAD_MANIPULADA`, al enviarlo y al empezar la partida ([[DEC-036]]).

### Filtro de nombres
- **Definición:** lista de palabras en datos (`packages/content/data/name-filter.json`) con la que se rechazan nombres y descripciones de un paquete de unidad (`TEXTO_NO_PERMITIDO`); compara el texto normalizado (minúsculas, sin tildes, cifras como letras) ([[DEC-037]]).

### Duelo asimétrico
- **Definición:** enfrentamiento IA contra IA de dos ejércitos distintos con varias semillas, jugando cada semilla en los dos bandos, que devuelve tasas de victoria agregadas (`duel()` de `packages/ai`). Se usa para calibrar el point-buy ([[DEC-038]]).
- **No confundir con:** simulación en espejo (`simulate` con `mirrorArmies`).

## Ola 1 del roadmap (rama experimental, ESP-007)

### Ola
- **Definición:** cada una de las cinco etapas del roadmap de evolución ([[ESP-007]]); la Ola 1 («Que se note») es la implementada en la rama `perfectday/fable-creatividad`.
- **Sinónimos detectados:** iteración del roadmap.
- **No confundir con:** fase (F0..F4 del plan de trabajo, [[ESP-003]]).

### Zona de peligro
- **Definición:** casillas que las unidades enemigas pueden atacar con armas o hechizos de daño; distingue «alcance ahora» (desde su posición actual) y «alcance tras mover» ([[DEC-042]]). Desde [[DEC-100]] se activa con el botón «Peligro (P)» de la pantalla de combate y, al señalar una casilla, dice quién amenaza, cuándo actúa y cuánto daño hace.
- **Sinónimos detectados:** mapa de amenaza, rango enemigo.

### Respuesta al golpe
- **Definición:** número flotante, destello y sacudida que muestra el tablero por un evento de daño, fallo o curación ([[DEC-042]]).
- **Sinónimos detectados:** número de daño flotante, golpes que se sienten.

### Sonido procedural
- **Definición:** efecto de sonido sintetizado por código con WebAudio, sin ficheros de audio, a partir de una receta de sonido en datos (lista de voces: oscilador o ruido con envolvente) ([[DEC-042]]).
- **Sinónimos detectados:** receta de sonido, sonido por código.

### Reto diario
- **Definición:** partida local contra la IA cuyo mapa, ejércitos y rival del día salen de la fecha UTC; es igual para todos ese día. Tiene número de reto (días desde el 2026-11-18), puntuación, mejor marca del día y racha ([[DEC-043]]).
- **Sinónimos detectados:** reto del día, desafío diario.
- **No confundir con:** práctica (semilla libre, sin marca ni racha).

### Racha
- **Definición:** días consecutivos con el reto diario ganado ([[DEC-043]]).
- **Sinónimos detectados:** racha de victorias.

### Informe de batalla
- **Definición:** tabla de fin de partida con daño infligido y recibido, bajas, curación y fallos por unidad, calculada del registro de eventos; destaca la unidad más valiosa (MVP) de cada bando ([[DEC-044]]).
- **Sinónimos detectados:** resumen de batalla, estadísticas de partida, MVP.
- **No confundir con:** registro de combate (la lista de texto durante la partida).

### Perfil de IA
- **Definición:** rival con nombre definido como combinación de evaluadores de la IA heurística; el reto diario asigna uno como «rival del día» ([[DEC-045]]).
- **Sinónimos detectados:** personalidad, rival con personalidad, rival del día.

### Clasificación
- **Definición:** lista de cuentas ordenada por puntuación Elo (inicial 1000, K = 32), solo con cuentas que tienen alguna partida puntuada: partida en línea terminada entre dos personas, que nunca puntúa dos veces. La variación es lo ganado o perdido en una partida («+16») ([[DEC-046]]).
- **Sinónimos detectados:** ranking, Elo, rating, tabla de clasificación, partida puntuada, variación.
- **No confundir con:** coste en puntos ni presupuesto (puntos de ejército); puntuación del reto diario.

### Unidades más usadas
- **Definición:** unidades publicadas ordenadas por el número de partidas en línea y de jugadores distintos que las han llevado; cada uso es una anotación por partida, jugador y unidad ([[DEC-047]]).
- **Sinónimos detectados:** unidades populares, uso de unidad.
- **No confundir con:** historial de publicaciones (qué se publicó, no qué se juega).

## Ola 2 del roadmap (rama experimental, ESP-007)

### Pronóstico de combate
- **Definición:** resumen que se muestra antes de confirmar un ataque o hechizo: probabilidad de acierto y de crítico, daño esperado y rango, PV restantes del objetivo, si moriría y si contraatacará. Se calcula resolviendo la misma intención con el motor sobre una malla fija de tiradas ([[DEC-048]]).
- **Sinónimos detectados:** previsión de combate, malla de tiradas.
- **No confundir con:** calculadora de daño esperado (la del editor de unidades, frente a una unidad de referencia).

### Línea de tiempo predictiva
- **Definición:** previsión del puesto que ocupará la unidad activa en la pila de activación tras pagar el coste en UT de la acción previsualizada; se dibuja como una fila fantasma en la pila ([[DEC-048]]).
- **Sinónimos detectados:** fila fantasma, pila fantasma.

### Puzle táctico
- **Definición:** posición fija en datos (mapa, unidades con posición y PV, semilla) con un objetivo, un límite de activaciones propias y, opcionalmente, intenciones prohibidas (p. ej. «¡A por ellos!»). Un solucionador por búsqueda exhaustiva sobre el motor comprueba en test que tiene solución dentro del límite, que no la tiene con una activación menos y que la idea que enseña es necesaria (sin ella no hay solución); la solución se guarda precalculada en los datos ([[DEC-050]]).
- **Sinónimos detectados:** puzle, problema táctico, solucionador, límite de activaciones, idea necesaria, solución precalculada, intención prohibida, dificultad en estrellas.
- **No confundir con:** reto diario (partida completa generada por la fecha).

### Enciclopedia
- **Definición:** pantalla generada íntegramente del catálogo (el vigente si hay servidor; si no, el embebido) con unidades, armas, hechizos, apoyos, estados y terrenos, buscador por nombre y enlaces cruzados entre entradas ([[DEC-051]]).
- **Sinónimos detectados:** entrada de enciclopedia, enlace cruzado.

### Tutorial jugable
- **Definición:** lecciones definidas en datos que se juegan como partidas locales guiadas sobre el motor real; cada lección tiene pasos con una condición de avance comprobada sobre los eventos de la partida, mostrados en el panel de guía ([[DEC-052]]).
- **Sinónimos detectados:** lección, paso, condición de avance, panel de guía, menú de lecciones, casilla objetivo del paso (marco de guía), tutorial completado.

### Movimiento en borrador
- **Definición:** movimiento que el cliente muestra con el estado proyectado (calculado con el mismo motor) sin enviarlo al servidor, con un botón «Deshacer»; se envía justo antes de la siguiente acción y, si el servidor lo rechaza, se deshace. Activado por defecto en los modos locales; desactivado en línea y en el tutorial ([[DEC-053]]).
- **Sinónimos detectados:** deshacer movimiento, estado proyectado, intenciones confirmadas.

### Aura
- **Definición:** casillas cubiertas por el apoyo de una unidad; quien está dentro recibe su modificador.
- **Sinónimos detectados:** influencia del apoyo.

## La Senda (Ola 3 del roadmap, ESP-008)

### La Senda
- **Definición:** modo roguelite de un jugador: una compañía recorre durante varios días y noches una sucesión de paradas generada con una semilla, encadenando batallas contra la IA; perder una batalla termina la senda ([[DEC-054]], [[ESP-008]]). «Una senda» es cada partida de este modo.
- **Sinónimos detectados:** roguelite, modo roguelite, O3-1, run.
- **No confundir con:** misión (una batalla suelta definida en datos) ni reto diario (una sola batalla con la semilla de la fecha).

### Compañía
- **Definición:** el grupo de unidades persistente del jugador en una senda: como máximo 6 unidades, de las que despliega en cada batalla tantas como plazas de despliegue tiene ([[DEC-069]]; en v1, hasta 5). Sus unidades conservan nombre propio, atributos, heridas, experiencia, cicatrices y aflicciones. Las que no se despliegan forman la reserva y no ganan experiencia.
- **Sinónimos detectados:** plantilla, roster, reserva (las unidades de la compañía que no se despliegan), minis (las unidades de la compañía, en palabras de Miki).
- **No confundir con:** plantilla de encuentro (la receta del ejército rival).
- **No confundir con:** ejército (las unidades de una sola partida).

### Parada
- **Definición:** cada punto del mapa de la senda que el jugador puede visitar: batalla, élite, jefe, encrucijada, campamento o mercado. Las paradas se agrupan en etapas y las etapas en tres actos (La Marca, El Paso y La Ciudadela). Un acto es un tramo del mapa, no un día.
- **Sinónimos detectados:** nodo; Miki también lo llama «etapa» (2026-12-19: «un nodo o etapa es un combate, campamento, mercado o encrucijada»). Miki pidió ese día que la compañía recorra entre 20 y 30 nodos por acto (hoy 12), eligiendo ruta en un mapa de caminos que se cruzan al estilo de Slay the Spire, con un reparto aproximado de 60 % combates, 25 % encrucijadas y 15 % entre campamentos y mercados ([[ESP-015]]).
- **No confundir con:** etapa (el grupo de paradas entre las que se elige una) ni acto (el grupo de etapas que cierra un jefe).

### Etapa
- **Definición:** cada paso de un acto del mapa de la senda: un grupo de 2 o 3 paradas de las que la compañía visita una. Un acto tiene `etapas` etapas (12 en los datos) y después su jefe, así que recorrerlo son `etapas + 1` paradas: las «5 paradas por acto» que fijó Miki ([[ESP-012]] §4.4, regla 17).
- **Sinónimos detectados:** paso del acto, columna del mapa.
- **No confundir con:** parada (lo que se visita dentro de una etapa) ni tramo (la unidad del reloj de la senda).

### Reloj de la senda
- **Definición:** reloj de una senda, en días, franjas y tramos ([[DEC-065]]): empieza en el primer tramo del alba del día 1 y recorre varios días con sus noches. Lo mueven las marchas (2, 3 o 4 tramos), las batallas (1 tramo por cada `reloj.utPorTramo` UT, mínimo 1) y los descansos. Ninguna pantalla enseña horas ni minutos. En v1 contaba día, hora y minutos, con 1 UT del reloj de partida convertida en minutos ([[DEC-055]], sustituida por [[DEC-065]]).
- **Sinónimos detectados:** luz del día (nombre de la primera propuesta, de un solo día), hora del día, reloj del día, ciclo día/noche.
- **No confundir con:** reloj de partida (el tiempo dentro de una batalla, en UT).

### Conversión de UT a minutos
- **Definición:** regla v1, sustituida: minutos del reloj de la senda que valía cada UT del reloj de partida de una batalla (`reloj.minutosPorUT`, con candidatos 1, 2, 3 y 5 y reliquias de conversión; [[DEC-055]]). Desde v2 ([[DEC-065]]) la sustituye la UT por tramo y la clave desaparece de los datos.
- **Sinónimos detectados:** 1 UT = 1 minuto, equivalencia UT-minutos.
- **No confundir con:** UT por tramo (la regla que la sustituye en v2, [[ESP-010]] §2.3).

### Franja
- **Definición:** cada una de las cuatro partes del día de la senda, en este orden: alba, día, ocaso y noche. Duran lo mismo, 10 tramos cada una (`reloj.tramosPorFranja`; 40 por día), así que el crepúsculo (alba y ocaso) ocupa medio día ([[DEC-065]], [[DEC-071]]). En v1 tenían horas de inicio: alba (06-08), día (08-18), ocaso (18-20) y noche (20-06).
- **Sinónimos detectados:** momento del día, atardecer (el ocaso, en palabras de Miki).
- **No confundir con:** luz (alba y ocaso comparten la luz «crepúsculo») ni tramo (la unidad del reloj en v2; cada franja tiene 10).

### Luz
- **Definición:** condición con la que se libra una batalla de la senda: día, crepúsculo o noche. Es la de la franja del tramo en que empieza la batalla y no cambia mientras dura ([[DEC-059]], [[DEC-071]]).
- **Sinónimos detectados:** luz de la batalla, día/noche.

### Afinidad de luz
- **Definición:** rasgo de cada unidad del catálogo (diurna, nocturna, crepuscular o neutra) que suma o resta a su atributo de luz según la luz de la batalla; vale igual para la compañía y para el rival ([[DEC-059]]). En v2 ([[DEC-071]]): diurna y nocturna, +2 en su luz y −1 en la contraria, sin efecto en el crepúsculo; crepuscular, +1 en el crepúsculo y −1 fuera.
- **Sinónimos detectados:** unidad diurna, unidad nocturna, atributo de luz (el atributo al que afecta).

### Enseñanza de luz
- **Definición:** enseñanza (arma, hechizo o apoyo) cuyos números cambian con la luz de la batalla; se genera en el catálogo derivado de cada batalla ([[DEC-057]], [[DEC-059]]).
- **Sinónimos detectados:** arma de luz, habilidad que cambia con la luz.

### Marcha
- **Definición:** desplazamiento de una parada a la siguiente; cada camino gasta 2, 3 o 4 tramos del reloj de la senda (valores de partida), visibles en el mapa ([[DEC-065]]). En v1 duraba 90, 120 o 150 minutos.
- **Sinónimos detectados:** viaje, camino.
- **No confundir con:** tramo (la unidad del reloj de la senda en v2; una marcha gasta 2, 3 o 4 tramos). «Tramo» fue sinónimo de marcha hasta el 2026-11-20.

### Descanso
- **Definición:** acción de pago que avanza el reloj de la senda y cura a la compañía: hacer un alto (2 tramos, 35 %) o acampar hasta el alba o hasta el ocaso (los tramos que falten, 75 % y fin de la vigilia); acampar menos de 8 tramos cuenta como un alto ([[DEC-065]]). Cuesta provisiones por unidad; en una parada de campamento, la mitad y sin riesgo ([[DEC-060]]). Se descansa en el mapa (al raso) y en el campamento, no en el mercado.
- **Sinónimos detectados:** alto, acampar, acampada, hacer noche, al raso (descansar fuera de una parada de campamento).
- **No confundir con:** campamento (el tipo de parada).

### Plazo
- **Definición:** **Retirado del juego y del código por DEC-137 (2026-12-19).** momento límite de la senda: un tramo concreto del reloj de la senda (con la senda larga, el 330, final del alba del día 9; antes el 130; [[DEC-065]], [[DEC-125]]). La cabecera lo enseña con una bandera y «quedan N tramos». Pasado el plazo la senda continúa, con recargo del plazo. En v1 era un minuto del reloj ([[DEC-055]]).
- **Sinónimos detectados:** fecha límite, margen (los tramos que faltan para el plazo), bandera del plazo.

### Vigilia
- **Definición:** **Retirado del juego y del código por DEC-137 (2026-12-19).** estado de la compañía que lleva más de 40 tramos seguidos (un día entero) sin acampar: todas sus unidades sufren Agotamiento hasta que acampe ([[DEC-065]]). La cabecera la enseña como una vela que se consume. En v1, más de 24 horas.
- **Sinónimos detectados:** falta de sueño, horas despierta, tramos sin acampar, vela de la vigilia.

### Herida
- **Definición:** PV perdidos por una unidad de la compañía que se arrastran a la batalla siguiente. Una unidad está malherida cuando empieza una batalla con menos de la mitad de sus PV.
- **Sinónimos detectados:** malherida, PV arrastrados.

### Caída
- **Definición:** en el modo clásico (sin muerte permanente, [[DEC-080]]), unidad de la compañía eliminada en una batalla que se gana: no muere, vuelve con una fracción de sus PV ([[DEC-056]]). Con muerte permanente no hay caídas: la unidad eliminada muere.
- **Sinónimos detectados:** unidad caída, baja recuperada.
- **No confundir con:** muerte definitiva (la unidad sale de la compañía para siempre).

### Cicatriz
- **Definición:** en el modo clásico (sin muerte permanente, [[DEC-080]]), penalización permanente de −1 a un atributo que recibe una unidad que cae habiendo empezado la batalla malherida. Con 2 cicatrices, la siguiente es la muerte definitiva ([[DEC-056]]). Con muerte permanente solo la dan algunos encuentros.
- **Cicatriz positiva** ([[DEC-134]]): la que da +1 a un atributo; solo la dan algunos eventos de la senda y no cuenta para el tope de 2. Sin adjetivo, «cicatriz» es la negativa.
- **Con el Sudario de Santa Irsa** (efecto `sinCicatrices`, solo modo clásico, [[DEC-149]]): la unidad no recibe cicatrices negativas (las positivas sí) y, con las cicatrices llenas, caer no la mata.
- **Sinónimos detectados:** marca, secuela.

### Experiencia
- **Definición:** puntos que acumula una unidad de la compañía en una senda; al alcanzar el umbral de su rango (con la senda larga: 120, 435, 495 y 525; [[DEC-125]]), la unidad asciende y el jugador elige sus atributos. Se llamó «galón» hasta la primera partida de Miki (2026-11-20). Por una batalla solo la gana la unidad que participa en ella: 10, más 5 la más valiosa, 5 en élite y 10 en jefe ([[DEC-066]]).
- **Fuera de una batalla:** se compra con provisiones (entrenar en el campamento) o la da un evento de la senda: en una encrucijada con coste y, sin coste, solo en cantidad pequeña ([[DEC-134]], que cambia la regla 5 de [[ESP-012]] §4.4: «ningún encuentro la regala»).
- **Sinónimos detectados:** galón, galones (nombre anterior), XP, ascenso (la subida de rango que provoca), subida de rango, subir de nivel.
- **No confundir con:** rango (el nivel que se alcanza) ni ascensión (el nivel de dificultad de La Senda).

### Participar
- **Definición:** una unidad participa en una batalla de la senda si estaba desplegada y, en algún asalto, ha atacado, ha lanzado un hechizo o ha sido objetivo de un ataque o hechizo rival ([[ESP-010]] §3.2, [[DEC-066]]). Solo quien participa gana experiencia por la batalla.
- **Sinónimos detectados:** unidad que ha participado, unidad que no ha participado.
- **No confundir con:** desplegar (estar en la batalla no basta).

### Provisiones
- **Definición:** único recurso de una senda; se gana en batallas y se gasta en el mercado y en cada descanso ([[DEC-060]]). El precio de reclutar una unidad es su coste en puntos.
- **Sinónimos detectados:** oro, monedas, cristales, rupias, recurso.
- **No confundir con:** presupuesto de ejército (el límite de puntos de una partida normal).

### Botín
- **Definición:** recompensa que se elige entre 3 opciones tras ganar una batalla de la senda.
- **Sinónimos detectados:** recompensa.

### Reliquia
- **Definición:** objeto que lleva la compañía, no una unidad, y cuyo efecto vale para todo el ejército o para toda la senda mientras se tenga; definida en datos con un vocabulario cerrado de efectos. Tiene tres clases: reliquia (solo ayuda), pacto y maldición ([[DEC-061]]).
- **Sinónimos detectados:** objeto pasivo, objeto de la compañía.
- **Tier:** cada reliquia tiene una calidad S, A, B o C ([[DEC-133]]).
- **No confundir con:** enseñanza (modifica a una sola unidad).

### Pacto
- **Definición:** reliquia con una ventaja fuerte y una contrapartida, que el jugador acepta a sabiendas y carga toda la senda.
- **Sinónimos detectados:** reliquia de doble filo.

### Maldición
- **Definición:** reliquia maldita: penaliza a toda la compañía hasta que se quita (20 provisiones en un mercado, vencer a un jefe o un encuentro). Máximo 2 a la vez ([[DEC-061]]).
- **Sinónimos detectados:** reliquia negativa, reliquia maldita.
- **No confundir con:** aflicción (temporal y de una sola unidad).

### Aflicción
- **Definición:** penalización temporal de una unidad de la compañía (Fiebre, Torcedura, Miedo a la oscuridad, Deslumbrada, Agotamiento (aflicción corriente desde [[DEC-137]]), Desánimo, que impide ganar experiencia); los encuentros añaden Dedos helados (−1 ATQ), Magulladura (−1 DEF) y Frío de cripta (−1 RES) ([[DEC-136]]); dura un número de batallas ganadas por la compañía. Máximo 2 por unidad ([[DEC-061]]).
- **Sinónimos detectados:** penalización a una mini, penalización a una unidad, estado de la senda.
- **No confundir con:** cicatriz (permanente) ni estado alterado (dentro de una batalla).

### Mal encuentro
- **Definición:** término antiguo ([[DEC-061]]), sustituido por **encuentro** desde [[DEC-130]]. Sigue nombrando la sección `malosEncuentros` de `senda.json` hasta que el motor la renombre. No usar en textos nuevos.
- **Sinónimos detectados:** evento malo, evento negativo.
- **No confundir con:** encuentro de tono negativo (un encuentro también puede ser gris o positivo).

### Enseñanza
- **Definición:** arma, hechizo o apoyo adicional que aprende una unidad concreta de la compañía; se materializa como una variante de la unidad en el catálogo derivado de la senda ([[DEC-057]]).
- **Sinónimos detectados:** equipo, aprendizaje.

### Evento de la senda
- **Definición:** término paraguas para los dos tipos de suceso narrativo de La Senda ([[DEC-130]]): la **encrucijada** y el **encuentro**. Son cosas distintas en diseño, reparto por tono, arte e interfaz; «evento» a secas no dice cuál de los dos.
- **Sinónimos detectados:** evento.
- **No confundir con:** suceso (entrada de la pila de activación) ni evento de dominio.

### Encrucijada
- **Definición:** evento de la senda que ocupa una parada del mapa y en el que el jugador toma SIEMPRE una decisión importante entre 2 o 3 opciones ([[DEC-130]]). Se juega en una vista propia a pantalla completa, como el campamento, el mercado o el combate, con su lámina de arte. Base de 30 encrucijadas con reparto por tono 20 % negativas, 20 % positivas y 60 % grises. Cada opción apunta a un recurso distinto y puede tener un coste; pesa siempre más que un encuentro ([[DEC-132]]). El término nombra tanto la parada como su contenido.
- **Sinónimos detectados:** evento, evento de decisión, suceso de la senda.
- **No confundir con:** encuentro (castigo nocturno en un widget emergente, con decisión pequeña o sin decisión), suceso (entrada de la pila de activación) ni evento de dominio.

### Encuentro
- **Definición:** evento de la senda que NO es una parada: salta como castigo por no esperar al día (marchar de noche o acampar al raso) ([[DEC-130]]). El jugador toma una decisión pequeña o ninguna. Se muestra en un widget emergente informativo, no en una vista propia. Base de 15 encuentros con reparto por tono 70 % negativos, 25 % grises y 5 % positivos. Siempre lleva una tirada; si no da opción, se presenta ya resuelto, y las probabilidades no se enseñan ([[DEC-132]]). Antes de [[DEC-130]] se llamaba «mal encuentro» y «encuentro» nombraba el contenido de la encrucijada: ese uso queda anulado.
- **Sinónimos detectados:** evento, mal encuentro, evento de la noche.
- **No confundir con:** encrucijada (parada con decisión importante y vista propia), plantilla de encuentro (la receta del ejército rival), suceso ni evento de dominio.

### Élite y jefe
- **Definición:** rivales con nombre de la senda: un perfil de IA con ejército temático. La élite es una parada opcional más cara que da una reliquia; el jefe cierra cada acto.
- **Sinónimos detectados:** rival con nombre, La Furia, La Guardiana, La Cazadora, La Hechicera, La Estratega.

### Subsemilla
- **Definición:** semilla derivada de la semilla de la senda y de unas etiquetas fijas, usada para un único sorteo, de modo que lo que ocurre en una parada no altera los sorteos de las demás ([[DEC-058]]).
- **Sinónimos detectados:** semilla derivada.

### Crónica
- **Definición:** registro de lo ocurrido en una senda (y, entre sendas, mejores puntuaciones, epitafios y desbloqueos). Los desbloqueos dan variedad, nunca fuerza.
- **Sinónimos detectados:** historial de la senda, epitafio, desbloqueo, crónica web, enlace de la crónica.
- **Crónica web** ([[DEC-111]]): la crónica resumida parada a parada que «Compartir» lleva comprimida en el enlace `/cronica#v1.…`; se ve sin cuenta ni servidor.

### Ascensión
- **Definición:** nivel de dificultad opcional y acumulativo de La Senda que se desbloquea al vencer el anterior. La ascensión 1 es «Los rivales se refuerzan más deprisa cada día» (`rivales.escaladoPorDia` +0,01; [[DEC-143]], borrador pendiente de Miki); antes adelantaba el plazo.
- **Sinónimos detectados:** nivel de dificultad de la senda.
- **No confundir con:** ascenso (subida de rango de una unidad).

### Día perfecto
- **Definición:** día de la senda, de alba a alba, en el que la compañía gana al menos 2 batallas y no sufre ninguna caída. Da puntos y provisiones.
- **Sinónimos detectados:** —
- **No confundir con:** senda perfecta.

### Senda perfecta
- **Definición:** logro mayor de La Senda: vencer al jefe final sin muertes, sin cicatrices y con todos los días perfectos. Ya no depende del plazo ([[DEC-137]]).
- **Sinónimos detectados:** —

### Jugador automático
- **Definición:** política que elige las acciones de una senda sin intervención humana para que el simulador mida el balance: aleatorio, cauto y codicioso; en v2 ([[DEC-074]]) se añaden «ancho» (todo a plazas y reclutas), «alto» (nunca compra plazas; potencia a sus tres primeras unidades) y «nocturno» (como cauto, buscando luchar de noche o en el crepúsculo).
- **Sinónimos detectados:** bot de senda, política.
- **No confundir con:** bot de IA (el rival de una partida) ni perfil de IA.

### Cantera
- **Definición:** lista de unidades de la que se sortea el ejército de una élite o de un jefe hasta agotar su presupuesto.
- **Sinónimos detectados:** pool de unidades.

### Recargo del plazo
- **Definición:** **Retirado del juego y del código por DEC-137 (2026-12-19).** refuerzo de los rivales de La Senda una vez pasado el plazo: cada batalla trae una unidad rival de refuerzo por cada 6 tramos de retraso empezados, hasta 3 (valores de partida; [[DEC-065]]). En v1 era un aumento del presupuesto rival del 10 % por hora de retraso, hasta el 50 % ([[DEC-055]]).
- **Sinónimos detectados:** recargo de la noche (nombre de la primera propuesta), penalización por retraso, refuerzos del plazo, refuerzos.

### Representante canónico
- **Definición:** forma única con la que la lista de acciones legales de La Senda representa una familia de acciones equivalentes (por ejemplo, un despliegue por cada conjunto de unidades, sin casillas), para que la lista sea finita.
- **Sinónimos detectados:** —

### Tramo
- **Definición:** unidad del reloj de la senda en v2 ([[ESP-010]] §2, [[DEC-065]], decisión de Miki del 2026-11-20). El día tiene 40 tramos, 10 por franja (alba, día, ocaso y noche). Marchar, descansar y entrenar gastan un número entero de tramos, y una batalla gasta 1 por cada `reloj.utPorTramo` UT. Sustituye a las horas y los minutos.
- **Sinónimos detectados:** campanada (nombre de trabajo de la primera redacción), fragmento, fragmento del día, toque; minutos, horas (lo que sustituye).
- **No confundir con:** franja (alba, día, ocaso o noche; agrupa 10 tramos), marcha (gasta tramos; «tramo» fue su sinónimo hasta el 2026-11-20) ni unidad de tiempo (UT, el tiempo dentro de una batalla).

### UT por tramo
- **Definición:** número de UT del reloj de partida que gastan un tramo del reloj de la senda en una batalla (`reloj.utPorTramo`, valor de partida 10). Lo cambian las reliquias de tiempo. Sustituye a la conversión de UT a minutos ([[ESP-010]] §2.3, [[DEC-065]]).
- **Sinónimos detectados:** bloque de UT, UT por fragmento.
- **No confundir con:** conversión de UT a minutos (la regla v1).

### Rival tipo
- **Definición:** la unidad rival contra la que la interfaz de La Senda enseña acierto y daño cuando no hay un rival concreto delante (ficha de unidad y ascenso). Es siempre la misma, sea cual sea el rango de la unidad propia: un soldado de rango 1 (decisión de Miki del 2026-11-20), fijado en los datos (`rivales.rivalTipo`), con atributos fijos, sin luz ni modificadores; la da el núcleo (`typicalRival`) y la interfaz no la calcula ([[ESP-012]] §4.4, regla 16).
- **Sinónimos detectados:** rival de referencia, rival tipo de su rango (redacción anterior, cuando había uno por rango).
- **No confundir con:** arquetipo de rival (cualquier unidad del catálogo de rivales) ni el próximo rival conocido (el de la parada siguiente).

### Rama de ronda
- **Definición:** en el plan de La Senda v2 ([[ESP-012]] §6.3.1 y §6.6), la rama `perfectday/senda2-r<n>` que la sesión orquestadora crea al abrir cada ronda y en la que se fusionan los carriles de esa ronda. Puede tener entre fusiones los rojos permitidos de las tablas del plan (en la ronda 1, que es secuencial, el código de un carril que aún no ha adaptado su dueño no compila); la rama de integración `perfectday/senda` solo recibe la rama de ronda entera, una vez por ronda y con todo en verde.
- **Sinónimos detectados:** cadena de R1 (los carriles de la ronda 1, de uno en uno, cada uno sobre lo que dejó el anterior), rojo permitido, rojo heredado (test de un carril que falla por un cambio de comportamiento de otro y que adapta su dueño).
- **No confundir con:** rama de integración (`perfectday/senda`), integración de C (el último paso de las rondas 2 y 3, en que el carril C trae a su rama lo de los demás antes de fusionarse) ni puente de compilación (estrategia anterior, descartada por Miki el 2026-11-20: el carril N adaptaba de forma mecánica código de otros carriles con la marca `V2-PUENTE`).

### Muerte permanente
- **Definición:** modo de La Senda, elegible al empezarla y activado por defecto ([[ESP-010]] §4.8, [[DEC-080]], decisión de Miki del 2026-11-20). El modo se guarda con la senda, no cambia durante ella y multiplica la puntuación (× 1,5, valor de partida): la unidad que cae en una batalla ganada muere y deja la compañía. Sin él rige el modo clásico (caídas y cicatrices de [[DEC-056]]). En los dos modos, perder una batalla termina la senda.
- **Sinónimos detectados:** permadeath, muerte definitiva (cuando es por este modo), modo clásico o «sin muerte permanente» (el modo contrario).
- **No confundir con:** caída (la baja que vuelve, solo en el modo clásico) ni derrota definitiva (el fin de la senda).

### Plaza de despliegue
- **Definición:** En La Senda v2 ([[ESP-010]] §5, [[DEC-069]]): derecho de la compañía a desplegar una unidad en cada batalla. Se empieza con 3 y las demás, hasta 6, se compran con provisiones en mercados y campamentos (100, 160 y 240, valor de partida). Es de la compañía, no de una unidad.
- **En los eventos de la senda** ([[DEC-134]]): un evento puede quitar una plaza solo de forma temporal (un número de batallas) y darla de forma temporal o fija.
- **Sinónimos detectados:** número de minis que se pueden desplegar, hueco de despliegue, hueco de combate, plaza.
- **No confundir con:** zona de despliegue (las casillas del campo de batalla donde se colocan las unidades) ni tamaño de la compañía (cuántas unidades se tienen).

### Asalto
- **Definición:** En La Senda v2 ([[ESP-010]] §4.5, [[DEC-068]]): cada una de las batallas encadenadas de una misma parada. Entre asaltos la compañía arrastra sus PV, sus PM gastados y sus caídas, y el jugador puede relevar unidades desde la reserva; las unidades rivales supervivientes solo pasan al asalto siguiente, con sus PV, si ese asalto lo dice en datos (`arrastraSupervivientes`): si no, el asalto trae un rival nuevo entero. Sirve para oleadas de refuerzo y fases de jefe sin cambiar el núcleo de reglas.
- **Sinónimos detectados:** oleada, fase de jefe, relevo (el cambio de unidades entre asaltos).
- **No confundir con:** activación ni batalla (la parada completa, con todos sus asaltos).

### Arquetipo de rival
- **Definición:** En La Senda v2 ([[ESP-010]] §4.2, [[DEC-067]]): unidad del catálogo de rivales de la senda, que solo usan los rivales (morralla, hondero, bruto, escudero, tirador, hostigador, portaestandarte, chamán, hechicero, artillero, acechador, verdugo, campeón). Entra en la batalla por el catálogo derivado ([[DEC-057]]).
- **Sinónimos detectados:** variante de enemigo, tipo de enemigo.
- **No confundir con:** clase de unidad (los pesos de crecimiento) ni perfil de IA (cómo decide el rival).

### Plantilla de encuentro
- **Definición:** En La Senda v2 ([[ESP-010]] §4.4, [[DEC-068]]): receta en datos del ejército rival de una parada de combate: núcleo obligatorio, relleno hasta el presupuesto, perfil de IA, despliegue rival, luces en las que puede salir y asaltos.
- **Sinónimos detectados:** composición de encuentro, combate desequilibrado (cuando da ventaja al rival).
- **No confundir con:** encuentro (texto con opciones de una encrucijada) ni cantera (la lista de unidades del relleno).

### Duelo de luz
- **Definición:** medición del simulador de La Senda que repite una misma batalla (misma compañía, mismo rival y misma semilla) con la luz propia de la compañía y con la contraria, para calcular la ventaja de luchar en la luz propia ([[ESP-009]] §6, [[DEC-059]]).
- **Sinónimos detectados:** —
- **No confundir con:** duelo de calibración (el de IA contra IA que fija el coste en puntos de una unidad, [[DEC-038]]).

### Familia de jefe
- **Definición:** En La Senda v2 ([[ESP-010]] §4.4; [[ESP-012]] §4.4, regla 18; [[DEC-068]]): la élite de la que deriva una plantilla de encuentro de tipo jefe (`furia`, `guardiana`, `cazadora` o `hechicera`). Las familias se barajan una vez por senda y cada acto que no es el último toma la suya en ese orden, de modo que el jefe del acto 2 es de otra élite que el del acto 1 sin guardar nada en el estado de la senda.
- **Sinónimos detectados:** «otra élite» (el jefe del acto 2), élite base del jefe.
- **No confundir con:** élite (la parada de combate de ese tipo), figura (la unidad principal del segundo asalto de un jefe: verdugo o campeón) ni familia de una reliquia (su grupo de efecto).

### Agotamiento
- **Definición:** aflicción corriente de una unidad (−1 de iniciativa) que dura un número de batallas ganadas como cualquier otra y entra en el sorteo de aflicción al azar. Desde [[DEC-137]] ya no la causa la vigilia ni ocupa un caso aparte.
- **Sinónimos detectados:** —
- **No confundir con:** vigilia (retirada; era lo que la aplicaba a toda la compañía).

### Unidad de relleno
- **Definición:** unidad rival de rango 1 (morralla) que fija `rivales.unidadDeRelleno`: rellena los mínimos de un asalto, los huecos de una cantera vacía y es la unidad extra del modificador «Refuerzos». Sustituye a `reloj.recargo.unidad` ([[DEC-142]]).
- **Sinónimos detectados:** morralla, unidad del recargo (nombre antiguo).
- **No confundir con:** unidad extra (la que añade una ascensión) ni relleno (lo que completa el presupuesto de una plantilla).

### Unidad extra
- **Definición:** En La Senda v2 ([[ESP-012]] §4.4, regla 18; [[DEC-072]]): unidad rival que una ascensión añade al primer asalto de un tipo de parada de combate, sorteada de la cantera de ese asalto, sin gastar presupuesto ni contar para el máximo de unidades. Es un número de la configuración (`rivales.unidadesExtra`), 0 sin ascensión.
- **Sinónimos detectados:** «una unidad más» (ascensiones 2 y 6).
- **No confundir con:** refuerzos del plazo (retirados por [[DEC-137]]) ni el modificador «Refuerzos».

### Asalto extra
- **Definición:** En La Senda v2 ([[ESP-010]] §4.4; [[ESP-012]] §4.4, regla 18; [[DEC-072]]): asalto de la plantilla del jefe final que está en datos pero solo se juega si lo activa una ascensión (`rivales.jefeFinal.asaltosExtra`; la ascensión 5). Trae presupuesto añadido al de la parada.
- **Sinónimos detectados:** tercer asalto del jefe final.
- **No confundir con:** los tres asaltos de la plantilla «Columna», que se juegan siempre y se reparten un solo presupuesto.

### Guardia (del jefe final)
- **Definición:** En La Senda v2 ([[ESP-010]] §4.4, [[DEC-072]]): las unidades del núcleo del jefe final marcadas como guardia en datos (dos verdugos y el campeón del asalto extra). La ascensión 5 les sube un rango; nunca llegan a rango de héroe.
- **Sinónimos detectados:** —
- **No confundir con:** La Guardia (compañía del jugador), La Guardiana (élite) ni Guardia del alba (apoyo rival).

### Catálogo de rivales
- **Definición:** unidades (arquetipos de rival), armas, hechizos, apoyos y estados que solo usan los rivales de La Senda, definidos en `senda.json` y añadidos al catálogo derivado de cada batalla; el catálogo del juego y el núcleo de reglas no cambian ([[DEC-067]]).
- **Sinónimos detectados:** armas de los rivales, variantes de los rivales.
- **No confundir con:** catálogo de contenido (el del juego) ni catálogo derivado de enseñanzas ([[DEC-057]]), que comparte mecanismo.

### Menú contextual del despliegue
- **Definición:** menú que aparece junto a una unidad al colocarla en la zona de despliegue antes de la batalla (en la rama del Cartucho isométrico). Miki pidió el 2026-12-08 que salga abajo a la derecha de la unidad y se despliegue hacia abajo, para no tapar casillas (pendiente P-01).
- **Sinónimos detectados:** menú contextual (en el despliegue).
- **No confundir con:** barra de acciones (menú de acciones del combate, fijo a la izquierda desde [[DEC-092]]).

### Despliegue rival
- **Definición:** forma en que se colocan las unidades rivales de un asalto, declarada en su plantilla de encuentro: en su zona (`zona`), por los flancos, en los dos bordes o adelantado. Siempre es determinista y, si sale de su zona, se anuncia antes de la batalla ([[DEC-068]]; [[ESP-012]] §4.4, regla 10).
- **Sinónimos detectados:** despliegue fuera de zona, emboscada (cuando sale por los flancos).
- **No confundir con:** despliegue automático (el de las unidades del jugador) ni zona de despliegue.

### Aviso del rival
- **Definición:** advertencia que la pantalla previa a una batalla de La Senda muestra sobre el rival de la parada: «Sentencia», despliegue fuera de su zona, refuerzos y superioridad numérica (algún asalto trae más unidades que plazas de despliegue tiene la compañía) ([[ESP-012]] §4.4, regla 15).
- **Sinónimos detectados:** superioridad numérica, superioridad, insignia de aviso (la marca sobre la unidad en la pantalla de partida).
- **No confundir con:** riesgo de mal encuentro (el de marchar de noche o acampar al raso).

### Sentencia
- **Definición:** hechizo del catálogo de rivales con efecto de muerte (70 % de fallo, un solo uso, 20 UT de lanzamiento). Lo pueden llevar varios rivales además del jefe final, con un tope por batalla, aviso en la pantalla previa y su indicador; con muerte permanente, mata ([[ESP-010]] §4.3).
- **Sinónimos detectados:** —
- **No confundir con:** ataque preparado (se ve como uno en la línea de tiempo, pero es un hechizo).

### Portadora de Sentencia
- **Definición:** unidad rival que lleva «Sentencia» en una batalla concreta. Se elige con la subsemilla `"sentencia"` entre las unidades de núcleo y relleno del asalto (nunca entre las unidades extra) y en la batalla es una variante de su unidad con el hechizo (`unit.senda_sentencia_<id>`). La pantalla previa y el combate la señalan con un aviso.
- **Sinónimos detectados:** —
- **No confundir con:** Sentencia (el hechizo).

### Figura (de un jefe)
- **Definición:** segundo asalto de un jefe de acto: arrastra a las supervivientes del primero y no tiene relleno ([[ESP-010]] §4.4).
- **Sinónimos detectados:** —
- **No confundir con:** familia de jefe (la élite de la que deriva el jefe).

### Enseñanza de rival
- **Definición:** pieza del catálogo de rivales marcada como enseñable en datos (`rivales.ensenables`) que la compañía puede aprender como cualquier enseñanza: como trofeo al vencer a una élite o un jefe que la llevaba, en el botín o en el mercado ([[ESP-010]] §4.9). Entra en la ronda 3 de La Senda v2.
- **Sinónimos detectados:** trofeo (la opción de recompensa de élite o jefe que la ofrece), enseñanza vista.
- **No confundir con:** enseñanza de luz.

### Unidad más valiosa
- **Definición:** la unidad que más ha aportado a una batalla ganada de la senda; si participó, gana experiencia extra (+5, valor de partida; +10 con «Cuerno de guerra») ([[DEC-066]]).
- **Sinónimos detectados:** la más valiosa, MVP de la batalla.
- **No confundir con:** MVP (producto mínimo viable).

## La Senda v2: interfaz (ESP-011)

### Lenguaje visual
- **Definición:** paleta, tipografías (Pixelify Sans y Atkinson Hyperlegible, empaquetadas en el cliente) e inventario cerrado de iconos de La Senda v2; todo concepto nuevo exige icono y texto de ayuda ([[DEC-075]], [[ESP-011]] §3 y §4).
- **Sinónimos detectados:** interfaz visual, estilo visual.
- **No confundir con:** hoja de estilo (el formato visual del juego original).

### Icono de interfaz
- **Definición:** entrada de la biblioteca de sprites procedural de tipo `ui`, con id `ui.<grupo>.<nombre>`, que representa un atributo, recurso, estado, franja, acción o tipo de parada; cada concepto tiene uno y se pinta igual en todas las pantallas ([[DEC-076]]).
- **Sinónimos detectados:** icono, `ui.*`.
- **No confundir con:** icono de clase (`icon.<clase>.<n>`, el que se elige en el editor de unidades).

### Texto de ayuda
- **Definición:** nombre y explicación de un icono que aparecen al pasar el ratón o enfocarlo; sale de una sola tabla que comparte con la leyenda de iconos ([[DEC-078]]).
- **Sinónimos detectados:** tooltip, ayuda.

### Leyenda de iconos
- **Definición:** pantalla o popup que reúne todos los iconos de interfaz por grupos con su texto de ayuda; se abre con «?» o con la tecla H y se cierra con Escape ([[ESP-011]] §5.9).
- **Sinónimos detectados:** leyenda, ayuda de iconos.
- **No confundir con:** leyenda del tablero (la de las capas de alcance, siempre a la vista en la pantalla de partida).

### Popup
- **Definición:** ventana superpuesta que muestra un detalle (ficha de unidad, reliquia, precio de una plaza) sin cambiar de pantalla; atrapa el foco, se cierra con Escape y devuelve el foco a quien la abrió ([[DEC-078]]).
- **Sinónimos detectados:** ventana emergente, emergente.

### Retrato
- **Definición:** imagen de una unidad (su sprite) que la interfaz de La Senda v2 usa en la línea de tiempo, los paneles, la leyenda y las pantallas de la senda, con distinción entre compañía y rival. Con la dirección «Cartucho isométrico» el retrato es siempre el sprite de cuerpo entero de la unidad, no un busto aparte ([[DEC-087]]).
- **Sinónimos detectados:** ficha (en la línea de tiempo), miniatura.

### Línea de tiempo de combate
- **Definición:** desde [[DEC-102]] (ola 3.1) es la **cola de turnos**: lista vertical en orden de actuación, una fila por suceso (número, sprite, nombre, «en N UT», vida), la activa primera y dorada («AHORA»), aliado azul y rival rojo, intención del rival, ataques preparados con barra de carga, la fila «Tu acción te pondrá aquí» y lo posterior a +30 UT tras «más tarde»; plegable a una tira de sprites. Antes: franja horizontal encima del tablero (desde [[DEC-084]], a todo el ancho de la ventana y más baja; antes, con el ancho del tablero), que dibuja las activaciones pendientes como retratos en su UT relativa a «ahora» (+0, +5…), numerados por orden de actuación, en dos carriles (compañía y rival); los ataques preparados son bandas hasta su impacto y las unidades que coinciden en una UT van lado a lado dentro de un corchete ([[DEC-077]], [[ESP-011]] §5.1).
- **Sinónimos detectados:** cola de turnos, iniciativa, línea de tiempo horizontal, corchete «mismo momento», barra de unidad de tiempo (Miki), fila de la cola.
- **No confundir con:** pila de activación (la estructura del núcleo que dibuja) ni línea de tiempo predictiva (el fantasma de la siguiente activación, [[DEC-048]]).

### Marco del tablero
- **Definición:** borde del tablero centrado de la pantalla de partida, cuyo filete toma el color de la luz de la batalla; la luz tiñe el marco y no las casillas ([[DEC-077]]).
- **Sinónimos detectados:** filete, marco.

### Capa de alcance
- **Definición:** sombreado de casillas del tablero para movimiento, alcance de ataque, objetivo válido y zona de peligro; cada una tiene color, trama y borde propios para distinguirse también en escala de grises ([[DEC-077]], [[ESP-011]] §5.1).
- **Sinónimos detectados:** resaltado de alcance, zona azul, zona naranja, retícula (la del objetivo válido).
- **No confundir con:** resaltado (cualquier marca del tablero) ni zona de peligro (una de las capas).

### Cabecera de la senda
- **Definición:** barra superior de las pantallas de La Senda con el reloj por franjas y tramos (las cuatro franjas y los 10 tramos de la actual), provisiones, plazas de despliegue, el sello del modo de muerte permanente y las reliquias ([[ESP-011]] §5.3). En combate va compacta, con el medidor del tramo. Desde [[DEC-084]] es una línea fina de iconos y cifras; el texto completo de cada dato va en su tooltip.
- **Sinónimos detectados:** cabecera, reloj de la cabecera, sello del modo, información de la run (Miki).

### Ajuste de balance de unidad
- **Definición:** entrada de `ajustesUnidad` en senda.json que suma un entero a un atributo base de una unidad del catálogo base solo en los catálogos de La Senda (compañía y rivales), sin tocar catalog.json ni los demás modos ([[DEC-085]]). Primer uso: el asesino pierde 1 de FUE.
- **Sinónimos detectados:** ajustesUnidad, nerf del asesino.
- **No confundir con:** supervivencia de la compañía ([[DEC-083]], que solo cambia la VIT de partida de la compañía).

### Barra de acciones
- **Definición:** fila de botones de la pantalla de combate, uno por acción de la unidad activa (icono, nombre, coste en UT y motivo si no está disponible), con los conmutadores (zona de peligro, IA) y la barra de coste en UT. Desde [[DEC-084]] va encima del tablero ([[ESP-011]] §5.1). En la rama experimental del Cartucho isométrico es el menú de acciones: primero flotante junto a la unidad activa ([[DEC-086]]) y, desde [[DEC-092]], fijo en la columna izquierda encima de la ventana de la unidad; sus conmutadores pasan al menú «Ajustes» de la partida.
- **Sinónimos detectados:** botonera (Miki), panel de acciones, menú contextual, cuadro flotante (Miki, por el menú flotante del Cartucho).
- **No confundir con:** barra de coste en UT (parte de ella), panel de unidad ni menú «Ajustes» de la partida.

### Menú «Ajustes» de la partida
- **Definición:** ventana emergente de la pantalla de combate (botón «Ajustes» en lo alto de la columna de la iniciativa) que reúne los conmutadores: sonido, deshacer movimiento ([[DEC-053]]), zona de peligro, «Jugada de la IA», «IA juega por mí» y la leyenda de iconos. Los atajos P (zona de peligro) y H (leyenda) funcionan sin abrirlo ([[DEC-092]]).
- **Sinónimos detectados:** menú de ajustes del juego (Miki), controles sobre la barra de unidad de tiempo (Miki, por su sitio anterior).
- **No confundir con:** ajuste de unidad (`ajustesUnidad` de La Senda) ni la barra de acciones.

### Mapa de la senda
- **Definición:** grafo de paradas del acto en curso, con un icono por tipo de parada y los caminos con sus tramos de marcha ([[ESP-011]] §5.5). Desde [[DEC-084]] ocupa todo el ancho y el detalle de la parada va debajo.
- **Sinónimos detectados:** mapa (en La Senda, fuera del combate).
- **No confundir con:** tablero (el campo de una batalla, que Miki también llama «mapa») ni mapa Tiled.

### Medidor del tramo
- **Definición:** barra de la cabecera de combate que se llena con las UT de la batalla de 0 a `reloj.utPorTramo`; al llenarse se gasta un tramo y sube el contador de tramos gastados ([[ESP-011]] §5.1).
- **Sinónimos detectados:** reloj de arena (nombre de la primera redacción), medidor de UT.

### Inventario de reliquias
- **Definición:** pantalla con todas las reliquias, pactos y maldiciones de la senda en tres estados: las que lleva la compañía, las descubiertas (vistas alguna vez en cualquier senda, guardadas en la crónica) y las sin descubrir (solo la silueta de su clase) ([[ESP-011]] §5.4).
- **Sinónimos detectados:** estantes de reliquias, reliquia descubierta, reliquia sin descubrir.

### Previsualización de ascenso
- **Definición:** en la pantalla de ascenso, la lista del antes y el después de todo lo que depende del atributo ofrecido (armas, hechizos, PV, PM, acierto contra el rival tipo), calculada por el núcleo de La Senda; el cliente solo la pinta ([[DEC-079]]).
- **Sinónimos detectados:** «qué cambia», antes → después.
- **No confundir con:** previsualización de ejército (la del lobby).

### Cesta del mercado
- **Definición:** (retirada por [[DEC-088]]) lista de lo elegido en un mercado de la senda con el total y las provisiones que quedarían ([[ESP-011]] §5.8). Desde el 2026-12-01 no existe: cada compra se aplica al momento y no se deshace.
- **Sinónimos detectados:** cesta.

### Cartucho isométrico
- **Definición:** dirección de arte elegida para La Senda: pixel art de 16 bits, mundo en diorama isométrico, ventanas de marco azul marino con esquinas doradas, tablero flotante con cortado infinito, fondo discreto y ventanas flotantes en combate ([[DEC-086]]).
- **Sinónimos detectados:** look&feel (Miki), estilo cartucho.
- **No confundir con:** vista isométrica (solo la proyección del tablero, [[DEC-020]]).

### Cortado infinito
- **Definición:** borde del tablero isométrico que cae en vertical hacia la oscuridad, como un bloque de tierra flotante; se usa en el despliegue y en el combate ([[DEC-086]]).
- **Sinónimos detectados:** cortado.

### Aro de veteranía
- **Definición:** peana elíptica que se dibuja bajo los pies de una mini en el tablero y marca su rango (1 a 6) por material y número de tachones (rangos 1-3) o estrellas (rangos 4-6); no lleva colores de bando. En las pantallas sustituye a la peana de bando (DEC-091) ([[DEC-090]]).
- **Sinónimos detectados:** aro, detalle de veteranía, anillo de rango.
- **No confundir con:** el anillo dorado liso de la unidad activa, ni con la peana de bando del sprite procedural.

### Tela de bando
- **Definición:** prenda grande de la mini (tabardo, capa, túnica, capucha, campo del escudo) pintada del color del bando: carmesí en el original generado y azul en el derivado por programa. Es lo único rojo de la mini ([[DEC-089]]).
- **Sinónimos detectados:** color de bando, variante de color.

### Sprite ancla
- **Definición:** el sprite del Soldado, ya validado, que se adjunta como referencia al generar todas las demás minis para igualar escala, ángulo, contorno y densidad de píxel ([[DEC-089]]).
- **Sinónimos detectados:** ancla.

### Inventario de assets
- **Definición:** lista de todos los assets gráficos del juego con su descripción (el prompt), su checklist de validación y sus datos de producción, en `okf/arte/assets/inventario/`; sus descripciones se puntúan y mejoran antes de generar ([[DEC-089]]).
- **Sinónimos detectados:** inventario de assets gráficos, inventario.

### Mini
- **Definición:** figura de cuerpo entero de una unidad, es decir, su sprite ([[DEC-087]]); hay un modelo por unidad del catálogo y por unidad rival de La Senda, cada uno en los bandos que necesita.
- **Sinónimos detectados:** modelo de mini, miniatura, sprite de unidad.
- **No confundir con:** unidad (la pieza de juego con atributos) ni retrato.

### Arte de respaldo
- **Definición:** el arte procedural (DEC-039) que el cliente pinta cuando un asset de pixel art falta o no carga; en el tablero sustituye pieza a pieza y en una escena compuesta, la escena entera (DEC-091).
- **Sinónimos detectados:** respaldo procedural, fallback.
- **No confundir con:** el **Sprite ancla**, que fija la escala de los assets.

### Intención enemiga
- **Definición:** lo que hará un rival de la IA en su próxima activación (objetivo, acción y daño), calculado con su misma decisión; se ve en la línea de tiempo y con una marca sobre la unidad amenazada ([[DEC-098]]). Cuenta lo que resuelve la pila antes de su turno, como el veneno; si el rival cae antes de actuar, su intención es «cae» y no lleva pastilla ([[DEC-122]]).
- **Sinónimos detectados:** intención del rival, qué va a hacer el enemigo.
- **No confundir con:** «Intención» como mensaje del cliente al servidor.

### Parte del turno rival
- **Definición:** resumen compacto, generado de los eventos, de lo que hicieron los rivales entre dos activaciones del jugador; sale en la columna derecha y se cierra con ×, Escape o al actuar ([[DEC-099]]).
- **Sinónimos detectados:** resumen del turno de la IA.
- **No confundir con:** parte de batalla (resumen al acabar la batalla en La Senda).

### Reproducción sincronizada
- **Definición:** la interfaz de combate avanza con lo que el tablero ya ha animado, de modo que barras, paneles y línea de tiempo cambian cuando se ve el golpe ([[DEC-099]]).
- **Sinónimos detectados:** animación sincronizada.

### Ayudas
- **Definición:** interruptores de información al jugador en `reglas.json` (p. ej. `intencionRival`), separados de las reglas de juego ([[DEC-098]]).
- **No confundir con:** conjunto de reglas (v1/v2).

### Conmutador de fuente
- **Definición:** el token `--pd-fuente-ui` de `tokens.css` que fija la fuente de toda la interfaz y del tablero; hoy Atkinson Hyperlegible con cifras tabulares; apuntarlo a `--pd-fuente-pixel` vuelve a la pixelada ([[DEC-101]]).
- **Sinónimos detectados:** fuente estándar.

### Sombra de la acción
- **Definición:** fila discontinua «Tu acción te pondrá aquí» de la cola de turnos, que marca dónde quedará la unidad activa tras la acción señalada ([[DEC-102]]).
- **No confundir con:** el fantasma de la línea de tiempo predictiva ([[DEC-048]]), su versión anterior.

### Estados en esta batalla
- **Definición:** sección de la ficha de La Senda, abierta desde el combate, con los estados alterados activos de la unidad y qué hacen ([[DEC-103]]).

### Diorama de la compañía
- **Definición:** escena isométrica de «Elige tu compañía» que muestra las minis de la compañía elegida, su oro y su descripción ([[DEC-110]]).

### Previsión de la marcha
- **Definición:** avisos junto a «Marchar» calculados por el núcleo (`previewMarch`): día que se cierra y si será perfecto y quién llega mermado ([[DEC-112]], sustituida por [[DEC-137]] en lo del plazo y la vigilia).

### Progreso del día perfecto
- **Definición:** indicador en la placa del acto del mapa de cuánto falta para cerrar el día como perfecto, con la misma regla que el cierre del día ([[DEC-112]]).

### Desglose de la puntuación
- **Definición:** reparto de los puntos de una senda o del reto diario por concepto, visible al terminar ([[DEC-113]], [[DEC-114]]).

### Motivo del fallo
- **Definición:** razón concreta, dada por el núcleo (`puzzleFailure`), por la que se ha fallado un puzle ([[DEC-115]]).

### Reglas de La Senda
- **Definición:** reglas generadas de la configuración de La Senda, visibles en la pestaña «La Senda» de la enciclopedia y en un popup único con buscador ([[DEC-117]]).

### Tono del evento
- **Definición:** clasificación de un evento de la senda según lo que da y lo que quita ([[DEC-130]]): **negativo** (solo quita), **positivo** (solo da) o **gris** (da y quita). En una encrucijada se mide opción a opción (gris: cada opción da y quita en la misma decisión); en un encuentro se mide en conjunto, porque puede no tener decisión. Reparto objetivo: encrucijadas 20 % negativas, 20 % positivas y 60 % grises; encuentros 70 % negativos, 25 % grises y 5 % positivos.
- **Sinónimos detectados:** tono del encuentro, eventos malos, buenos y grises; eventos negativos, positivos y grises.

### Zona útil
- **Definición:** parte del escenario de combate que no tapan las ventanas fijas (chip de la batalla, menú de acciones, registro y columna derecha). La cámara encuadra y sigue la acción dentro de ella ([[DEC-121]]).
- **Sinónimos detectados:** —
- **No confundir con:** zona de peligro (casillas que los rivales pueden atacar).

### Senda larga
- **Definición:** La Senda con actos de 12 etapas más el jefe, unas 39 paradas en total ([[DEC-118]], [[DEC-123]]). Sustituye a los actos de 4 etapas.
- **Sinónimos detectados:** actos tres veces más largos.
- **No confundir con:** ascensión (dificultad, no longitud).

### Curación que cuenta
- **Definición:** curación sujeta al límite de curaciones por acto (como mucho 2): la parada de campamento y el botín «Vendas». Los descansos al raso, la cura del mercado, la del jefe y la de los encuentros no cuentan. Es configurable en senda.json (curaciones.cuentan) y está pendiente de confirmar por Miki ([[DEC-124]]).
- **Sinónimos detectados:** curación (en «una curación por acto»).
- **No confundir con:** descanso al raso (sigue curando, pero menos).

### Límite de curaciones
- **Definición:** máximo de curaciones que cuentan por acto. Lo garantiza el generador: todo camino pasa por exactamente un campamento, y «Vendas» solo se ofrece si todavía cabe contando los campamentos que quedan por delante (reserva de curaciones) ([[DEC-124]]).
- **Sinónimos detectados:** —
- **No confundir con:** cura del mercado.

### Curva de presupuesto por acto
- **Definición:** cómo crece el presupuesto de los rivales en la senda larga: una base, un salto por acto y un pequeño incremento por etapa, en lugar de +3,4 por parada ([[DEC-125]]).
- **Sinónimos detectados:** escalado por acto.
- **No confundir con:** refuerzo diario (crece con los días).

### Objetivo reescalado
- **Definición:** objetivo de un indicador de calibración ajustado a la longitud de la senda larga ([[DEC-126]]).
- **Sinónimos detectados:** —
- **No confundir con:** desviación aceptada (DEC-074).

### ACTOS_DISTINTOS
- **Definición:** aviso que se da al abrir una senda guardada cuyos actos tienen otra longitud que la configuración actual. La senda no se carga ni se borra ([[DEC-123]]).
- **Sinónimos detectados:** —
- **No confundir con:** senda corrupta.

### Recompensa de la batalla
- **Definición:** provisiones que da ganar una batalla de La Senda: base, bono de rapidez, reliquias y botín nocturno. El núcleo la calcula con la misma fórmula que la resolución real, y se anuncia en el despliegue y en el chip de la batalla ([[DEC-128]]).
- **Sinónimos detectados:** recompensa prevista.
- **No confundir con:** puntuación de la senda.

### Bono de rapidez
- **Definición:** parte de la recompensa de la batalla que se conserva si se gana antes de cierto número de UT ([[DEC-128]]).
- **Sinónimos detectados:** bono por UT.
- **No confundir con:** día perfecto.

### Riesgo al caer
- **Definición:** lo que le pasa a una unidad si cae en la batalla: en modo clásico, una cicatriz o la muerte si ya tiene las cicatrices llenas; con muerte permanente, la muerte. La unidad en riesgo de muerte lleva una calavera en el despliegue ([[DEC-128]]).
- **Sinónimos detectados:** aviso de muerte.
- **No confundir con:** intención enemiga.

### Marca de participación
- **Definición:** señal en la cola de turnos de la unidad que ya cumple la regla de participar en la batalla ([[DEC-128]]).
- **Sinónimos detectados:** —
- **No confundir con:** experiencia ganada.

### Bando azul / bando rojo
- **Definición:** nombre de los bandos en los textos de la interfaz: azul el jugador y rojo el rival ([[DEC-129]]).
- **Sinónimos detectados:** bando A / bando B (no se usan en textos de la interfaz).
- **No confundir con:** tela de bando (la pieza gráfica).

### Conjunto de reglas
- **Definición:** paquete conmutable de mecánicas de combate declarado en `packages/content/data/reglas.json` ([[DEC-096]], [[ESP-013]] §7). Hay dos: «v1» (las reglas originales, íntegras) y «v2» (el núcleo del daño v2). El conjunto activo es un valor (`activo`), viaja dentro del catálogo derivado (`catalog.rules.reglas`) y cambia su hash; volver a v1 es cambiar ese valor.
- **Sinónimos detectados:** ruleset, reglas v1, reglas v2, conmutador de reglas.
- **No confundir con:** el **Catálogo** (los datos de unidades y armas, que no se tocan) ni con la versión del guardado de La Senda.

### Pieza (de un conjunto de reglas)
- **Definición:** cada parte de un conjunto de reglas que se puede activar o apagar por separado: D-1 (daño sin tirada de impacto), D-2 (crítico condicional), D-3 (reescala y fórmula única) y P-03 (refuerzo diario).
- **Sinónimos detectados:** D-1, D-2, D-3, P-03.

### Crítico condicional
- **Definición:** con el conjunto de reglas v2, el único **Crítico**: no sale de una tirada, sino de algo visible antes de golpear (el golpe es el impacto de un **Ataque preparado**, el objetivo tiene un **Estado alterado** perjudicial o el atacante recibe un **Apoyo** ofensivo). Las condiciones no se acumulan y no existe el **Roce** ([[DEC-096]], [[ESP-013]] §3).
- **Sinónimos detectados:** crítico visible, crítico sin tirada.
- **No confundir con:** el **Crítico** por tirada de las reglas originales.

### Escala de PV
- **Definición:** PV máximos que da cada punto de VIT. Con las reglas originales es la misma que la escala de daño (× 100, [[DEC-018]]); con la pieza D-3 son dos números distintos del conjunto de reglas (`escala.pv` y `escala.dano`).
- **Sinónimos detectados:** escala de vida, pvScale.
- **No confundir con:** la escala de daño (`damageScale`), que convierte el daño de la fórmula en PV.

### Refuerzo diario
- **Definición:** regla de La Senda que sube la vida de las unidades rivales un porcentaje por cada día pasado desde el segundo ([[DEC-097]], [[ESP-013]] §6). Tiene parámetros propios en `senda.json › rivales.refuerzoDiario` y código aislado, y se suma al escalado del presupuesto rival por día ([[DEC-072]]).
- **Sinónimos detectados:** P-03, refuerzo de los enemigos, «los enemigos son más poderosos».
- **No confundir con:** el escalado del presupuesto por día ([[DEC-072]]), que da más o mejores rivales, no más vida.

### Tier
- **Definición:** calidad de una reliquia: S, A, B o C, de mejor a peor ([[DEC-133]]). Cuanto más bajo, más frecuente es que un evento de la senda la dé o la quite. Una reliquia de Tier S solo se gana superando una prueba o un combate. Mientras no se clasifiquen, todas las reliquias son de Tier B.
- **Sinónimos detectados:** calidad de la reliquia.
- **No confundir con:** rango (veteranía de una unidad) ni clase de la reliquia (reliquia, pacto o maldición).

### Prueba
- **Definición:** tirada difícil dentro de una encrucijada, con modificadores por unidades, enseñanzas y reliquias de la compañía, que da acceso a un premio mayor, como una reliquia de Tier alto ([[ESP-014]] §3).
- **Sinónimos detectados:** —
- **No confundir con:** caso de test ni combate (la batalla especial que lanza una opción de encrucijada).

### Tirada del evento
- **Definición:** sorteo con 2 o 3 resultados, cada uno con su probabilidad oculta, su texto y sus efectos, que resuelve un encuentro o una opción de encrucijada ([[DEC-132]], [[ESP-014]] §4). Las unidades, enseñanzas y reliquias de la compañía pueden modificarla. Toda opción que pueda hacer perder algo la lleva siempre ([[DEC-135]]).
- **Sinónimos detectados:** tirada.
- **No confundir con:** tirada de combate.

### Coste de la opción
- **Definición:** lo que el jugador paga al elegir una opción de encrucijada, antes de cualquier tirada: provisiones, tramos, una reliquia, una unidad o su ausencia ([[DEC-132]]).
- **Sinónimos detectados:** precio.

### Bendición
- **Definición:** estado positivo temporal de una unidad de la compañía, espejo de la aflicción; dura un número de batallas ([[DEC-134]], [[ESP-014]] §5). Término propuesto, pendiente de Miki.
- **Sinónimos detectados:** estado positivo.
- **No confundir con:** aflicción (negativa), cicatriz positiva (permanente) ni estado alterado (dentro de una batalla).

### Ausencia
- **Definición:** una unidad sale de la compañía durante un número de paradas o de tramos y vuelve sola; es un coste elegido, no un castigo del azar ([[DEC-134]]).
- **Sinónimos detectados:** perder la mini durante medio día, salir de la compañía unos nodos.
- **No confundir con:** expulsión (la unidad se va para siempre) ni reserva (está en la compañía y no se despliega).

### Trasfondo
- **Definición:** el mundo y la historia en que ocurre el juego. PerfectDay usa el de «Prelude»: Velmora y la Marca de Grisvalle ([[DEC-131]], [[LORE-001]]).
- **Sinónimos detectados:** lore, background, transfondo.

### Lámina y viñeta
- **Definición:** las dos ilustraciones de un evento de la senda ([[ESP-014]] §7): la lámina es la escena amplia de una encrucijada; la viñeta, el motivo único y nocturno de un encuentro.
- **Sinónimos detectados:** imagen del evento, arte del evento.


### Piso (del mapa de la senda)
- **Definición:** cada fila del mapa de un acto en el diseño de [[ESP-015]] §4 ([[DEC-138]]). La compañía juega un nodo por piso; un acto tiene entre 20 y 30 pisos y después el jefe. Los caminos suben de piso en piso y se cruzan.
- **Sinónimos detectados:** —
- **No confundir con:** etapa (la columna del mapa actual, de la que se elige una parada) ni parada o nodo (lo que hay en cada piso).

### Reliquia de encargo
- **Definición:** reliquia sin efecto propio que solo sirve para entregarse en un evento de cadena; no sale en sorteos, no se vende y no se pierde. La primera es el Metal especial de la cadena de Dunna ([[DEC-141]]).
- **Sinónimos detectados:** —
- **No confundir con:** reliquia de Tier A (el Metal especial es de Tier A solo como valor narrativo).

### Pieza legendaria
- **Definición:** objeto de una unidad concreta, no de la compañía: se pierde si la unidad deja la compañía y no entra en sorteos ni trueques. Las dos primeras, el arma y la armadura de Dunna, tiran el daño dos veces y se quedan con el mejor resultado para su portador ([[DEC-141]]).
- **Sinónimos detectados:** arma legendaria, armadura legendaria.
- **No confundir con:** reliquia (de la compañía entera) ni Pieza (de un conjunto de reglas).
