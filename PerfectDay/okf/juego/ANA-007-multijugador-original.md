---
id: ANA-007
type: doc
title: Multijugador original
status: vigente
tags: [analisis, multijugador, red, xmpp, seguridad]
relations:
  refines: [ANA-000]
  related: [ANA-B, ANA-C, REQ-001, REQ-013, REQ-030, REQ-031, REQ-035, REQ-036, REQ-037, REQ-039, REQ-040, REQ-071, DEC-003, DEC-004, DEC-008, DEC-011]
---

# Multijugador original

Cómo jugaban dos personas en 2015 y por qué no se puede rescatar. Detalle en [[ANA-B]] §5 y §9.2, y en [[ANA-C]] §3.3 y §6.

## 1. Topología

- **2 jugadores en P2P con host autoritativo.** Quien lanza el reto actúa como "servidor" (jugador "Rojo") y el retado como "cliente" ("Azul"). No existe ningún proceso servidor dedicado.
- **Descubrimiento del rival:** la lista de contactos (*roster*) de Gmail. Solo se puede retar a un contacto ([[ANA-008]]).
- **Modo un jugador:** el mismo código con `server=true`. La comunicación (`OnePlayerPlugCommunication`) es un sumidero: su condición `event instanceof Event` siempre es cierta y descarta todo. El host procesa todo en local.

## 2. Transporte

| Aspecto | Detalle |
|---|---|
| Protocolo | XMPP con **Smack 3.0.4** (2007) |
| Servidor | `talk.google.com:5222`, servicio `gmail.com`, cableado en código y copiado 5 veces en `LoginPanel` |
| Identidad | Cuenta de Gmail; contraseña en claro por argumentos de línea de comandos |
| Canal | Un `Chat` de Smack por contacto; la partida **reutiliza el chat del lobby** |
| Demultiplexado | `MessageChatListener`: la propiedad `conf-perfectday-game` se envía a la preparación de partida, `game-message` al kernel y un mensaje sin propiedad es texto de chat |
| Estado hoy | **Muerto**: Google cerró el XMPP de Talk a los clientes de terceros |

## 3. Formato de mensaje (doble XML)

```xml
<message type="chat" to="rival@gmail.com/...">
  <properties xmlns="http://www.jivesoftware.com/xmlns/xmpp/properties">  <!-- (inferido) -->
    <property>
      <name>game-message</name>            <!-- o conf-perfectday-game -->
      <value type="string">
        &lt;...PerfectDayMessage&gt;
          &lt;type&gt;99&lt;/type&gt;                       <!-- 99 en partida; 1..7 / -1 en preparación -->
          &lt;Message&gt;...XML de XStream del Event (grafo completo)...&lt;/Message&gt;
          &lt;clazz&gt;org.perfectday...CombatEvent&lt;/clazz&gt;
          &lt;sendtime&gt;1440...&lt;/sendtime&gt;         <!-- solo para medir la latencia -->
        &lt;/...PerfectDayMessage&gt;
      </value>
    </property>
  </properties>
</message>
```

- El sobre `PerfectDayMessage {int type; String Message; Class clazz; long sendtime}` se serializa con **XStream 1.3**. Viaja el **grafo completo de objetos**: la unidad con sus armas, apoyos, casillas, etc.
- La identidad se recupera por el `id` de `ReferenceObject`. Algunos processors trabajan sobre **copias** deserializadas en lugar de las instancias vivas.
- Hubo un protocolo tipado (`org/perfectday/message/**`, `MessageType`), pero quedó abandonado: no se instancia en ningún sitio.

