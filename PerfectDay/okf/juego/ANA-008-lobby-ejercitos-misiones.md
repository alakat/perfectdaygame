---
id: ANA-008
type: doc
title: Lobby, ejércitos y misiones
status: vigente
tags: [analisis, lobby, ejercito, misiones, preparacion-de-partida, web]
relations:
  refines: [ANA-000]
  related: [ANA-A, ANA-B, ANA-C, REQ-011, REQ-024, REQ-031, REQ-032, REQ-033, REQ-034, REQ-037, REQ-038, REQ-042, REQ-070, DEC-003, DEC-011, DEC-012]
---

# Lobby, ejércitos y misiones

Todo lo que rodea a la partida: el menú, el lobby, la preparación de partida (autómata), la creación de ejército, las misiones y la web. Detalle en [[ANA-C]] §3-5 y §7.

## 1. Menú y navegación

`MainMenu` tiene 5 botones, de los que **solo funcionan 2**:

| Botón | Destino | Estado |
|---|---|---|
| Un Jugador | Selección de misión → partida contra la IA | Funciona |
| Multijugador online | Login de Google Talk → `WarRoom` | Roto hoy (depende de Google Talk) |
| Multijugador en local, Preferencias, Conocenos | Manejadores vacíos | No existe |

La **escaramuza rápida contra la IA** (`playSimpleSoloGame`: descripción de la batalla, ejército propio, mapa aleatorio e IA con 3 soldados fijos) está implementada, pero **nadie la llama**. Tras la partida **no se puede volver al menú**: `stopGame()` no tiene llamadores.

```mermaid
stateDiagram-v2
  [*] --> MainMenu: java -jar … USER PASS
  MainMenu --> SeleccionMision: "Un Jugador"
  MainMenu --> LoginGTalk: "Multijugador online"
  SeleccionMision --> PartidaUnJugador: Aceptar
  SeleccionMision --> PartidaUnJugador: Cancelar (BUG: sigue con quest=null → NPE)
  LoginGTalk --> WarRoom: login correcto (roster + chats)
  WarRoom --> ChatPanel: doble clic en un contacto
  ChatPanel --> DescripcionBatalla: "Batalla" (rol host)
  DescripcionBatalla --> AutomataHost: Aceptar
  WarRoom --> AutomataInvitado: llega INITIAL_BATTLE (rol invitado)
  AutomataHost --> PartidaMulti
  AutomataInvitado --> PartidaMulti
  PartidaUnJugador --> [*]: sin vuelta al menú
  PartidaMulti --> [*]
```

## 2. Lobby (`WarRoom`)

- Lista AWT de contactos de Gmail y pestañas de chat 1:1 con un botón "Batalla".
- **No hay salas, ni lista de partidas, ni presencia "en partida", ni emparejamiento.**
- Usuario por defecto cableado (`miguel.developer.game`).
- Defectos:
  - el bloque de login está copiado 4 veces;
  - NPE si el login falla y se cierra el diálogo;
  - NPE o `StringIndexOutOfBounds` con remitentes fuera del roster;
  - chat sin historial ni escapado.

Dirección: lobby y salas propios ([[REQ-031]]), cuentas propias u OAuth sin credenciales de terceros ([[REQ-038]]) y chat ([[REQ-037]]).

## 3. Preparación de partida: el autómata `core/asf`

**Diseño:**
- Cada estado (`State`) tiene dos listas paralelas, `movements` y `transactions`.
- Una `Transaction` es un `java.lang.reflect.Method`.
- `FiniteAutomatonState.move()` **siempre toma `movements.get(0)`**, así que en la práctica el autómata es un *pipeline* lineal.
- La transacción es la acción de entrada en el estado de destino. Las transacciones vuelven a llamar a `move()` de forma recursiva en el hilo que las arrancó (el EDT o el hilo de Smack) hasta llegar a una espera de red.
- El diálogo de carga se cierra cuando el estado siguiente se llama literalmente `"Go!!!"`.

```mermaid
stateDiagram-v2
  direction LR
  state "Host (GameBuilderServer)" as H {
    [*] --> InitServer
    InitServer --> WaitClientAcepted: envía INITIAL_BATTLE(1)
    WaitClientAcepted --> ReceiveClientAcepted: [ACCEPT(2)] ejército del host
    ReceiveClientAcepted --> OkArmies: [ARMY_DESCRIPTION(3)]
    OkArmies --> SendMap: mapa 17×17 + genera las unidades + envía (4) + despliegue automático
    SendMap --> GameBuilding: [DEPLOY(5)] initGame
    GameBuilding --> OkWaiting: envía BATTLE_FIELD_FINISHED(6)
    OkWaiting --> Go: [GAME_GO(7)] arranca el kernel y los gráficos
  }
  state "Invitado (GameBuilderClient)" as C {
    [*] --> Ini
    Ini --> InitClient: [INITIAL_BATTLE(1)] "¿Acepta?"
    InitClient --> CreateArmy: envía ACCEPT(2) + ejército
    InitClient --> Rechazo: envía DENY(-1) (el host queda bloqueado)
    CreateArmy --> WaitingMapa: envía ARMY_DESCRIPTION(3)
    WaitingMapa --> MapReceived: [(4)] despliegue automático
    MapReceived --> WaitingGame: envía DEPLOY(5)
    WaitingGame --> AllOk: [(6)] initGame
    AllOk --> Go2: envía GAME_GO(7)
  }
```

