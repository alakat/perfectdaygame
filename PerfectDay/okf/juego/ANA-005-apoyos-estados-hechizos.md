---
id: ANA-005
type: doc
title: Apoyos, estados alterados y hechizos
status: vigente
tags: [analisis, reglas, apoyos, estados, hechizos]
relations:
  refines: [ANA-000]
  related: [ANA-A, ANA-B, REQ-008, REQ-009, REQ-010, REQ-020, DEC-005, DEC-007, DEC-009]
---

# Apoyos, estados alterados y hechizos

Este documento cubre los efectos que no son el golpe directo: las auras posicionales (apoyos), los efectos temporales (estados alterados) y la magia (hechizos). De los tres, solo los apoyos pasivos funcionaban razonablemente. Detalle en [[ANA-A]] §3.5-3.7 y §6.1.

## 1. Apoyos

### 1.1 Modelo

Un apoyo (`Support`) se define con estos campos:
- `supportType`: `PASIVE_OFENSIVE`, `PASIVE_DEFENSIVE`, `ACTIVE_OFENSIVE` o `ACTIVE_DEFENSIVE`;
- `supportKeep`: la zona de influencia, que es un alcance;
- `spread` / `propagable`: sin uso;
- `apoyador`: la unidad que da el apoyo;
- `description`.

La única implementación es `PassiveSupport`, que lleva un modificador (`Modifier`) con un número. `ActiveSupport` es una clase vacía y, además, inalcanzable, porque `SupportFactory` compara la clave `orden` con `"active"` (`SupportFactory.java:55-56`).

| Modificador | Clave | Atributo |
|---|---|---|
| `AtackerModifier` | `atack` | ATQ |
| `DefenseModifier` | `defense` | DEF |
| `FireAtackModifier` | `strength` | **FUE**, pese a su nombre |

Para modificar RES, MOV, INI o VIT hay que escribir una clase Java nueva ([[ANA-006]]).

### 1.2 Reglas

1. **Proyección:** `applySupport` añade el apoyo a las casillas de `supportKeep.getFieldKeeped(casilla de la unidad)`. Con `close_combat` son las 4 adyacentes. Quien da el apoyo no se apoya a sí mismo.
2. **Reproyección:** el apoyo se retira y se vuelve a proyectar cada vez que la unidad se mueve.
3. **Uso en combate:** cuentan los apoyos *defensivos* de la casilla del defensor y los *ofensivos* de la casilla del atacante. Cada uno se aplica solo si quien lo da es del ejército correspondiente (`PassiveSupport.java:48-68`).
4. **Acumulación:** varios apoyos se suman. El orden definido por `compareTo` no se usa: se aplican en orden de inserción.
5. **Aplicación:** los modificadores **mutan** el atributo con `set(get()+n)` y se revierten después del combate.

### 1.3 Catálogo

| Clave | Descripción | Tipo | Influencia | Efecto | Lo llevan |
|---|---|---|---|---|---|
| `blader` | "+2 al ataque" | ofensivo, pasivo | `close_combat` | ATQ +2 | Soldado |
| `shields` | "+2 defensa" | defensivo, pasivo | `close_combat` | DEF +2 | Lancero |
| `fire_weapons` | "+2 a la fuerza" | ofensivo, pasivo | `close_combat` | FUE +2 | Mago |

En la ruta *legacy*, `FireMagican` da `+floor(AM)` de FUE en vez de +2. Nombres de los apoyos en la enciclopedia: "Tormenta de Espadas", "Muro de escudos" y "Fuego mágico".

### 1.4 Defectos

| Defecto | Ref. |
|---|---|
| Sobre una unidad con estados alterados, `set(get()+n)` deja el estado "horneado" en el valor base, y al revertir queda un desfase | `AtackerModifier.java:27-34`, `MiniModificable.java:78-81` |
| En el combate multiobjetivo la pila de apoyos no se limpia y los apoyos se aplican N veces | `SupportStack.java:28-40`, `MultyTargetInstanceCombat.java:62-71` |
| Al morir, la unidad no retira su apoyo de las casillas | `CombatProcessor.java:150-166` |
| La IA mueve sin reproyectar los apoyos | `SimpleBrain.java:39-91` |
| Los apoyos no se replican al cliente remoto | `CommandConsumer.java:75-84` |

Dirección ([[REQ-008]]): los apoyos se calculan como **capas derivadas** del estado, sin mutar nunca el atributo base, y se recalculan a partir de las posiciones ([[DEC-007]]).

## 2. Estados alterados

### 2.1 Modelo y registro

Hay dos tipos de estado (`State`):
- **Pasivo** (`PasiveState`): suma `modifier` al atributo `attribute`, que es un `MiniAttribute` 0..7 (ATQ, DEF, FUE, RES, INI, VIT, AM, MOV), durante `timeEffect` UT.
- **Periódico** (`ActiveState`): una clase Java con `delayEffect`, que es el periodo del tick. La única implementación es `PoisonedState`.

Al registrarse (`StateFactory.java:54-84`):
1. El estado se añade a la unidad.
2. Se apila un suceso de fin de estado (`StateClearAccident`) en `t + timeEffect`.
3. Si el estado es periódico, se apila además un tick (`StateActivationAccident`) en `t + delayEffect`.

Al terminar, el estado se retira y se purgan todos sus sucesos de la pila de activación ([[ANA-002]]). Las armas con estado lo aplican **siempre** que el impacto deja vivo al defensor, sin tirada adicional.

### 2.2 Catálogo

