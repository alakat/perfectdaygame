---
id: ANA-001
type: doc
title: Arquitectura original
status: vigente
tags: [analisis, arquitectura, hilos, eventos, build]
relations:
  refines: [ANA-000]
  related: [ANA-B, ANA-C, REQ-020, REQ-073, DEC-001, DEC-002, DEC-003, DEC-005, DEC-009, DEC-011]
---

# Arquitectura original

Cómo se organizaba y ejecutaba el juego de 2015. La conclusión principal es que **la infraestructura no se porta** ([[DEC-001]], [[DEC-011]]). Solo sirven como referencia la separación entre petición y respuesta (REQUEST/RESPONSE) y el patrón de factorías por índice, que reaparecen como intención y evento de dominio en [[DEC-009]]. Detalle en [[ANA-B]] §2-4 y [[ANA-C]] §2.

## 1. Módulos Maven

| Módulo | GAV | En el reactor | Contenido |
|---|---|---|---|
| `PerfectDayGame` (padre `pom`) | `es.bitsonfire:PerfectDayGame:1.0-SNAPSHOT` | raíz | `App.java` "Hello World" y una copia duplicada de los datos de unidades |
| `PerfectDay_DashBoard` | `…:1.0-SNAPSHOT` | sí | Lanzador, lobby, GameBuilders y misiones; `jar-with-dependencies` |
| `PerfectDay_IEngine3D` | `…:1.0-SNAPSHOT` | sí | En el reactor solo hay un `AppTest`; el motor jPCT no compila ([[ANA-010]]) |
| `PerfectDayGame/PerfectDay_MinisDatabase` | `…:1.0-SNAPSHOT` | sí | Vacío: el DashBoard depende de la otra `PerfectDay_MinisDatabase:1.0` |
| `PerfectDayHelp` | `…:1.0` | no | Enciclopedia |
| `PerfectDay_IEngine`, `PerfectDay_MapTools`, `PerfectDay_GoogleWeb` | `…:1.0-SNAPSHOT` | no | Pasarela 3D, generador de mapas y web Python |
| `PerfectDay_Client` (raíz del repo) | `…:PerfectDay_Client:1.0` | no | Motor, reglas, red, IA y UI dummy |
| `PerfectDay_MinisDatabase` (raíz del repo) | `…:1.0` | no | Datos (`data/minis`, `data/quest`) y clase ancla `PDMinisDatabase` |
| `MapGenerator` | `es.bitonfire.perfectday:MapGenerator:1.0-SNAPSHOT` | no | Generador por sectores (groupId con errata) |

El reactor no construye el juego. Había que hacer `mvn install` a mano de Client, Help y MinisDatabase (versión 1.0) antes del DashBoard (inferido). Se lanzaba con `run_perfectday.sh USER PASS`, que tiene rutas absolutas de otra máquina y deja la contraseña de Gmail visible en `ps`.

```mermaid
graph TD
  DASH[PerfectDay_DashBoard] --> CLIENT[PerfectDay_Client 1.0]
  DASH --> HELP[PerfectDayHelp 1.0]
  DASH --> MDB[PerfectDay_MinisDatabase 1.0]
  CLIENT --> HELP
  CLIENT --> MDB
  MG[MapGenerator] --> CLIENT
  CLIENT --> SMACK[smack 3.0.4]
  CLIENT --> XS[xstream 1.3]
  CLIENT --> L4J[log4j 1.2.12]
  IE[PerfectDay_IEngine] -. jPCT no declarado .-> IE3D[PerfectDay_IEngine3D]
  DASH -. XMPP .-> GTALK[(talk.google.com:5222)]
```

## 2. Grupos de hilos como contenedor de contexto

Se usan tres `ThreadGroup` como *service locator*. `Game.getGame()`, `EventManager.getInstance()` y `Game.getPerfectDayGUI()` devuelven un objeto u otro según el grupo al que pertenezca el hilo que llama (`Game.java:93-112`, `EventManager.java:83-101`).

