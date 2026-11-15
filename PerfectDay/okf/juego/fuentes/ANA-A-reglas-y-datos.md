---
id: ANA-A
type: doc
title: Análisis A — Reglas de juego y modelo de datos de PerfectDay (2015)
status: vigente
tags: [ingenieria-inversa, reglas, modelo-datos, extensibilidad]
relations:
  related: [ANA-B, ANA-000, ANA-002, ANA-003, ANA-004, ANA-005, ANA-006, ANA-008, ANA-011]
---

# Análisis A — Reglas de juego y modelo de datos de PerfectDay

Abreviaturas de rutas usadas en las citas:

- `LE/` = `PerfectDay_Client/src/main/java/org/perfectday/logicengine/`
- `DATA/` = `PerfectDay_MinisDatabase/src/main/data/`
- `PROC/` = `LE/core/event/manager/processors/` (fuera de mi alcance; se cita solo cuando hace falta para cerrar una regla)

Las citas siguen el formato `fichero:línea`. Lo que no está respaldado directamente por el código va marcado como **(inferido)**.

---

## 1. Resumen

1. **Género:** táctico por turnos **sin rondas**. El orden lo marca una **pila de activación** (cola de prioridad ordenada por tiempo) de "accidents" (sucesos): activaciones de minis, ataques preparados, ticks de estados, fin de estados y lanzamientos de conjuros. Cada acción cuesta **unidades de tiempo (UT)**. La **iniciativa** solo sirve para abaratar esas UT.
2. **Combate:** dos fases. (a) La **función de impacto** calcula un multiplicador a partir de ATQ−DEF y una tirada uniforme. (b) La **función de daño** calcula la fuerza neta (FUE+fuerza del arma−RES, mínimo 1) y le aplica ese multiplicador y un crítico o roce. El daño se acumula como `double`. Un mini muere cuando `daño ≥ vitalidad`.
3. **Apoyos (supports):** auras pasivas que un mini proyecta sobre las 4 casillas ortogonales. En combate suman ATQ, DEF o FUE de forma temporal si el que apoya es del bando correcto.
4. **Estados:** dos tipos. Los *pasivos* modifican un atributo durante X UT (por ejemplo, parálisis: −3 MOV). Los *activos* son una clase Java (veneno: 10 % de la vitalidad cada 10 UT, durante 30 UT).
5. **Hechizos:** el modelo está casi completo (coste en PM, probabilidad de fallo, efecto de fallo, efecto, área y estado), pero **no funcionan en el motor actual**: `CastSpellsProcessor` lanza `UnsupportedOperationException` y los PM no se descuentan nunca.
6. **Datos:** el contenido es **semi data-driven**. Minis, armas, apoyos, estados pasivos y hechizos se definen en `.properties`. En cambio, las *funciones* (impacto, daño, alcance/área, modificadores, efectos, estados activos) son **clases Java** referenciadas por nombre lógico en índices `.properties`. Además, el **tipo de mini (MiniType) es un enum cerrado de 6 valores** que decide cómo sube de nivel.
7. **Hay dos caminos de creación de minis que conviven:** uno data-driven (`core/industry/MiniFactory`, usado por el DashBoard y las quests) y otro *legacy* hardcodeado (`model/minis/MiniFactory.createMini(MiniType, …)` + `CombatActionFactory`, usado por `CreateBandDialog` del cliente). Los valores difieren entre ambos.
8. **Bugs graves:**
   - mutación compartida de `UnitTime` (el reloj global se adelanta);
   - las instancias de `State` se comparten entre víctimas;
   - `noZeroLess` no hace nada;
   - el alcance de la lanza es casi infinito;
   - el Curandero y el Cañón no se pueden cargar;
   - `SupportFactory` compara la clave equivocada.
9. **Victoria:** solo existe `SEARCH_AND_DESTROY`: gana el último bando con minis.
10. **Copias de datos:** `PerfectDayGame/PerfectDay_MinisDatabase` y `PerfectDayGame/src/main/minis` son **idénticas** a `PerfectDay_MinisDatabase` en los `.properties` de minis. Solo cambian: la carpeta `quest/` (que únicamente está en la copia principal), la clase Java de arranque y el `pom.xml` (sección 4.9).

---

## 2. Modelo de dominio

### 2.1 Diagrama

```mermaid
classDiagram
    class ReferenceObject { long id; equals por id }
    class Mini {
      int atak; int defense; int strength; int resistance; int vitality
      double damage; double iniciative; double magicAfinity; int moviment
      int pointMagic; MiniLevel miniLevel; MiniType miniType
      String name; String abstractName; boolean conterAtack
      isAlive() vitality>damage
    }
    class MiniModificable { List~State~ states; appliState(attr,value) }
    class ActionMini { String name; Object actionData; doAction(); getActionKeep() }
    class CombatActionMini { int strength; boolean needPreparation; UnitTime costPreparation }
    class StateCombatActionMini { State state }
    class MultiCombatActionMini { CombatKeep effectArea; State state }
    class SpellCastAction { Mini caster; ReferenceObject target }
    class Spell { name; failProbability; magicPointCost; SpellType; SpellElement; UnitTime spellCastTime }
    class HitFunction { <<abstract>> modifiedDamage(att,def,roll) }
    class DamageFunction { <<abstract>> getDamageAtack(att,def,mod,action,roll) }
    class CombatKeep { <<abstract>> isDefenderKeeped(def,att,game); getFieldKeeped(att,game) }
    class Support { <<abstract>> SupportType; CombatKeep supportKeep; boolean spread; Mini apoyador; String description }
    class PassiveSupport { Modifier modifier }
    class Modifier { <<abstract>> Number number; doModifier(); reverModifier() }
    class State { <<abstract>> name; Mini mini; UnitTime timeEffect; doState() }
    class PasiveState { MiniAttribute attribute; Number modifier }
    class ActiveState { <<abstract>> UnitTime delayEffect }
    class PoisonedState
    class EffectFunction { <<abstract>> doEffect() }
    class FailEffectFunction { <<abstract>> doeffect(caster) }
    class BattelField { Field[][] battelfield; int higth; int weidth }
    class Field { int x; int y; double z; TypeField typeField; List~Support~ supports; Mini miniOcupant }
    class ActivationStack { List~Accident~ stack (ordenada por UT) }
    class Accident { <<abstract>> UnitTime unitTime }
    class Activation { Mini mini }
    class OffensiveAction { InstanceCombat instanceCombat }
    class StateActivationAccident
    class StateClearAccident { Mini mini }
    class CastSpellAccident { InstanceCastSpell ics }
    class UnitTime { <<abstract>> }
    class LongUnitTime { long value }
    class InstanceCombat { atacker; defensor; fields; SupportStack; modifierAtaquer; modifierDefender; ableConterAtack }
    class Mission { <<abstract>> missionCompleted(); getWiner() }
    class SearchAndDestroyMission

    ReferenceObject <|-- Mini
    Mini <|-- MiniModificable
    Mini --> "primary/secondary" ActionMini
    Mini --> "conterAtackAction 0..1" CombatActionMini
    Mini --> "0..1" Support
    MiniModificable --> "*" State
    ActionMini <|-- CombatActionMini
    ActionMini <|-- SpellCastAction
    CombatActionMini <|-- StateCombatActionMini
    CombatActionMini <|-- MultiCombatActionMini
    CombatActionMini --> HitFunction
    CombatActionMini --> DamageFunction
    CombatActionMini --> CombatKeep
    StateCombatActionMini --> State
    SpellCastAction --> Spell
    Spell --> HitFunction
    Spell --> EffectFunction
    Spell --> FailEffectFunction
    Spell --> "keep / area" CombatKeep
    Spell --> "0..1" State
    Support <|-- PassiveSupport
    PassiveSupport --> Modifier
    Support --> CombatKeep
    State <|-- PasiveState
    State <|-- ActiveState
    ActiveState <|-- PoisonedState
    ReferenceObject <|-- Field
    BattelField --> "*" Field
    Field --> "0..1" Mini
    Field --> "*" Support
    ReferenceObject <|-- Accident
    Accident <|-- Activation
    Accident <|-- OffensiveAction
    Accident <|-- StateActivationAccident
    Accident <|-- StateClearAccident
    Accident <|-- CastSpellAccident
    ActivationStack --> "*" Accident
    Accident --> UnitTime
    UnitTime <|-- LongUnitTime
    Mission <|-- SearchAndDestroyMission
```

### 2.2 Entidades y atributos

**Mini** (`LE/model/minis/Mini.java:16-34`)

