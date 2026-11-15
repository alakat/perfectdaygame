---
id: ANA-004
type: doc
title: Combate
status: vigente
tags: [analisis, reglas, combate]
relations:
  refines: [ANA-000]
  related: [ANA-A, ANA-B, REQ-004, REQ-005, REQ-006, REQ-007, REQ-011, REQ-013, REQ-042, REQ-064, DEC-005, DEC-006, DEC-007, DEC-008]
---

# Combate

Resolución de un ataque con arma: alcance, apoyos, función de impacto, función de daño, crítico y roce, estado alterado, contraataque, ataques preparados y muerte. Detalle en [[ANA-A]] §3.3-3.4 y §3.10.

## 1. Alcances

Un alcance (`CombatKeep`) es el patrón de casillas que una acción alcanza desde una casilla de origen. El mismo concepto sirve para cuatro cosas: el alcance de las armas (`combat_keep`), el área de efecto (`affected_area`), el alcance de los hechizos y la zona de influencia de los apoyos (`influence`).

| Clave | Clase | Casillas alcanzadas (`getFieldKeeped`) | Validación (`isDefenderKeeped`) |
|---|---|---|---|
| `close_combat` | `CloseCombatKeep` | Las 4 ortogonales adyacentes | \|dx\|+\|dy\| = 1 |
| `spear` | `SpearCloseCombatKeep` | Cruz de radio 2: las ortogonales a distancia 1 y 2 (8 casillas) | **BUG:** `\|dx\|≤2 OR \|dy\|≤2`. Acepta una franja de 5 filas o de 5 columnas que cruza todo el mapa (`SpearCloseCombatKeep.java:21-24`) |
| `bow` | `BowBasicCombatKeep(1,1,3,3)` | Distancia Manhattan 2-3, sin las diagonales (1,1): **16 casillas** | `contains` sobre la lista |

Ningún alcance tiene en cuenta la línea de visión ni el bloqueo. Los parámetros min/max están fijados en el constructor Java. Dirección: alcances como **primitivas parametrizables** del tipo `cross(min,max)`, `manhattan(min,max)`, `ring` o `square` ([[REQ-005]]).

```
bow: 16 casillas (O = origen)          spear (intención: cruz de radio 2)
. . . # . . .                           . . # . .
. . # # # . .                           . . # . .
. # . . . # .                           # # O # #
# # . O . # #                           . . # . .
. # . . . # .                           . . # . .
. . # # # . .
. . . # . . .
```

## 2. Secuencia de un combate

Implementada en `InstanceCombat.java:76-163`:

```mermaid
flowchart TD
  A[Ataque con arma sobre un objetivo] --> B{¿Objetivo en alcance?}
  B -- no --> X[TargetOutOfRangeCommand]
  B -- sí --> P{¿Arma con preparación?}
  P -- sí --> Q[Apilar OffensiveAction en actualTime + UT del turno + preparation_time]
  P -- no --> S[Pila de apoyos: defensivos en la casilla del defensor + ofensivos en la del atacante]
  S --> M[Aplicar modificadores: mutación temporal de atributos]
  M --> H[r1 = U 0,1 → hitMod = función de impacto]
  H --> D[r2 = U 0,1 → daño = función de daño]
  D --> R[defensor.damage += daño, revertir modificadores]
  R --> E{¿Arma con estado y defensor vivo?}
  E -- sí --> ST[Aplicar el estado siempre, sin tirada]
  E -- no --> C
  ST --> C{¿Defensor vivo, con arma de contraataque y esto no es ya un contraataque?}
  C -- sí --> CA[Nuevo CombatEvent con el arma de contraataque: revalida su alcance]
  C -- no --> DEAD[searchDead: retirar a los muertos]
  CA --> DEAD
```

## 3. Función de impacto

La función de impacto (`HitFunction`) devuelve el multiplicador de calidad del ataque.

- **`simple`** (`SimpleHitFunction.java:32-53`):
  ```
  hitMod = max(0.1, 1.0 + 0.1·(ATQ_atacante − DEF_defensor) + (r1 − 0.5))
  ```
  El rango típico es 0.5–1.5. **Nunca falla del todo**: el mínimo es 0.1. El registro de combate dice "la suerte favorece la defensa" cuando `r1 < 0.5`.
- **`distance`** (`DistanceHitFunction.java:32-62`): igual que `simple`, pero resta `floor(distancia euclídea foco→objetivo)` a ATQ−DEF. Solo tiene efecto en el combate multiobjetivo.
- **`MagicHitFunction`**: sin implementar.

## 4. Función de daño, crítico y roce

La función de daño (`DamageFunction`) parte de una fuerza bruta, la multiplica por `hitMod` y aplica después el crítico (`r2 ≥ 0.9`) o el roce (`r2 ≤ 0.1`).

| Clave | Fuerza bruta (× hitMod) | Crítico | Roce | Ref. |
|---|---|---|---|---|
| `simple` | `max(1, FUE_atacante + fuerza_arma − RES_defensor)` | ×2 | ×0.5 | `SimpleDamageFunction.java:38-90` |
| `high` | `max(1, 2·FUE_atacante + fuerza_arma − RES_defensor)` | ×4 | ×0.1 | `HightDamageFunction.java:18-60` |
| `fire_ball` | `max(1, AM_atacante + fuerza_arma − AM_defensor)`, menos `1.0·distancia al centro`, con mínimo 0 | ×2 | ×0.5 | `FireBallDamageFunction.java:21-77` |
| `fire_magic` | Sin implementar (lanza una excepción) | — | — | `FireMagicDamageFunction.java:20-37` |

