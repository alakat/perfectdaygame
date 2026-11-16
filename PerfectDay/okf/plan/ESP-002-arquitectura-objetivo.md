---
id: ESP-002
type: especificacion
title: Arquitectura objetivo y protocolo multijugador
status: borrador
tags: [plan, arquitectura, multijugador, protocolo]
relations:
  refines: [ESP-001]
  traces_to: [REQ-001, REQ-013, REQ-030, REQ-032, REQ-035, REQ-036, REQ-039, REQ-040]
  related: [DEC-003, DEC-004, DEC-008, DEC-009, ANA-007]
---

# ESP-002 — Arquitectura objetivo y protocolo multijugador

## 1. Estructura del monorepo

```text
perfectday/
  packages/
    rules-core/     núcleo de reglas puro: estado, decide(), apply(), pila de activación, RNG
    content/        esquema de contenido (Zod), catálogo base, cargador y validador, point-buy
    protocol/       mensajes: intenciones, eventos, errores, versión
  apps/
    server/         Node: Colyseus (salas, lobby) + Fastify (cuentas, catálogo, unidades) + bot IA
    client/         Vite + React (menús, lobby, editor) + Phaser 4 (tablero)
    sim/            CLI: simulaciones headless (determinismo, balance)
  tools/
    migrate-properties/   .properties originales → catálogo
  content/          catálogo de datos versionado (JSON) + mapas Tiled
  tests/            casos TC, data sets, evidencias (ver tests/README.md)
```

## 2. Núcleo de reglas ([[DEC-009]])

```ts
// Contrato mínimo (borrador)
decide(state: MatchState, intent: Intent, rng: Rng): Result<DomainEvent[], RuleError>
apply(state: MatchState, event: DomainEvent): MatchState        // reductor puro
advance(state: MatchState, rng: Rng): DomainEvent[]             // procesa sucesos hasta la próxima activación de unidad
```

- **Estado** inmutable: campo de batalla, unidades (atributos base + capas de modificadores), pila de activación `[(ut, seq, suceso)]`, tiempo actual, semilla y contador del RNG.
- **Intenciones**: `Move{unitId, to}`, `Attack{unitId, actionId, target}`, `Cast{unitId, spellId, target}`, `Wait{unitId}`, `EndActivation{unitId}`, `Charge{unitId}` («¡A por ellos!», MVP por [[DEC-012]]).
- **Eventos de dominio**: `ActivationStarted{accidentId, unitId, ut}`, `UnitMoved{unitId, path, utCost}`, `AttackResolved{attacker, defender, actionId, rolls, hitMod, damage, crit}`, `CounterAttackResolved`, `PreparedAttackQueued/Cancelled`, `StateApplied/Ticked/Cleared`, `SpellCast/Failed`, `UnitDied`, `ActivationEnded{unitId, nextUt}`, `MatchEnded{winner, reason}`.
- **RNG**: PRNG con semilla (p. ej. xoshiro128** o PCG32) inyectado; cada tirada se copia en el evento ([[DEC-008]]).

## 3. Flujo de una intención

```mermaid
sequenceDiagram
  participant C as Cliente (jugador activo)
  participant R as Sala Colyseus (servidor)
  participant K as rules-core
  participant L as Registro de eventos
  participant O as Cliente rival / espectador
  C->>C: rules-core local: resaltados y previsualización de coste en UT
  C->>R: Intent {v, matchId, seq, type: Attack, payload}
  R->>R: validar esquema + turno + propiedad
  R->>K: decide(state, intent, rng)
  alt intención inválida
    K-->>R: RuleError
    R-->>C: Rejected {seq, code, message}
  else válida
    K-->>R: DomainEvent[]
    R->>L: append(intent, events)
    R->>R: state = events.reduce(apply)
    R->>K: advance() hasta la próxima activación
    R-->>C: Events [...] + seq
    R-->>O: Events [...] + seq
  end
```

- Cada sala procesa sus mensajes **en serie** (cola por sala): sin condiciones de carrera.
- El cliente aplica los eventos con el mismo `apply()` para animar; el estado de Colyseus Schema se usa como proyección y para la sincronización inicial.

## 4. Protocolo ([[DEC-004]])

| Campo | Contenido |
|---|---|
| `v` | versión de protocolo (semver mayor); incompatibilidad → `Rejected{code: VERSION}` |
| `matchId` | identificador de la sala/partida |
| `seq` | secuencia del emisor; el servidor ignora duplicados y devuelve `lastSeq` |
| `type` | discriminante del mensaje |
| `payload` | objeto validado por Zod; solo IDs y coordenadas |

Mensajes de preparación (máquina de estados en el servidor, [[REQ-032]]): `Invite`, `Accept`, `Decline`, `Cancel`, `SubmitArmy{units[], contentHash}`, `ArmyRejected{errors}`, `MapAssigned{mapId, seed}`, `SubmitDeployment{placements}`, `Ready`, `MatchStarted{initialState}`.

```mermaid
stateDiagram-v2
  [*] --> Lobby
  Lobby --> Invitado: Invite
  Invitado --> Lobby: Decline / Cancel / timeout
  Invitado --> Ejercitos: Accept
  Ejercitos --> Ejercitos: ArmyRejected
  Ejercitos --> Mapa: ambos ejércitos válidos
  Mapa --> Despliegue: MapAssigned
  Despliegue --> Listos: ambos despliegues válidos
  Listos --> EnPartida: MatchStarted
  EnPartida --> Terminada: MatchEnded
  Ejercitos --> Lobby: Cancel / timeout
  Despliegue --> Lobby: Cancel / timeout
  EnPartida --> Suspendida: desconexión
  Suspendida --> EnPartida: reconexión dentro de la ventana
  Suspendida --> Terminada: ventana expirada (abandono)
  Terminada --> [*]
```

## 5. Reconexión y repetición ([[REQ-036]], [[REQ-039]])

- **Persistencia por partida**: semilla, versión y hash del catálogo, ejércitos, mapa, intenciones aceptadas, eventos e instantáneas cada N eventos.
- **Reconexión**: el cliente presenta `matchId` + token + `lastSeq`; recibe la instantánea más reciente y los eventos posteriores.
- **Repetición**: reproducir intenciones sobre `rules-core` con la misma semilla debe dar los mismos eventos (test de determinismo en CI).

## 6. IA como cliente ([[REQ-040]])

El bot se conecta a la sala como un jugador más (en el mismo proceso, mediante el SDK cliente) y envía intenciones con los mismos tiempos límite. Su lógica usa `rules-core` para enumerar acciones y valorarlas (heurística original como primera función de valoración; ampliable a utility AI o MCTS porque el núcleo es clonable).

## 7. Contrato de la vista

La vista nunca calcula reglas por su cuenta: usa `rules-core` para resaltados y previsualizaciones, emite intenciones y anima eventos. La cola de animaciones (idea conservada del motor 3D original, [[ANA-010]]) admite modo bloqueante y concurrente por actor y emite `AnimationsIdle`.