| Atributo | Tipo | Clave `.properties` | Significado |
|---|---|---|---|
| atak | int | `atack` | Ataque (precisión). Entra en la función de impacto. |
| defense | int | `defense` | Defensa. Resta en la función de impacto. |
| strength | int | `strength` | Fuerza. Entra en la función de daño. |
| resistance | int | `resistence` | Resistencia. Resta en la función de daño. |
| vitality | int | `vitality` | Puntos de vida máximos. El mini vive si `vitality > damage` (`Mini.java:257-259`). |
| damage | double | — | Daño acumulado. Empieza en 0 (`Mini.java:77,114`). |
| iniciative | double | `iniciative` | Reduce el coste en UT de las acciones (sección 3.1). |
| magicAfinity | double | `magic_afinity` | Afinidad mágica. Al asignarse fija `pointMagic = MA*100` (`Mini.java:159-162`). |
| moviment | int | `skill` ("Destreza") | Puntos de movimiento (sección 3.2). |
| pointMagic | int | — | Puntos de magia (PM) disponibles para pagar conjuros. |
| miniLevel | enum MiniLevel | (lo da la quest/ejército) | `SIMPLE_SOLDIER, SARGENT, CENTURION, CAPTAIN, HERO, LEGENDARY_HERO` (`MiniLevel.java:12-19`). |
| miniType | enum MiniType | `type` 1..6 | `SOLDIER, LANCER, ARCHER, GOLIATH, MAGICAN, ASSASAIN` (`MiniType.java:16`). Decide la tabla de subida de nivel. |
| primaryAction / secondaryAction | ActionMini | `primary_atack` / `secondary_atack` | Arma, o hechizo si lleva el prefijo `spell.`. |
| conterAtack / conterAtackAction | bool / CombatActionMini | `conter_atack` | Arma de contraataque. `NONE` equivale a sin contraataque (`core/industry/MiniFactory.java:89,95-96`). |
| support | Support | `support` | Apoyo que proyecta el mini. |
| name / abstractName | String | `name` | `abstractName` es el nombre de plantilla. `name` se sustituye por un nombre aleatorio de `NAMES` (`model/minis/MiniFactory.java:71-86,209-210`). |
| cost | — | `cost` | Coste base en puntos. Solo se lee en `getMiniCost` (`core/industry/MiniFactory.java:137-141`). |

**MiniModificable** (`MiniModificable.java:23-185`): es el mini "real" en partida. Sus getters de ATQ, DEF, FUE, RES, INI, MA, MOV y VIT aplican los `PasiveState` registrados sobre el valor base (`MiniModificable.java:78-169`). Los setters escriben el valor base.

**ActionMini → CombatActionMini** (`CombatActionMini.java:29-34`): `strength` (fuerza del arma), `hitFunction`, `damageFunction`, `combatKeep` (alcance), `needPreparation` y `costPreparation` (UT). La igualdad se calcula por nombre (`CombatActionMini.java:146-154`). Subclases:
- `StateCombatActionMini` añade un `State` que se inflige al impactar (`StateCombatActionMini.java:21`).
- `MultiCombatActionMini` añade `effectArea` (área de efecto) y exige funciones de tipo *Distance* (`MultiCombatActionMini.java:29-55`).

**Spell** (`Spell.java:33-44`): `name`, `hitfunction`, `effectFunction`, `spellType` (OFFENSIVE/PASIVE, no se usa), `spellElement` (FIRE…SHADOW, "aún no se usa" según `DATA/minis/spells/cura.properties:33`), `spellKeep` (alcance), `spellEffectArea`, `spellCastTime`, `spellState`, `failProbability`, `failEffectFunction` y `magicPointCost`. Se envuelve en `SpellCastAction`, que es la ActionMini (`SpellCastAction.java:24-41`).

**Support** (`Support.java:23-44`): `supportType` (`ACTIVE_DEFENSIVE, ACTIVE_OFENSIVE, PASIVE_DEFENSIVE, PASIVE_OFENSIVE`, en `SupportType.java:12-17`), `supportKeep` (zona de influencia), `spread` ("propagable", sin uso), `supportData` (sin uso), `apoyador` (mini que apoya) y `description`. La única implementación es `PassiveSupport` con un `Modifier`. `ActiveSupport` es una clase vacía (`ActiveSupport.java:12-18`).

**Modifier** (`Modifier.java:15-51`) tiene `number` y las operaciones `doModifier` y `reverModifier`, que mutan directamente el mini. Implementaciones:
- `AtackerModifier`: ATQ (`AtackerModifier.java:27-34`).
- `DefenseModifier`: DEF (`DefenseModifier.java:27-34`).
- `FireAtackModifier`: **FUE**, pese al nombre (`FireAtackModifier.java:27-34`).

**State** (`State.java:22-25`): `name`, `mini` (víctima), `timeEffect` (duración) y `percentAffected` (sin uso).
- `PasiveState` modifica `attribute: MiniAttribute` en `modifier: Number` (`PasiveState.java:23-24`).
- `ActiveState` añade `delayEffect` (periodo del tick) (`ActiveState.java:19`). La única implementación es `PoisonedState`.

**MiniAttribute** (`MiniAttribute.java:12-20`): `ATACK(0), DEFENSE(1), STRENGTH(2), RESISTENCE(3), INICIATIVE(4), VITALITY(5), MAGIC_AFFINITY(6), MOVEMENT(7)`. Los índices vienen de `core/industry/StateFactory.java:62-75`.

**BattelField / Field**
- `BattelField`: matriz `Field[higth][weidth]` (`BattelField.java:24-39`).
- `Field`: `x`, `y`, `z` (altura, solo para el render 3D), `typeField` (`GRASS, TREE, ROCK`, en `TypeField.java:12-16`), `supports` (apoyos proyectados sobre la casilla) y `miniOcupant` (`Field.java:22-37`).
- Orientación (`BattelField.java:90-144`): Norte = x+1, Sur = x−1, Oeste = y+1, Este = y−1.
- Existe además `generator/Terrain` con máscaras de bits (GRASS, PLAIN, ROAD, MONTAIN, COBBLED, WOOD_HOUSE, STONE_HOUSE, ROCK, TREE), pero **no se conecta con `Field`** (`Terrain.java:14-100`). Es un diseño a medio hacer.

**ActivationStack** (`ActivationStack.java:19-126`): lista de `Accident` que se reordena en cada `put` (`:80-86`) y de la que `pop` saca el primero (`:92-94`). Además `clearState(state)` elimina los accidents de un estado (`:37-50`) y `deadClear(mini)` elimina las activaciones y ataques preparados de un muerto (`:56-74`).

**Accident** (suceso de la pila, `Accident.java:15-77`): `unitTime` y la ordenación por UT (`:48-55`). Subtipos:
- `Activation(mini)`: turno de un mini.
- `OffensiveAction(instanceCombat)`: ataque preparado diferido.
- `StateActivationAccident(state)`: tick de un estado activo.
- `StateClearAccident(state, mini)`: fin de estado.
- `CastSpellAccident(ics, action)`: conjuro diferido.
- `Action` y `DefensiveAction`: sin implementar (`Action.java:18-26`).

**UnitTime / LongUnitTime** (`LongUnitTime.java:10-97`): un `long`, con comparación, `plus` (que **muta** el objeto, `:85-89`) y `clone`.

**Mission** (`Mission.java:15-35`): `missionCompleted()` y `getWiner()`. Implementación: `SearchAndDestroyMission`.

**Command** (`LE/model/command/**`): mensajes informativos del log de combate y de sincronización cliente-servidor. Todos implementan `info()`: CombatAction, CombatResolution, ConterAttack, DeathMini, PreparedCombat, SetDamage, TargetOutOfRange, Add/Remove/Register/Clear/ActionState, Movement, APorEllos, MagicEffect, FailSpell, MiniIsSpellTarget, NoPowerMagicToCast y Support*. No contienen reglas.

---

## 3. Reglas de juego

### 3.1 Tiempo, turnos e iniciativa

- **Reloj:** `Game.actualTime` toma la UT del accident que se está procesando (`PROC/ActivationProcessor.java:53,98`). Los accidents se procesan en orden ascendente de UT (`Accident.java:48-55`, `ActivationStack.java:80-94`). En caso de empate, el orden es el de inserción tras `Collections.sort`, que es estable **(inferido)**.
- **Turno de un mini:** al sacar su `Activation` se pone `turnTime = 0` (`PROC/ActivationProcessor.java:97-99`). Cada acción va sumando a `turnTime`:
  - mover: `doMovementAction` (`PROC/MoveMiniProcessor.java:49-51,90-92`);
  - preparar un arma: `costPreparation` (`CombatActionMini.java:174-176`);
  - conjuro: `spellCastTime + doCastSpell` (`SpellCastAction.java:90-92`).
- **Fin de turno:** se crea la siguiente activación en `actualTime + ut_del_EndTurnEvent` (`PROC/EndTurnProcessor.java:50-58`). Para la IA, `ut = doNothing + movimiento|doNothing + doCombat + preparación` (`PROC/ActivationProcessor.java:86-88`, `LE/brain/simple/SimpleBrain.java:64-81`). La barra de tiempo de la GUI fija un máximo de `doNothing + doMovement + doCombat` por turno (`main/dummyengine/component/DummyGraphicsUnitTimeComponent.java:70-74`). **(inferido)**: un turno estándar es "mover + atacar".
- **Costes base** (`LongUnitTimeFactory.java:18-22`):

| Acción | Base UT |
|---|---|
| Mover (`MOVEMENT_COST`) | 10 |
| Fallo de "A por ellos" | 22 (sin uso) |
| No hacer nada / pasar (`DO_NOTHING`) | 5 |
| Combate (`COMBAT`) | 12 |
| Lanzar conjuro (`DO_CAST_SPELL`) | 8 |