- El daño se acumula como `double` en la unidad.
- La UI muestra el daño ×100.
- La comprobación `if(damage<0) damage=0.1` es inalcanzable.
- `CombatResolutionCommand.critical` nunca se asigna, así que el registro de combate no informa de los críticos.

Las tres fórmulas solo difieren en constantes: el coeficiente de FUE, el atributo ofensivo y el defensivo (FUE/RES o AM/AM), el umbral y el multiplicador del crítico y del roce, y la caída por distancia. Todo eso puede parametrizarse en datos ([[REQ-004]], [[DEC-005]]).

### Ejemplos (r1 = 0.5, sin crítico, sin apoyos, con atributos base del catálogo sin los puntos de rango)

| Atacante → defensor | Arma | hitMod | Fuerza bruta | Daño | VIT del defensor |
|---|---|---|---|---|---|
| Soldado (ATQ 2, FUE 1) → Lancero (DEF 3, RES 1) | SimpleBlade (3) | 1 + 0.1·(−1) = 0.9 | max(1, 1+3−1) = 3 | **2.7** (crítico 5.4) | 2 → muere |
| Arquero (ATQ 3, FUE 1) → Goliath (DEF 1, RES 2) | SimpleBow (1) | 1.2 | max(1, 1+1−2) = 1 | **1.2** | 3 |
| Goliath (ATQ 1, FUE 2) → Soldado (DEF 2, RES 1) | Axe (4), `high` | 0.9 | max(1, 2·2+4−1) = 7 | **6.3** (crítico 25.2) | 2 → muere |
| Asesino (ATQ 2, FUE 2) → Mago (DEF 1, RES 1) | poisonedKnift (3) | 1.1 | 4 | **4.4** + veneno | 1 → muere |

Con VIT base de 1–4, un golpe suele matar en 1–3 impactos (inferido). La escala es muy letal y conviene revisarla al migrar, por ejemplo con enteros ×100 explícitos ([[DEC-007]]).

## 5. Combate multiobjetivo

Implementado en `MultyTargetInstanceCombat.java:59-75`:
- Se lanza un combate independiente por cada casilla del área de efecto centrada en el objetivo, más la propia casilla objetivo.
- **Ninguno tiene contraataque.**
- Las funciones de tipo *distance* usan `foco = casilla objetivo` y `objetivo = casilla afectada`.

**Roto en la práctica:** el Cañón no se puede cargar, porque `WeaponsFactory` no asigna el área (NPE) y `hit_function=simple` provoca un `ClassCastException`. Además:
- la pila de apoyos no se vacía entre objetivos, así que los apoyos se aplican N veces;
- el estado de `MultiCombatActionMini` se pierde.

## 6. Contraataque

- Solo responde un defensor vivo con un arma de contraataque (`conter_atack` distinto de `NONE`).
- El contraataque es un `CombatEvent` nuevo que **revalida el alcance** del arma de contraataque: una daga no responde a un arco.
- **Nunca encadena** otro contraataque (`CombatActionMini.java:85-87`).
- Tampoco hay contraataque en los combates multiobjetivo.

Requisito: [[REQ-006]].

## 7. Ataques preparados

Un arma con preparación (`need_preparation=True`), como el Axe (8 UT) o el Cannon (18 UT), no golpea al instante:
1. Se apila un ataque preparado (`OffensiveAction`) en `actualTime + UT del turno + preparation_time` (`CombatProcessor.java:104-118`).
2. Al vencer, **se anula** si el atacante o el defensor han muerto, o si el defensor ha salido del alcance (`OffensiveAction.java:61-82`).
3. **Defecto:** el alcance se mide desde la casilla **original** del atacante, aunque este se haya movido. Hay que decidir la regla ([[REQ-007]]).
4. **Defecto:** `processPreparedCombat` muta el reloj global (aliasing de `UnitTime`) y usa la UT de la UI del host ([[ANA-002]]).

## 8. Muerte y condición de victoria

- Una unidad vive mientras `vitality > damage` (`Mini.java:257-259`).
- Tras cada combate, `searchDead` retira a los muertos de su casilla y de su ejército y purga sus activaciones y ataques preparados (`CombatProcessor.java:142-176`).
- **Defectos:**
  - los apoyos de los muertos siguen registrados en las casillas; quedan inertes (inferido);
  - las muertes por veneno no se recogen hasta el siguiente combate ([[ANA-005]]).
- **Condición de victoria:** solo existe `SEARCH_AND_DESTROY` (`SearchAndDestroyMission.java:25-45`). La partida termina cuando algún jugador no observador se queda sin unidades. Se comprueba antes de procesar cada suceso, y solo en el host.
- La misión (`Quest`) declara `mission=SEARCH_AND_DESTROY`, pero el campo se ignora ([[ANA-008]]). Condiciones de victoria en datos: [[REQ-011]], [[REQ-042]].

## 9. Aleatoriedad

`MasterRoll` es un singleton `Random(System.currentTimeMillis())`. Hay dos tiradas por combate: `r1` para el impacto y `r2` para el crítico o el roce. Las tiradas no quedan registradas en el resultado. Dirección: RNG con semilla en el servidor y tiradas incluidas en el evento de dominio `AtaqueResuelto` ([[REQ-013]], [[DEC-008]]). El registro de combate no bloqueante sustituye al diálogo modal ([[REQ-064]]).