| Código de preparación | Nombre | Sentido |
|---|---|---|
| 1 | `INITIAL_BATTLE_CONFIGURATION` (con catálogo y costes) | host → invitado |
| 2 / −1 | `ACCEPT` / `DENY` (el host no trata `DENY`) | invitado → host |
| 3 | `ARMY_DESCRIPTION` (enviado con `cost=0`) | invitado → host |
| 4 | `ARMY_AND_BATTLEFIELD` (ambos ejércitos con atributos ya generados + mapa) | host → invitado |
| 5 | `DEPLOY` (`BattelField` completo) | invitado → host |
| 6 | `BATTLE_FIELD_FINISHED` | host → invitado |
| 7 | `GAME_GO` (falta el `break` en el `switch`) | invitado → host |

En partida (`type=99`):
- **host → invitado:** `PutActionEvent`, `ActivationEvent`, `MovedMiniEvent`, `CombatEvent`, `OffensiveActionEvent`, `PutAccidentEvent`, `ActivationStateEvent` y `ClearStateEvent`, todos como `RESPONSE`.
- **invitado → host:** `MovedMiniEvent` (`RESPONSE`), `CombatEvent` (`REQUEST`) y `EndTurnEvent` (`RESPONSE`).

## 4. Handshake y partida

```mermaid
sequenceDiagram
  autonumber
  participant H as Host "servidor" (Rojo)
  participant X as Google Talk XMPP
  participant C as Invitado "cliente" (Azul)
  Note over H,C: Lobby: login, roster, chat de texto
  H->>X: [1] INITIAL_BATTLE_CONFIGURATION(BattleDescription + catálogo)
  X->>C: WarRoom.newBattelPetition → "¿Acepta?"
  C->>H: [2] ACCEPT
  par ambos crean su ejército (diálogo modal)
    H->>H: CreateArmyDialog
    C->>C: CreateArmyDialog
  end
  C->>H: [3] ARMY_DESCRIPTION (cost=0, sin revalidar)
  H->>H: SimpleMapGenerator 17×17 + genera las unidades de AMBOS ejércitos + despliegue automático
  H->>C: [4] ARMY_AND_BATTLEFIELD
  C->>C: despliegue automático propio
  C->>H: [5] DEPLOY(BattelField)
  H->>H: sinchronizedBattleField + initGame(MultiPlayerServer)
  H->>C: [6] BATTLE_FIELD_FINISHED
  C->>H: [7] GAME_GO
  Note over H,C: Partida (type=99)
  H->>C: PutActionEvent(RESPONSE) × N unidades
  H->>C: ActivationEvent(RESPONSE)
  C->>C: pop ciego de su pila de activación
  C->>H: MovedMiniEvent(RESPONSE, sin coste en UT)
  H->>H: mueve SIN validar
  H->>C: MovedMiniEvent(RESPONSE) (reenvío)
  C->>H: CombatEvent(REQUEST)
  H->>H: resuelve el combate (MasterRoll)
  H->>C: CombatEvent(RESPONSE + comandos de daño y muerte)
  C->>H: EndTurnEvent(RESPONSE, ut declarado por el cliente)
  H->>H: nueva activación en actualTime + ut, nextAccident()
  Note over H,C: Fin: solo el host evalúa la condición de victoria, EndBattleEvent no se envía nunca
```

## 5. Autoridad

| Aspecto | ¿Autoritativo en el host? |
|---|---|
| Orden de la pila de activación y `nextAccident` | Sí |
| Combate: alcance, tiradas, daño, muertes | Sí |
| Estados alterados (ticks) | Sí, pero no se replican |
| Generación de las unidades (puntos de rango) | Sí |
| **Movimiento del invitado** | **No**: se aplica sin comprobar turno, propiedad ni alcance |
| **Coste en UT del turno del invitado** | **No**: el invitado podría declarar `ut=0` |
| **«¡A por ellos!»** | **No**: tirada local con `new Random(currentTimeMillis)` |
| Composición y presupuesto del ejército | **No**: llega con `cost=0` y no se revalida |

## 6. Aleatoriedad

- `MasterRoll` es un singleton `Random(System.currentTimeMillis())`. Solo cuenta en el host.
- Sin semilla compartida, sin *commit-reveal* y sin registro de tiradas.
- Los ID de objeto salen de `MasterReferenceObject`, que pregenera 10 000 `long` aleatorios sin control de límite. Viajan dentro del estado serializado.

