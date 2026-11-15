---
id: ANA-B
type: doc
title: Análisis B — motor de ejecución, IA y red del cliente PerfectDay (2015)
status: vigente
tags: [ingenieria-inversa, arquitectura, multijugador, xmpp, ia, swing]
relations:
  related: [ANA-A, ANA-000, ANA-001, ANA-002, ANA-007, ANA-009, ANA-010, ANA-011]
---

# Análisis B — Motor de ejecución, IA y comunicación/multijugador

**Alcance.** `PerfectDay_Client` (hilos, núcleo de eventos, factorías, IA, comunicación, UI "dummy", autoplay, assets, pom). Para entender el arranque y el *handshake* multijugador se leyó también la parte de comunicación del lanzador `PerfectDayGame/PerfectDay_DashBoard` (fuera del alcance del cliente pero imprescindible: es quien crea la partida).

**Convención de rutas.**
- Sin prefijo → relativo a `PerfectDay_Client/src/main/java/`.
- `DB:` → `PerfectDayGame/PerfectDay_DashBoard/src/main/java/`.
- `DATA:` → `PerfectDay_MinisDatabase/src/main/data/`.
- `(inferido)` = deducción razonada no verificada ejecutando (trabajo de solo lectura, sin builds).

---

## 1. Resumen

- **Qué es.** Cliente Java 6 / Swing (≈10 kLOC en alcance) de un juego táctico por turnos **sin turnos fijos**: el orden de actuación lo marca una **pila de activación** ordenada por **unidades de tiempo (UT)**. Cada acción cuesta UT y la siguiente activación del mini se reprograma en `tiempo_actual + coste`.
- **Arquitectura de ejecución.** Tres **ThreadGroups** (`DashBoard`, `Kernell`, `GraphicsEngine`) se usan como *contenedores de contexto*: `Game.getGame()`, `EventManager.getInstance()` y `Game.getPerfectDayGUI()` resuelven el objeto preguntando a qué ThreadGroup pertenece el hilo actual (`logicengine/core/Game.java:93-112`, `logicengine/core/event/manager/EventManager.java:83-101`). Un **bucle de eventos** (`EventManagerRunnable`) procesa una cola de `Event` con **processors** según tipo y fase (`REQUEST`/`RESPONSE`).
- **Multijugador.** 2 jugadores, **host-autoritativo** (el que lanza el reto es el "servidor"; el otro es "cliente"). Transporte **XMPP sobre Google Talk** (`talk.google.com:5222`, cableado en código) con **Smack 3.0.4**. Cada mensaje de juego es un `<message type="chat">` con una *property* Jive (`game-message` o `conf-perfectday-game`) que contiene XML de **XStream** de un `PerfectDayMessage`, que a su vez lleva el `Event` serializado con XStream (doble XML).
  - El servidor resuelve **combate y dados** (`MasterRoll`) y la **programación de turnos**, y emite *comandos de resultado* (`CombatResolutionCommand`, `SetDamageCommand`). Los clientes **replican el estado** aplicando eventos `RESPONSE`.
  - El servidor **confía** en los movimientos, el coste de turno y el "¡A por ellos!" del cliente (no valida).
- **¿Funcionaba?** El modo **un jugador** con IA sí funcionaba (es el camino con menos piezas). El **multijugador estaba a medias**: el *handshake* existe y está completo de punta a punta, pero hay **errores bloqueantes o de desincronización**:
  - pop "a ciegas" de la pila;
  - procesamiento concurrente de mensajes, que puede reordenarlos;
  - el fin de partida nunca llega al cliente;
  - los hechizos rompen el hilo de eventos;
  - los estados no se replican;
  - no hay gestión de desconexión;
  - el chat en partida no existe.

  Hoy además está **muerto por dependencia externa**: Google cerró el XMPP de Talk a terceros.
- **IA.** "SimpleBrain": arquitectura modular (Game/Motion/Action brain, configurable por *properties*) con una sola implementación trivial: acercarse al enemigo más cercano y atacar con la acción primaria al enemigo con menos vida.
- **UI.** Ventana Swing "PerfectDay Suite de pruebas": tablero 30 px/casilla dibujado con primitivas, panel de pila de activación (5 próximos), barra de coste de UT, ficha del mini y botones *Mover / ataque primario / ataque secundario / ¡A por ellos! / Esperar*.
- **Deuda.** ThreadGroup como *service locator*, `wait/notify` frágil, un hilo nuevo por comando, colecciones no sincronizadas, `System.exit(0)` en factorías, XStream deserializando datos de red (RCE), dependencias de 2007-2008 y repositorios Maven muertos.

---

## 2. Arquitectura

### 2.1 Capas y módulos

| Capa | Paquetes | Rol |
|---|---|---|
| Lanzador / lobby (fuera del cliente) | `DB:org/perfectday/dashboard/**`, `DB:org/perfectday/gamebuilder/**` | `Main`, login XMPP, *WarRoom* (roster + chat), construcción de partida mediante autómatas (`GameBuilderServer/Client/OnePlayer`). |
| Orquestación de hilos | `org/perfectday/threads/**`, `org/perfectday/core/threads/**`, `org/perfectday/dashboard/threads` | `PerfectDayThreadGroup` (CommandRunner + EventRunner), `KernellThreadGroup`, `DashBoardThreadGroup` (singleton), `GraphicsEngineThreadGroup`. |
| Núcleo lógico | `logicengine/core/**` | `Game` (estado global de partida), `EventManager` + processors, factorías (`industry`), `Player`, `Configuration`, azar (`MasterRoll`) e IDs (`MasterReferenceObject`). |
| Reglas (otro analista) | `logicengine/model/**`, `combat/**`, `movement/**`, `missions/**` | Minis, acciones, pila de activación, combate, movimiento, misiones. |
| IA | `logicengine/brain/**` | `Brain` → `SimpleBrain`. |
| Comunicación | `communication/**`, `message/**` | `PlugCommunication` (abstracción del transporte), `XMPPPluginsCommunicator`, `OnePlayerPlugCommunication`, `MasterCommunication` (Event ↔ mensaje). `message/**` es código muerto. |
| Presentación | `main/dummyengine/**`, `graphicsengine/**`, `infomation/Journalist` | UI Swing "dummy" (`GraphicsEngine`); `GatewayEngine` es la interfaz para el motor 3D, implementada en otro módulo (`PerfectDayGame/PerfectDay_IEngine`). |
| Replay | `es/bitsonfire/perfectday/autoplay/**` | Esqueleto de guardado/reproducción, no funcional. |

### 2.2 Diagrama de componentes

```mermaid
flowchart LR
  subgraph DashBoardTG["ThreadGroup DashBoard (singleton)"]
    Main[DB: Main] --> MainMenu
    Login[DB: LoginPanel<br/>Smack XMPPConnection]
    WarRoom[DB: WarRoom<br/>roster + ChatPanel]
    MCL[DB: MessageChatListener]
    GB[DB: GameBuilderServer/Client/OnePlayer<br/>autómata de construcción]
    GBC[DB: GameBuilderCommunicator]
  end
  subgraph KernellTG["ThreadGroup Kernell"]
    CR[CommandRunner<br/>1 hilo por Command]
    EMR[EventManagerRunnable<br/>bucle de eventos]
    EM[EventManager<br/>cola + 11 processors]
    Game[(Game<br/>players, BattelField,<br/>ActivationStack)]
    MC[MasterCommunication]
    Brain[SimpleBrain]
    Fact[industry/* factorías]
  end
  subgraph GraphicsTG["ThreadGroup GraphicsEngine"]
    DGE[DummyGraphicsEngine JFrame]
    JBF[JBattelField]
    ASP[ActivationStackPanel]
    UTC[UnitTimeComponent]
  end
  XMPP[(Google Talk XMPP<br/>talk.google.com:5222)]
  Data[(PerfectDay_MinisDatabase<br/>*.properties)]

  Login --- XMPP
  WarRoom -- Chat --> XMPP
  XMPP -- message --> MCL
  MCL -- conf-perfectday-game --> GBC --> GB
  MCL -- game-message --> CR
  GB -- buildKernellThreadGroup --> KernellTG
  GB -- buildGraphicsEngineThreadGroup --> GraphicsTG
  CR --> EM
  EMR --> EM --> Game
  EM -- sendEvent --> MC -- XMPPPluginsCommunicator(chat) --> XMPP
  EM --> Brain
  Fact --> Data
  DGE -- sendEventToKernell(Command) --> CR
  EM -- getPerfectDayGUI().redraw/activateMini --> DGE
```

### 2.3 Hilos y su rol

