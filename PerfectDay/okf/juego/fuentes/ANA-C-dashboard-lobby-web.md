---
id: ANA-C
type: doc
title: Análisis C - DashBoard, lobby, ejércitos, misiones, ayuda, web y build
status: vigente
tags: [ingenieria-inversa, dashboard, lobby, multijugador, misiones, ayuda, gae, build]
relations:
  related: [ANA-A, ANA-B, ANA-000, ANA-001, ANA-006, ANA-007, ANA-008, ANA-009, ANA-011]
---

# Análisis C — Todo lo que rodea la partida (PerfectDay, 2015)

Convenciones de rutas (relativas a `/Users/miki/Desarrollo/GIT/PerfectDay`):

| Prefijo | Ruta real |
|---|---|
| `DB/` | `PerfectDayGame/PerfectDay_DashBoard/src/main/java/org/perfectday/` |
| `HELP/` | `PerfectDayGame/PerfectDayHelp/src/main/java/es/bitsonfire/perfectday/` |
| `CLI/` | `PerfectDay_Client/src/main/java/org/perfectday/` (solo consultado para integración) |
| `QDATA/` | `PerfectDay_MinisDatabase/src/main/data/quest/` |
| `WEB/` | `perfectday-google-web/` (idéntico byte a byte a `PerfectDayGame/PerfectDay_GoogleWeb/src/main/java/`, verificado con `diff -r`) |

Todo lo marcado "(inferido)" no está escrito literalmente en el código y es deducción del analista.

---

## 1. Resumen

- **El DashBoard es el lanzador** (`DB/dashboard/Main.java:57-76`): abre un `MainMenu` Swing con 5 botones, de los que **solo 2 funcionan**: "Un Jugador" (misiones/quests contra IA) y "Multijugador online" (lobby sobre Google Talk). "Multijugador en local", "Preferencias" y "Conocenos" tienen manejadores vacíos (`DB/dashboard/gui/MainMenu.java:211-221`).
- **No hay servidor de juego propio.** El multijugador es **P2P entre dos clientes de escritorio usando XMPP de Google Talk** (`talk.google.com:5222`, dominio `gmail.com`) como transporte, con la lista de contactos (*roster*) de Gmail como "lobby" (`DB/dashboard/gui/LoginPanel.java:131`, `DB/dashboard/gui/WarRoom.java:130-136`). El jugador que pulsa "Batalla" actúa como **host autoritativo** ("server") y el otro como "client".
- **La preparación de partida es un autómata finito lineal ejecutado por reflexión** (`DB/core/asf/*`), con 3 variantes: servidor (8 estados), cliente (8 estados), un jugador (5 estados). Los mensajes de preparación viajan como **XML de XStream incrustado en una propiedad de un mensaje de chat XMPP** (`conf-perfectday-game`), y los de partida en otra propiedad (`game-message`).
- **Creación de ejército**: diálogo con presupuesto en puntos (por defecto 100), coste = `coste_base(unidad) × multiplicador(nivel)` (1 / 1.2 / 1.6 / 1.8 / 2.0 / 2.5). La validación del presupuesto es **solo de interfaz y se puede saltar** cerrando la ventana; el host **no revalida** el ejército del rival.
- **Misiones (quests)**: 3 definidas en `.properties`, pero **las tres son el mismo placeholder** (mismo mapa 10×10 y mismos ejércitos de 3 vs 2 soldados); títulos cruzados. No hay narrativa, objetivos ni progresión; el modo misión **no usa la creación de ejército**.
- **Ayuda**: "Enciclopedia" jerárquica Localización → Contexto → Acción serializada con Java (`helper.db`), con editor propio (`HelperManagerGui`). Contenido real: fichas de 5 unidades, 1 ataque, un relato de ambientación y créditos. Hay **dos copias divergentes** de `helper.db`.
- **Web GAE**: esqueleto de **foros** (Foro/Post/Comentario) en Python 2.5 + webapp; **no arranca** (importa módulos `foros.py` y `login.py` que no existen). Sin ranking, sin perfiles, sin integración con el juego.
- **Build**: Maven multi-módulo roto/incompleto (módulos fuera del reactor, versiones 1.0 instaladas a mano, repos muertos de Codehaus, Java 1.6, encoding declarado `windows-1256` = árabe), lanzado con un `run_perfectday.sh` con rutas absolutas de otro usuario.
- **Riesgos críticos para la reimplementación**: transporte extinto (Google Talk), deserialización XStream de datos del rival (RCE), sin validación servidor, sin cancelación/timeout en la preparación, chequeos de `ThreadGroup` que probablemente fallan en el hilo de Swing (inferido).

---

## 2. Mapa de módulos y build

### 2.1 Módulos Maven

| Módulo | GAV | ¿En el reactor de `PerfectDayGame/pom.xml`? | Contenido real |
|---|---|---|---|
| `PerfectDayGame` (padre, `pom`) | `es.bitsonfire:PerfectDayGame:1.0-SNAPSHOT` | raíz | `src/` con `App.java` "Hello World" y **copia duplicada** de los datos de minis (idéntica a `PerfectDay_MinisDatabase/src/main/data/minis`, verificado con `diff -rq`) |
| `PerfectDay_DashBoard` | `…:PerfectDay_DashBoard:1.0-SNAPSHOT` | sí (`pom.xml:66`) | Lanzador, lobby, GameBuilders, misiones |
| `PerfectDay_IEngine3D` | `…:1.0-SNAPSHOT` | sí (`pom.xml:67`) | Vacío (solo `AppTest`) |
| `PerfectDayGame/PerfectDay_MinisDatabase` | `…:1.0-SNAPSHOT` | sí (`pom.xml:68`) | **Vacío** (solo pom); el DashBoard depende de la **otra** `PerfectDay_MinisDatabase:1.0` |
| `PerfectDayHelp` | `…:PerfectDayHelp:1.0` | **no** (sin `<parent>`) | Sistema de ayuda |
| `PerfectDay_GoogleWeb` | `…:1.0-SNAPSHOT` | no | Python GAE metido en `src/main/java` |
| `PerfectDay_IEngine` | `…:1.0-SNAPSHOT` | no | Interfaz `GatewayEngine3D` (otro analista) |
| `PerfectDay_MapTools` | `…:1.0-SNAPSHOT` | no | `MapTools.java` (otro analista) |
| `PerfectDay_Client` (raíz del repo) | `…:PerfectDay_Client:1.0` | no (standalone) | Motor/reglas/red (otro analista) |
| `PerfectDay_MinisDatabase` (raíz del repo) | `…:PerfectDay_MinisDatabase:1.0` | no (standalone) | Datos `data/minis`, `data/quest`, clase ancla `PDMinisDatabase` |
| `MapGenerator` | `es.bitonfire.perfectday:MapGenerator:1.0-SNAPSHOT` | no | Generador de mapas (otro analista) |

Consecuencia: el reactor no compila el juego de una vez; había que hacer `mvn install` manual de `PerfectDayHelp`, `PerfectDay_MinisDatabase` y `PerfectDay_Client` (versiones `1.0`) antes del DashBoard (inferido a partir de `PerfectDay_DashBoard/pom.xml:72-86` y de que esos módulos no tienen `<parent>`).

```mermaid
graph TD
  subgraph Reactor["PerfectDayGame (pom padre 1.0-SNAPSHOT)"]
    DASH[PerfectDay_DashBoard<br/>jar-with-dependencies<br/>main: org.perfectday.dashboard.Main]
    IE3D[PerfectDay_IEngine3D<br/>vacío]
    MDBE[PerfectDayGame/PerfectDay_MinisDatabase<br/>vacío]
  end
  subgraph Standalone["Instalados a mano en ~/.m2 (versión 1.0)"]
    CLIENT[PerfectDay_Client 1.0<br/>motor, reglas, red, IA, gráficos dummy]
    HELP[PerfectDayHelp 1.0<br/>enciclopedia + helper.db]
    MDB[PerfectDay_MinisDatabase 1.0<br/>data/minis, data/quest]
  end
  subgraph Fuera["Fuera del build"]
    WEB[PerfectDay_GoogleWeb / perfectday-google-web<br/>Python 2.5 GAE]
    IENG[PerfectDay_IEngine]
    MT[PerfectDay_MapTools]
    MG[MapGenerator]
  end
  DASH --> CLIENT
  DASH --> HELP
  DASH --> MDB
  CLIENT --> HELP
  CLIENT --> MDB
  MG --> CLIENT
  CLIENT --> SMACK[smack 3.0.4]
  CLIENT --> XS[xstream 1.3]
  CLIENT --> L4J[log4j 1.2.12]
  DASH -. XMPP .-> GTALK[(talk.google.com:5222)]
```