## 7. Defectos que impedían una partida coherente

1. **Pop ciego:** el invitado hace `pop()` sin comprobar qué suceso saca. Como la pila no tiene desempate total, el orden puede divergir del del host.
2. **Mensajes reordenables:** cada `MessageReceiveCommand` corre en un hilo nuevo y escribe en una `ArrayList` no sincronizada. Se pierde el orden que garantiza el *stream* XMPP.
3. **Coste nulo:** `utMoved` llega nulo en los movimientos del invitado. Además, el host calcula la UT con `getSelectedMini()` en vez de con la unidad movida.
4. **`processPreparedCombat`:** adelanta el reloj global, usa la UT de la UI del host y combate con copias deserializadas.
5. **Replicación incompleta:** ni estados, ni apoyos, ni hechizos (el host apila sus sucesos sin evento).
6. **Fin de partida no comunicado:** `EndBattleEvent` no se instancia nunca.
7. **Hechizos:** matan el hilo de eventos de ambos jugadores.
8. **Carrera de arranque:** un `game-message` que llega antes de que exista el `EventManager` del invitado provoca una NPE y se pierde (inferido).
9. **Sin gestión de desconexión:** sin *heartbeat*, timeouts, reconexión ni mensaje de abandono. Si el rival cae, se espera indefinidamente (inferido).
10. **Sin chat en partida:** `showChatArea` y `showTextMessage` están vacíos y `PDTextEvent` no tiene processor.
11. **Guardado y repetición:** `GameBackUp` está sin terminar (`GameBackUpData` no es `Serializable` y nadie registra eventos).

## 8. Seguridad

- **XStream 1.3 deserializa XML arbitrario recibido de la red, con el nombre de clase incluido.** Es una vía conocida de **ejecución remota de código**: cualquier contacto del roster podía ejecutar código en la máquina del jugador.
- Cualquier contacto puede, además, disparar una "petición de batalla" que abre un diálogo modal en el hilo de Smack.
- Credenciales de Gmail en texto plano por línea de comandos.

Ver [[ANA-011]] y [[REQ-071]].

## 9. Veredicto

- **Un jugador:** funcionaba.
- **Multijugador:** el *handshake* de 7 mensajes y el espejo de eventos están completos de punta a punta, y el registro de latencia sugiere que se probó en red. Pero los defectos del §7 hacen **muy improbable una partida completa y coherente**: es un prototipo funcional parcial (inferido).
- **Hoy:** es irrecuperable, porque el transporte ya no existe.

## 10. Lecciones para la nueva versión

| Lección | Destino |
|---|---|
| El host jugador confiaba en el cliente | Servidor autoritativo dedicado; los clientes solo envían intenciones ([[DEC-003]], [[REQ-030]]) |
| Grafos de objetos y XStream en el cable | Protocolo versionado con esquema, DTOs con ID; prohibida la deserialización de clases ([[DEC-004]], [[REQ-035]]) |
| Espejo de eventos sin secuencia | Eventos de dominio con `seq` y registro de eventos de partida, que permite repetición y reconexión ([[REQ-039]]) |
| Pop ciego y empates no deterministas | Cada suceso con ID estable y desempate `(ut, seq)`; el servidor anuncia qué activación empieza ([[REQ-001]]) |
| RNG local por reloj | RNG con semilla en el servidor y tiradas registradas en el evento ([[DEC-008]], [[REQ-013]]) |
| Dependencia de un proveedor de chat de terceros | Lobby, salas y chat propios ([[REQ-031]], [[REQ-037]]) |
| Sin desconexión | *Heartbeat*, ventana de reconexión y reanudación por `lastSeq` ([[REQ-036]]) |
| Dos caminos de código (OnePlayer frente a MultiPlayer) | La IA como un cliente más del mismo servidor ([[REQ-040]]) |