| Hilo | Creado en | Rol |
|---|---|---|
| `DashBoard-Main` | `DB:org/perfectday/dashboard/Main.java:63` | Lanza `MainMenu`. Toda la UI del lobby se crea desde un hilo del grupo DashBoard. |
| `<grupo>EventRunner` | `threads/PerfectDayThreadGroup.java:33-34` | Ejecutor serie de `EventCommand`. **Nunca se usa** (no hay `EventCommand` concretos) y `EventRunner.sendCommand` hace `notifyAll()` sin poseer el monitor (`threads/EventRunner.java:31-34`). |
| `<grupo>` (CommandRunner) | `threads/PerfectDayThreadGroup.java:35-36` | Desapila `Command` y **lanza un hilo nuevo por comando** (`threads/CommandRunner.java:59-63`). Hace *polling* con `wait(2000)`. |
| `Kernell-EventManger` | `core/threads/KernellThreadGroup.java:135,174` | **Bucle principal real**: `EventManagerRunnable.run()` (`logicengine/core/event/manager/EventManagerRunnable.java:49-69`). |
| `Kernell-core` (solo servidor) | `core/threads/KernellThreadGroup.java:136-168` | Inicializa la pila de activación, espera activamente (`wait(1000)`) a que estén apiladas N activaciones y llama a `game.nextAccident()` una vez. Después muere: el resto del bucle lo encadenan los processors. |
| `Command:<Clase>` | `threads/CommandRunner.java:62` | Hilos efímeros: `PutEventCommand`, `DoActionCommand`, `GoForAllCommand`, `MessageReceiveCommand`, `AddMiniFieldAccessCommand`. |
| Hilo anónimo del grupo Graphics | `main/dummyengine/threads/GraphicsEngineThreadGroup.java:47-56` | Solo hace `setVisible(true)` del JFrame. |
| EDT de Swing / hilos de Smack | JVM / Smack | Generan las entradas del usuario y de la red. Llaman a `DashBoardThreadGroup.sendEventToKernell`, que **solo enruta si el hilo pertenece a DashBoard o Kernell** y si no **descarta en silencio** (`dashboard/threads/DashBoardThreadGroup.java:26-34`). El sistema funciona solo si el EDT y los hilos de Smack heredan el grupo DashBoard, porque se crearon desde `DashBoard-Main` (inferido; el comportamiento depende de la versión de la JVM). |

### 2.4 Bucle principal (servidor / un jugador)

No hay *game loop* con *tick*: es un **encadenamiento de eventos** en el que el `RESPONSE` de cada evento terminal llama a `Game.nextAccident()`.

1. `Game.initializedActivationState()` encola un `PutActionEvent(REQUEST)` por mini con `UT = 10 - iniciativa` (`logicengine/core/Game.java:457-470`).
2. `Kernell-core` espera hasta que `stack.size() == nº minis` (`core/threads/KernellThreadGroup.java:152-162`) y llama a `nextAccident()`.
3. `Game.nextAccident()` (`logicengine/core/Game.java:141-155`):
   1. Comprueba la misión. Si se cumple, muestra el ganador y cierra la ventana, **pero no hace `return`** y sigue desapilando (`:143-147`).
   2. Hace `pop()` del siguiente `Accident` y fija `actualTime`.
   3. Llama a `accident.doAccidentWithEvent(game)`, que encola un evento: `ActivationEvent`, `OffensiveActionEvent`, `ActivationStateEvent`, `ClearStateEvent` o `CastSpellEvent` (`logicengine/model/activationstack/accidents/Activation.java:120-127`, `OffensiveAction.java:92-97`, `model/state/accident/*`, `model/spells/accident/CastSpellAccident.java:47-52`).
4. Los processors de fin (`EndTurnProcessor`, `OffensiveActionProcesor`, `ActivationStateProcessor`, `ClearStateProcessor`) vuelven a llamar a `nextAccident()` en el servidor.

En el **cliente** remoto nunca se llama a `nextAccident()`: solo replica.

### 2.5 Flujo de un comando del jugador (movimiento + ataque), modo un jugador o host

```mermaid
sequenceDiagram
  autonumber
  participant U as Usuario (EDT)
  participant UI as DummyGraphicsEngine / JBattelField
  participant CR as CommandRunner (Kernell)
  participant T as Hilo Command:*
  participant EM as EventManager (cola)
  participant EL as EventManagerRunnable
  participant P as Processors
  participant G as Game / BattelField / ActivationStack
  participant MC as MasterCommunication
  U->>UI: click "Mover" (bMover)
  UI->>UI: showAccesibleCeldForMove (MasterMovement.getNearbyField)
  U->>UI: click casilla resaltada
  UI->>CR: sendEventToKernell(PutEventCommand(MovedMiniEvent))
  CR->>T: new Thread(command).start()
  T->>EM: addEvent(MovedMiniEvent REQUEST) + eventWaitTest()
  EL->>P: MoveMiniProcessor.eventRequest
  P->>G: mueve ocupante, quita/aplica apoyos, calcula UT
  P->>EM: addEvent(RESPONSE)
  EL->>P: MoveMiniProcessor.eventResponse
  P->>MC: sendEvent (si servidor) → al rival
  P->>G: turnTime += utMoved
  P->>UI: redraw()
  U->>UI: "ataque_primario" + click en enemigo
  UI->>CR: sendEventToKernell(DoActionCommand)
  CR->>T: hilo nuevo
  T->>EM: CombatActionMini.doAction → addEvent(CombatEvent REQUEST)
  T->>EM: addEvent(EndTurnEvent REQUEST) + eventWaitTest()
  EL->>P: CombatProcessor.eventRequest (servidor): rango, InstanceCombat, dados (MasterRoll), muertos
  P->>EM: addEvent(Combat RESPONSE); MC.sendEvent
  EL->>P: EndTurnProcessor.eventRequest → RESPONSE
  EL->>P: CombatProcessor.eventResponse → Journalist.infoCombat (diálogo MODAL; bloquea el bucle)
  EL->>P: EndTurnProcessor.eventResponse
  P->>G: nueva Activation(actualTime+ut) en la pila; MC.sendEvent(PutActionEvent RESPONSE)
  P->>G: Game.nextAccident() → siguiente ActivationEvent
```

---

## 3. Sistema de eventos y comandos

### 3.1 Modelo

- `Event` abstracto con `EventType {REQUEST, RESPONSE}` (`logicengine/core/event/Event.java:14-53`). `generateEventResponse()` por defecto **muta el propio evento** a `RESPONSE` y lo devuelve (`:48-53`); ninguna subclase lo sobreescribe.
- `EventManager` mantiene una `ArrayList<Event>` **no sincronizada** (`EventManager.java:48,79-81`) y despacha con cadenas de `instanceof` (`:131-206`). Al no ser `else if`, si una clase heredara de dos ramas se procesaría dos veces.
- `EventManagerRunnable.run()` (`EventManagerRunnable.java:49-69`) drena la cola y luego hace `wait()` sin *timeout*:
  - sin `try/catch` alrededor del procesado, de modo que **una excepción en un processor mata el hilo de eventos** y la partida se congela;
  - tiene una **ventana de *lost wake-up*** entre comprobar la cola vacía (`:52`) y `wait()` (`:62`).
- `Command` (en `threads/`) es un `Runnable` que captura `Throwable` (`threads/Command.java:22-29`). No confundir con `logicengine/model/command/**` (`MovementCommand`, `CombatResolutionCommand`, `SetDamageCommand`, `DeathMiniCommand`, `AddStateCommand`, etc.), que son **registros de resultado** que el servidor envía y el cliente aplica con `CommandConsumer`.

### 3.2 Tipos de evento y processors