### 2.2 Build y lanzamiento

- Padre: repos `http://maven.it.su.se/it.su.se/maven2/` (Smack) y `http://repository.codehaus.org` (XStream) (`PerfectDayGame/pom.xml:11-21`); `source/target 1.6` (`:29-30`); dependencias heredadas por todos los hijos: `PerfectDay_Client 1.0`, `junit 3.8.1`, `smack 3.0.4`, `log4j 1.2.12`, `xstream 1.3` (`:36-64`).
- DashBoard: `maven-jar-plugin` y `maven-assembly-plugin` con `jar-with-dependencies` y `mainClass org.perfectday.dashboard.Main` (`PerfectDay_DashBoard/pom.xml:33-62`); `project.build.sourceEncoding = windows-1256` (`:89`) — **codificación árabe**, mientras los fuentes son una mezcla de ISO-8859-1 y UTF-8 (verificado con `file`: p. ej. `ChatPanel.java` ISO-8859, `CreateArmyDialog.java` UTF-8). Por eso se ven `�` en literales.
- Lanzador `PerfectDay_DashBoard/run_perfectday.sh:1-11`: recibe `USER PASS` por argumentos, hace `cd` a una ruta absoluta de otra máquina (`/Users/malopez/Developer/...`), `mvn compile assembly:single`, copia el jar a `/Users/malopez/Developer/tmp` y ejecuta `java -jar … $USER $PASS`. Define `JAVA_HOME` (JDK 1.8.0_25) y `M2_HOME` **después** de compilar y sin `export` (no tienen efecto). La contraseña de Gmail queda visible en `ps`.
- `Main` recoge `args[0..1]` como usuario/contraseña de Google Talk y los pre-rellena en el login (`DB/dashboard/Main.java:59-62`, `DB/dashboard/gui/DashBoard.java:36-37`).
- `Main` tiene un bloque estático con **código de prueba** en producción: carga un icono de la quest "defensa", un properties de soldado y crea un `LANCER HERO` (`DB/dashboard/Main.java:41-49`). Versión impresa: `PERFECTDAY 0.9.1` (`:29`).
- `helper.db` se abre con ruta relativa `./src/main/resources/helper.db` (`CLI/dashboard/threads/DashBoardThreadGroup.java:23`, `HELP/gui/dialog/SimpleHelpDialog.java:43`): solo funciona si el directorio de trabajo es la carpeta del módulo DashBoard (por eso el `cd` del script y por eso existe una segunda copia de `helper.db` en `PerfectDay_DashBoard/src/main/resources/`).
- Logs `PerfectDay_DashBoard/times.log` y `activation_stack.log`: vacíos (0 bytes).
- Tests: `LoaderOfQuestTest` (3 tests, solo imprimen; sin aserciones) y `AppTest` trivial; los informes de surefire en `target/` dicen 0 fallos.

---

## 3. Flujo del jugador fuera de partida

### 3.1 Pantallas y navegación

```mermaid
stateDiagram-v2
  [*] --> Arranque: java -jar ... USER PASS
  Arranque --> MainMenu: Main.run() (DB/dashboard/Main.java:72-76)

  MainMenu --> SeleccionMision: "Un Jugador"
  MainMenu --> LoginGTalk: "Multijugador online"
  MainMenu --> MainMenu: "Multijugador en local" / "Preferencias" / "Conocenos" (vacíos)

  state "Un jugador (quests)" as UnJugador {
    SeleccionMision --> CargaMision: Aceptar
    SeleccionMision --> CargaMision: Cancelar (BUG: sigue con quest=null)
    CargaMision --> DespliegueFijo: coordenadas del .properties
    DespliegueFijo --> PartidaUnJugador: starGame()
  }

  state "Multijugador online (XMPP)" as Multi {
    LoginGTalk --> WarRoom: login OK (roster + chats)
    LoginGTalk --> LoginGTalk: error de conexión
    WarRoom --> ChatPanel: doble clic en contacto / mensaje entrante
    ChatPanel --> ChatPanel: Enviar texto
    ChatPanel --> DescripcionBatalla: "Batalla" (rol HOST)
    DescripcionBatalla --> ChatPanel: Cancelar
    DescripcionBatalla --> AutomataServidor: Aceptar
    WarRoom --> AutomataCliente: llega INITIAL_BATTLE (rol CLIENTE)
    AutomataServidor --> PartidaMulti: receivedOk()
    AutomataCliente --> PartidaMulti: sendGo()
    AutomataCliente --> WarRoom: rechaza la batalla
  }

  PartidaUnJugador --> [*]: (no hay vuelta al menú; stopGame() nunca se invoca)
  PartidaMulti --> [*]
```

Referencias:
- Menú: `DB/dashboard/gui/MainMenu.java:45-122` (botones), `:124-128` (multijugador → `new DashBoard(user, pass)`), `:130-144` (un jugador, comprueba `inGame()`), `:149-170` (`playQuestSoloGame`).
- `playSimpleSoloGame()` (`MainMenu.java:177-209`) — escaramuza rápida contra IA con `DescriptionBattleDialog` + `CreateArmyDialog` + mapa aleatorio — **es código muerto**: no se llama desde ningún sitio (verificado con grep).
- Login: `DB/dashboard/gui/DashBoard.java:34-76` abre un `JDialog` modal con `LoginPanel`; tras cerrarlo, itera el roster y crea un `Chat` Smack por contacto (`:48-53`). Si el login falla y el usuario cierra el diálogo, `getRoster()` devuelve `null` → NPE (inferido de `:48`). El *splash* inicial con el relato de ambientación está comentado (`:56-71`).
- Login real (`DB/dashboard/gui/LoginPanel.java:129-146`): `ConnectionConfiguration("talk.google.com", 5222, "gmail.com")`, `login`, presencia `available`, `getRoster()`. **El mismo bloque está copiado 4 veces** (clic, Enter en botón, Enter en login, Enter en password: `:148-228`). Usuario por defecto cableado: `miguel.developer.game` (`:56`).
- Lobby = `WarRoom` (`DB/dashboard/gui/WarRoom.java`): lista AWT de contactos a la derecha y pestañas de chat al centro (`:145-162`). No hay salas, ni lista de partidas, ni presencia "en partida", ni emparejamiento: **solo se puede retar a un contacto de Gmail** (inferido).
- Chat 1:1: `DB/dashboard/gui/ChatPanel.java:109-117` (Enviar) y `:166-181` (Enter). Botón "Batalla" `:119-164`.
- No existe flujo de fin de partida/retorno: `DashBoardThreadGroup.stopGame()` (`CLI/dashboard/threads/DashBoardThreadGroup.java:68-78`) no tiene llamadores.

### 3.2 El autómata `core/asf` (clave)

Diseño (`DB/core/asf/`):
- `State(name)` tiene dos listas paralelas `movements` (estados destino) y `transactions` (acciones) (`State.java:18-36`; validación de tamaños solo en el constructor completo `:24-30`).
- `Transaction` = `java.lang.reflect.Method` + objeto; `doTransaction()` hace `method.invoke(object)` (`Transaction.java:21-31`).
- `FiniteAutomatonState.move()` **siempre toma `movements.get(0)`** (`FiniteAutomatonState.java:79-94`): el autómata es en la práctica **un pipeline lineal**. `move(State)` fija `actual = destino` y ejecuta la transacción origen→destino (`:69-77`), es decir, **la transacción es la acción de "entrada" en el estado destino**.
- El progreso se muestra en un `LoadingDialog` (barra de 7 pasos, `DB/dashboard/gui/LoadingDialog.java:27-35`), que se cierra cuando el siguiente estado se llama literalmente `"Go!!!"` (`FiniteAutomatonState.java:86-92`) — *magic string*.
- Las transacciones suelen terminar llamando de nuevo a `move()`, por lo que la cadena se ejecuta **recursivamente en la pila del hilo que la arrancó** (EDT de Swing o hilo listener de Smack) hasta llegar a un estado que espera un mensaje de red.