- **Fórmula de la iniciativa** (`LongUnitTimeFactory.java:65-74`):

```
coste(base, INI) = trunc( base/2 + max(0, base/2 − (INI < 2 ? 0 : floor(INI))) )
```

Ejemplos: mover con INI 1 cuesta 10, con INI 3 cuesta 7 y con INI ≥ 5 cuesta 5 (el mínimo es base/2). Combatir con INI 3 cuesta 9.
- **Activación inicial:** no se encuentra dentro del alcance. No hay ningún `new Activation`/`createActivation` aparte de `EndTurnProcessor` y el `Activation.doAccident` heredado. **(inferido)**: se construye en un módulo del servidor o de la GUI, que cubre el otro analista.
- **Ataques preparados** (arma con `need_preparation=True`): el ataque **no se resuelve en el momento**. Se encola un `OffensiveAction` en `actualTime + GUI.unitTime + preparation_time` (`PROC/CombatProcessor.java:104-118`). Al desapilarse, se cancela si el atacante o el defensor han muerto o si el defensor ha salido del alcance **medido desde la casilla original del atacante** (`OffensiveAction.java:61-82`). Si sigue siendo válido, se resuelve (`:84-88`).
- **Muerte:** tras cada combate se ejecuta `searchDead`. Los muertos se retiran de su casilla y de su bando, y se purgan sus activaciones y ataques preparados (`PROC/CombatProcessor.java:142-176`, `ActivationStack.java:56-74`).

### 3.2 Movimiento

- La conectividad es de **4 vecinos** (`BattelField.java:73-88`).
- **Coste de entrar en una casilla** (`Field.java:88-95`): GRASS = 1, TREE = 1, ROCK = 3 y el resto = 1.
- **Bloqueo:** solo bloquea una casilla **ocupada por otro mini** (`Field.java:149-152`). No se puede atravesar ni terminar en ella (`MasterMovement.java:131-142`). `isBlock()` siempre devuelve `false`: la línea de visión y el bloqueo por terreno están desactivados (`Field.java:158-161`).
- **Alcance:** todas las casillas con coste acumulado ≤ `moviment` (MOV), por búsqueda recursiva que mejora costes (`MasterMovement.java:118-164`). Se excluye la casilla de origen (`:125-126`).
- **Coste temporal:** fijo, `doMovementAction`, **independiente de la distancia recorrida** (`PROC/MoveMiniProcessor.java:49-51`).
- **Al moverse:** se retira el apoyo del mini de las casillas antiguas, se mueve y se reproyecta (`PROC/MoveMiniProcessor.java:39-47`).
- **"A por ellos":** carga a una casilla adyacente con probabilidad decreciente `p_n = 0.5·p_{n−1}·0.9`, con un máximo de 3 intentos (`MasterAPorEllos.java:16-33`, `MasterMovement.java:40-55`, `LongUnitTimeFactory.java:19`). **Código muerto:** `getNewProbability` y `getAPorEllosField` no se llaman en ningún sitio.

### 3.3 Alcances: CombatKeep (lo que significa "combatkeep")

Un `CombatKeep` es la **zona de alcance**: qué casillas alcanza una acción o un apoyo desde una casilla origen. Se usa como alcance de armas (`combat_keep`), área de efecto (`affected_area`), alcance de hechizos y zona de influencia de apoyos (`influence`).

| Clave | Clase | `getFieldKeeped` (lista) | `isDefenderKeeped` (validación) |
|---|---|---|---|
| `close_combat` | CloseCombatKeep | Los 4 ortogonales adyacentes (`CloseCombatKeep.java:29-41`) | \|dx\|+\|dy\| = 1 ortogonal (`:21-26`) |
| `spear` | SpearCloseCombatKeep | Ortogonales a distancia 1 y 2, 8 casillas (`SpearCloseCombatKeep.java:27-44`) | **BUG:** `\|dx\|≤2 OR \|dy\|≤2` (`:21-24`): acepta una franja de 5 filas **o** 5 columnas. Debería ser la cruz de radio 2. |
| `bow` | BowBasicCombatKeep(1,1,3,3) | BFS ortogonal hasta 3 pasos (distancia Manhattan ≤ 3) y luego elimina las casillas con dx≤1 **y** dy≤1. Resultado: Manhattan 2–3 sin las diagonales (1,1), **16 casillas** (`BowBasicCombatKeep.java:25-98`) | `contains` sobre la lista (`:41-46`) |

No hay línea de visión ni bloqueo por terreno ni por minis en ningún alcance.

### 3.4 Combate (InstanceCombat)

Secuencia (`InstanceCombat.java:76-105`):

1. **Validación de alcance:** `combatKeep.isDefenderKeeped(defensor, atacante)`. Si falla, se emite `TargetOutOfRangeCommand` (`PROC/CombatProcessor.java:91-100`).
2. **Pila de apoyos:** apoyos *defensivos* registrados en la casilla del defensor más apoyos *ofensivos* registrados en la casilla del atacante (`SupportStack.java:28-40`). Cada `PassiveSupport` solo aplica si el que apoya es del bando del defensor (defensivo) o del atacante (ofensivo) (`PassiveSupport.java:48-68`). Sus modificadores se añaden a las listas `modifierAtaquer` y `modifierDefender`.
3. **Resolución** (`InstanceCombat.java:138-163`):
   - aplica los modificadores (mutación temporal de atributos);
   - `r1 = U[0,1)` → `hitMod = HitFunction.modifiedDamage(att, def, r1)`;
   - `r2 = U[0,1)` → `dmg = DamageFunction.getDamageAtack(att, def, hitMod, arma, r2)`;
   - `def.damage += dmg`;
   - revierte los modificadores;
   - en el log, "la suerte favorece la defensa" si `r1 < 0.5`.
4. **Estado:** si el arma es `StateCombatActionMini` y el defensor sigue vivo, se registra el estado **siempre**, sin tirada adicional (`InstanceCombat.java:89-96`).
5. **Contraataque:** si el defensor está vivo, tiene contraataque y este combate no es ya un contraataque, se lanza un nuevo `CombatEvent` con el arma de contraataque del defensor (`:131-133,168-178`). Ese evento **vuelve a validar el alcance**: un cuchillo no responde a un arco. Un contraataque nunca provoca otro contraataque (`CombatActionMini.java:85-87`).

**Funciones de impacto** (`hitfunctions.properties`):

- `simple` → SimpleHitFunction (`SimpleHitFunction.java:32-53`):
  ```
  hitMod = max(0.1, 1.0 + 0.1·(ATQ_att − DEF_def) + (r1 − 0.5))
  ```
  Rango típico: 0.5–1.5. Nunca falla del todo: el mínimo es 0.1.
- `distance` → DistanceHitFunction (`DistanceHitFunction.java:32-62`): igual que `simple`, pero resta `floor(distancia euclídea foco→objetivo)` a (ATQ−DEF). Solo hace algo si se han fijado `focus` y `targer`, lo que únicamente ocurre en `MultyTargetInstanceCombat`.

**Funciones de daño** (`damagefunctions.properties`):

| Clave | Clase | Fuerza bruta | Crítico (r2 ≥ 0.9) | Roce (r2 ≤ 0.1) | Ref. |
|---|---|---|---|---|---|
| `simple` | SimpleDamageFunction | `max(1, FUE_att + fuerzaArma − RES_def) · hitMod` | ×2 | ×0.5 | `SimpleDamageFunction.java:38-90` |
| `high` | HightDamageFunction | `max(1, 2·FUE_att + fuerzaArma − RES_def) · hitMod` | **×4** | **×0.1** | `HightDamageFunction.java:18-60` |
| `fire_ball` | FireBallDamageFunction | `max(1, MA_att + fuerzaArma − MA_def) · hitMod`, después `−1.0·distancia` al centro, con mínimo 0 | ×2 | ×0.5 | `FireBallDamageFunction.java:21-77` |
| `fire_magic` | FireMagicDamageFunction | **No implementada** (lanza una excepción) | — | — | `FireMagicDamageFunction.java:20-37` |

La comprobación `if(damage<0) damage=0.1` es inalcanzable porque la base ya tiene mínimo 1 (`SimpleDamageFunction.java:63-64`). En la GUI el daño se muestra multiplicado por 100 (`CombatResolutionCommand.java:46,55-57`).

**Escala:** la vitalidad base es 1–4, así que un golpe normal (≈1–3) mata en 1–3 impactos **(inferido)**.

**Combate multiobjetivo** (`MultyTargetInstanceCombat.java:59-75`): se aplica a cada casilla del área centrada en la casilla objetivo, más la propia casilla objetivo. Cada combate es independiente y sin contraataque. Las funciones *Distance* usan `focus = casilla objetivo` y `target = casilla afectada`.

### 3.5 Apoyos (supports)