| Evento | Productor | Processor | REQUEST | RESPONSE |
|---|---|---|---|---|
| `PutActionEvent` (apila `Activation`) | `Game.initializedActivationState` (`Game.java:463-466`); `EndTurnProcessor` lo envía ya como RESPONSE (`EndTurnProcessor.java:59-62`) | `PutActivationProcessor` | Log "no debe existir un request" y pasa a RESPONSE (`PutActivationProcessor.java:26-31`) | El servidor lo reenvía al rival. Ambos hacen `stack.put` y `redraw` (`:34-44`). |
| `ActivationEvent` (le toca a un mini) | `Activation.doAccidentWithEvent` | `ActivationProcessor` | Solo el servidor: pasa a RESPONSE (`ActivationProcessor.java:35-47`) | El servidor lo reenvía. El cliente hace **pop ciego** de su pila (`:56-59`). Si el mini es local: lo selecciona en la UI; si además es IA, ejecuta el cerebro, espera 1,5 s y encola `EndTurnEvent` (`:64-95`). |
| `MovedMiniEvent` | `JBattelField.movedMiniMouseEvent` (`main/dummyengine/model/JBattelField.java:155-163`) | `MoveMiniProcessor` | Servidor: mueve, apoyos, UT (`MoveMiniProcessor.java:33-55`). Cliente: lo convierte en RESPONSE y lo envía sin mover (`:56-60`). | Mueve si es cliente o mini remoto. El servidor reenvía. Si el mini es local suma la UT a `turnTime` (`:71-98`). |
| `CombatEvent` | `CombatActionMini.createCombat` (`logicengine/model/minis/action/combat/CombatActionMini.java:71-75`) | `CombatProcessor` | Servidor: resuelve el combate inmediato o apila un `OffensiveAction` si es preparado, y envía RESPONSE con comandos (`CombatProcessor.java:45-66`). Cliente: envía el REQUEST al servidor. | Servidor: `Journalist.infoCombat`. Cliente: `CommandConsumer.process` + informe (`:69-82`). |
| `OffensiveActionEvent` (ataque preparado que vence) | `OffensiveAction.doAccidentWithEvent` | `OffensiveActionProcesor` (extiende `CombatProcessor`) | Servidor: comprueba el alcance, resuelve y envía (`OffensiveActionProcesor.java:29-48`) | Servidor: informe y `nextAccident`. Cliente: pop ciego + comandos (`:51-69`). |
| `EndTurnEvent` | UI (`DummyGraphicsEngine.java:107-113,359-366`), `DoActionCommand`, `GoForAllCommand`, IA | `EndTurnProcessor` | Deselecciona. Servidor: RESPONSE local. Cliente: **envía RESPONSE** al servidor (`EndTurnProcessor.java:28-43`). | Solo servidor: nueva `Activation(actualTime + ut)`, la envía y llama a `nextAccident` (`:46-71`). |
| `PutAccidentEvent` | `CombatProcessor.processPreparedCombat`, `StateFactory` | `PutAccidentProcessor` | Servidor: RESPONSE local y envía (`PutAccidentProcessor.java:25-38`) | Ambos: `stack.put(acc)` (`:41-45`). |
| `ActivationStateEvent` (tick de estado, p. ej. veneno) | `StateActivationAccident` | `ActivationStateProcessor` | Servidor: `state.doState`, RESPONSE y envía (`ActivationStateProcessor.java:25-36`) | Servidor: informe y `nextAccident`. Cliente: pop + comandos + **informe duplicado** (`:42` y `:49`). |
| `ClearStateEvent` | `StateClearAccident` | `ClearStateProcessor` | RESPONSE; el servidor envía (`ClearStateProcessor.java:25-35`) | Servidor: quita el estado y `nextAccident`. Cliente: limpia la pila, pero **no** quita el estado del mini (`:38-51`). |
| `CastSpellEvent` | `CastSpellAccident` | `CastSpellsProcessor` | **`UnsupportedOperationException`** (`CastSpellsProcessor.java:17-19`) | Ídem (`:22-24`). Lanzar un hechizo mata el bucle de eventos (inferido). |
| `EndBattleEvent` | **Nadie lo instancia** | `EndBattleProcessor` | Servidor: RESPONSE | `JOptionPane` + `closeGame` (`EndBattleProcessor.java:33-39`). Código muerto. |
| `PDTextEvent`, `InitGameEvent`, `InitializeEvent`, `GameEvent`, `AccidentEvent` base | — | — | Sin processor | Muertos (chat e inicialización por eventos sin implementar). |

`CommandConsumer` solo aplica `CombatResolutionCommand` (daño o muerte) y `SetDamageCommand` (`CommandConsumer.java:75-84`). **`AddStateCommand`, `RemoveStateCommand`, `DeathMiniCommand`, `MovementCommand`, `PreparedCombatCommand` y los de apoyo se ignoran en el cliente**, así que los estados y apoyos no se replican (inferido).

### 3.3 Comandos de hilo (`org/perfectday/threads/commands`)

| Comando | Qué hace |
|---|---|
| `PutEventCommand` | `addEvent` + `eventWaitTest` (`threads/commands/kernell/PutEventCommand.java:31-34`). |
| `DoActionCommand` | `actionMini.doAction(worker, target)` y después `EndTurnEvent(unitTime, worker)` (`DoActionCommand.java:57-62`): **atacar termina el turno**. |
| `GoForAllCommand` ("¡A por ellos!") | Tira `new Random(System.currentTimeMillis()).nextDouble()` **en local** contra `MasterAPorEllos.getNewProbability()`. Si pasa, la UI muestra casillas extra; si falla, `EndTurnEvent` con coste de fallo (`GoForAllCommand.java:50-67`). |
| `MessageReceiveCommand` | `MasterCommunication.receiveMessage` (`MessageReceiveCommand.java:32-34`). |
| `AddMiniFieldAccessCommand` | En el grupo Graphics: `addMiniAccess` + `redraw` (`threads/commands/graphics/AddMiniFieldAccessCommand.java:33-39`). |

---

## 4. Carga de contenido y configuración

### 4.1 Fuente de datos

El contenido vive en el módulo `PerfectDay_MinisDatabase` (dependencia Maven, `pom.xml:93-97`). Se carga por *classpath* con `PDMinisDatabase.class.getResourceAsStream(...)`, así que la clase solo sirve de ancla del JAR (`logicengine/core/configuration/Configuration.java:48-93`). Rutas (`Configuration.java:21-29`): `/data/minis/`, `/data/quest`, `/data/conf/basic-attributes.properties`. El log4j se configura al instanciar `Configuration` desde `assets/log4j.properties` (`:31-39`).

### 4.2 Patrón de factorías (`logicengine/core/industry`)

`IndexFactory` (`IndexFactory.java:28-84`) carga un **índice `.properties`** y funciona en dos modos:
- `indexProperties=false`: `clave = nombre.de.Clase`, guarda el `Class` y `create()` instancia por reflexión. Lo usan `CombatKeepFactory`, `DamageFunctionFactory`, `HitFunctionFactory`, `EffectedFunctionFactory`, `FailEffectFunctionFactory` y `ModifierFactory`.
- `indexProperties=true`: `clave = ruta/a/otro.properties`, guarda el `Properties` y `create()` lo interpreta. Lo usan `MiniFactory`, `WeaponsFactory`, `SpellFactory`, `StateFactory` y `SupportFactory`.

Ante cualquier error de E/S o de clase llama a **`System.exit(0)`** (`:41-50`). Todas son *singletons lazy* no thread-safe.

| Factoría | Índice | Campos del detalle | Notas |
|---|---|---|---|
| `MiniFactory` (core) | `DATA:minis/minis.properties` (Blader, Goliath, Archer, Lancer, Magician, Asassain, Soldier, SoldierX, Druid) | name, atack, defense, strength, resistence, iniciative, vitality, magic_afinity, skill (=movimiento), type (1..6 → MiniType), primary/secondary/conter_atack (arma, `spell.<x>` o NONE), support, cost (`MiniFactory.java:26-40,56-110`) | **Bug**: con una acción secundaria de hechizo se hace `setCaster` sobre `primario` (`:87`), lo que provoca `ClassCastException` si el primario es un arma (p. ej. `DATA:minis/minis/curandero.properties`; Curandero no está en el índice). Existe un segundo `MiniFactory` en `logicengine/model/minis/MiniFactory.java` que añade niveles (`MiniLevel`) y costes: lo usan el DashBoard y `CreateBandDialog`. |
| `WeaponsFactory` | `weapons.properties` (Axe, Cannon, SimpleBlade, SimpleBow, Spear, knift, poisonedKnift, paralizedKnift) | name, combat_keep, affected_area, state, strength, need_preparation, preparation_time, hit_function, damage_function (`WeaponsFactory.java:28-83`) | Sin área ni estado → `CombatActionMini`; con estado → `StateCombatActionMini`; con área → `MultiCombatActionMini` (`:66-74`). |
| `SpellFactory` | `spellsbook.properties` (cura, proyectil_magico) | name, combat_keep, preparation_time, hit_function, effect_function, fail_probability, faileffect_function, affected_area, state, spell_type (0 ofensivo / 1 pasivo), spell_element (0..5), spell_pm_cost (`SpellFactory.java:30-87`) | Devuelve `SpellCastAction`. |
| `StateFactory` | `states.properties` (poisoned, paralized) | type (passive → `PasiveState` atributo±número durante `effect_time`; active → clase por reflexión) (`StateFactory.java:44-60`) | |
| `SupportFactory` | `supports.properties` (blader, shields, fire_weapons) | description, orden (offensive/defensive), type (passive/active), class, influence (combat keep), propagable, modifier, number (`SupportFactory.java:26-37,52-139`) | |
| `CombatKeepFactory` | `combatkeep.properties` (bow, close_combat, spear → clases) | — | Alcance o patrón de casillas. |

`Configuration.getBasicAttribute()` apunta a `basic-attributes.properties` (`SimpleSoldier = 2,2,1,1,2,2,1,3`…), que usa el `MiniFactory` de model (otro analista).

### 4.3 Configuración de partida

No hay fichero de configuración de partida: la construye el **DashBoard**.
- `GameBuilder*` decide el modo (`GameMode {OnePlayer, MultiPlayerServer, MultiPlayerClient}`, `core/threads/GameMode.java:12-16`), los ejércitos (`CreateArmyDialog` con presupuesto en puntos según el `cost` de cada mini), el mapa (`SimpleMapGenerator`), el despliegue (`DashBoardMiniUtilities.showDeployDialog`) y la misión (siempre `new SearchAndDestroyMission(null)`, `DB:org/perfectday/gamebuilder/GameBuilder.java:237`).
- `KernellThreadGroup.buildKernellThreadGroup` (`core/threads/KernellThreadGroup.java:195-228`):
  - crea `Game(battlefield)`;
  - crea dos `Player` con nombres fijos **"Rojo"** (servidor) y **"Azul"** (cliente), ambos con color `Color.BLACK` por defecto (`logicengine/core/player/Player.java:46`), de modo que en multijugador las bandas no se distinguen visualmente salvo que se llame a `setDistingibleObjectBand`;
  - marca `local`/`ia` según el modo (en `OnePlayer`, Azul es IA, `:211-215`);
  - `server = MultiPlayerServer || OnePlayer` (`:222-223`).