Variante **un jugador** (`GameBuilderOnePlayer` y su especialización `GameBuilderSelectionQuest`): `InitServer → SetArmyPlayer → SetAIArmy → GenerateMap → Go`. En modo misión, el ejército, el mapa y las posiciones salen del `.properties`.

**Carencias:**
- no hay cancelación, rechazo tratado, timeout ni estado de error;
- el flag `inGameConstruction` solo se limpia en caso de éxito, así que un rechazo o una excepción **impiden crear otra partida** hasta reiniciar;
- no hay despliegue manual.

Dirección ([[REQ-032]]): máquina de estados explícita en el servidor, con estos estados: `LOBBY → INVITADO → ACEPTADO → CREANDO_EJERCITOS → EJERCITOS_VALIDADOS → MAPA_LISTO → DESPLIEGUE → LISTOS → EN_PARTIDA → FINALIZADA`. Cada estado debe admitir cancelación, rechazo, timeout y reconexión.

## 4. Creación de ejército

**`DescriptionBattleDialog`:**
- "Puntos por Jugador": por defecto 100, en texto libre y con `parseInt` sin control.
- Condición de victoria: solo "Búsqueda y destrucción".
- "Batalla pública": deshabilitada.
- Mapa: fijo en 17×17.

**`CreateArmyDialog`:** se elige la unidad y el rango (los 6 de `MiniLevel`). El coste de cada línea es

```
coste_linea = cost(.properties de la unidad) × multiplicador(rango)
coste_total = Σ coste_linea ≤ presupuesto de ejército
```

Multiplicadores: 1.0 / 1.2 / 1.6 / 1.8 / 2.0 / 2.5. Tabla completa en [[ANA-006]] §4.

- El catálogo ofrecido lo dicta el host: todas las entradas del índice, con `description="none"`.
- **Única regla de composición:** que el total no supere el presupuesto. No hay mínimo, ni límites por tipo, ni límite de héroes.

**Defectos:**
1. **Presupuesto evitable:** basta con cerrar el diálogo con la X (`DISPOSE_ON_CLOSE`). También se puede crear un ejército vacío.
2. **El host no revalida** el ejército del invitado, que llega con `cost=0`. Es una trampa trivial.
3. El combo "Color del equipo" se ignora y el "Contrincante" sale siempre vacío.
4. **Despliegue automático "dummy"** con *off-by-one* y filas negativas en ejércitos grandes (`DashBoardMiniUtilities.java:72-98`).

**Contradicción resuelta:** [[ANA-B]] habla de un "diálogo de despliegue" (`showDeployDialog`), mientras que [[ANA-C]] dice que el despliegue es automático. El código da la razón a [[ANA-C]]: `showDeployDialog` solo delega en `dummyDeployClient` o `dummyDeployOnePlayer` (`DashBoardMiniUtilities.java:44-56`).

Dirección:
- creación de ejército validada en el servidor, con reglas de composición en datos ([[REQ-033]], [[REQ-024]]);
- despliegue manual por zonas de despliegue ([[REQ-034]]).

## 5. Misiones

Formato (`data/quest/`):

| Fichero | Claves |
|---|---|
| `quests.properties` | `questN.Nombre=<carpeta>`; se guarda en un `HashMap`, así que el orden es arbitrario |
| `description_<q>.properties` | `title`, `description`, `tooltip` (se lee como `tooltips` y por eso siempre vale `null`), `mission`, `points` |
| `army_<q>.properties` | `army_{evil\|heroes}_size`; `army_{evil\|heroes}_mini.<i>.{type,level,name,x,y}` |
| `battlefield_<q>.properties` | Mapa por filas ([[ANA-003]] §4) |
| `icon_<q>.jpeg` | Icono de 64×64 |

Contenido real:

| Carpeta | `title` | IA ("evil", roja) | Jugador ("heroes", azul) |
|---|---|---|---|
| `tutorial` | "Defensa de un pueblo" (cruzado) | 2 Soldier SIMPLE_SOLDIER + 1 Soldier SARGENT "Jefe" en x=8, y=2..4 | 2 Soldier SIMPLE_SOLDIER en (2,2) y (2,4) |
| `primer_contacto` | "Primer contacto de los buenos contra los malos" | idéntico | idéntico |
| `defensa` | "Tutorial de Perfectday" (cruzado) | idéntico | idéntico |

**Son placeholders:**
- las tres misiones tienen el mismo ejército y el mismo mapa;
- `points=40` se carga, pero no se usa, porque en modo misión el jugador no compone su ejército;
- `mission` se lee, pero `initGame()` siempre crea `SearchAndDestroyMission`;
- no hay narrativa, objetivos, progresión, guardado ni campaña.

Dirección: misiones en datos, con condición de victoria, zonas de despliegue, ejércitos y textos ([[REQ-042]], [[REQ-011]]). Hay que reescribir el contenido; no se migra.

## 6. Web en Google App Engine

- Python 2.5 + `webapp` + plantillas Django 0.96 + `db` de Datastore. La app se llama `perfectday-game`.
- **Solo un foro**, con el modelo `Foro` 1→n `Post` 1→n `Comentario` y login con cuentas de Google.
- **No arranca:** importa `foros.py` y `login.py`, que no existen. Las carpetas de estáticos tampoco existen y las plantillas tienen errores (`<from>` en lugar de `<form>`, colecciones mal nombradas).
- No hay ranking, perfiles, estadísticas ni ninguna API usada por el juego.
- **No se porta** ([[DEC-011]]).
- La nueva versión es web sin instalación ([[REQ-070]]); la comunidad puede ser externa.