| Estado | Tipo | Efecto | Duración | Origen |
|---|---|---|---|---|
| `paralized` (paralizado) | pasivo | MOV −3 | 20 UT | `states/paralized.properties` |
| `poisoned` (envenenado) | periódico (`PoisonedState`) | `daño += 10 % de VIT` en cada tick: el primero a +10 UT y después cada 10 UT | se elimina a +30 UT, unos 2-3 ticks (inferido) | El periodo y la duración están fijados en Java (`PoisonedState.java:25-26`); se ignoran las claves `attribute`, `number` y `effect_time` del fichero |
| Paralized (ruta *legacy*) | pasivo | MOV −2 | 30 UT | `CombatActionFactory.java:87-107` |

### 2.3 Defectos

| Defecto | Efecto |
|---|---|
| **Una sola instancia de `State` por arma**, compartida entre todos los impactos y víctimas | El veneno solo daña a la última víctima, y `clearState` borra los sucesos de todas |
| `timeEffect.plus(t)` muta la duración del propio estado; en `PoisonedState` las constantes son `static final` | Las duraciones crecen sin límite |
| `noZeroLess` no tiene efecto | Los atributos pueden quedar negativos (MOV −1…) |
| `ActivationStateProcessor` no llama a `searchDead` | Una unidad que muere por veneno sigue en el campo de batalla hasta el siguiente combate |
| El cliente remoto no aplica `AddStateCommand` y `ClearStateProcessor` no retira el estado | Los estados no se replican |

Dirección ([[REQ-009]]): cada aplicación crea una **instancia propia** a partir de una plantilla. Un estado se define como composición `{modificadores[], tick: {cada, efecto}, duración}`; el veneno queda como `tick cada 10: daño 10 % VIT, duración 30`. Los atributos tienen suelo en 0 y se recogen los muertos después de cada tick.

## 3. Hechizos

### 3.1 Modelo

Un hechizo (`Spell`) se envuelve en `SpellCastAction` y ocupa la ranura de arma primaria o secundaria con el prefijo `spell.`. Campos:
- `name`, `combat_keep` (alcance), `preparation_time`;
- `hit_function`, `effect_function`;
- `fail_probability`, `faileffect_function`;
- `affected_area`, `state`;
- `spell_type` (0 ataque / 1 apoyo, sin uso), `spell_element` (0..5: FIRE…SHADOW, sin uso);
- `spell_pm_cost`.

Los puntos de magia (PM) de una unidad valen AM × 100.

### 3.2 Flujo pretendido

```mermaid
flowchart TD
  L[Lanzar el hechizo] --> Q[Apilar CastSpellAccident en actualTime + UT del turno + spellCastTime]
  L --> T[El turno se encarece en spellCastTime + doCastSpell]
  Q --> V[Vence el suceso → InstanceCastSpell.doCast]
  V --> PM{PM − coste < 0?}
  PM -- sí --> F[Efecto de fallo]
  PM -- no --> FP{U 0,1 < fail_probability?}
  FP -- sí --> F
  FP -- no --> K{¿Objetivo en alcance?}
  K -- objetivo unidad --> E[impacto = función de impacto → función de efecto + estado]
  K -- objetivo casilla --> AR[Todas las unidades del área → efecto]
```

**Estado real: roto.** `CastSpellAccident.doAccident` lanza una excepción y `CastSpellsProcessor` lanza `UnsupportedOperationException`, lo que **mata el bucle de eventos** ([[ANA-001]]). Defectos añadidos:
- los PM nunca se descuentan (`InstanceCastSpell.java:64-71`);
- el área se centra en el **lanzador** en lugar del objetivo, y provoca NPE con `affected_area=NONE`;
- `isDefenderKeeped` recibe los argumentos invertidos;
- el host apila el suceso sin evento, así que el cliente remoto nunca se entera;
- la IA no sabe usar hechizos.

### 3.3 Funciones de efecto y de fallo

| Función de efecto | Fórmula |
|---|---|
| `simple_damage` | `daño += max(AM_lanzador − AM_objetivo, 1) · impacto` |
| `simple_cura` | `daño = max(0, daño − AM_lanzador)`; ignora el impacto |
| `none` | Solo aplica el estado |

| Efecto de fallo | Consecuencia para el lanzador |
|---|---|
| `none` | Ninguna |
| `simple_damage` | Recibe `0.1·AM` de daño |
| `death` | Muere: `daño = (VIT+1)·100` |

### 3.4 Catálogo

| Clave | Nombre | Alcance | Impacto / efecto | P(fallo) | Fallo | Tipo | Elemento | PM |
|---|---|---|---|---|---|---|---|---|
| `cura` | Cura | `close_combat` | simple / `simple_cura` | 0.10 | none | apoyo | LIGHT | 100 |
| `proyectil_magico` | Proyectil Mágico | `bow` | simple / `simple_damage` | 0.10 | none | ataque | SHADOW | 100 |

- La única unidad **cargable** con hechizo es el **Druida**, que lleva `spell.cura` en la ranura primaria. Aun así, el hechizo no se resuelve en partida.
- El **Curandero** también lleva Cura, pero no se puede cargar: falla con `ClassCastException` y además no está indexado.
- El Mago no tiene ningún hechizo, y `proyectil_magico` no lo usa ninguna unidad.

Dirección ([[REQ-010]]): resolver los hechizos en el núcleo de reglas con la misma canalización que el combate, descontar los PM, centrar el área en el objetivo y expresar los efectos como primitivas parametrizables ([[DEC-005]], [[DEC-009]]).