- Misiones/quests: `DATA:quest/quests.properties` (Tutorial, Primer contacto, Defensa), cada una con `army_*.properties` (tipo, nivel, nombre, x, y por mini), `battlefield_*`, `description_*` (title, mission=SEARCH_AND_DESTROY, points) e icono. Las carga `DB:org/perfectday/gamebuilder/GameBuilderSelectionQuest.java` (otro analista).
- IA: `assets/brains/brain.properties` fija las clases GameBrain, MotionBrain y ActionBrain.

---

## 5. Multijugador y comunicación

### 5.1 Pila de transporte

| Aspecto | Detalle | Cita |
|---|---|---|
| Librería | Smack **3.0.4** (Jive Software, 2007) | `pom.xml:72-76` |
| Servidor | **`talk.google.com:5222`, servicio `gmail.com`** (cableado) | `communication/XmppPluginsCommunicator/XMPPPluginsCommunicator.java:66`; `DB:org/perfectday/dashboard/gui/LoginPanel.java:131,151,171,191,212` (5 copias del mismo código de login) |
| Identidad | Cuenta Gmail/Google Talk del jugador, contraseña en claro desde `LoginPanel` o `Main args` | `DB:org/perfectday/dashboard/Main.java:59-62` |
| Descubrimiento de rival | Roster de Google Talk: el retador elige un contacto en `WarRoom` | `DB:org/perfectday/dashboard/gui/WarRoom.java:130-132,224-236` |
| Canal | Un `Chat` de Smack por contacto. El `XMPPPluginsCommunicator(Chat)` de la partida **reutiliza el chat del lobby** sin conectar ni registrar *listener* propio | `DB:org/perfectday/gamebuilder/GameBuilder.java:238`; `XMPPPluginsCommunicator.java:44-46` |
| Recepción | `MessageChatListener` (DashBoard) despacha según la *property*: `conf-perfectday-game` → `GameBuilderCommunicator`; `game-message` → `DashBoardThreadGroup.sendEventToKernell(MessageReceiveCommand)`; si no hay *property*, es texto de chat | `DB:org/perfectday/dashboard/communication/MessageChatListener.java:39-67` |
| `PerfectDayPacketListener` | Alternativa de recepción usada solo por los constructores que conectan por sí mismos (`connect()`), que no se usan en el flujo real | `XmppPluginsCommunicator/model/PerfectDayPacketListener.java:33-45`; `XMPPPluginsCommunicator.java:51-62,83-86` |

### 5.2 Formato de mensaje

```xml
<message type="chat" to="rival@gmail.com/...">
  <properties xmlns="http://www.jivesoftware.com/xmlns/xmpp/properties">  <!-- (inferido: formato JiveProperties de Smack 3) -->
    <property>
      <name>game-message</name>            <!-- o conf-perfectday-game en el lobby -->
      <value type="string">
        &lt;org.perfectday.communication.model.plugcommunication.PerfectDayMessage&gt;
          &lt;type&gt;99&lt;/type&gt;           <!-- "dummy type" en partida -->
          &lt;Message&gt; ...XStream XML del Event completo (grafo de objetos)... &lt;/Message&gt;
          &lt;clazz&gt;org.perfectday...CombatEvent&lt;/clazz&gt;
          &lt;sendtime&gt;1440...&lt;/sendtime&gt;   <!-- solo para medir latencia -->
        &lt;/...PerfectDayMessage&gt;
      </value>
    </property>
  </properties>
</message>
```

- `PerfectDayMessage {int type; String Message; Class clazz; long sendtime}` (`communication/model/plugcommunication/PerfectDayMessage.java:12-21`).
- En partida: `MasterCommunication.sendEvent` serializa el `Event` con XStream y pone `type=99` (`communication/masterCommunication/MasterCommunication.java:71-79`). El receptor deserializa y encola el `Event` tal cual (`:86-93`), con su `eventType` (normalmente `RESPONSE`, salvo `CombatEvent` del cliente, que viaja como `REQUEST`).
- Se envía el **grafo completo** de objetos (Mini con armas, apoyos, Field…). La identidad se recupera por **ID** (`ReferenceObject.equals` compara `id`, `logicengine/model/ReferenceObject.java:36-43`) usando `Game.getMiniByReferneceObject` y `getFieldByRefeferenceObject` (`Game.java:426-450`). Algunos processors usan los objetos deserializados directamente, por lo que la pila puede contener **copias** en lugar de las instancias vivas (ver §9).
- El paquete `org/perfectday/message/**` (`Message`, `MessageType {Text, Accident, OffensiveAction, Activation, Action, EndTurn, Game, MovedMini, Combat, Initialize, InitGame}` y sus DTO `*Message`) es un **diseño de protocolo tipado abandonado**: nada lo instancia. Solo quedan `import` en `logicengine/core/event/state/StateEvent.java:11` y `action/ActionEvent.java:11`, más `ReferenceObjectVO`, usado por `Game.searchMini/searchField`, que tampoco se invocan.

### 5.3 Tipos de mensaje

**Lobby / construcción** (`conf-perfectday-game`, `DB:org/perfectday/dashboard/communication/model/PerfectDayMessageFactory.java:21-28`):

| Código | Nombre | Payload | Sentido |
|---|---|---|---|
| 1 | `INITIAL_BATTLE_CONFIGURATION_CODE` | `BattleDescription` (dimensiones, misión, catálogo de minis con coste) | Servidor → cliente |
| 2 | `ACCEPT_BATTLE_CODE` | — | Cliente → servidor |
| -1 | `DENY_BATTLE_CODE` | — | Cliente → servidor (el servidor no lo trata: `GameBuilderCommunicator.java:86-87`) |
| 3 | `ARMY_DESCRIPTION` | `List<MiniDescription>` | Cliente → servidor |
| 4 | `ARMY_AND_BATTLEFIELD_CODE` | `ArmiesAndBattleFieldWrapper` (ambos ejércitos construidos con IDs + mapa) | Servidor → cliente |
| 5 | `DEPLOY_CODE` | `BattelField` con el despliegue del cliente | Cliente → servidor |
| 6 | `BATTLE_FIELD_FINISDHED` | `BattelField` definitivo | Servidor → cliente |
| 7 | `GAME_GO` | — | Cliente → servidor (sin `break`: cae en `default` y registra "no reconocido", `GameBuilderCommunicator.java:109-113`) |

**Partida** (`game-message`, `type=99`): cualquier `Event` que un processor envíe con `MasterCommunication.sendEvent`. En la práctica:
- servidor → cliente: `PutActionEvent`, `ActivationEvent`, `MovedMiniEvent`, `CombatEvent`, `OffensiveActionEvent`, `PutAccidentEvent`, `ActivationStateEvent`, `ClearStateEvent`, todos `RESPONSE`;
- cliente → servidor: `MovedMiniEvent(RESPONSE)`, `CombatEvent(REQUEST)` y `EndTurnEvent(RESPONSE)`.

### 5.4 Secuencia completa

```mermaid
sequenceDiagram
  autonumber
  participant S as Host "servidor" (Rojo)
  participant X as Google Talk XMPP
  participant C as Invitado "cliente" (Azul)
  Note over S,C: Lobby (DashBoard): login, roster, chat de texto
  S->>X: [1] INITIAL_BATTLE_CONFIGURATION(BattleDescription)
  X->>C: MessageChatListener → WarRoom.newBattelPetition → GameBuilderClient
  C->>C: JOptionPane "¿Acepta?" ; CreateArmyDialog
  C->>X: [2] ACCEPT
  C->>X: [3] ARMY_DESCRIPTION(List<MiniDescription>)
  X->>S: GameBuilderServer: CreateArmyDialog (ejército host)
  S->>S: SimpleMapGenerator + construye minis (IDs) + despliegue host
  S->>X: [4] ARMY_AND_BATTLEFIELD(wrapper)
  X->>C: despliegue cliente (showDeployDialog)
  C->>X: [5] DEPLOY(BattelField)
  X->>S: sinchronizedBattleField ; initGame(MultiPlayerServer)
  S->>X: [6] BATTLE_FIELD_FINISHED(BattelField)
  X->>C: initGame(MultiPlayerClient) ; arranca Kernell + UI
  C->>X: [7] GAME_GO
  X->>S: receivedOk → arranca UI + Kernell (Kernell-core)
  Note over S,C: Partida (game-message, type=99)
  loop por mini
    S->>S: PutActionEvent(REQ→RESP) local
    S->>X: PutActionEvent(RESP)
    X->>C: stack.put
  end
  S->>S: nextAccident() → pop Activation(mini de Azul)
  S->>X: ActivationEvent(RESP)
  X->>C: pop ciego de su pila ; activa el mini en la UI
  C->>C: Mover (el cliente no mueve aún)
  C->>X: MovedMiniEvent(RESP) (sin utMoved)
  X->>S: mueve sin validar ; reenvía
  S->>X: MovedMiniEvent(RESP)
  X->>C: aplica el movimiento
  C->>X: CombatEvent(REQ)
  X->>S: resuelve combate (MasterRoll) ; comandos
  S->>X: CombatEvent(RESP + commands)
  X->>C: CommandConsumer (daño/muerte) ; diálogo informe
  C->>X: EndTurnEvent(RESP, ut del cliente)
  X->>S: nueva Activation(actualTime+ut) ; nextAccident()
  S->>X: PutActionEvent(RESP) ; ActivationEvent(RESP) ...
  Note over S,C: Fin: solo el servidor evalúa la misión; nadie envía EndBattleEvent
```