- **Proyección:** `applySupport` añade el `Support` a las casillas de `supportKeep.getFieldKeeped(casilla del mini)` (`BattelField.java:45-55`). Con `close_combat` son los 4 adyacentes. El que apoya no se apoya a sí mismo.
- **Se retira y se reproyecta** al moverse (`PROC/MoveMiniProcessor.java:39-47`) y en la ruta heredada al activarse (`Activation.java:74-75,87-88`).
- **Acumulación:** varios minis que apoyan se suman, porque cada uno añade su modificador.
- **Orden:** `Support.compareTo` define PASIVE_OFENSIVE < PASIVE_DEFENSIVE < ACTIVE_OFENSIVE < ACTIVE_DEFENSIVE (`Support.java:104-130`), pero la pila no se ordena: se recorre en orden de inserción.
- **Muertos:** sus apoyos quedan registrados en las casillas, porque `searchDead` no llama a `removeSupport`. Quedan inertes porque el mini ya no pertenece al bando, así que `isBandMember` devuelve falso **(inferido)** (`PROC/CombatProcessor.java:150-166`, `PassiveSupport.java:51-53`).

### 3.6 Estados alterados

**Registro** (`model/state/factories/StateFactory.java:54-84`):
1. Se añade el estado al mini y se fija `state.mini`.
2. Se encola `StateClearAccident` en `t + timeEffect`.
3. Si el estado es activo, se encola `StateActivationAccident` en `t + delayEffect`.

| Estado | Tipo | Efecto | Duración | Origen |
|---|---|---|---|---|
| `paralized` | pasivo | MOV −3 | 20 UT | `DATA/minis/states/paralized.properties:4-14` |
| `poisoned` | activo → `PoisonedState` | `daño += 10 % de VIT` en cada tick. Primer tick a +10 UT y después cada 10 UT; se reprograma solo (`PoisonedState.java:44-56`). Se ignoran `attribute`, `number` y `effect_time` del fichero. | Se elimina a +30 UT (`PoisonedState.java:25-26`), es decir, unos 2–3 ticks **(inferido)** | `DATA/minis/states/poisoned.properties:2-12` |

- **Aplicación de los pasivos:** se suma `modifier` al getter del atributo (`PasiveState.java:49-69`). La intención era no bajar de 0, pero `noZeroLess` **no tiene efecto** (`:96-109`, reasigna una variable local). Resultado: MOV, ATQ, etc. pueden quedar negativos.
- **Fin de estado:** se quita del mini y se purgan de la pila todos sus accidents (`StateClearAccident.java:46-59`, `ActivationStack.java:37-50`).
- **Variante legacy** (`CombatActionFactory.java:87-107`): Paralized −2 MOV durante 30 UT (`STANDAR_CLEAR_PASIVE_STATE`, `state/factories/StateFactory.java:33-34`).

### 3.7 Hechizos

**Flujo pretendido:**
1. `SpellCastAction.doAction` llama a `preparedSpell`, que encola un `CastSpellAccident` en `actualTime + GUI.unitTime + spellCastTime`.
2. El turno se encarece en `spellCastTime + doCastSpell` (`SpellCastAction.java:43-50,84-93`).
3. Al dispararse, se ejecuta `InstanceCastSpell.doCast` (`InstanceCastSpell.java:49-128`):
   1. **Coste:** si `pointMagic − spell_pm_cost < 0`, el conjuro falla automáticamente y se aplica el efecto de fallo. Los PM **nunca se descuentan** (`:64-71`, `:105-111`).
   2. **Fallo:** si `U[0,1) < fail_probability`, se aplica el efecto de fallo (`:73-79`).
   3. **Alcance:** `spellKeep.isDefenderKeeped(...)`, con los argumentos invertidos (`:81`, `:120`).
   4. **Objetivo mini:** `impacto = hitFunction.modifiedDamage(lanzador, objetivo, r)` y después `effectFunction.doEffect` y el registro del estado del conjuro (`EffectFunction.java:33-42`).
   5. **Objetivo casilla:** todos los minis del área. **BUG:** el área se centra en el **lanzador**, no en la casilla objetivo (`InstanceCastSpell.java:83`). Además da NPE si `affected_area=NONE`.

**Estado real:** `CastSpellAccident.doAccident` lanza una excepción (`CastSpellAccident.java:40-42`) y `CastSpellsProcessor` lanza `UnsupportedOperationException` (`PROC/CastSpellsProcessor.java:16-23`). **Los hechizos no se pueden resolver en el motor de eventos.**

**Funciones de efecto** (`DATA/minis/spells/effectfunctions.properties`):

| Clave | Fórmula | Ref. |
|---|---|---|
| `simple_damage` | `daño += max(MA_lanz − MA_obj, 1) · impacto` | `MagicDamageEffectFunction.java:32-39` |
| `simple_cura` | `daño = max(0, daño − MA_lanz)`; ignora el impacto | `MagicCureEffectFunction.java:34-39` |
| `none` | Solo aplica el estado | `NothingMagicEffectFunction.java:26-28` |

**Funciones de fallo** (`faileffectfunctions.properties`):

| Clave | Efecto | Ref. |
|---|---|---|
| `none` | Sin efecto | `NullEffectFunction.java:18-21` |
| `simple_damage` | El lanzador recibe `0.1·MA` de daño | `DamageEffectFunction.java:18-22` |
| `death` | El lanzador muere: `daño = (VIT+1)·100` | `DeadEffectFunction.java:18-21` |

`MagicHitFunction` no está implementada (`MagicHitFunction.java:17-25`).

### 3.8 Accidents ("accidents")

"Accident" significa "suceso" en el sentido de "acontecimiento programado en la línea de tiempo". Es la entrada genérica de la pila de activación (`Accident.java:12-15`). Cada uno tiene dos métodos: `doAccident(commands, game)`, el modo antiguo y obsoleto (`:62-68`), y `doAccidentWithEvent(game)`, que lo traduce a un evento del EventManager (`:72-76`). Tipos: ver sección 2.2.

### 3.9 Progresión por nivel y coste

- **Puntos por nivel** (`model/minis/MiniFactory.java:33-38,314-325`): SIMPLE_SOLDIER 3, SARGENT 5, CENTURION 7, CAPTAIN 9, HERO 13, LEGENDARY_HERO 17. Cada punto suma +1 a un atributo elegido al azar con pesos que dependen del `MiniType`:

| Tipo | Primario | Secundario | 6 terciarios (peso c/u) | Suma | Ref. |
|---|---|---|---|---|---|
| SOLDIER (y ASSASAIN) | ATQ 0.20 | DEF 0.15 | FUE, RES, VIT, INI, MA, MOV (0.1083) | 1.00 | `:40-42,388-427` |
| LANCER | DEF 0.20 | ATQ 0.15 | MOV, INI, VIT, MA, FUE, RES (0.1083) | 1.00 | `:52-54,521-565` |
| ARCHER | ATQ 0.20 | MOV 0.20 | INI, DEF, VIT, FUE, RES, MA (0.10) | 1.00 | `:43-45,475-519` |
| GOLIATH | DEF 0.20 | VIT 0.20 | ATQ, INI, MOV, FUE, RES, MA (0.10) | 1.00 | `:46-48,342-386` |
| MAGICAN | MA 0.25 | ATQ 0.15 | DEF, VIT, MOV, INI, RES, FUE (0.0917) | **0.95**: el 5 % de los puntos se pierde | `:49-51,429-473` |

  ASSASAIN usa la tabla de SOLDIER (`:229-231`). Existe un `TODO: priest y asasain` (`:55-57`).
- **Coste:** `coste = cost(.properties) × multiplicador de nivel` (`model/minis/MiniFactory.java:110-121`). Multiplicadores: 1.0 / 1.2 / 1.6 / 1.8 / 2.0 / 2.5 (`:65-70`).
- **Presupuesto de quest:** `points=40` en las descripciones de quest. **(inferido)**: presupuesto del ejército.

### 3.10 Victoria y misiones

- `SEARCH_AND_DESTROY` (`SearchAndDestroyMission.java:25-45`): la partida termina cuando **algún** jugador no observador se queda sin minis. Gana el primer jugador no observador con minis. Se comprueba antes de procesar cada accident (`LE/core/Game.java:143-144`).
- No hay otras misiones. `quest/*/description_*.properties` declara `mission=SEARCH_AND_DESTROY`.

---

## 4. Catálogo de contenido (valores reales)

### 4.1 Índice de minis (`DATA/minis/minis.properties`)

| Clave | Fichero |
|---|---|
| Blader, Soldier, SoldierX | `minis/simplesoldier.properties` (tres alias del mismo mini) |
| Goliath | `minis/goliath.properties` |
| Archer | `minis/archer.properties` |
| Lancer | `minis/lancer.properties` |
| Magician | `minis/magician.properties` |
| Asassain | `minis/asassain.properties` |
| Druid | `minis/druid.properties` |
| — | `minis/curandero.properties` **no está indexado** |
| — | `minis/example_mini.properties` (plantilla, no indexada) |

### 4.2 Minis (data-driven)