Además existe un **autómata anterior abandonado** en `DB/gamebuilder/GameBuilder.java:38-43` (enum `GameBuilderState`) con `doChangeState()`, `receiveClientAramy()`, `clientAcceptBattle()` (`:74-133`): no se usa (verificado con grep).

#### Autómata HOST ("server") — `DB/gamebuilder/GameBuilderServer.java:39-89`

```mermaid
stateDiagram-v2
  direction LR
  [*] --> InitServer
  InitServer --> WaitClientAcepted: sendBattlePetition()<br/>envía INITIAL_BATTLE(1) con catálogo
  WaitClientAcepted --> ReceiveClientAcepted: [msg ACCEPT(2)] receivedAcepted()<br/>CreateArmyDialog del host
  ReceiveClientAcepted --> OkArmies: [ambos ejércitos] receiveClientArmy() → move()
  OkArmies --> SendMap: sendingMap()<br/>genera mapa 17x17, construye TODOS los minis,<br/>envía ARMY_AND_BATTLEFIELD(4), despliegue dummy
  SendMap --> GameBuilding: [msg DEPLOY(5)] generateGame()<br/>sincroniza posiciones cliente + initGame()
  GameBuilding --> OkWaiting: sendGame()<br/>envía BATTLE_FIELD_FINISHED(6)
  OkWaiting --> Go: [msg GAME_GO(7)] receivedOk()<br/>arranca kernel + gráficos
  Go --> [*]
```

#### Autómata CLIENTE — `DB/gamebuilder/GameBuilderClient.java:34-84`

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Ini
  Ini --> InitClient: [msg INITIAL_BATTLE(1) vía WarRoom] receiveBattlePetition()<br/>"X desea luchar contra usted, Acepta?"
  InitClient --> CreateArmy: sendResponseBattlePettionYes()<br/>envía ACCEPT(2) + CreateArmyDialog
  CreateArmy --> WaitingMapa: sendArmy()<br/>envía ARMY_DESCRIPTION(3)
  WaitingMapa --> MapReceived: [msg ARMY_AND_BATTLEFIELD(4)] receiveMap()<br/>despliegue dummy propio
  MapReceived --> WaitingGame: sendArmyDeploy()<br/>envía DEPLOY(5) = BattelField completo
  WaitingGame --> AllOk: [msg BATTLE_FIELD_FINISHED(6)] receiveGame()<br/>initGame()
  AllOk --> Go: sendGo()<br/>envía GAME_GO(7) + arranca gráficos
  InitClient --> [*]: rechaza → envía DENY(-1)
```

Nota: el cliente no añade el estado `go` a su lista `states` (`GameBuilderClient.java:54-60`), irrelevante en la práctica porque la lista no se consulta.

#### Autómata UN JUGADOR — `DB/gamebuilder/GameBuilderOnePlayer.java:39-84` y especialización de misiones `GameBuilderSelectionQuest.java`

```mermaid
stateDiagram-v2
  direction LR
  [*] --> InitServer
  InitServer --> SetArmyPlayer: configPlayerArmy()<br/>OnePlayer: CreateArmyDialog<br/>Quest: SelectQuestDialog
  SetArmyPlayer --> SetAIArmy: configAIArmy()<br/>OnePlayer: 3 x "Soldier" fijos<br/>Quest: no hace nada
  SetAIArmy --> GenerateMap: generateMap()<br/>OnePlayer: SimpleMapGenerator 17x17 + despliegue dummy<br/>Quest: mapa y posiciones del .properties
  GenerateMap --> Go: starGame()<br/>initGame(OnePlayer) + gráficos<br/>Quest: colores ROJO(IA)/AZUL(jugador)
  Go --> [*]
```

### 3.3 Protocolo de preparación (secuencia completa)

```mermaid
sequenceDiagram
  participant H as Host (GameBuilderServer)
  participant X as Google Talk XMPP
  participant C as Cliente (GameBuilderClient)
  H->>X: chat msg prop conf-perfectday-game = PDM(1, BattleDescription+catálogo)
  X->>C: MessageChatListener: no hay builder para "from" → WarRoom.newBattelPetition
  C->>C: confirm "¿Acepta?"
  C->>H: PDM(2 ACCEPT)
  par ambos crean ejército (modal)
    H->>H: CreateArmyDialog (host)
    C->>C: CreateArmyDialog (cliente)
  end
  C->>H: PDM(3, List<MiniDescription>)  (sin coste: cost=0)
  H->>H: genera mapa + construye minis de AMBOS bandos (stats aleatorios)
  H->>C: PDM(4, ArmiesAndBattleFieldWrapper: minis + BattelField)
  C->>C: despliegue automático (dummyDeployClient)
  C->>H: PDM(5, BattelField completo)
  H->>H: sinchronizedBattleField + initGame(MultiPlayerServer)
  H->>C: PDM(6, BattelField final)
  C->>C: initGame(MultiPlayerClient)
  C->>H: PDM(7 GAME_GO)
  Note over H,C: Partida: mensajes con prop "game-message" → DashBoardThreadGroup.sendEventToKernell