### 5.5 Autoridad, sincronización, aleatoriedad, desconexión y chat

- **Autoridad.** El host es autoritativo para:
  - el **orden de turnos** (solo él calcula activaciones y llama a `nextAccident`);
  - el **combate** (alcance, tiradas, daño, muertes; `CombatProcessor.java:84-102`, `logicengine/combat/InstanceCombat.java:146,151` usa `MasterRoll`);
  - los **estados** (veneno, etc.).

  **No** es autoritativo, porque acepta sin validar:
  - el **movimiento** del cliente: llega como `RESPONSE` y el host lo aplica sin comprobar casilla alcanzable, ni turno, ni propiedad del mini (`MoveMiniProcessor.java:71-84`);
  - el **coste de turno** `ut` que manda el cliente en `EndTurnEvent` (`EndTurnProcessor.java:46-58`), así que un cliente podría enviar `ut=0`;
  - el **"¡A por ellos!"**, que se tira en local con `new Random(currentTimeMillis)` (`GoForAllCommand.java:51`).
- **Sincronización de estado.** Es un **espejo por eventos**, sin *snapshots*, *checksums* ni números de secuencia.
  - El cliente reproduce `put` y `pop` de su pila de activación asumiendo el **mismo orden**: hace `pop()` del tope sin comprobar qué saca (`ActivationProcessor.java:56-59`, `OffensiveActionProcesor.java:62-64`, `ActivationStateProcessor.java:47`).
  - El orden de la pila se calcula con `Collections.sort` comparando solo UT (`logicengine/model/activationstack/accidents/Accident.java:48-55`). Los empates dependen del orden de inserción, que puede variar entre host y cliente, lo que lleva a desincronización (inferido).
  - Hay accidentes que el host apila **sin evento**: `SpellCastAction` hace `stack.put(new CastSpellAccident…)` directamente (`logicengine/model/spells/action/SpellCastAction.java:49`), y el cliente nunca se entera.
  - El estado inicial se transmite entero con XStream (mensajes 4 y 6).
- **Aleatoriedad.**
  - `MasterRoll` es un singleton `Random(System.currentTimeMillis())` (`logicengine/core/MasterRoll.java:17-19`); solo importa en el host, porque es quien resuelve.
  - Los IDs de objeto salen de `MasterReferenceObject`: 10 000 `long` aleatorios pregenerados con semilla temporal (`MasterReferenceObject.java:23-30`). `getNewReference` no comprueba límites (`:39-43`) y lanza `IndexOutOfBounds` al pasar de 10 000 objetos (inferido). Los IDs viajan en el estado serializado, así que no hace falta que coincidan las semillas.
  - No hay *commit-reveal* ni semilla compartida.
- **Desconexión.** No hay gestión:
  - el TODO "send disconecting message" (`core/threads/KernellThreadGroup.java:121`) está sin hacer;
  - los errores de envío solo se registran en el log (`XMPPPluginsCommunicator.java:126-129`, "TODO informar a la interfaz");
  - no hay *heartbeat*, *timeouts*, reconexión ni reanudación.

  Si el rival cae, el otro espera indefinidamente su `EndTurnEvent` (inferido).
- **Arranque con carrera.** El cliente arranca su Kernell al enviar `GAME_GO` (`DB:org/perfectday/gamebuilder/GameBuilderClient.java:184-203`). Si llega un `game-message` antes de que exista su `EventManager` (se crea en `gameGo`, `KernellThreadGroup.java:172-175`), `EventManager.getInstance()` devuelve `null`, se produce una NPE y el mensaje se pierde (inferido).
- **Fin de partida.** Solo el host evalúa la misión en `nextAccident` (`Game.java:143-147`). El cliente **nunca recibe** el resultado: `EndBattleEvent` no se crea en ningún sitio.
- **Chat.**
  - **Lobby**: texto plano XMPP en `WarRoom/ChatPanel` (mensajes sin *property*, `MessageChatListener.java:61-63`).
  - **En partida**: no existe. `GraphicsEngine.showChatArea()` y `showTextMessage()` están vacíos (`main/dummyengine/DummyGraphicsEngine.java:565-571`), y `PDTextEvent` no tiene processor.
- **Seguridad.** XStream 1.3 deserializa XML arbitrario recibido de la red, con el nombre de clase incluido (`MasterCommunication.java:87`, `PerfectDayPacketListener.java:42`, `DB:.../MessageChatListener.java:56`). Es una vía conocida de **ejecución remota de código** por gadgets: cualquier contacto del roster podría ejecutar código en la máquina del jugador.

### 5.6 Modo un jugador / IA / autoplay

- `GameMode.OnePlayer`: el host juega contra la IA (Azul), con los dos jugadores `local`. `OnePlayerPlugCommunication.sendMessage` deserializa el evento y luego `if (event instanceof Event) return;`, una condición **siempre cierta**, así que **descarta todo** (`communication/oneplayer/OnePlayerPlugCommunication.java:45-59`). En la práctica es un sumidero. La intención era hacer *loopback* (inferido), pero no hace falta porque el host procesa todo en local.
- `GameBuilderOnePlayer`: el jugador crea su ejército y la IA recibe **3 "Soldier" fijos** (`DB:org/perfectday/gamebuilder/GameBuilderOnePlayer.java:116-123`). Además hay modo *quest* (`GameBuilderSelectionQuest`).
- **Autoplay/replay** (`es/bitsonfire/perfectday/autoplay`) es un esqueleto sin terminar:
  - `GameBackUp.saveGame` y `loadGame` usan `JFileChooser`; `loadGame` usa `showSaveDialog` (`GameBackUp.java:89`) y `gameGo` lanza `UnsupportedOperationException` (`:101-103`);
  - `GameBackUpData.save` usa `ObjectOutputStream`, pero la clase **no es `Serializable`** (`GameBackUpData.java:22,88-91`);
  - nadie registra eventos en `gameEvents`;
  - `AutoPlayKernellThreadGroup.gameGo()` devuelve `true` sin hacer nada (`autoplay/thread/AutoPlayKernellThreadGroup.java:23-27`);
  - ninguna clase del proyecto referencia el paquete.

### 5.7 Veredicto: ¿funcionaba?

- **Un jugador**: sí, con limitaciones. Es el flujo más probado (commit "Migrado al uso de hebras", 2009; UI de agosto de 2015).
- **Multijugador**: el *handshake* de 7 mensajes y el espejo de eventos están completos, y el *logging* de latencia (`sendtime`) sugiere que se probó en red. Pero hay defectos que hacen **muy improbable una partida completa y coherente**:
  - pops ciegos y orden de mensajes no garantizado (§9.1);
  - `utMoved` nulo en movimientos del cliente (§9.2);
  - estados y apoyos no replicados;
  - hechizos que matan el bucle;
  - el cliente no conoce el final.

  Dictamen: **prototipo funcional parcial** (inferido). Hoy no puede ejecutarse tal cual porque Google Talk ya no admite clientes XMPP de terceros.

---

## 6. IA (`logicengine/brain`)

- **Diseño** (patrón estrategia, configurable):
  - `Brain.getTrun(mini, ut) → Turn {acciones, accidents, ut}` (`brain/Brain.java:15-17`, `Turn.java:18-49`).
  - `AbstractBrain` instancia por reflexión tres sub-cerebros desde `assets/brains/brain.properties` (`AbstractBrain.java:23-72`):
    - `AbstractGameBrain.setBestFunction()`: estrategia global, elige las funciones de valoración;
    - `AbstractMotionBrain.getBestField(mini)` + `MovedFunction.getCualityOfField`;
    - `AbstractActionBrain.getBestAction(mini)` + `SelectedActionFunction.getCualityOfAction`.
  - `Player.loadBrain()` lo crea si `ia=true` (`logicengine/core/player/Player.java:125-135`).
