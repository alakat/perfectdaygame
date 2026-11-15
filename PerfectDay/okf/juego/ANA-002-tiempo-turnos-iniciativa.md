---
id: ANA-002
type: doc
title: Tiempo, turnos e iniciativa
status: vigente
tags: [analisis, reglas, tiempo, pila-de-activacion, iniciativa]
relations:
  refines: [ANA-000]
  related: [ANA-A, ANA-B, REQ-001, REQ-002, REQ-012, REQ-013, REQ-061, REQ-062, DEC-006, DEC-007, DEC-009]
---

# Tiempo, turnos e iniciativa

Este documento describe la mecánica diferencial del juego, que se conserva según [[DEC-006]]: **no hay rondas**. Una pila de activación ordenada por unidades de tiempo (UT) decide quién actúa y cuándo. Detalle en [[ANA-A]] §3.1-3.2, §3.8 y en [[ANA-B]] §2.4.

## 1. Pila de activación y sucesos

La pila de activación (`ActivationStack`) es una lista de sucesos (`Accident`). Se reordena por UT en cada `put` y `pop` extrae el primero (`ActivationStack.java:80-94`). Los empates se resuelven por orden de inserción, porque `Collections.sort` es estable (inferido). **No hay desempate total**, y en multijugador eso causa desincronización ([[ANA-007]]).

| Suceso | Clase | Se crea cuando… | Al vencer |
|---|---|---|---|
| Activación | `Activation(mini)` | Al inicio de la partida y en cada fin de turno | La unidad recibe el control |
| Ataque preparado | `OffensiveAction(instanceCombat)` | Se ataca con un arma con preparación | Se resuelve el combate si sigue siendo válido ([[ANA-004]]) |
| Tick de estado | `StateActivationAccident` | Se aplica un estado periódico | Se aplica el efecto y se reprograma ([[ANA-005]]) |
| Fin de estado | `StateClearAccident` | Se aplica cualquier estado alterado | Se retira el estado y se purgan sus sucesos |
| Hechizo pendiente | `CastSpellAccident` | Se lanza un hechizo | **Lanza una excepción**: los hechizos no funcionan |
| `Action`, `DefensiveAction` | — | Nunca | Sin implementar |

Operaciones auxiliares:
- `clearState(state)`: elimina los sucesos de un estado.
- `deadClear(mini)`: elimina las activaciones y ataques preparados de una unidad muerta (`ActivationStack.java:37-74`).

```mermaid
sequenceDiagram
  participant P as Pila de activación
  participant G as Game (reloj actualTime)
  participant U as Unidad activa
  G->>P: pop() → suceso con menor UT
  P-->>G: Activation(u, t)
  G->>G: actualTime = t, turnTime = 0
  G->>U: control (humano o IA)
  U->>G: mover (+coste mover) / atacar (+preparación) / esperar
  U->>G: EndTurnEvent(ut)
  G->>P: put(Activation(u, actualTime + ut))
  G->>P: pop() siguiente…
```

## 2. Reloj y turno

- **Reloj global** (`Game.actualTime`): toma la UT del suceso que se está procesando.
- **Tiempo de turno** (`turnTime`): se pone a 0 al activar la unidad y acumula los costes de cada acción del turno.
- **Fin de turno:** la siguiente activación de la unidad se programa en `actualTime + ut`, donde `ut` es el coste que acompaña al `EndTurnEvent` (`EndTurnProcessor.java:50-58`).
- **Turno típico** (inferido): "mover + atacar". La barra de UT de la UI fija un máximo por turno de `doNothing + mover + combate` (`DummyGraphicsUnitTimeComponent.java:70-74`).
- **Atacar cierra el turno** (`DoActionCommand` encola `EndTurnEvent`). Se puede mover y después atacar, pero no al revés.
- El coste del movimiento es **fijo**: no depende de la distancia recorrida ([[ANA-003]]).

### Activación inicial

**Contradicción resuelta:** [[ANA-A]] no localizó la activación inicial y [[ANA-B]] la sitúa en `Game.initializedActivationState()`. El código confirma esto último (`Game.java:457-470`): cada unidad se apila en

```
UT_inicial = trunc(10 − INI)
```

Este valor **no aplica la fórmula de iniciativa**: es una regla aparte. Ejemplos: INI 1 → 9, INI 2 → 8, INI 3 → 7.

## 3. Costes base en UT

Constantes en `LongUnitTimeFactory.java:18-22`:

| Acción | Constante | Base UT |
|---|---|---|
| Mover | `MOVEMENT_COST` | 10 |
| Fallo de «¡A por ellos!» | `MOVEMENT_FAIL_A_POR_ELLOS` | 22 |
| Esperar o pasar | `DO_NOTHING` | 5 |
| Combatir | `COMBAT` | 12 |
| Lanzar un hechizo | `DO_CAST_SPELL` | 8 |
| Preparar un arma | `preparation_time` del arma | Por arma (Axe 8, Cannon 18) |