| Mini (name) | ATQ | DEF | FUE | RES | INI | VIT | MA | MOV | type | Primario | Secundario | Contra | Apoyo | Coste |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| soldier | 2 | 2 | 1 | 1 | 1 | 2 | 1 | 3 | 1 SOLDIER | SimpleBlade | SimpleBlade | SimpleBlade | blader | 10 |
| Lancero | 1 | 3 | 1 | 1 | 1 | 2 | 1 | 3 | 2 LANCER | Spear | knift | knift | shields | 11 |
| Arquero | 3 | 1 | 1 | 1 | 1 | 1 | 1 | 4 | 3 ARCHER | SimpleBow | knift | NONE | NONE | 18 |
| Goliath (Defensor) | 1 | 1 | 2 | 2 | 1 | 3 | 1 | 2 | 4 GOLIATH | Axe | SimpleBlade | NONE | NONE | 15 |
| Mago | 1 | 1 | 1 | 1 | 1 | 1 | 4 | 3 | 5 MAGICAN | knift | knift | NONE | fire_weapons | 20 |
| Asesino | 2 | 1 | 2 | 1 | 3 | 1 | 1 | 4 | 6 ASSASAIN | poisonedKnift | paralizedKnift | knift | NONE | 15 |
| Druid | 1 | 1 | 1 | 2 | 1 | 1 | 2 | 3 | 1 SOLDIER | spell.cura | knift | NONE | NONE | 10 |
| Curandero (no indexado) | 1 | 2 | 1 | 2 | 1 | 2 | 2 | 3 | 5 MAGICAN | knift | spell.cura | knift | NONE | 10 |

Fuentes: `DATA/minis/minis/*.properties` (líneas 3-38 de cada fichero).

Observaciones:
- El Mago **no tiene ningún hechizo**; `proyectil_magico` no lo usa ningún mini.
- El Druid tiene `type=1` (SOLDIER), así que sube de nivel como un soldado.

### 4.3 Atributos base legacy (`DATA/conf/basic-attributes.properties`, idéntico a `LE/model/minis/basic-attributes.properties`)

Orden de los valores: ATQ, DEF, FUE, RES, VIT, INI, MA, MOV. Solo los usa la ruta legacy `createMiniBase` (`model/minis/MiniFactory.java:181-203`).

| Tipo | Valores | Diferencias con el `.properties` del mini |
|---|---|---|
| SimpleSoldier | 2,2,1,1,2,2,1,3 | INI 2 frente a 1 |
| Lancer | 1,3,1,1,2,1,1,3 | igual |
| Archer | 3,1,1,1,1,3,1,4 | INI 3 frente a 1 |
| Goliath | 1,4,1,3,4,1,1,2 | DEF 4/1, FUE 1/2, RES 3/2, VIT 4/3 |
| Magican | 4,1,1,1,1,3,3,3 | ATQ 4/1, INI 3/1, MA 3/4 |
| Assasain | 1,1,1,1,1,3,1,5 | ATQ 1/2, FUE 1/2, MOV 5/4 |

### 4.4 Armas (`DATA/minis/weapons.properties` → `weapons/*.properties`)

| Clave | name | Alcance | Área | Estado | Fuerza | Prepara | Prep UT | Impacto | Daño | Clase resultante |
|---|---|---|---|---|---|---|---|---|---|---|
| SimpleBlade | Blade +0 | close_combat | NONE | NONE | 3 | False | 0 | simple | simple | CombatActionMini |
| SimpleBow | Arco +0 | bow | NONE | NONE | 1 | False | 0 | simple | simple | CombatActionMini |
| Spear | Spear +0 | spear | NONE | NONE | 2 | False | 0 | simple | simple | CombatActionMini |
| knift | daga +0 | close_combat | NONE | NONE | 0 | False | 0 | simple | simple | CombatActionMini |
| Axe | Axe +0 | close_combat | NONE | NONE | 4 | True | 8 | simple | high | CombatActionMini |
| Cannon | Cannon +0 | close_combat | bow | NONE | 5 | True | 18 | simple | fire_ball | MultiCombatActionMini (**rota**, sección 6) |
| poisonedKnift | Daga envenenadora | close_combat | NONE | poisoned | 3 | False | 0 | simple | simple | StateCombatActionMini |
| paralizedKnift | Daga paralizante | close_combat | NONE | paralized | 3 | False | 0 | simple | simple | StateCombatActionMini |

La clase resultante se decide en `WeaponsFactory.java:66-74`.

**Armas legacy hardcodeadas** (`CombatActionFactory.java:40-107`), con valores distintos a los de los datos:

| Arma | Fuerza | Alcance | Funciones | Preparación | Otros |
|---|---|---|---|---|---|
| Blade | 3 | close | simple/simple | no | — |
| Knif | 0 | close | simple/simple | no | — |
| Spear | 2 | spear | simple/simple | no | — |
| Bow | 1 | bow | simple/simple | no | — |
| **Axe** | **1** | close | simple/**high** | **10 UT** | — |
| **Fireball** | 1 | bow | distance/fire_ball | 10 UT | Área close |
| Poisoned | 0 | close | simple/simple | no | Veneno |
| Paralized | 0 | close | simple/simple | no | **−2 MOV, 30 UT** |

### 4.5 Hechizos (`DATA/minis/spellsbook.properties`)

| Clave | name | Alcance | Prep UT | Impacto | Efecto | P(fallo) | Efecto de fallo | Área | Estado | Tipo | Elemento | Coste PM |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| cura | Cura | close_combat | 0 | simple | simple_cura | 0.10 | none | NONE | NONE | 1 (apoyo) | 4 LIGHT | 100 |
| proyectil_magico | Proyectil Mágico | bow | 0 | simple | simple_damage | 0.10 | none | NONE | NONE | 0 (ataque) | 5 SHADOW | 100 |

PM disponibles = MA × 100 (`Mini.java:161`). Con coste 100 basta MA ≥ 1, y como los PM no se descuentan el lanzamiento es ilimitado.

### 4.6 Apoyos (`DATA/minis/supports.properties`)

| Clave | Fichero | Descripción | Orden | Tipo | Influencia | Modificador | Número |
|---|---|---|---|---|---|---|---|
| blader | bladers.properties | +2 al ataque | offensive | passive | close_combat | atack (ATQ) | 2 |
| shields | shields.properties | +2 defensa | defensive | passive | close_combat | defense (DEF) | 2 |
| fire_weapons | magic_atacak.properties | +2 a la fuerza | offensive | passive | close_combat | strength (FUE) | 2 |

**Apoyos legacy** (`model/minis/support/factory/SupportFactory.java:41-77`): Shield +2 DEF, Blade +2 ATQ y FireMagican `+floor(MA)` FUE. Este último escala con la MA; la versión en datos tiene un +2 fijo.

### 4.7 Estados (`DATA/minis/states.properties`)

Ver la tabla de la sección 3.6: `paralized` (pasivo, MOV −3, 20 UT) y `poisoned` (activo, `PoisonedState`).

### 4.8 Índices de funciones (referencias a clases Java)

| Fichero | Clave → clase |
|---|---|
| `hitfunctions.properties` | simple → SimpleHitFunction; distance → DistanceHitFunction |
| `damagefunctions.properties` | simple → SimpleDamageFunction; fire_ball → FireBallDamageFunction; fire_magic → FireMagicDamageFunction (sin implementar); high → HightDamageFunction |
| `combatkeep.properties` | bow → BowBasicCombatKeep; close_combat → CloseCombatKeep; spear → SpearCloseCombatKeep |
| `supports/modifiers.properties` | atack → AtackerModifier; defense → DefenseModifier; strength → FireAtackModifier |
| `spells/effectfunctions.properties` | simple_damage → MagicDamageEffectFunction; simple_cura → MagicCureEffectFunction; none → NothingMagicEffectFunction |
| `spells/faileffectfunctions.properties` | none → NullEffectFunction; simple_damage → DamageEffectFunction; death → DeadEffectFunction |

### 4.9 Quests (`DATA/quest/`)

- `quests.properties`: `quest1.Tutorial=tutorial`, `quest2.Primer=primer_contacto`, `quest3.Segundo=defensa`.
- Cada quest tiene `army_<q>`, `battlefield_<q>`, `description_<q>` (title, description, tooltip, `mission=SEARCH_AND_DESTROY`, `points=40`) e `icon_<q>.jpeg`.
- **Las tres quests tienen el mismo ejército y el mismo mapa.**
  - Ejército malvado: 3 × Soldier (dos SIMPLE_SOLDIER y un SARGENT "Jefe") en (8,2), (8,3) y (8,4).
  - Héroes: 2 × Soldier SIMPLE_SOLDIER en (2,2) y (2,4).
- Los títulos están cruzados: `tutorial/description_tutorial.properties:1` dice "Defensa de un pueblo" y `defensa/description_defensa.properties:1` dice "Tutorial de Perfectday".
- **Formato del mapa:**
  - `battlefield.size=X,Y`;
  - `battlefield.row.<j>=` cadena de longitud X;
  - `-` = GRASS, `X`/`x` = ROCK y `T` = TREE (no distingue mayúsculas);
  - cualquier otro carácter = GRASS.

  Lo carga `PerfectDayGame/PerfectDay_DashBoard/.../BattleFieldQuest.java:26-69`. La ROCK solo cuesta 3 de movimiento: no bloquea.
- **Formato del ejército:** `army_{evil|heroes}_size=N` y, para cada mini, `army_{evil|heroes}_mini.<i>.{type,level,name,x,y[,description]}` (`.../battleloaders/model/Army.java:44-84`). `type` es la clave de `minis.properties` y `level` es el nombre del enum `MiniLevel`.

**Comparación con las copias (solo diferencias):**
- `diff -r PerfectDay_MinisDatabase/src/main PerfectDayGame/PerfectDay_MinisDatabase/src/main`:
  - la carpeta `data/quest` solo existe en la copia principal;
  - la clase de arranque se llama `App.java` en la copia y `PDMinisDatabase.java` en la principal (las dos son "hello world").
- `pom.xml`: la copia declara un `<parent>` PerfectDayGame y la versión `1.0-SNAPSHOT`; la principal es `1.0` con `jar` y sin padre.
- `diff -r PerfectDay_MinisDatabase/src/main/data/minis PerfectDayGame/src/main/minis`: **sin diferencias**.
- `LE/model/minis/basic-attributes.properties` es idéntico a `DATA/conf/basic-attributes.properties`.

---

## 5. Formato de definición de unidades y extensibilidad

### 5.1 Mecanismo de carga

Base común: `IndexFactory` (`core/industry/IndexFactory.java:22-87`).

- **Índice de properties:** el `.properties` índice mapea `clave → ruta relativa` bajo `/data/minis/` (`Configuration.DATA_MINI_PATH`), y cada fichero se carga como `Properties` (`:66-84`).
- **Índice de clases:** el índice mapea `clave → FQCN`, que se instancia por reflexión con el constructor vacío (`:59-64`).
- Un fallo al cargar un fichero individual solo se registra en el log (`:79-81`). En cambio, un `ClassNotFound` o un error de E/S en el índice provoca `System.exit(0)` (`:41-50`).
- Los recursos se leen del JAR `PerfectDay_MinisDatabase` vía `PDMinisDatabase.class.getResourceAsStream` (`core/configuration/Configuration.java:48-92`). Para añadir contenido hay que **recompilar el JAR de datos**.

Factorías y su tipo de índice:

| Factoría | Índice | Tipo |
|---|---|---|
| MiniFactory | minis.properties | properties |
| WeaponsFactory | weapons.properties | properties |
| SpellFactory | spellsbook.properties | properties |
| SupportFactory | supports.properties | properties |
| StateFactory | states.properties | properties |
| HitFunctionFactory | hitfunctions | clases |
| DamageFunctionFactory | damagefunctions | clases |
| CombatKeepFactory | combatkeep | clases |
| ModifierFactory | supports/modifiers | clases |
| EffectedFunctionFactory | spells/effectfunctions | clases |
| FailEffectFunctionFactory | spells/faileffectfunctions | clases |

### 5.2 Mini (`example_mini.properties`, leído en `core/industry/MiniFactory.java:56-110`)

| Clave | Tipo | Obligatoria | Notas |
|---|---|---|---|
| `name` | texto | sí | Nombre de plantilla (`abstractName`). En partida se sustituye por un nombre aleatorio. |
| `atack`, `defense`, `strength`, `resistence`, `vitality`, `skill` | int | sí | `skill` es el MOVIMIENTO. Se aplica `trim`. |
| `iniciative`, `magic_afinity` | double | sí | `magic_afinity` fija los PM = MA × 100. |
| `type` | 1..6 | sí | 1 SOLDIER, 2 LANCER, 3 ARCHER, 4 GOLIATH, 5 MAGICAN, 6 ASSASAIN. Cualquier otro valor lanza una excepción (`:124-135`). |
| `primary_atack`, `secondary_atack` | clave de arma o `spell.<clave>` | sí | `spell.` busca en spellsbook. No admite `NONE`. |
| `conter_atack` | clave de arma o `NONE` | sí | Solo armas: no admite hechizos. |
| `support` | clave de apoyo o `NONE` | sí | |
| `cost` | double | sí (para el precio) | |

Para dar de alta un mini hay que añadir una línea `Clave = minis/fichero.properties` en `minis.properties`.

### 5.3 Arma (`example_weapon.properties`, `WeaponsFactory.java:50-83`)

| Clave | Notas |
|---|---|
| `name` | Nombre visible. También es la **identidad** del arma (`equals` por nombre). |
| `combat_keep` | Clave de `combatkeep.properties`. |
| `affected_area` | Clave de `combatkeep` o `NONE`. Si no es `NONE` crea `MultiCombatActionMini`, que exige `hit_function=distance` y una función de daño Distance. |
| `state` | Clave de `states.properties` o `NONE`. Si no es `NONE` (y no hay área) crea `StateCombatActionMini`. Con área **se pierde el estado**. |
| `strength` | int. Se suma a la FUE (o a la MA en fire_ball). |
| `need_preparation` | `True`/`False` (sin distinguir mayúsculas). |
| `preparation_time` | long en UT. |
| `hit_function`, `damage_function` | Claves de los índices de funciones. |

### 5.4 Hechizo (`example_spell.properties`, `core/industry/SpellFactory.java:59-88`)

Claves: `name`, `combat_keep`, `preparation_time`, `hit_function`, `effect_function`, `fail_probability` (0.01–0.99), `faileffect_function`, `affected_area` (o `NONE`), `state` (o `NONE`), `spell_type` (0 ataque / 1 apoyo; sin uso), `spell_element` (0..5; sin uso; un valor desconocido se convierte en WATER, `:103-114`) y `spell_pm_cost`.

### 5.5 Estado (`state_example.properties`, `core/industry/StateFactory.java:43-60`)

| Clave | Notas |
|---|---|
| `name` | Nombre. Falta en `poisoned` y en `state_example`. |
| `type` | `passive` crea un `PasiveState` a partir de los datos. **Cualquier otro valor** (`active`) instancia `class` por reflexión e ignora el resto de claves. |
| `class` | FQCN, solo para estados activos. |
| `attribute` | 0..7 (MiniAttribute). Un valor desconocido se convierte en ATACK. |
| `number` | Modificador con signo. Se intenta leer como Long, después Integer y después Double. |
| `effect_time` | Duración en UT. |

### 5.6 Apoyo (`example_suport.properties`, `core/industry/SupportFactory.java:51-139`)

| Clave | Notas |
|---|---|
| `description` | Texto. |
| `orden` | `offensive` o `defensive`. |
| `type` | `passive` o `active`. **BUG:** el código compara `orden` con `"active"` (`:55-56`), así que los apoyos activos nunca se crean por clase. |
| `class` | Solo para los activos (inalcanzable por el bug anterior). |
| `influence` | Clave de `combatkeep`. |
| `propagable` | bool, sin uso. |
| `modifier` | Clave de `supports/modifiers.properties`. |
| `number` | Valor del modificador. |

### 5.7 ¿Es 100 % data-driven?

**No.** Qué se puede hacer con solo tocar datos y qué exige tocar código:

| Quiero añadir… | ¿Solo datos? | Qué hay que tocar |
|---|---|---|
| Un mini con stats, armas y apoyos ya existentes | **Sí** | `minis/x.properties` + una línea en `minis.properties`. Recompilar el JAR de datos. |
| Un arma con alcance, funciones y estado ya existentes | **Sí** | `weapons/x.properties` + `weapons.properties`. |
| Un estado pasivo (±atributo, duración) | **Sí** | `states/x.properties` + `states.properties`. |
| Un apoyo pasivo sobre ATQ, DEF o FUE | **Sí** | `supports/x.properties` + `supports.properties`. |
| Un apoyo sobre RES, MOV, INI o VIT | No | Nueva clase `Modifier` + `modifiers.properties`. |
| Un hechizo con efectos existentes | Sí en teoría, **no funciona en ejecución** | Hay que implementar antes `CastSpellsProcessor`. |
| Una nueva forma de alcance o área | No | Nueva clase `CombatKeep` + `combatkeep.properties`. Los parámetros (min/max) están hardcodeados en el constructor (`BowBasicCombatKeep.java:25-30`). |
| Una nueva fórmula de impacto o daño | No | Nueva clase `HitFunction`/`DamageFunction` + índice. Las constantes (crítico, roce, 0.1) están en código. |
| Un estado activo (DoT, regeneración…) | No | Nueva subclase de `ActiveState`. El periodo y la duración están hardcodeados como constantes de clase (`PoisonedState.java:25-26`). |
| Un **nuevo tipo/clase de mini** con su propia progresión | **No** | `MiniType` es un enum cerrado (`MiniType.java:16`). Hay que tocar los `switch` de `core/industry/MiniFactory.java:124-135` y `model/minis/MiniFactory.java:213-234` y escribir un nuevo `generateX` con sus pesos. |
| Un nivel nuevo | No | Enum `MiniLevel` + `switch` de puntos y multiplicador. |
| Una nueva misión o condición de victoria | No | Subclase de `Mission` + enum en el DashBoard. |
| Un tipo de terreno nuevo | No | Enum `TypeField` + `Field.getPassCost` + el parser de `BattleFieldQuest`. |

**Referencias cruzadas** (todas por nombre lógico, sin validación al cargar; si un nombre es erróneo se produce una NPE al crear el mini):
- mini → arma, hechizo y apoyo;
- arma → combatkeep, función de impacto, función de daño y estado;
- hechizo → combatkeep, funciones de impacto, efecto y fallo, y estado;
- apoyo → combatkeep y modificador;
- estado activo → clase Java;
- quest → claves de mini y nombres de `MiniLevel`.

---

## 6. Problemas y deuda

### 6.1 Bugs que alteran reglas (críticos)

| # | Problema | Ref. |
|---|---|---|
| B1 | **El reloj global se adelanta por mutación de `UnitTime` compartido:** `ut = game.getActualTime(); ut.plus(...)` modifica el tiempo actual del juego (y el del accident que lo originó). Pasa en `PoisonedState`, `SpellCastAction.preparedSpell` y `CombatProcessor.processPreparedCombat`. | `PoisonedState.java:48-49`, `SpellCastAction.java:46-48`, `PROC/CombatProcessor.java:106-108`, `LE/core/Game.java:294-299` |
| B2 | **La duración de los estados se acumula:** `tclear = state.getTimeEffect(); tclear.plus(t)` muta la duración del propio estado, igual que `delayEffect`. En `PoisonedState` son constantes `static final` compartidas por **todas** las instancias, que crecen sin límite. | `model/state/factories/StateFactory.java:63-65,75-76`, `PoisonedState.java:25-26` |
| B3 | **Una única instancia de `State` por arma o hechizo:** se reutiliza en cada impacto y sobre varias víctimas. `setMini` se sobrescribe (el veneno daña solo a la última víctima) y `clearState` elimina los accidents de todas. | `WeaponsFactory.java:60-62,70-71`, `InstanceCombat.java:89-96`, `StateFactory.java:54-58` |
| B4 | `noZeroLess` no hace nada: los atributos pueden quedar negativos. | `PasiveState.java:96-109` |
| B5 | El alcance de la lanza usa OR en lugar de AND: casi todo el mapa queda al alcance. | `SpearCloseCombatKeep.java:21-24` |
| B6 | Los modificadores de apoyo mutan el mini con `set(get()+n)`. En un `MiniModificable` el getter ya incluye los estados, así que el estado acaba "horneado" en el valor base, y al revertir queda un desfase de +2×(modificador de estado). | `AtackerModifier.java:27-34`, `MiniModificable.java:78-81` |
| B7 | Combate multiobjetivo: `buildSupportStack` no vacía la pila y las listas de modificadores no se limpian entre objetivos, así que los apoyos se aplican N veces. Además, el estado de `MultiCombatActionMini` nunca se asigna. | `SupportStack.java:28-40`, `PassiveSupport.java:54,62`, `MultyTargetInstanceCombat.java:62-71` |
| B8 | Los PM nunca se descuentan al lanzar un hechizo. | `InstanceCastSpell.java:64-66,105-106` |
| B9 | El área del hechizo con objetivo casilla se centra en el lanzador, y da NPE con `affected_area=NONE`. | `InstanceCastSpell.java:83` |
| B10 | `isDefenderKeeped` se llama con los argumentos invertidos en los hechizos (inocuo con alcances simétricos). | `InstanceCastSpell.java:81,120` |
| B11 | Los muertos por veneno no se retiran hasta el siguiente `searchDead` de un combate, porque `ActivationStateProcessor` no lo invoca. | `PROC/ActivationStateProcessor.java:31-43` |
| B12 | El ataque preparado valida el alcance desde la casilla **original** del atacante, aunque este se haya movido. | `OffensiveAction.java:77-80` |

### 6.2 Contenido que no se puede cargar o que falla

| # | Problema | Ref. |
|---|---|---|
| C1 | **Curandero:** si el secundario es un hechizo, se hace `((SpellCastAction)primario).setCaster`, y como el primario es `knift` se produce un `ClassCastException`. Además no está indexado. | `core/industry/MiniFactory.java:80-88`, `DATA/minis/minis/curandero.properties:26-30` |
| C2 | **Cañón:** `WeaponsFactory` crea `MultiCombatActionMini` sin asignar el área (la variable `area` no se usa), lo que provoca NPE. Además `hit_function=simple` provoca `ClassCastException` a `DistanceHitFunction`. | `WeaponsFactory.java:63-74`, `MultiCombatActionMini.java:51-53` |
| C3 | Las plantillas tienen claves inválidas: `example_weapon` usa `simple_hit_function`/`simple_damage_function`, `example_spell` usa `simpledamage` y `example_suport` usa `modifier = ataque`. | ficheros `example_*` |
| C4 | `fire_magic` y `MagicHitFunction` lanzan `UnsupportedOperationException`. | `FireMagicDamageFunction.java:20-37`, `MagicHitFunction.java:17-25` |
| C5 | **Los hechizos no se pueden ejecutar** en el motor de eventos. | `PROC/CastSpellsProcessor.java:16-23`, `CastSpellAccident.java:40-42` |
| C6 | `SupportFactory` compara `orden` con `"active"`: los apoyos activos son inalcanzables. | `core/industry/SupportFactory.java:55-56` |
| C7 | `BattleFieldQuest` crea `BattelField(y, x)` pero indexa `[i<x][j<y]`: los mapas no cuadrados fallan. | `BattleFieldQuest.java:50,67` |
| C8 | `SimpleMapGenerator.equalNeighbor` tiene la probabilidad invertida (0.1 % de conservar el tipo), así que el terreno es ruido aleatorio. | `SimpleMapGenerator.java:21,30-33,47-53` |

### 6.3 Incoherencias de datos y diseño

- **Dos rutas de creación con valores distintos** (legacy hardcodeada frente a data-driven): Axe 1 vs 4 de fuerza y 10 vs 8 UT; Paralized −2/30 vs −3/20; FireMagican +MA vs +2; ASSASAIN cuesta 13 vs 15; los atributos base difieren (sección 4.3).
  - Ruta legacy: `model/minis/MiniFactory.java:249-310`, `CombatActionFactory.java`, usada por `main/dummyengine/model/CreateBandDialog.java:302`.
  - Ruta data-driven: usada por el DashBoard en `DashBoardMiniUtilities.java:30`.
- Los alias Blader, Soldier y SoldierX apuntan al mismo fichero.
- El Druid es `type=1` (SOLDIER) aunque es un sanador.
- El Mago no tiene hechizos.
- Las tres quests son idénticas, con títulos cruzados.
- La tabla de subida del MAGICAN suma 0.95.
- Hay atributos sin uso: `SpellType`, `SpellElement`, `spread`/`propagable`, `supportData`, `percentAffected`, `Field.z` (solo 3D), `Terrain` (máscaras de bits) y `cost` en la ruta legacy.

### 6.4 Código muerto, TODOs y partes a medio hacer

- **Clases vacías o sin uso:**
  - `ActiveSupport`, `InstanceColaboration`, `CarringOut` (base vacía), `Action` y `DefensiveAction`;
  - `MagicActionMini`, `SupportMini`, `SupportTarget`, `AttributeToModifier`;
  - `model/spells/factories/SpellFactory` (vacía), `Filed` (stub);
  - `MasterAPorEllos.getNewProbability`, `MasterMovement.getAPorEllosField`, `APorEllosCommand`;
  - `ActivationStack.viewStack()` devuelve `null`;
  - `MasterOfCombatImpl` es una simple cola.
- `MiniModificable()` no inicializa `states` (NPE si se usa) (`MiniModificable.java:27-29`).
- `Mini.removeState` lanza "Not yet implemented" (`Mini.java:277-279`).
- `PassiveSupport.getModifierBySupport` lanza "Not supported yet" (`PassiveSupport.java:71-73`).
- `DistanceHitFunction` tiene un `if` vacío (`DistanceHitFunction.java:35-36`).
- `CombatResolutionCommand.critical` nunca se asigna (`CombatResolutionCommand.java:33-58`).
- TODOs: `model/minis/MiniFactory.java:55,270`, `PROC/CombatProcessor.java:167`, `SimpleBrain.java:59` ("Búsqueda de A por ellos").
- Los métodos `doAccident` están marcados como `@deprecated` y conviven con `doAccidentWithEvent`, de modo que hay **dos motores de turno** (`Accident.java:62-76`, `Activation.java:65-117`).
- Logging de depuración con nivel `warn` en todas las funciones de combate.

---

## 7. Recomendaciones para la reimplementación

**Qué conservar (es la identidad del juego):**
1. La **línea de tiempo continua con pila de activación** y el coste en UT por acción, en lugar de rondas. La iniciativa como reductor de coste (fórmula de la sección 3.1).
2. El **daño en dos fases**: modificador de impacto ATQ−DEF con suerte y daño FUE+arma−RES con mínimo 1, más crítico y roce.
3. Los **apoyos como auras posicionales** según el bando, que favorecen las formaciones.
4. Los **ataques preparados** diferidos (hacha, cañón) que pueden fallar si el objetivo se aleja o muere.
5. El **contraataque** limitado por el alcance del arma de contraataque y sin cadenas.
6. La progresión aleatoria ponderada por tipo de mini (sección 3.9) y el coste por multiplicador de nivel.
7. El catálogo de la sección 4 como contenido base, con los valores de la ruta data-driven.

**Qué rediseñar:**
1. **Contenido 100 % data-driven.** Sustituir las referencias a clases Java por una pequeña biblioteca de **efectos parametrizables**:
   - alcances por forma (`cross(min,max)`, `manhattan(min,max)`, `ring`, `square`);
   - funciones de daño con coeficientes (`str_coef`, `crit_mult`, `crit_threshold`, `weak_mult`, `stat_source: STR|MA`, `defense_stat: RES|MA`, `distance_falloff`);
   - estados como composición `{modifiers[], tick: {every, effect}, duration}`;
   - el veneno quedaría como `tick every 10: damage 10% VIT, duration 30`.
2. **Sustituir el enum `MiniType` por una "clase" de unidad definida en datos** con su tabla de progresión (pesos por atributo). Así se cumple el requisito de crear unidades nuevas sin tocar código.
3. **Esquema validado** (JSON Schema, YAML o similar) con validación de referencias cruzadas en tiempo de carga y mensajes claros. Hoy un nombre erróneo da NPE o `System.exit(0)`.
4. **Inmutabilidad:** el tiempo como valor (no objeto mutable); estados como **instancias por aplicación** creadas desde una plantilla; modificadores como capas calculadas, nunca mutando atributos base.
5. **RNG con semilla e inyectable** (hoy `MasterRoll` es un singleton) para tests reproducibles y repeticiones de partida.
6. **Un único motor de turnos** (eliminar la ruta `doAccident` obsoleta) y un único camino de creación de minis.
7. Corregir semánticas: alcance de la lanza en cruz; área de hechizo centrada en el objetivo; descuento de PM; suelo en 0 para atributos; retirar los apoyos de los muertos; recoger muertos tras cada tick de estado.
8. Decidir de forma explícita la **línea de visión y el bloqueo por terreno** (hoy desactivados) y si el coste de movimiento depende de la distancia (hoy es fijo).
9. Escala de daño: usar enteros (o un factor ×100 explícito) en lugar de `double` con representación ×100 en la GUI.
10. Mapas: conectar el `Terrain` de bits o un sistema de etiquetas por casilla (coste, bloqueo, cobertura) con el formato de quest; admitir mapas no cuadrados.

---

## 8. Glosario de términos del dominio

| Término original | Significado |
|---|---|
| Mini | Unidad o miniatura del jugador. |
| MiniModificable | Mini en partida cuyos atributos se ven afectados por estados. |
| atak / atack | Ataque (precisión). |
| defense | Defensa. |
| strength | Fuerza (daño). También es la fuerza del arma. |
| resistance / resistence | Resistencia (reduce el daño). |
| vitality | Vitalidad (vida máxima). |
| damage | Daño acumulado. |
| iniciative | Iniciativa (abarata las UT). |
| magicAfinity / magic_afinity | Afinidad mágica. Da los PM (×100) y el daño mágico. |
| pointMagic | Puntos de magia (PM). |
| moviment / skill | Movimiento ("Destreza" en los ficheros). |
| MiniType | Clase de unidad que fija la progresión: SOLDIER, LANCER, ARCHER, GOLIATH, MAGICAN, ASSASAIN. |
| MiniLevel | Rango de veteranía: SIMPLE_SOLDIER, SARGENT, CENTURION, CAPTAIN, HERO, LEGENDARY_HERO. |
| ActionMini | Acción de un mini (arma o hechizo). |
| CombatActionMini / weapon | Arma o ataque físico. |
| primary/secondary_atack | Ataques primario y secundario. |
| conter_atack / ConterAtack | Contraataque. |
| need_preparation / costPreparation | El arma necesita preparación; tiempo en UT hasta resolver el golpe. |
| HitFunction | Función de impacto: devuelve el multiplicador por calidad del ataque y la suerte. |
| DamageFunction | Función de daño. |
| Critic / Weigh atack | Crítico / golpe leve ("roce"). |
| lucky roll | Tirada uniforme [0,1). |
| CombatKeep | Alcance (zona de casillas alcanzables desde un origen). |
| affected_area / effectArea | Área de efecto. |
| Support | Apoyo (aura posicional). |
| apoyador | Mini que da el apoyo. |
| influence / supportKeep | Zona de influencia del apoyo. |
| orden (offensive/defensive) | Si el apoyo ayuda al atacar o al defender. |
| propagable / spread | Propagación del apoyo (sin implementar). |
| Modifier | Modificador temporal de atributo aplicado por un apoyo. |
| State | Estado alterado. |
| PasiveState | Estado que modifica un atributo. |
| ActiveState | Estado con efecto periódico. |
| poisoned / paralized | Envenenado / paralizado. |
| effect_time / timeEffect | Duración del estado. |
| delayEffect | Periodo del tick de un estado activo. |
| Spell | Hechizo o conjuro. |
| spellsbook | Libro de hechizos (índice de hechizos). |
| fail_probability | Probabilidad de fallo del conjuro. |
| faileffect_function | Consecuencia del fallo sobre el lanzador. |
| effect_function | Efecto del conjuro sobre el objetivo. |
| spell_pm_cost | Coste en PM. |
| UnitTime / UT | Unidad de tiempo. |
| ActivationStack | Pila de activación: cola ordenada por UT de los sucesos futuros. |
| Accident | Suceso programado en la pila de activación. |
| Activation | Turno de un mini. |
| OffensiveAction | Ataque preparado pendiente. |
| StateActivationAccident / StateClearAccident | Tick de un estado / fin de un estado. |
| CastSpellAccident | Conjuro pendiente de resolver. |
| turnTime | UT consumidas en el turno en curso. |
| actualTime | Tiempo actual de la partida. |
| InstanceCombat | Resolución de un combate concreto. |
| SupportStack | Pila de apoyos aplicables a un combate. |
| Command | Mensaje de log o sincronización que describe lo ocurrido. |
| BattelField | Campo de batalla (rejilla). |
| Field | Casilla. |
| TypeField | Tipo de terreno: GRASS, TREE, ROCK. |
| passCost | Coste de entrar en la casilla. |
| isOccupiblement | La casilla está libre. |
| "A por ellos" | Carga encadenada a una casilla adyacente con probabilidad decreciente (no implementada). |
| Mission / SEARCH_AND_DESTROY | Condición de victoria: aniquilar al rival. |
| Quest | Escenario predefinido: mapa, ejércitos, misión y puntos. |
| army_evil / army_heroes | Bando enemigo / bando del jugador en la quest. |
| points (quest) | Presupuesto de puntos del ejército **(inferido)**. |
| cost | Coste en puntos del mini a nivel SIMPLE_SOLDIER. |
| Band / Player | Bando o ejército de un jugador. |

---

## 9. Decisiones candidatas

El proyecto tiene una carpeta `decisions/` vacía y todavía sin `INDEX.md`. Estas son propuestas para registrar como DEC cuando se aprueben:

| Propuesta | Nivel | Decisión | Razón |
|---|---|---|---|
| DEC-cand-1 | alta | El contenido de juego (unidades, clases, armas, hechizos, estados, apoyos, alcances, misiones) es 100 % data-driven, con un esquema validado. El código solo implementa primitivas parametrizables. | Crear unidades nuevas es un requisito obligatorio. Hoy un nuevo `MiniType`, alcance, fórmula o estado activo exige Java (sección 5.7). |
| DEC-cand-2 | alta | Se conserva el modelo de **línea de tiempo continua con pila de activación y coste en UT**. La iniciativa reduce el coste según la fórmula de la sección 3.1. | Es la mecánica diferencial del juego. |
| DEC-cand-3 | media | Los valores canónicos del catálogo salen de la ruta data-driven (`PerfectDay_MinisDatabase`); se descartan los de `CombatActionFactory` y `basic-attributes`. | Las dos rutas divergen (sección 6.3). |
| DEC-cand-4 | media | El tiempo y los atributos son valores inmutables; los estados se instancian por aplicación desde una plantilla. | Evita los bugs B1–B3 y B6. |
| DEC-cand-5 | media | RNG con semilla e inyectable en el motor de reglas. | Tests deterministas con evidencias y repeticiones de partida. |
| DEC-cand-6 | media | Fórmulas de combate parametrizadas por datos (umbral y multiplicador de crítico y roce, coeficiente de FUE, atributo ofensivo y defensivo, caída por distancia). | `simple`, `high` y `fire_ball` solo difieren en constantes. |
| DEC-cand-7 | media | Corregir las semánticas defectuosas en lugar de replicarlas: lanza en cruz, área de hechizo centrada en el objetivo, descuento de PM, atributos con suelo en 0. | Son bugs, no diseño (sección 6.1). Requiere confirmación del autor por si alguna era intencional. |
| DEC-cand-8 | media | Decidir explícitamente la línea de visión y el bloqueo por terreno, y el coste de movimiento fijo frente a proporcional a la distancia. | Hoy están desactivados o son fijos de forma implícita (sección 3.2). |