- **Implementación `simple`**:
  - `SimpleGameBrain`: asigna `SimpleActionSelectedFunction` y `SimpleMovedFunction` si faltan (`simple/SimpleGameBrain.java:23-29`).
  - `SimpleMotionBrain`: si hay un enemigo en el alcance de la acción primaria, no se mueve. Si no, evalúa las casillas alcanzables (`MasterMovement.getNearbyField`) y elige la de **menor distancia al enemigo más cercano** (`SimpleMotionBrain.java:26-61`, `SimpleMovedFunction.java:38-79`).
  - `SimpleActionBrain` + `SimpleActionSelectedFunction`: **siempre la acción primaria** (`MAX_VALUE` frente a `MIN_VALUE`, `SimpleActionSelectedFunction.java:18-20`).
  - `SimpleBrain.getTrun` (`SimpleBrain.java:39-91`):
    1. **mueve mutando directamente el tablero**, sin `MovedMiniEvent`, sin recalcular apoyos y sin replicar;
    2. repinta la UI desde el hilo de eventos;
    3. si hay enemigos en alcance, ataca al de **menor vida restante** (`getTargetMini`, `:111-130`) con `createCombat`, que encola un `CombatEvent`;
    4. suma costes de UT.

    Si la primaria no es `CombatActionMini` (p. ej. Druida con `spell.cura`), no ataca nunca. Ignora el "¡A por ellos!" (TODO `:59`), la acción secundaria, el contraataque y los apoyos.
  - Ejecución: dentro del hilo de eventos (`ActivationProcessor.java:70-95`), con `wait(1500)` "para que lo vea el usuario" (`:79-85`), lo que **bloquea el bucle**. El coste final es `doNothing + turn.ut`, y `turn.ut` ya incluye `doNothing` o el movimiento, así que posiblemente se cuenta dos veces (inferido).

---

## 7. UI y experiencia de juego (`main/dummyengine`)

### 7.1 Pantallas

| Pantalla | Clase | Uso |
|---|---|---|
| Ventana de partida "PerfectDay Suite de pruebas" | `DummyGraphicsEngine` (JFrame no redimensionable, `DummyGraphicsEngine.java:52-73,143`) | Principal. |
| Tablero | `JBattelField` (30 px/casilla, `model/JBattelField.java:53`) | Hierba verde, roca gris, árbol verde claro. Minis dibujados con primitivas por tipo (círculo; arco y flecha el arquero; lanza; escudo el goliat; sello el mago; cuchillas el asesino) con tono por nivel (`:37-42,469-496`) y bandera de color de banda de 8x3 px. |
| Pila de activación | `ActivationStackPanel`: 5 próximos accidentes con icono, nombre (6 caracteres), nivel/tipo y UT (`model/ActivationStackPanel.java:154-266`) | Al pasar el ratón resalta el mini en el tablero. |
| Coste de UT | `DummyGraphicsUnitTimeComponent`: barra por bloques que muestra el tiempo gastado, el pendiente de la acción elegida y el máximo (`doNothing + mover + combate`) (`component/DummyGraphicsUnitTimeComponent.java:70-200`) | |
| Ficha del mini | `JMiniInfo` + `DummyAttributeMiniPanel`: iconos de ataque, defensa, resistencia, daño, movimiento e iniciativa, acciones y apoyo (`component/DummyAttributeMiniPanel.java:45-86`) | |
| Informe de combate | `CombatInformationDialog` **modal** con fondo `bg.jpeg` y líneas de `Command.info()` (`model/CombatInformationDialog.java:80-87`, `infomation/Journalist.java:36-49`) | |
| Menús | "PerfectDay > About" (versión "pre Alfa 0.8.8", sourceforge) y "Debug > Show ActivationStack" (Alt+S) (`DummyGraphicsEngine.java:302-327,409-428`) | |
| Sin uso / WIP | `CreateBandDialog` (sustituido por `CreateArmyDialog` del DashBoard), `DummyCombatDialog` (WIP, coincide con la rama `feature/Dummy_Combat_Dialog`), `DummyCombatTextArea` (con *lorem ipsum*), `DummyLargeUnitDescriptionComponent`, `DummySpriteTestPanel`, `JActivationStack`, `model/PerfectDayMessage` (panel vacío) | Sin referencias externas. |

### 7.2 Controles y flujo del jugador

1. El sistema activa un mini (`activateMini`): se marca en naranja, se rellena la ficha y los botones de ataque toman el nombre de las armas (`DummyGraphicsEngine.java:486-506`).
2. **Mover**: resalta en rojo las casillas alcanzables (`:430-438`). Clic en una de ellas encola el `MovedMiniEvent` (`JBattelField.java:373-390`). Se puede mover y después atacar.
3. **ataque_primario / ataque_secundario**: muestra con triángulos el alcance del arma (`:375-407`). Clic sobre un mini en alcance llama a `setTargetMini` → `DoActionCommand`, que **ataca y cierra el turno** (`:94-105`). No hay confirmación ni se impide atacar a aliados (inferido).
4. **¡A por ellos!**: tirada de probabilidad. Si se supera, da casillas de movimiento extra; si falla, termina el turno con penalización (`:368-373`).
5. **Esperar** o la **barra espaciadora**: fin de turno con coste `doNothing` (`:359-366,414-423`).
6. Tras cada combate aparece un diálogo modal con el resumen; hay que pulsar "Aceptar" para continuar.
7. Fin: `JOptionPane` "El jugador que gano es: X" y la ventana se cierra (solo en el host).

Al pasar el ratón por un mini se muestran su ficha y el arco rosa de su apoyo (`JBattelField.java:339-369`).

### 7.3 Problemas de hilo en UI

- El JFrame se construye fuera del EDT (`main/dummyengine/threads/GraphicsEngineThreadGroup.java:25-28`).
- El hilo de eventos y la IA llaman a `repaint` y abren `JOptionPane` y diálogos modales, lo que **bloquea el bucle de juego** (`EndBattleProcessor.java:36`, `DummyGraphicsEngine.java:539-544`).
- El EDT llama a `EventManager.getInstance()` en `turnOff` (`DummyGraphicsEngine.java:107-113`), lo que da NPE si el EDT no pertenece al grupo Kernell o Graphics (inferido).

---

## 8. Dependencias

| Dependencia | Versión (pom) | Estado (a 2026) | Riesgo |
|---|---|---|---|
| Smack (`smack:smack`) | 3.0.4 (2007) | Muy obsoleta; Smack actual es 4.4.x con otra API | Alto: API incompatible; sin TLS moderno (inferido) |
| XStream | 1.3 (2008) | Obsoleta; decenas de CVE de deserialización (p. ej. CVE-2013-7285 y la serie CVE-2021-39139..39154) | **Crítico**: RCE por red |
| log4j | 1.2.12 | EOL desde 2015; CVE-2019-17571, CVE-2021-4104 | Medio (no usa SocketServer ni JMSAppender) |
| JUnit | 3.8.1 | Obsoleta | Bajo; 1 test vacío (`src/test/java/es/bitsonfire/AppTest.java:34-37`) |
| PerfectDayHelp / PerfectDay_MinisDatabase | 1.0 (internos) | — | `DashBoardThreadGroup.helper = new HelperDatabase(new File("./src/main/resources/helper.db"))` depende del directorio de trabajo (`dashboard/threads/DashBoardThreadGroup.java:23`) |
| Servicio Google Talk XMPP | — | **Cerrado** a clientes de terceros (inferido por conocimiento público: federación cerrada en 2013-2014 y clientes XMPP sin soporte desde 2022) | **Bloqueante** |
| Repositorios Maven | `maven.it.su.se`, `repository.codehaus.org` (`pom.xml:11-28`) | Codehaus cerró en 2015; URLs `http` con espacios finales | Build no reproducible |
| Compilador | Java 1.6, `sourceEncoding windows-1256` (árabe) (`pom.xml:37-40,100`) | Las fuentes están en cp1252 o UTF-8 mezclados: mojibake (`Ã³`, `�`) | Bajo o medio |
| APIs JDK eliminadas | `ThreadGroup.stop()` (`threads/PerfectDayThreadGroup.java:45`), `Thread.stop()` (`GraphicsEngineThreadGroup.java:64`) | Lanzan `UnsupportedOperationException` en JDK 20+ | Medio |

### Assets (`src/main/java/assets`, copiados como recurso por `pom.xml:56-63`)

| Recurso | Contenido | Uso real |
|---|---|---|
| `sprites/{soldier,archer,lancer,goliath,magican,assasain}.png` | 98x34 px: 3 *frames* de 30x30 de la animación `active_wait`; definición en `*.properties` (`animations.active_wait.N = x,y`) | `DummyFactorySprites` solo carga SOLDIER (`commons/DummyFactorySprites.java:59-63`) y la pintura con sprite está comentada (`JBattelField.java:213`). **No se usan en partida.** |
| `dummy_icon/*.png` | 7 iconos de 20x20 (atacar, def, dmg, ini, mov, mover, rest) | Ficha del mini (`mover_ico` sin uso) |
| `dummy_assets/grass.png`, `rock.png` | 1280x720 | `grass` como fondo en `DummyCombatDialog` (WIP); `rock` sin uso |
| `dummy_assets/mainMenuBackground.png` | 1280x720 RGBA | Menú del DashBoard (inferido) |
| `dummy_assets/text_background.png` | 638x192 | `DummyCombatTextArea` |
| `bg.jpeg` | 507x474 | Fondo del informe de combate |
| `imgac.jpeg`, `imgcom.jpeg` | 40x31 y 40x37 | Iconos de activación y combate en la pila |
| `imgTest.jpeg` | 420x300 | Sin uso aparente |
| `brains/brain.properties` | Clases de la IA | IA |
| `log4j.properties` | Consola DEBUG + ficheros `times.log`, `processor.log`, `activation_stack.log`; claves duplicadas (la última gana) | Logging |