| Hilo o grupo | Rol |
|---|---|
| `DashBoardThreadGroup` (singleton) → `DashBoard-Main` | Lanza `MainMenu`; toda la UI del lobby nace aquí. Hace de puente con `sendEventToKernell`, que **descarta en silencio** si el hilo llamante no es de DashBoard ni de Kernell |
| `KernellThreadGroup` → `Kernell-EventManger` | Bucle principal real (`EventManagerRunnable`) |
| `KernellThreadGroup` → `Kernell-core` (solo servidor) | Espera activa hasta tener apiladas tantas activaciones como unidades; luego llama una vez a `nextAccident()` y muere |
| `CommandRunner` | **Un hilo nuevo por cada `Command`** (`PutEventCommand`, `DoActionCommand`, `GoForAllCommand`, `MessageReceiveCommand`) |
| `GraphicsEngineThreadGroup` | Solo hace `setVisible` del JFrame |
| EDT de Swing e hilos de Smack | Generan las entradas del usuario y de la red |

Defectos estructurales (ver [[ANA-011]]):
- `wait/notify` sin monitor;
- *lost wake-up* en el bucle de eventos;
- `ArrayList` de eventos no sincronizada;
- el estado de juego se lee desde el EDT sin sincronización;
- `Thread.stop()` y `ThreadGroup.stop()`, eliminados en JDK 20+.

**Contradicción entre informes, resuelta parcialmente:** [[ANA-B]] supone que el EDT hereda el grupo DashBoard y [[ANA-C]] que no, en cuyo caso las comprobaciones de grupo fallarían. El bloque estático de `Main` (`Main.java:28-49`) no toca AWT ni Swing, y el primer uso de Swing ocurre en el hilo `DashBoard-Main` (`Main.java:63,75`). Eso hace plausible la hipótesis de [[ANA-B]], aunque la conducta final depende de la versión del JDK (inferido). En cualquier caso, el patrón no se replica.

## 3. Bucle de eventos REQUEST/RESPONSE

No hay *game loop* con *tick*: el juego avanza por **encadenamiento de eventos**. Un `Event` lleva un `EventType` que vale `REQUEST` (petición de acción) o `RESPONSE` (acción ya decidida, que solo hay que aplicar y pintar). `EventManager` despacha a 11 *processors* mediante cadenas de `instanceof`.

```mermaid
flowchart LR
  UI[UI Swing / IA / red] -- Command --> CR[CommandRunner<br/>1 hilo por comando]
  CR -- addEvent REQUEST --> Q[(Cola EventManager)]
  Q --> EL[EventManagerRunnable]
  EL --> P{Processor}
  P -- servidor: valida, tira dados, muta Game --> R[addEvent RESPONSE]
  R --> Q
  P -- RESPONSE: aplica + redraw --> GUI[GraphicsEngine]
  P -- servidor: sendEvent --> MC[MasterCommunication → XMPP]
  P -- evento terminal --> NA[Game.nextAccident]
  NA -- pop suceso → evento --> Q
```

Secuencia en el servidor (o en modo un jugador):
1. `Game.initializedActivationState()` apila una activación por unidad en `UT = trunc(10 − INI)` (`Game.java:457-470`; ver [[ANA-002]]).
2. `nextAccident()` comprueba la condición de victoria, saca el siguiente suceso (`Accident`), fija `actualTime` y lo convierte en un evento.
3. Los *processors* terminales (`EndTurnProcessor`, `OffensiveActionProcesor`, `ActivationStateProcessor`, `ClearStateProcessor`) vuelven a llamar a `nextAccident()`.
4. El cliente remoto nunca llama a `nextAccident()`: se limita a replicar ([[ANA-007]]).