```

Códigos: `DB/dashboard/communication/model/PerfectDayMessageFactory.java:21-28` (`-1 DENY`, `1 INITIAL_BATTLE_CONFIGURATION`, `2 ACCEPT`, `3 ARMY_DESCRIPTION`, `4 ARMY_AND_BATTLEFIELD`, `5 DEPLOY`, `6 BATTLE_FIELD_FINISDHED`, `7 GAME_GO`).

---

## 4. Creación de ejército y reglas de composición

### 4.1 Descripción de batalla (`DescriptionBattleDialog`)

`DB/dashboard/gui/DescriptionBattleDialog.java`:
- "Puntos por Jugador": campo de texto libre, por defecto `100` (`:54`), parseado con `Integer.parseInt` sin control de errores (`:140`) (texto no numérico → excepción no capturada).
- "Misión de la batalla": combo con un único valor "Busqueda y destruccion" (`:57`); `getBattleDescription()` fija siempre `Mission.SEARCH_AND_DESTROY` (`:141`) — el enum solo tiene ese valor (`DB/gamebuilder/model/Mission.java:12-14`).
- "Batalla pública": checkbox **deshabilitado** (`:60`).
- Tamaño de mapa: no configurable; `BattleDescription` lo fija a 17×17 (`DB/gamebuilder/model/BattleDescription.java:27-31`).
- `enemy` (contrincante) **nunca se rellena** (no hay `setEnemy` en ningún flujo), por lo que la etiqueta "Contrincante" del diálogo de ejército muestra vacío (inferido de `CreateArmyDialog.java:39`).

### 4.2 Catálogo ofrecido

El host (o el modo un jugador) rellena `BattleDescription.minis` con **todas las entradas del índice de minis** (`MiniFactory.getIndex()`), con su coste base y `description = "none"` (`TODO get mini description`) (`DB/gamebuilder/GameBuilderServer.java:96-100`, `GameBuilderOnePlayer.java:93-97`). El índice está en `PerfectDay_MinisDatabase/src/main/data/minis/minis.properties`: `Blader, Goliath, Archer, Lancer, Magician, Asassain, Soldier, SoldierX, Druid` (`Blader`, `Soldier` y `SoldierX` apuntan al mismo fichero `simplesoldier.properties`; `curandero.properties` existe pero no está indexado). El catálogo **lo dicta el host** y viaja al cliente dentro del mensaje 1.

### 4.3 Diálogo `CreateArmyDialog` y fórmula de coste

`DB/dashboard/gui/CreateArmyDialog.java`:
- Muestra contrincante, misión, puntos máximos (`:39-41`); combo de unidades (`:45-47`) y combo de nivel con los 6 `MiniLevel` (`:48-52`).
- **Coste por línea** = `MiniDescription.cost × MiniFactory.getMiniCost(level)` (`:264`, `:277`, `:286`).
  - `MiniDescription.cost` = propiedad `cost` del `.properties` de la unidad (`CLI/logicengine/core/industry/MiniFactory.java:137-141`): Soldier/Blader 10, Lancero 11, Goliath 15, Asesino 15, Arquero 18, Mago 20, Druida 10 (`PerfectDay_MinisDatabase/src/main/data/minis/minis/*.properties:38`).
  - Multiplicador por nivel (`CLI/logicengine/model/minis/MiniFactory.java:65-70`, `:130-141`):

| `MiniLevel` | Multiplicador de coste | Puntos de atributo al generar (`MiniFactory.java:33-38`) |
|---|---|---|
| `SIMPLE_SOLDIER` | 1.0 | 3 |
| `SARGENT` | 1.2 | 5 |
| `CENTURION` | 1.6 | 7 |
| `CAPTAIN` | 1.8 | 9 |
| `HERO` | 2.0 | 13 |
| `LEGENDARY_HERO` | 2.5 | 17 |

  Ejemplo: Mago Héroe = 20 × 2.0 = 40 puntos; con 100 puntos caben 10 soldados rasos.
- Coste total = suma de la columna coste (`DB/dashboard/gui/model/ArmyTableModel.java:83-88`).
- **Única regla de composición**: `total ≤ puntos máximos`, comprobada al pulsar "Aceptar" (`CreateArmyDialog.java:247-256`). No hay mínimo de unidades, ni límite por tipo, ni unidades obligatorias, ni límite de héroes.
- Combo "Color del equipo" (Negro/Rojo/Azul/Blanco) **ignorado** (`:162`, nunca se lee).

### 4.4 Defectos de la creación de ejército

1. **Bypass del presupuesto**: el diálogo tiene `DISPOSE_ON_CLOSE` (`CreateArmyDialog.java:88`); cerrar con la X devuelve el ejército sin validar (los llamadores leen `getArmyList()` tras `setVisible(true)`: `GameBuilderServer.java:116-118`, `GameBuilderClient.java:121-123`, `GameBuilderOnePlayer.java:100-104`). También permite un ejército vacío.
2. **El host no revalida** el ejército del cliente: `generateArmyList()` envía cada unidad con `cost = 0` (`ArmyTableModel.java:29-37`) y el host simplemente lo construye (`GameBuilderServer.java:156-158`). Cheat trivial modificando el cliente.
3. `bAddMini` muta el `MiniDescription` compartido del combo (`mini.setLevel(level)`, `CreateArmyDialog.java:263`) en vez de copiarlo (inocuo porque luego `generateArmyList` copia, pero frágil).
4. Las estadísticas de cada mini se generan **aleatoriamente en el host** (nombre aleatorio y reparto de puntos por nivel: `CLI/logicengine/model/minis/MiniFactory.java:206-240`), y el resultado se envía al cliente: el host es autoritativo sobre la generación (bueno), pero el cliente no conoce las stats de su ejército hasta el mensaje 4.
5. **No hay fase de despliegue real**: ambos "despliegues" son automáticos (`DB/gamebuilder/model/DashBoardMiniUtilities.java:40-56`, comentario "Despliege básico. Pdt de mejorar" en `GameBuilderServer.java:172`). Host: filas desde la 2 hacia arriba (`:86-98`) con un *off-by-one* (`jrojo > length` en vez de `>=`, `:93`) y fila decreciente (`irojo--`, `:95`) que acabaría en índice negativo con ejércitos grandes; cliente: filas `alto-2` en adelante (`:72-84`) que desborda tras 2 filas.

---

## 5. Misiones / quests

### 5.1 Formato de datos

Ruta en classpath: `/data/quest` (`CLI/logicengine/core/configuration/Configuration.java:23-29`). Por misión `<q>`, carpeta `QDATA/<q>/` con:

| Fichero | Claves | Lector |
|---|---|---|
| `quests.properties` (índice) | `questN.Nombre=<carpeta>` | `DB/oneplayer/battleloaders/LoaderOfQuest.java:42-56` (solo usa los **valores**; los guarda en un `HashMap` → el orden de la lista es arbitrario) |
| `description_<q>.properties` | `title`, `description`, `tooltip`, `mission`, `points` | `DB/oneplayer/battleloaders/model/Quest.java:133-146` |
| `army_<q>.properties` | `army_evil_size`, `army_heroes_size`, `army_<evil_|heroes_>mini.<i>.{type,level,name,x,y[,description]}` | `DB/oneplayer/battleloaders/model/Army.java:37-85` |
| `battlefield_<q>.properties` | `battlefield.size=W,H`, `battlefield.row.<j>` con `-` hierba, `X` roca, `T` árbol | `DB/oneplayer/battleloaders/model/BattleFieldQuest.java:42-70` |
| `icon_<q>.jpeg` | icono 64×64 | `DB/dashboard/gui/quests/SelectQuestPanel.java:204-210` |

### 5.2 Contenido real

`QDATA/quests.properties:2-4`: `tutorial`, `primer_contacto`, `defensa`.

| Carpeta | `title` | `points` | Ejército IA (evil) | Ejército jugador (heroes) | Mapa |
|---|---|---|---|---|---|
| `tutorial` | "Defensa de un pueblo" | 40 | 2 Soldier SIMPLE_SOLDIER + 1 Soldier SARGENT en x=8, y=2..4 | 2 Soldier SIMPLE_SOLDIER en (2,2),(2,4) | 10×10 |
| `primer_contacto` | "Primer contacto de los buenos contra los malos" | 40 | idéntico | idéntico | idéntico |
| `defensa` | "Tutorial de Perfectday" | 40 | idéntico | idéntico | idéntico |

- Los tres `army_*.properties` y `battlefield_*.properties` son **copias exactas**; los títulos de `tutorial` y `defensa` están **intercambiados** (`QDATA/tutorial/description_tutorial.properties:1` vs `QDATA/defensa/description_defensa.properties:1`). Contenido placeholder.
- `mission` siempre `SEARCH_AND_DESTROY`.

### 5.3 Flujo y defectos

- `SelectQuestDialog` + `SelectQuestPanel`: lista a la izquierda, título/descripción/icono a la derecha (`SelectQuestPanel.java:69-76`, `:194-224`). Se preselecciona la primera (`:75`).
- **Cancelar no cancela**: `questSelected=false` pero el builder sigue y luego hace `quest.getBattleField()` con `quest` nulo → NPE (`DB/gamebuilder/GameBuilderSelectionQuest.java:37-55`, `TODO: CANCELAR PARTIDAS!!` en `:44`; `:61`). Además `PDshow()` pone `DO_NOTHING_ON_CLOSE` (`SelectQuestDialog.java:106`).
- La clave `tooltip` del fichero no coincide con la leída `tooltips` (`Quest.java:145`) → siempre `null`.
- `points` se carga pero **no se usa**: en modo misión el jugador no crea ejército (heroes fijos).
- `mission` se lee pero `initGame()` siempre crea `new SearchAndDestroyMission(null)` (`DB/gamebuilder/GameBuilder.java:237`, `GameBuilderOnePlayer.java:202`); `BattleDescription.mission` tampoco se usa en multijugador.
- `LoaderOfQuest.getQuest(key)` no cachea la quest cargada (`LoaderOfQuest.java:74-80`): se relee del disco en cada selección.
- `BattleFieldQuest` crea `new BattelField(y, x)` (alto, ancho) pero indexa `[i<x][j<y]` (`BattleFieldQuest.java:50`, `:67`; constructor `CLI/logicengine/model/battelfield/BattelField.java:33-36` es `(higth, weidth)` → `Field[higth][weidth]`): funciona solo con mapas cuadrados (inferido: bug latente).
- Las posiciones del `.properties` no se validan contra el terreno (un mini podría caer sobre una roca) (inferido).
- Bandos: "evil" = IA = `trueClientArmy`, color ROJO; "heroes" = jugador = `trueServerArmy`, color AZUL (`GameBuilderSelectionQuest.java:63-83`, `:104-108`).
- Sin progresión: no hay desbloqueo, guardado de progreso, campaña, briefing/debriefing ni condiciones de victoria por misión.

---

## 6. Comunicación y multijugador desde el DashBoard

### 6.1 Capas

| Pieza | Rol | Referencia |
|---|---|---|
| `LoginPanel` | Conexión XMPP (Smack 3.0.4) a Google Talk | `DB/dashboard/gui/LoginPanel.java:131-141` |
| `WarRoom` | Roster → un `Chat` Smack por contacto con `MessageChatListener` | `DB/dashboard/gui/WarRoom.java:130-136` |
| `MessageChatListener` | **Demultiplexor** de todos los mensajes entrantes | `DB/dashboard/communication/MessageChatListener.java:39-67` |
| `GameBuilderGateWay` | Singleton: mapa `usuario → GameBuilderCommunicator` de partidas en construcción | `DB/dashboard/communication/GameBuilderGateWay.java:22-33` |
| `GameBuilderCommunicator` | Envía/recibe `PerfectDayMessage` serializados con XStream; enruta al autómata | `DB/dashboard/communication/GameBuilderCommunicator.java:36-118` |
| `GameBuilderFactory` | Singleton: crea builders y marca `inGameConstruction` (una sola partida a la vez) | `DB/gamebuilder/GameBuilderFactory.java:54-143` |
| `GameBuilderCommunicatorOnePlayer` | Stub que solo hace `logger.warn` | `DB/dashboard/communication/oneplayer/GameBuilderCommunicatorOnePlayer.java:21-46` |
| `DashBoardThreadGroup` (en Client) | Puente DashBoard ↔ kernel/gráficos: `kernellInRun`, `graphicsInRun`, `gameGo()`, `sendEventToKernell()` | `CLI/dashboard/threads/DashBoardThreadGroup.java:20-115` |
| `XMPPPluginsCommunicator` (en Client) | Comunicación del kernel en partida, reutiliza el mismo `Chat` | `CLI/communication/XmppPluginsCommunicator/XMPPPluginsCommunicator.java:44-46`; creado en `DB/gamebuilder/GameBuilder.java:238` |

### 6.2 Formato de mensaje

- Un mensaje XMPP de tipo `chat`; la carga útil va en una **propiedad Smack** (`JivePropertiesExtension` de Smack 3, inferido):
  - `conf-perfectday-game` → preparación (`GameBuilderCommunicator.java:30`).
  - `game-message` → partida (`CLI/communication/masterCommunication/MasterCommunication.java:23`), reenviado al kernel como `MessageReceiveCommand` (`MessageChatListener.java:54-60`).
  - Sin propiedad → texto de chat humano (`MessageChatListener.java:61-63`).
- La propiedad contiene `XStream.toXML(PerfectDayMessage{type, Message (otro XML XStream), clazz, sendtime})` — **doble serialización XML** (`GameBuilderCommunicator.java:55-60`, `PerfectDayMessageFactory.java:44-96`). `sendtime` se usa solo para loguear latencia (`:74-75`).
- Se serializan **grafos de objetos del motor completos** (`BattelField` con todos los `Field` y minis, `List<Mini>`), no DTOs.
- Enrutado: por JID "desnudo" del remitente (`from.substring(0, from.indexOf("/"))`, `MessageChatListener.java:43`): si existe un builder para ese usuario se le entrega; si no, se interpreta como **nueva petición de batalla** (`:45-53`, `TODO: SI nos solicitan partida!!!` en `:50`).

### 6.3 Defectos y riesgos de la capa de comunicación

1. **Transporte extinto**: Google Talk/XMPP de `talk.google.com` ya no admite clientes de terceros (inferido de conocimiento general; el producto Google Talk se retiró). El multijugador original es irrecuperable sin reescribir el transporte.
2. **Ejecución remota de código**: se deserializa con XStream 1.3 (sin lista blanca) XML recibido de otro usuario (`GameBuilderCommunicator.java:72-73`, `:82`, `:91`, `:98`, `:104`; `WarRoom.java:226-227`; `MessageChatListener.java:56`). XStream < 1.4.x tiene CVEs públicas de RCE por deserialización (inferido de conocimiento general).
3. **Cualquier contacto puede disparar una "petición de batalla"** enviando un mensaje con la propiedad (`MessageChatListener.java:51`), lo que además abre un diálogo modal en el hilo de Smack.
4. `DENY_BATTLE` no se trata en el host (`GameBuilderCommunicator.java:86-87`): el host queda esperando para siempre con `inGameConstruction = true`, lo que **bloquea crear otra partida** hasta reiniciar (`GameBuilderFactory.java:57-61`). Lo mismo ocurre ante cualquier excepción en la preparación: el flag solo se limpia en éxito (`GameBuilder.java:305-313`, único `setInGameConstruction(false)` del proyecto).
5. Falta `break` en `case GAME_GO` (`GameBuilderCommunicator.java:109-113`): tras avanzar el autómata loguea "código no reconocido".
6. Sin timeouts, reintentos, ACKs, reconexión ni detección de desconexión. Sin versión de protocolo.
7. `GameBuilderFactory.builders` y `GameBuilderGateWay.gameInConstruction` nunca se limpian tras una partida terminada (solo `delete` al rechazar, `GameBuilderClient.java:103`) → una segunda batalla con el mismo contacto reutilizaría un communicator viejo (inferido).
8. Mensaje de un remitente fuera del roster → `rosterEntry` nulo → NPE en `WarRoom.incommingMessage` (`WarRoom.java:110-118`); JID sin recurso → `StringIndexOutOfBounds` (`MessageChatListener.java:43`).
9. **Modelo de hilos frágil** (inferido, verificar): todas las comprobaciones `Thread.currentThread().getThreadGroup() instanceof DashBoardThreadGroup` (p. ej. `GameBuilderFactory.java:55`, `GameBuilder.java:240`, `GameBuilderOnePlayer.java:175`, `MainMenu.java:131`) se ejecutan desde el EDT de Swing (botones) o desde el hilo de Smack (mensajes). En JDK 8 el EDT pertenece al `ThreadGroup` raíz del `AppContext`, no a `DashBoardThreadGroup`, por lo que esas ramas caerían en `logger.fatal(...)` y la partida no arrancaría o no se registraría el kernel. Si el juego funcionaba, era por algún detalle no visible aquí; en cualquier caso **no debe replicarse**.
10. Diálogos modales (`CreateArmyDialog`, `JOptionPane`) abiertos dentro del hilo listener de Smack (`GameBuilderServer.receivedAcepted` invocado desde `receiveMessage`) bloquean la recepción de mensajes mientras están abiertos (inferido).
11. Chat: sin historial, sin escapado, `printMessage` busca un estilo con el propio mensaje como nombre (`ChatPanel.java:188`); sin chat dentro de la partida desde el DashBoard (el canal es el mismo `Chat`, el uso in-game lo cubre otro analista).

---

## 7. Web Google App Engine

- `WEB/app.yaml:1-17`: app `perfectday-game`, `runtime: python` (Python 2.5, API 1, runtime retirado por Google; inferido de conocimiento general), estáticos `/css`, `/javascripts`, `/modelos` (**las tres carpetas no existen en el repo**), resto a `main.py`.
- Rutas (`WEB/main.py:26-31`):

| Ruta | Handler | Estado |
|---|---|---|
| `/` | `MainPage` (`main.py:14-21`): plantilla `main.html` con usuario Google conectado o enlace a login | existe |
| `/foros` | `Foros` | **no existe** (`from foros import Foros,Posts`, `main.py:11`) |
| `/foros/(.*?)/(.*?)` | `Posts` (p. ej. `/foros/<nombre>/view`, `/foros/<nombre>/add`) | no existe |
| `/login`, `/logout` | `Login`, `Logout` | **no existe** (`from login import ...`, `main.py:12`) |

  Con esos imports rotos **la aplicación no arranca** tal como está en el repo.
- Modelo de datos (`WEB/models.py:4-21`, Datastore `db.Model`):

```mermaid
classDiagram
  class Foro {
    +String name (obligatorio)
    +User creador (obligatorio)
    +DateTime creada (auto)
  }
  class Post {
    +String title (obligatorio)
    +String text (obligatorio, multilínea)
    +User creador (obligatorio)
    +Integer visitas
    +DateTime creada (auto)
  }
  class Comentario {
    +String text (obligatorio, multilínea)
    +User creador (obligatorio)
    +DateTime creada (auto)
  }
  Foro "1" <-- "n" Post : foro (collection posts)
  Post "1" <-- "n" Comentario : post (collection coments)
```

- Índices (`WEB/index.yaml:14-29`): `Comentario(post, creada)`, `Post(foro, creada)` y uno erróneo `Post(foro=, creada)` (`:28`).
- Plantillas (Django 0.96 de webapp):
  - `main.html`: cabecera con usuario, menú Home/Foros, pie "Gracias a todo el equipo de Bits On Fire" (`:40`); HTML mal formado (`<div id="user_info"/>` autocerrado `:12`, `{% endblock %}` después de cerrar el `div` `:37-38`), contenido de ejemplo "Entry one/two".
  - `foros.html`: listado con nº de posts, último post y último comentario; creación de foro solo si `admin` (`:3-13`). Usa campos calculados (`nforos`, `nposts`, `lastpost.ultimousuariocomento`, `ncomentarios`) que no están en el modelo (los calcularía `foros.py`, ausente).
  - `foro.html`: posts del foro; formulario de comentario con etiqueta **`<from>`** en vez de `<form>` (`:39-44`, nunca envía) a una ruta `/comentario` **no registrada**; el bucle usa `post.comentarios` y `post.comentario` en lugar de la colección `coments` (`:31-35`). Crear post también restringido a `admin` (`:3`).
  - `otro.html`: prueba vacía.
- **Qué hacía**: solo un **foro comunitario** con login de cuentas Google. **No** hay ranking, perfiles, estadísticas, descargas, matchmaking ni ninguna API usada por el cliente Java (verificado: ninguna URL de appspot en el DashBoard). Estado: prototipo abandonado.

---

## 8. Sistema de ayuda

### 8.1 Modelo y persistencia

- Jerarquía serializable: `DataBase{Set<Location>, nextLocationID}` → `Location{id, title, Set<Context>}` → `Context{id, title, List<ActionHelpInformation>}` → `ActionHelpInformation{id, title, resumen, completText, next, preview, List interesting}` (`HELP/model/DataBase.java:16-31`, `HELP/model/Location.java:16-42`, `HELP/model/Context.java:21-81`, `HELP/model/ActionHelpInformation.java:18-40`).
- Persistencia: **Java Serialization** de todo el grafo en `helper.db` (`HELP/HelperDatabase.java:36-55`, `:85-96`). Solo `DataBase` declara `serialVersionUID` (`DataBase.java:21`); cambiar cualquier otra clase invalida el fichero.
- Consulta por coordenadas numéricas: `getInformation(location, context, action)` (`HelperDatabase.java:105-107`); si no existe lanza `IndexOutOfBoundsException` (`Context.java:88-95`, `Location.java:109-115`).

### 8.2 Usos en el juego

| Uso | Referencia | Coordenadas |
|---|---|---|
| Diálogo "Enciclopedia" (árbol + texto + enlaces Anterior/Siguiente/Interesante con efecto hover) desde menú Ayuda (acelerador tecla `I`) | `DB/dashboard/gui/DashBoard.java:104-127`; `HELP/gui/dialog/SimpleHelpDialog.java:36-180`, `:280-292` | árbol completo |
| Ctrl+I en el cuadro de texto del chat → `JOptionPane` con la ficha | `DB/dashboard/gui/ChatPanel.java:36`; `HELP/gui/HelperKeyListener.java:33-39` | (0,0,0) = "Soldado" (desajuste de contexto: el chat muestra la ficha del soldado; placeholder, inferido) |
| Splash de inicio con relato y créditos | `DB/dashboard/gui/DashBoard.java:56-71` (**comentado**) y `DB/dashboard/gui/dialog/InitialSplashPage.java` | (1,0,0) y (1,0,1) |

`HelperKeyListener` detecta Ctrl+I en `keyTyped` comparando `getKeyChar()=='i'`; con Ctrl pulsado el carácter suele ser un control (0x09), así que **probablemente nunca se dispara** (inferido). Además imprime en consola cada pulsación (`:35`, `:43`, `:48`).

### 8.3 Editor de contenido

`HELP/gui/HelperManagerGui.java` (aplicación con `main`, `:528-534`) + `HELP/gui/HelperManager.java` + `HELP/gui/ActionDialog.java`: alta/baja de localizaciones, contextos y acciones, con enlaces next/preview y hasta 3 "interesantes". Defectos: ruta Windows cableada `src\main\resources\helper.db` (`HelperManagerGui.java:195`); al **editar** una acción no se guarda a disco (solo el alta llama a `save`, `ActionDialog.java:290-306`) y los "interesantes" se **duplican** en cada edición (`:299-307`); `removeLocation/Context/Action` no persisten (`HelperManager.java:209-237`).

### 8.4 Contenido de `helper.db` (volcado con las clases compiladas de `PerfectDayHelp/target/classes`, solo lectura)

`PerfectDayGame/PerfectDayHelp/src/main/resources/helper.db` (6531 B, Java serialization v5):

```
L0 'Unidades'
  C0 'Unidades'
    A0 Soldado  (resumen "Tipo básico ... bueno en combate y en defensa", next=Lancero, prev=Mago, 1 interesante)
    A1 Lancero  (next=Goliath, prev=Soldado)
    A2 Goliath  (next=Arquero, prev=Lancero)
    A3 Arquero  (next=Mago, prev=Goliath)
    A4 Mago     (prev=Arquero)
  C1 'Características'      (vacío)
  C2 'Ataques y acciones'
    A0 Corte Rápido ("Ataque con la espada")
  C3 'Hechizos y sortilegios' (vacío)
  C4 'Estados'              (vacío)
L1 'Inicio'
  C0 'Splash Page'
    A0 Ambientación  (relato de 1630 caracteres firmado "Almuric": puente del camino del Este, "Los leones de Osgrom", mercenarios de Kesh)
    A1 Creadores     (Miguel Angel López Montellano alakat@gmail.com; Juan Jose Sanchez juanjomalaga@gmail.com)
```

Cada ficha de unidad incluye atributos en estrellas (Ataque, Defensa, Fuerza, Resistencia, Vitalidad, Iniciativa, Afinidad Mágica, Movimiento), ataques (primario, secundario, contraataque, apoyo: "Tormenta de Espadas", "Muro de escudos", "Fuego mágico") y coste (10, 11, 15, 18, 20, coherente con los `.properties`). Es la **única documentación de diseño de unidades en lenguaje natural** del proyecto: útil como semilla del lore y de las fichas.

`PerfectDayGame/PerfectDay_DashBoard/src/main/resources/helper.db` (6442 B, md5 distinto): misma estructura, Soldado sin "interesante" y la ficha del Mago 20 caracteres más larga. Copias divergentes por la ruta relativa (§2.2).

---

## 9. Dependencias

| Dependencia | Versión | Uso | Estado (inferido de conocimiento general, verificar) |
|---|---|---|---|
| Smack (`smack:smack`) | 3.0.4 (2007) | XMPP: login, roster, chat, transporte de partida | Obsoleta; API reescrita en Smack 4.x; repo `maven.it.su.se` probablemente caído |
| Google Talk XMPP | — | Servidor y "lobby" | **Servicio retirado** |
| XStream | 1.3 (2008) | Serialización de todos los mensajes de red | Obsoleta; múltiples CVEs de RCE en deserialización; repo Codehaus cerrado |
| log4j | 1.2.12 | Logging (config `assets/log4j.properties` del Client, `Main.java:34`) | EOL desde 2015; CVEs en 1.x |
| JUnit | 3.8.1 | Tests | Obsoleta |
| Java SE / Swing / AWT | source/target 1.6; ejecutado con JDK 1.8.0_25 | Toda la UI (formularios NetBeans `.form`) | JDKs modernos ya no compilan `-target 1.6` |
| NetBeans GUI Builder | — | `.form` + bloques `GEN-BEGIN/END` | Acopla la UI al IDE |
| Maven plugins | compiler 2.3.2, resources 2.4.3, jar 2.6, assembly (sin versión) | Build | Antiguos; assembly sin versión fijada |
| Google App Engine Python 2.5 + webapp + Django 0.96 templates + `db` Datastore | API 1 | Web de foros | Runtime retirado; `db` sustituido por `ndb`/Firestore |
| Repos Maven | `http://maven.it.su.se/...`, `http://repository.codehaus.org`, `http://repo.maven.apache.org` (sin HTTPS) | | Codehaus cerrado; Maven Central ya exige HTTPS |

---

## 10. Problemas y deuda

### 10.1 Funcionalidad a medio hacer

- Botones vacíos: "Multijugador en local", "Preferencias", "Conocenos" (`MainMenu.java:211-221`).
- Escaramuza rápida contra IA implementada pero inaccesible (`MainMenu.java:177-209`).
- IA del modo escaramuza: "3 Soldier" fijos, `TODO : HAcer algo más molón` (`GameBuilderOnePlayer.java:116-123`).
- Despliegue manual de unidades inexistente (`DashBoardMiniUtilities.java:40-56`).
- Batalla pública (checkbox deshabilitado), misiones distintas de Search&Destroy, tamaño de mapa, color de equipo: UI presente, sin efecto.
- Descripción de minis: `"none"` con `TODO` (`GameBuilderServer.java:98`).
- Cancelación de misiones (`GameBuilderSelectionQuest.java:40-44`), estado de error del autómata (`GameBuilder.java:130`), "mostrar espera" (`GameBuilderClient.java:140`).
- Peticiones de batalla entrantes sin gestor real (`GameBuilderGateWay.newHomeMessage`, `:45-47`, stub).
- Splash con relato comentado (`DashBoard.java:56-71`).
- Sin retorno al menú/lobby tras la partida (`stopGame()` sin uso).
- Web: handlers ausentes, comentarios rotos, estáticos ausentes.
- Contenido de misiones placeholder (§5.2).

### 10.2 Bugs concretos

| # | Bug | Referencia |
|---|---|---|
| B1 | Presupuesto de ejército evitable cerrando el diálogo | `CreateArmyDialog.java:88`, `:247-256` |
| B2 | Host no valida coste/composición del ejército rival | `ArmyTableModel.java:29-37`, `GameBuilderServer.java:156-158` |
| B3 | Rechazo de batalla deja al host bloqueado (`inGameConstruction`) | `GameBuilderCommunicator.java:86-87`, `GameBuilderFactory.java:57-61` |
| B4 | `case GAME_GO` sin `break` | `GameBuilderCommunicator.java:109-113` |
| B5 | Cancelar selección de misión → NPE | `GameBuilderSelectionQuest.java:37-61` |
| B6 | `tooltip` vs `tooltips` | `Quest.java:145` |
| B7 | Mapas de misión no cuadrados indexados al revés (latente) | `BattleFieldQuest.java:50`, `:67` |
| B8 | Despliegue dummy con off-by-one y fila negativa | `DashBoardMiniUtilities.java:86-98` |
| B9 | NPE si el login falla y se cierra el diálogo | `DashBoard.java:48` |
| B10 | NPE/StringIndexOutOfBounds con remitentes fuera del roster o sin recurso | `WarRoom.java:110-118`, `MessageChatListener.java:43` |
| B11 | `parseInt` sin control en puntos de batalla | `DescriptionBattleDialog.java:140` |
| B12 | Títulos de misión cruzados | `QDATA/tutorial/description_tutorial.properties:1`, `QDATA/defensa/description_defensa.properties:1` |
| B13 | Ctrl+I probablemente nunca detectado (inferido) | `HelperKeyListener.java:36` |
| B14 | Edición de ayuda no persiste; "interesantes" duplicados | `ActionDialog.java:290-307` |
| B15 | Comprobaciones de `ThreadGroup` desde EDT/Smack (inferido, riesgo alto) | §6.3 punto 9 |
| B16 | Encoding `windows-1256` vs fuentes ISO-8859-1/UTF-8 | `PerfectDay_DashBoard/pom.xml:89` |
| B17 | Web no arranca (imports inexistentes) y `<from>` | `WEB/main.py:11-12`, `WEB/templates/foro.html:39-44` |

### 10.3 Código muerto / duplicado

- `GameBuilderState` + `doChangeState` + `receiveClientAramy` + `clientAcceptBattle` (`GameBuilder.java:38-133`).
- `BattleArmyDescription` y `BattleFieldDescription` vacías (`DB/gamebuilder/model/BattleArmyDescription.java:15-20`, `BattleFieldDescription.java:15-18`).
- `LoadingDialogEvent`, `InterfaceDialogListener`, `DialogListener` (autor "Lobo") sin uso (`DB/dashboard/gui/model/*`).
- `WarRoom.addChat(String)` lanza "Método en desuso" (`WarRoom.java:123-125`); clase interna `ListRosterModel` sin uso (`:77-107`).
- `GameBuilderCommunicator.sendMessage(Object,int)` sin llamadores (verificado con grep).
- Bloques comentados de inicialización antigua de `Game` (`GameBuilder.java:249-297`, `GameBuilderServer.java:238-266`).
- Código de prueba en el arranque (`Main.java:41-49`).
- Login duplicado 4 veces (`LoginPanel.java:129-228`).
- Copias duplicadas: `PerfectDayGame/src/main/{minis,conf}` = datos de `PerfectDay_MinisDatabase`; web duplicada en dos carpetas; dos `helper.db` divergentes; dos `PerfectDay_MinisDatabase` (uno vacío).
- 27 `TODO` en DashBoard + Help (grep).

### 10.4 Seguridad

- Contraseña de Gmail por línea de comandos y en el script (`run_perfectday.sh:4-11`).
- Deserialización XStream de datos remotos (RCE).
- Deserialización Java de `helper.db` (bajo riesgo: fichero local).
- Mensajes de chat sin sanitizar.

---

## 11. Recomendaciones para la reimplementación

Orientadas a los requisitos obligatorios: **multijugador** y **creación de unidades nuevas** desde la primera iteración.

1. **Servidor autoritativo dedicado** (WebSocket/gRPC) con salas/lobby propios: sustituye Google Talk y el "host = jugador". El servidor ejecuta reglas, genera minis (como ya hacía el host, §4.4.4), valida ejércitos y despliegues. Los clientes solo envían intenciones.
2. **Protocolo con esquema** (JSON Schema o Protobuf) y versión; DTOs mínimos (ids, tipos, coordenadas), nunca grafos de objetos del motor ni deserialización de clases arbitrarias. Conservar la semántica de los 8 mensajes (§3.3) como fases, no como formato.
3. **Máquina de estados de preparación explícita en el servidor**: `LOBBY → INVITADO → ACEPTADO → CREANDO_EJERCITOS → EJERCITOS_VALIDADOS → MAPA_GENERADO → DESPLIEGUE → LISTOS → EN_PARTIDA → FINALIZADA`, con transiciones por eventos tipados, **cancelación, rechazo, timeout y reconexión** en cada estado (lo que faltaba: B3, B5). Sin reflexión ni *magic strings*.
4. **Catálogo de unidades data-driven y editable**: definición de unidad (atributos base, ataques, apoyo, coste base, descripción, icono) en datos versionados con validación de esquema, más un **editor de unidades** (en el cliente o web) cuyo resultado el servidor valida y publica. El índice `minis.properties` + `*.properties` y las fichas de `helper.db` son la semilla.
5. **Reglas de composición como datos**: presupuesto de puntos, multiplicadores por nivel (§4.3), y añadir las que faltaban (mínimo/máximo de unidades, límite de héroes/legendarios, límite por tipo). Validación **en servidor**; el cliente solo previsualiza.
6. **Fórmula de coste revisable**: hoy el coste no depende de las stats generadas (aleatorias); para unidades creadas por usuarios conviene un coste derivado de atributos/habilidades (*point-buy*) o un coste declarado + revisión de balance.
7. **Despliegue manual real** por zonas de despliegue definidas en el mapa/misión, con validación servidor (terreno transitable, dentro de zona).
8. **Misiones como datos** (JSON/YAML con esquema): metadatos, briefing, mapa (conservar la notación de filas `-`/`X`/`T` como formato legible), ejércitos con zonas, **condiciones de victoria** y recompensa/progresión. Reescribir las 3 misiones (son placeholders). Posibilidad de misiones cooperativas multijugador.
9. **Chat** integrado en el servidor (sala de lobby, chat de partida, privados) con moderación básica; no depender de cuentas Gmail.
10. **Identidad**: cuentas propias u OAuth (Google/Discord) sin manejar contraseñas de terceros; nunca por línea de comandos.
11. **Ayuda/enciclopedia**: contenido en Markdown/JSON versionado e internacionalizable, generado en parte desde el catálogo de unidades (fichas automáticas para unidades nuevas). Migrar el texto de `helper.db` (§8.4).
12. **Web**: no portar el foro GAE; usar comunidad externa (Discord/Discourse) o, si se quiere web propia, que sirva perfiles, ranking/historial de partidas y el catálogo de unidades desde la misma API del servidor.
13. **Build/CI**: monorepo con un único build reproducible, dependencias actuales, tests automáticos (incluidos los de protocolo y validación de ejército), sin rutas absolutas ni dependencias del directorio de trabajo; UTF-8 en todo.

### Decisiones candidatas (para registrar en `decisions/` cuando se cree)

| Candidata | Nivel | Decisión propuesta | Razón |
|---|---|---|---|
| DEC-C1 | alta | Servidor de juego dedicado y autoritativo; clientes "tontos" | El original era P2P sobre Google Talk (retirado), con host jugador sin validación (B2) y riesgos de trampa; el multijugador es obligatorio |
| DEC-C2 | alta | Protocolo de red con esquema versionado y DTOs; prohibida la deserialización de objetos arbitrarios | XStream sobre datos remotos = RCE; acoplamiento al modelo interno |
| DEC-C3 | alta | Catálogo de unidades data-driven con editor y validación servidor | Requisito de creación de unidades nuevas desde la primera iteración; el original ya separaba datos (`.properties`) pero sin validación ni editor |
| DEC-C4 | media | Reglas de composición de ejército declarativas y validadas en servidor (presupuesto + límites) | Original: única regla de presupuesto, solo en UI y evitable (B1, B2) |
| DEC-C5 | media | Máquina de estados de preparación explícita con cancelación/timeout/reconexión | Autómata original lineal por reflexión, sin rutas de error (B3, B5) |
| DEC-C6 | media | Misiones y mapas como datos con esquema y condiciones de victoria | Original: 3 misiones idénticas placeholder, `mission` ignorada |
| DEC-C7 | media | Fase de despliegue manual por zonas | Original solo tenía despliegue automático "dummy" con bugs (B8) |
| DEC-C8 | media | Identidad propia/OAuth; sin credenciales de terceros | Original pedía la contraseña de Gmail por CLI |
| DEC-C9 | media | No reimplementar la web GAE de foros; comunidad externa o web ligada a la API | Prototipo no funcional sin valor de negocio que conservar |
| DEC-C10 | media | Ayuda/enciclopedia en formato texto versionado (Markdown/JSON) generado en parte del catálogo | Java Serialization frágil y dos copias divergentes; unidades nuevas necesitan ficha automática |

---

## 12. Glosario de términos (original → significado)

| Término original | Significado |
|---|---|
| **DashBoard** | Aplicación lanzadora/lobby de escritorio (menú, login, chats, preparación de partida). También la ventana principal multijugador (`DashBoard.java`) |
| **MainMenu** | Menú inicial con los modos de juego |
| **WarRoom** ("sala de guerra") | Panel de lobby: lista de contactos (roster) + pestañas de chat |
| **Roster / RosterEntry** | Lista de contactos XMPP de la cuenta Gmail; hace las veces de lista de jugadores |
| **ChatPanel** | Pestaña de chat 1:1 con un contacto, con botón "Batalla" |
| **Batalla / petición de batalla** | Reto a otro jugador para iniciar una partida multijugador |
| **GameBuilder** | Constructor de partida: autómata que prepara la partida (variantes Server, Client, OnePlayer, SelectionQuest) |
| **Server / Client (en GameBuilder)** | Rol en la preparación: Server = jugador que reta (host autoritativo), Client = jugador retado. No son procesos servidor/cliente reales |
| **FiniteAutomatonState / State / Transaction** (`core/asf`, "autómata de estados finitos") | Motor genérico de estados con acciones invocadas por reflexión |
| **"Go!!!"** | Nombre del estado final de todos los autómatas; dispara el cierre del diálogo de carga |
| **InGameConstruction** | Flag global: hay una partida en preparación (impide crear otra) |
| **GameBuilderGateWay** | Registro de partidas en construcción por usuario remoto |
| **GameBuilderCommunicator** | Canal de mensajes de preparación con un contrincante |
| **PerfectDayMessage (PDM)** | Sobre de mensaje de red: tipo, carga XML, clase, hora de envío |
| **conf-perfectday-game / game-message** | Nombres de las propiedades XMPP que transportan mensajes de preparación y de partida |
| **BattleDescription** | Configuración de la batalla: misión, puntos, pública, catálogo de minis, tamaño, enemigo |
| **MiniDescription** | Descripción ligera de una unidad para preparación: tipo, nivel, coste, nombre, posición inicial |
| **Mini** | Unidad/miniatura del juego |
| **MiniLevel** | Rango de la unidad: SIMPLE_SOLDIER, SARGENT, CENTURION, CAPTAIN, HERO, LEGENDARY_HERO; multiplica coste y puntos de atributo |
| **Coste / puntos / Point** | Presupuesto del ejército ("Puntos por Jugador") y precio de cada unidad |
| **Contrincante (enemy)** | Rival en la batalla |
| **Mission / SEARCH_AND_DESTROY** ("Búsqueda y destrucción") | Tipo de objetivo de partida; único implementado |
| **Quest** ("misión" en la UI) | Escenario de un jugador predefinido: descripción, mapa y ejércitos |
| **evil / heroes** | Bandos de una quest: IA ("del mal") y jugador ("héroes") |
| **BattelField / Field / TypeField** | Mapa de batalla (sic, "Battel"), casilla y tipo de terreno (GRASS `-`, ROCK `X`, TREE `T`) |
| **Despliegue (deploy)** | Colocación inicial de las unidades en el mapa |
| **ArmiesAndBattleFieldWrapper** | Paquete con ambos ejércitos construidos y el mapa, enviado por el host |
| **DashBoardThreadGroup / KernellThreadGroup / GraphicsEngineThreadGroup** | Grupos de hilos: lanzador, núcleo de reglas ("kernell") y motor gráfico; el primero hace de puente |
| **GameMode** | OnePlayer, MultiPlayerServer, MultiPlayerClient |
| **ActivationStack / Accident** | Pila de activaciones/turnos de la partida (lo detalla el analista del Client) |
| **Enciclopedia / Helper / HelperDatabase** | Sistema de ayuda contextual |
| **Location / Context / ActionHelpInformation** | Niveles de la ayuda: pantalla, zona de pantalla, ficha concreta |
| **resumen / completText / next / preview / interesting** | Campos de una ficha de ayuda: resumen, texto completo, siguiente, anterior (sic "preview"), relacionadas |
| **Splash Page / Ambientación** | Pantalla de inicio con relato de lore |
| **Foro / Post / Comentario** | Entidades de la web GAE |
| **Bits On Fire** | Nombre del equipo/estudio (`es.bitsonfire`) |
| **Lobo** | Autor secundario de algunas clases de UI (`LoadingDialog`, eventos) |