## 4. Fórmula de la iniciativa

Implementada en `LongUnitTimeFactory.getMiniSpeed`, `LongUnitTimeFactory.java:65-74`:

```
coste(base, INI) = trunc( base/2 + max(0, base/2 − (INI < 2 ? 0 : floor(INI))) )
```

- El mínimo es `base/2`. A partir de `INI ≥ base/2` la iniciativa ya no aporta nada.
- Con INI menor que 2 no hay reducción. Con INI de 2 en adelante se resta `floor(INI)`.
- INI es `double`, pero solo cuenta su parte entera.

| INI | Mover (10) | Combatir (12) | Esperar (5) | Hechizo (8) | Fallo «¡A por ellos!» (22) |
|---|---|---|---|---|---|
| 1 | 10 | 12 | 5 | 8 | 22 |
| 2 | 8 | 10 | 3 | 6 | 20 |
| 3 | 7 | 9 | 2 | 5 | 19 |
| 4 | 6 | 8 | 2 | 4 | 18 |
| 5 | 5 | 7 | 2 | 4 | 17 |
| 6 | 5 | 6 | 2 | 4 | 16 (baja 1 por punto hasta 11 con INI ≥ 11) |

Ejemplo: un Asesino (INI 3) que mueve y luego ataca con un arma sin preparación declara `7 + 9 = 16` UT. Si se activó en t=7, vuelve a actuar en t=23. Un Goliath (INI 1) que hace lo mismo declara `10 + 12 = 22` UT.

La IA calcula su coste como `doNothing + (movimiento | doNothing) + doCombat + preparación` (`SimpleBrain.java:64-81`). Probablemente cuenta `doNothing` dos veces (inferido; ver [[ANA-009]]).

## 5. «¡A por ellos!»

**Contradicción resuelta:** [[ANA-A]] la da por código muerto y [[ANA-B]] la describe cableada. El código confirma lo segundo:
- el botón de la UI (`DummyGraphicsEngine.java:371`) lanza `GoForAllCommand`;
- `GoForAllCommand` (`GoForAllCommand.java:50-67`) llama a `MasterAPorEllos.getNewProbability()`, a `MasterMovement.getAPorEllosField()` y, si la tirada falla, a `doMovementFailAPorEllos`.

Funcionamiento:
- **Probabilidad:** `p_n = 0.5 · p_{n−1} · 0.9`, con `p_0 = 1`. Da 0.45, 0.2025, 0.091… (`MasterAPorEllos.java:16-33`). Se reinicia en cada activación (`ActivationProcessor.java:72,97`).
- **Éxito:** se habilitan las 4 casillas ortogonales adyacentes como destino extra, sin coste de movimiento.
- **Fallo:** el turno termina con un coste base de 22 UT, reducido por la iniciativa.
- **Defectos:**
  - `MAX_NUMBER_OF_A_POR_ELLOS = 3` existe, pero no se aplica (`count` no se usa);
  - la tirada es local, con `new Random(currentTimeMillis)`, y el servidor no la valida ([[ANA-007]]);
  - la IA la ignora.

Requisito asociado: [[REQ-012]]. La tirada debe hacerse en el servidor, con semilla ([[REQ-013]]).

## 6. Defectos que afectan al tiempo

| Defecto | Efecto | Ref. |
|---|---|---|
| Mutación compartida de `UnitTime`: `ut = game.getActualTime(); ut.plus(...)` | El reloj global se adelanta | `PoisonedState.java:48-49`, `CombatProcessor.java:106-108`, `SpellCastAction.java:46-48` |
| `state.getTimeEffect().plus(t)` | Las duraciones de los estados crecen sin límite; en el veneno son `static final` compartidas | `StateFactory.java:63-65,75-76` |
| `LongUnitTime.plus(null)` se ignora | Los movimientos del cliente remoto cuestan 0 UT | `LongUnitTime.java:86-89` |
| Sin desempate total en la pila | Orden distinto entre host y cliente | `Accident.java:48-55` |
| `Game.nextAccident` no hace `return` tras el fin de partida | Sigue desapilando tras cerrar | `Game.java:143-147` |

Todos se corrigen en la nueva versión ([[DEC-007]]): tiempo como valor inmutable, desempate `(ut, seq)` con ID estable por suceso y **núcleo de reglas** determinista ([[DEC-009]]).

## 7. UX asociada

- **Panel de la pila de activación:** muestra los 5 próximos sucesos con icono, nombre, rango y clase de unidad, y UT. Al pasar el ratón resalta la unidad en el tablero ([[REQ-061]]).
- **Barra de coste en UT:** muestra por bloques el tiempo gastado, el coste de la acción elegida y el máximo del turno ([[REQ-062]]).

Ver [[ANA-009]].