| Evento | Processor | Efecto |
|---|---|---|
| `PutActionEvent` | `PutActivationProcessor` | Apila una activación |
| `ActivationEvent` | `ActivationProcessor` | Da el control a una unidad (humano o IA) |
| `MovedMiniEvent` | `MoveMiniProcessor` | Mueve la unidad, reproyecta apoyos y suma UT |
| `CombatEvent` | `CombatProcessor` | Resuelve el combate o apila un ataque preparado |
| `OffensiveActionEvent` | `OffensiveActionProcesor` | Vence un ataque preparado |
| `EndTurnEvent` | `EndTurnProcessor` | Programa la siguiente activación en `actualTime + ut` |
| `PutAccidentEvent` | `PutAccidentProcessor` | Apila un suceso genérico |
| `ActivationStateEvent` / `ClearStateEvent` | `ActivationStateProcessor` / `ClearStateProcessor` | Tick o fin de un estado alterado |
| `CastSpellEvent` | `CastSpellsProcessor` | **Lanza `UnsupportedOperationException` y mata el bucle** |
| `EndBattleEvent` | `EndBattleProcessor` | Nadie lo instancia (código muerto) |

Existían **dos motores de turno**: `Accident.doAccident`, obsoleto y síncrono, y `doAccidentWithEvent`, el que se usaba. Además, `Command` tiene dos significados: tarea de hilo (`threads/`) y registro de resultado del log de combate (`logicengine/model/command/`).

## 4. Factorías y carga de contenido

`IndexFactory` carga un índice `.properties` desde el classpath (`PDMinisDatabase.class.getResourceAsStream`) y funciona en dos modos:
- **índice de properties** (`clave = ruta/fichero.properties`): unidades, armas, hechizos, estados y apoyos;
- **índice de clases** (`clave = FQCN`, instanciada por reflexión): alcances, funciones de impacto, daño, efecto y fallo, y modificadores.

Ante un error de E/S o de clase hace `System.exit(0)`. Todas las factorías son *singletons lazy* no thread-safe. Formato y extensibilidad en [[ANA-006]].

## 5. Configuración

- No hay fichero de configuración de partida: la construye el autómata del DashBoard ([[ANA-008]]).
- Modo de juego (`GameMode`): `OnePlayer`, `MultiPlayerServer` o `MultiPlayerClient`.
- Jugadores fijos "Rojo" (servidor) y "Azul" (cliente o IA), ambos en `Color.BLACK` por defecto.
- Rutas de datos: `/data/minis/`, `/data/quest` y `/data/conf/basic-attributes.properties`.
- Logging: `assets/log4j.properties`.
- IA: `assets/brains/brain.properties`.
- `helper.db` se abre con la ruta relativa `./src/main/resources/helper.db`, de modo que depende del directorio de trabajo.
- Codificación declarada `windows-1256` (árabe) frente a fuentes en ISO-8859-1 y UTF-8: produce mojibake.

## 6. Lecciones para la nueva arquitectura

| Original | Problema | Dirección en la nueva versión |
|---|---|---|
| `ThreadGroup` como contexto | Errores de enrutamiento silenciosos | Inyección explícita; partida = actor monohilo ([[DEC-009]]) |
| Un hilo por comando | Reordena los mensajes de red | Cola FIFO por sala |
| REQUEST/RESPONSE mutando el propio evento | Evento y resultado se confunden | Intención → validación → eventos de dominio ([[DEC-009]]) |
| Servidor = cliente del retador | Autoridad mezclada | Servidor autoritativo dedicado ([[DEC-003]]) |
| Reflexión por FQCN en los datos | Contenido acoplado a Java | Primitivas parametrizables por clave ([[DEC-005]]) |
| `System.exit` en las factorías | Caída sin diagnóstico | Validación por esquema con errores claros ([[REQ-020]]) |
| Build manual con repositorios muertos | No reproducible | Monorepo con build reproducible ([[REQ-073]], [[DEC-002]]) |