---

## 9. Problemas y deuda

### 9.1 Concurrencia y condiciones de carrera

1. **Un hilo por comando** (`threads/CommandRunner.java:59-63`): los `MessageReceiveCommand` de dos mensajes seguidos se ejecutan en paralelo, así que **se pueden reordenar los eventos de red** y además escriben a la vez en una `ArrayList` no sincronizada (`EventManager.java:48,79-81`). XMPP garantiza el orden dentro de un *stream*, pero este diseño lo rompe.
2. ***Lost wake-up*** en `EventManagerRunnable.run()` entre `isEmpty()` (`:52`) y `wait()` (`:62`): sin *timeout*, el juego puede quedarse congelado hasta el siguiente evento.
3. **Hilo de eventos sin `try/catch`** (`EventManagerRunnable.java:49-69`): `CastSpellsProcessor` (`:17-24`), una NPE o una `ClassCastException` acaban con la partida.
4. `EventRunner.sendCommand`/`stop` y `CommandRunner.stop` hacen `notifyAll()` sin el monitor, lo que provoca `IllegalMonitorStateException` (`EventRunner.java:33,65`, `CommandRunner.java:74-77`). Afecta a `stopGame()` (inferido).
5. **Espera activa** del arranque (`KernellThreadGroup.java:152-162`) basada en igualar el tamaño de la pila con el número de minis.
6. **Contexto por ThreadGroup** con descarte silencioso (`DashBoardThreadGroup.java:26-34`) y *fallback* a un `static Game.instance` global (`Game.java:101-110`): ocultan errores de enrutamiento.
7. El estado de juego (`Game`, `BattelField`, pila) se lee desde el EDT mientras lo mutan los hilos Kernell, sin sincronización. `ActivationStack` sincroniza solo `toString`, `getStack` y `setStack` (`model/activationstack/ActivationStack.java:107-122`) y devuelve la lista viva.
8. Diálogos modales y `wait(1500)` dentro del hilo de eventos.

### 9.2 Lógica de red y sincronización

1. **Pops ciegos** del cliente (`ActivationProcessor.java:58`, `OffensiveActionProcesor.java:62-64`, `ActivationStateProcessor.java:47`) sobre una pila cuyo orden con empates no es determinista.
2. **`utMoved` nulo** en movimientos del cliente: el cliente envía el `RESPONSE` sin calcular el coste (`MoveMiniProcessor.java:56-60`) y `LongUnitTime.plus(null)` lo ignora en silencio (`logicengine/model/unittime/LongUnitTime.java:86-89`). En el host, la UT del movimiento se calcula con `getSelectedMini()` y no con el mini movido (`MoveMiniProcessor.java:49-50`).
3. `CombatProcessor.processPreparedCombat`:
   - modifica **en el sitio** `Game.actualTime` con `ut.plus(...)`, un *aliasing* que adelanta el reloj global (`CombatProcessor.java:106-108`);
   - usa la UT de **la UI del host** también para combates del cliente (`:107`);
   - crea la `InstanceCombat` con los minis **deserializados** del evento, no con las instancias vivas (`:109`), así que el daño se aplicaría a copias si el evento vino del cliente (inferido).
4. Los accidentes apilados sin evento (hechizos, `SpellCastAction.java:49`) no se replican. Los estados y apoyos tampoco (`CommandConsumer.java:75-84`; `ClearStateProcessor` en el cliente no quita el estado).
5. El fin de partida no se comunica (`EndBattleEvent` nunca se instancia). `Game.nextAccident` sigue tras `closeGame()` (`Game.java:143-147`).
6. Validación inexistente en el host de la propiedad del mini, el turno, el alcance de movimiento y el `ut` del cliente.
7. Las referencias del tablero y del ejército se duplican tras deserializar: el ocupante de la casilla no es la misma instancia que el mini de la banda. El propio autor lo comentó: "Las referencia a los battelfield son incorrectas, lo solventamos" (`DB:org/perfectday/gamebuilder/GameBuilder.java:266-272`, código comentado).
8. `GAME_GO` sin `break` (`DB:.../GameBuilderCommunicator.java:109-113`). `DENY` no se procesa. `sinchronizedBattleField` no vacía la posición previa del mini (`DB:org/perfectday/gamebuilder/model/DashBoardMiniUtilities.java:65-70`) (inferido).
9. Seguridad: XStream sobre datos de red (RCE) y credenciales Gmail en texto plano por argumentos.

### 9.3 Bugs puntuales

- `OnePlayerPlugCommunication.java:50`: condición siempre cierta.
- `MiniFactory.java:87`: `setCaster` sobre la acción equivocada.
- `ActivationStateProcessor.java:42,49`: informe duplicado.
- `Journalist` cachea la GUI de la primera partida (`infomation/Journalist.java:26-28`), así que en la segunda partida apunta a una ventana cerrada (inferido).
- `Game` crea un `BattelField(17,13)` que sobrescribe inmediatamente (`Game.java:80-82`).
- `IndexFactory` hace `System.exit(0)` ante datos corruptos (`IndexFactory.java:43,46,49`); `SimpleBrain` ante `CloneNotSupportedException` (`SimpleBrain.java:84`).
- `MasterReferenceObject` agota los 10 000 IDs sin control (`:39-43`).
- `ActivationStackPanel.paint` es `synchronized` y llama a `getPlayerByMini(...)`, que puede devolver `null` para minis muertos o copias, con riesgo de NPE (inferido).

### 9.4 Código muerto / a medio hacer

- Paquete `org/perfectday/message/**` completo.
- `EventRunner` y `EventCommand`.
- `EventFactory` vacío (`logicengine/core/event/EventFactory.java:7-14`).
- `InitGameEvent`, `InitializeEvent`, `PDTextEvent`, `EndBattleEvent` y su processor.
- `CastSpellsProcessor`.
- `Game.proccessTurn`, `resolvedCombat` y `searchDead` (`@deprecated`, solo los usa el camino síncrono `Accident.doAccident`, que nadie invoca).
- `PerfectDayPacketListener` y los constructores conectados de `XMPPPluginsCommunicator`; `sendMessage_` "antigua implementación" (`XMPPPluginsCommunicator.java:140-152`).
- `GatewayEngine` (solo para el módulo 3D).
- Todo `autoplay`.
- Los componentes UI sin uso listados en §7.1.
- `error/Error.java`: POJO usado solo por `showError`, que está vacío.
- TODOs relevantes: `KernellThreadGroup.java:121` (mensaje de desconexión), `XMPPPluginsCommunicator.java:127` (avisar a la UI), `CombatProcessor.java:167` (limpiar acciones de muertos), `SimpleBrain.java:59` ("A por ellos" en la IA), `Game.java:236` (solo deberían entrar hilos Kernell), `DummyFactorySprites.java:60`.

---

## 10. Recomendaciones para la reimplementación (multijugador desde la iteración 1)

### 10.1 Topología y autoridad

- **Servidor autoritativo dedicado.** Proceso headless con un **núcleo de reglas puro**: sin UI y sin ThreadGroups. Los clientes envían **intenciones** (`MoveIntent{miniId, path}`, `AttackIntent{miniId, actionId, targetId}`, `GoForAll{miniId}`, `Wait{miniId}`) y el servidor **valida todo**: turno, propiedad, alcance, coste en UT y estado. Así se eliminan de raíz §9.2.1-9.2.6.
- **Un jugador = mismo servidor en proceso** (o servidor local), con la IA como un cliente más que envía intenciones. El juego en solitario se convierte en el caso trivial del multijugador, sin dos caminos de código como en el original (`server=true` + `OnePlayerPlugCommunication` sumidero).

### 10.2 Modelo de ejecución

- **Bucle de comandos de un solo hilo por partida** (actor o *event loop*): cola FIFO **thread-safe**, sin `wait/notify` manual y sin un hilo por comando. Cada intención se procesa de forma atómica y produce una lista de **eventos de dominio** (`MiniMoved`, `AttackResolved{rolls, damage}`, `MiniDied`, `ActivationScheduled{accidentId, ut}`, `TurnStarted{miniId}`, `StateApplied`, `BattleEnded{winner}`).
- **Event sourcing**: el estado se reconstruye aplicando esos eventos. Se reutiliza el mismo *reducer* en servidor y cliente, lo que da *replay* y *autoplay* gratis (lo que `GameBackUp` intentó) y reconexión por *snapshot* + eventos.
- **Pila de activación determinista**: cada accidente lleva un **ID estable** y un desempate total `(ut, seq)`. El servidor envía `TurnStarted{accidentId}` y los clientes nunca hacen pop ciego.

### 10.3 Protocolo y transporte

- **WebSocket** (o WebTransport) con **mensajes versionados** en JSON (Zod/JSON Schema) o Protobuf. Cada mensaje lleva `{v, matchId, seq, type, payload}` y hay ACK/`lastSeq` para reanudar. Prohibida la deserialización de grafos de objetos arbitrarios (lección de XStream).
- **IDs en lugar de objetos** en el *wire* (`miniId`, `fieldId`/coordenadas), como apuntaba el abandonado `ReferenceObjectVO`.
- Lobby, emparejamiento, presencia y chat como servicios separados del motor de partida. Si se quiere federación o mensajería, XMPP moderno (ejabberd/Prosody) o un *backend* propio, pero **nunca dependiendo de un proveedor externo de chat** (lección de Google Talk).
- **Desconexión**: *heartbeat*, temporizador de turno, estado `disconnected` con ventana de reconexión, reanudación por `lastSeq` y política configurable (pausa, IA toma el control o derrota por abandono).
- **Chat en partida** como tipo de mensaje de primer nivel.

### 10.4 Aleatoriedad

- RNG **solo en servidor**, con semilla por partida (PRNG reproducible como PCG o xoshiro), y **registro de cada tirada en el evento** (`AttackResolved.rolls`) para auditoría y *replay*. Si más adelante se quiere *lockstep* o P2P, usar *commit-reveal* de semillas. "¡A por ellos!" también se tira en el servidor.

### 10.5 Contenido

- Migrar los `.properties` a **JSON/YAML con esquema** validado al arrancar (fallar con un error claro, nunca `System.exit`). Sustituir la reflexión por nombre de clase (`hit_function = org.perfectday...`) por **registros de funciones por clave** (`hit: "simple" | "distance"`).
- Corregir en la migración el bug de `MiniFactory` (`setCaster`) y unificar los dos `MiniFactory` (base y con niveles).

### 10.6 Cliente

- Renderizado desacoplado (p. ej. web con Canvas/Pixi o motor tipo Godot) que solo **lee estado y emite intenciones**, con hilo de UI único y sin diálogos modales que bloqueen la simulación: los informes de combate son *toasts* o un *log*.
- Conservar los conceptos UX valiosos del original: barra de coste de UT con previsualización, pila de activación visible con *hover* que resalta el mini, mostrar alcance y apoyo al pasar el ratón.

### 10.7 IA

- Mantener la separación Game/Motion/Action brain como interfaz, pero ejecutar la IA **fuera del bucle de partida** (envía intenciones como un cliente) y que **no mute estado directamente**. Partir de la heurística actual y evolucionar a *utility AI* (puntuación de acciones) o MCTS sobre el núcleo puro de reglas, que se puede clonar.

### 10.8 Calidad

- Tests de **determinismo** (mismo *seed* + mismas intenciones → mismo *log* de eventos) y tests de **protocolo** (cliente falso que envía intenciones inválidas → rechazo), además de los casos de error de red (desconexión, mensaje duplicado, desorden).

### 10.9 Decisiones candidatas

| ID propuesto | Nivel | Decisión | Razón |
|---|---|---|---|
| DEC-001 | alta | Servidor autoritativo dedicado; los clientes solo envían intenciones | El original confiaba en el cliente (movimiento, `ut`, "A por ellos") y el espejo por eventos se desincronizaba (§5.5, §9.2). |
| DEC-002 | alta | El modo un jugador usa el mismo servidor (en proceso) con la IA como cliente | Evita dos caminos de código (`OnePlayer` frente a `MultiPlayer*`), que en el original divergían (§5.6). |
| DEC-003 | alta | Transporte WebSocket con protocolo versionado y esquema; prohibida la deserialización de objetos arbitrarios | XStream sobre la red permitía RCE; Google Talk desapareció (§5.1, §8). |
| DEC-004 | alta | Event sourcing con *reducer* compartido servidor/cliente; *snapshots* para reconexión | Da replay/autoplay (intento fallido de `GameBackUp`), reconexión y auditoría. |
| DEC-005 | alta | RNG solo en servidor, con semilla por partida y tiradas registradas en los eventos | Autoridad sobre los dados (el original mezclaba tiradas de servidor y de cliente) y reproducibilidad. |
| DEC-006 | media | Pila de activación con ID por accidente y desempate total `(ut, seq)`; prohibido el pop ciego | Causa raíz de la desincronización en el original (§9.2.1). |
| DEC-007 | media | Bucle de partida monohilo (actor) con cola thread-safe; IA y UI fuera de él | Elimina las carreras de §9.1 y los bloqueos por modales y `wait(1500)`. |
| DEC-008 | media | Contenido en JSON/YAML con esquema y registro de funciones por clave | Sustituye `.properties` + reflexión + `System.exit` (§4). |
| DEC-009 | media | Política explícita de desconexión (*heartbeat*, temporizador de turno, reanudación por `lastSeq`) | Inexistente en el original (§5.5). |
| DEC-010 | media | IDs estables (UUID o secuenciales del servidor) en lugar de `Random` pregenerado | `MasterReferenceObject` limitado a 10 000 IDs y no determinista (§5.5). |

---

## 11. Glosario de términos (original → significado)

| Término original | Significado |
|---|---|
| **Mini** | Unidad o miniatura del jugador (`logicengine/model/minis/Mini`). |
| **Banda / band** | Ejército o lista de minis de un `Player`. |
| **Player "Rojo" / "Azul"** | Jugador host (servidor) / jugador invitado (cliente o IA). |
| **Kernell** | Núcleo lógico (grupo de hilos + `Game` + `EventManager`). |
| **DashBoard** | Lanzador, lobby y *WarRoom*; grupo de hilos raíz. |
| **GraphicsEngine / Dummy** | Motor de presentación; "dummy" = implementación Swing provisional. |
| **ThreadGroup** | Agrupación de hilos usada como contexto o *service locator*. |
| **Command** (threads) | Tarea que se ejecuta en otro grupo de hilos (un hilo por comando). |
| **Command** (model) | Registro de un resultado (daño, muerte, estado) que el servidor envía al cliente. |
| **Event REQUEST / RESPONSE** | Petición de acción / acción ya decidida que hay que aplicar y pintar. |
| **Processor** | Manejador de un tipo de evento (`eventRequest`/`eventResponse`). |
| **Accident** | Elemento de la pila de activación: `Activation`, `OffensiveAction`, `StateAccident`, `CastSpellAccident`. |
| **ActivationStack** (pila de activación) | Cola de prioridad por UT que determina quién actúa. |
| **Activation** | Turno programado de un mini. |
| **OffensiveAction** | Ataque preparado (con tiempo de carga) que se resuelve al vencer su UT. |
| **UnitTime (UT) / LongUnitTime** | Unidad de tiempo de juego; coste de las acciones. |
| **turnTime / actualTime** | UT acumulada en el turno actual / reloj global de la partida. |
| **doNothing / doMovementAction / doCombat** | Costes base en UT de esperar, mover y combatir. |
| **"¡A por ellos!" (APorEllos / GoForAll)** | Tirada para obtener movimiento extra; si falla, penaliza con UT. |
| **CombatKeep / keep** | Alcance o patrón de casillas de un arma, hechizo o apoyo. |
| **Support (apoyo)** | Bonificación que un mini da a los aliados de su zona (pasivo/activo, ofensivo/defensivo). |
| **State (estado)** | Efecto temporal: envenenado, paralizado, modificador de atributo. |
| **HitFunction / DamageFunction** | Función de impacto / función de daño de un arma. |
| **ConterAtack** | Contraataque. |
| **MiniLevel** | Rango: Soldado, Soldado de primera (Sargent), Centurión, Capitán, Héroe, Héroe de leyenda. |
| **MiniType** | Clase: SOLDIER, LANCER, ARCHER, GOLIATH, MAGICAN, ASSASAIN. |
| **BattelField / Field** | Tablero / casilla (GRASS, ROCK, TREE). |
| **Mission / SearchAndDestroy** | Condición de victoria (eliminar al enemigo). |
| **Quest** | Escenario predefinido de un jugador (ejércitos, mapa, descripción). |
| **GameBuilder** | Autómata de estados finitos que negocia y construye la partida. |
| **PlugCommunication** | Abstracción del transporte (XMPP, un jugador, dummy). |
| **MasterCommunication** | Conversión Event ↔ `PerfectDayMessage` y envío. |
| **PerfectDayMessage** | Sobre de red: `type`, XML del payload, clase y `sendtime`. |
| **game-message / conf-perfectday-game** | Property XMPP de los mensajes de partida / de construcción. |
| **MasterRoll** | Generador aleatorio global (dados). |
| **MasterReferenceObject / ReferenceObject** | Generador de IDs / objeto con ID usado para identidad entre procesos. |
| **Journalist** | Narrador: muestra al jugador el informe del combate. |
| **Brain (Game/Motion/Action)** | IA: estrategia / movimiento / elección de acción. |
| **Turn** (brain) | Resultado de la IA: acciones + coste en UT. |
| **WarRoom** | Pantalla del lobby con roster y chats. |
| **GameBackUp / autoplay** | Guardado y reproducción de partidas (sin terminar). |
