---
id: ANA-006
type: doc
title: Unidades y contenido
status: vigente
tags: [analisis, contenido, unidades, data-driven, catalogo, progresion]
relations:
  refines: [ANA-000]
  related: [ANA-A, ANA-C, REQ-014, REQ-020, REQ-021, REQ-022, REQ-023, REQ-024, REQ-025, REQ-026, DEC-005, DEC-007]
---

# Unidades y contenido

Este documento recoge el catálogo completo del juego original, la progresión por rango y por clase de unidad, el coste en puntos y el formato de definición, junto con lo que impide crear unidades nuevas sin tocar código. **Crear unidades nuevas es un requisito obligatorio de la nueva versión**: [[REQ-020]] a [[REQ-026]] y [[DEC-005]]. Detalle en [[ANA-A]] §4-5 y en [[ANA-C]] §4.

## 1. Cómo se construye una unidad en partida

```mermaid
flowchart LR
  P[minis/x.properties<br/>atributos base + armas + apoyo + coste] --> CF[core MiniFactory<br/>data-driven]
  CF --> MF[model MiniFactory.createMini nombre, rango]
  R[Rango MiniLevel] --> MF
  MF -- puntos del rango repartidos al azar<br/>con pesos según la clase de unidad --> U[Unidad MiniModificable<br/>nombre aleatorio de NAMES]
```

- El DashBoard y las misiones construyen las unidades por esta vía (`DashBoardMiniUtilities.java:26-36` → `model/minis/MiniFactory.java:206-240`).
- Incluso al rango más bajo, una unidad recibe 3 puntos aleatorios: **dos unidades del mismo tipo y rango no son iguales**.
- La generación ocurre en el host, que es el que decide.
- Hay además una **ruta *legacy*** con valores distintos (`MiniFactory.createMini(MiniType, …)` + `CombatActionFactory` + `basic-attributes.properties`). La usa `CreateBandDialog`, que no tiene uso. Su catálogo se descarta ([[DEC-007]]).

## 2. Unidades (ruta data-driven, valores canónicos)

Atributos (`Mini`): ATQ = `atack`, DEF = `defense`, FUE = `strength`, RES = `resistence`, INI = `iniciative`, VIT = `vitality`, AM = `magic_afinity` (PM = AM × 100) y MOV = `skill` ("Destreza").

| Clave del índice | Nombre | ATQ | DEF | FUE | RES | INI | VIT | AM | MOV | Clase de unidad | Primaria | Secundaria | Contraataque | Apoyo | Coste |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Soldier, Blader, SoldierX | soldier | 2 | 2 | 1 | 1 | 1 | 2 | 1 | 3 | SOLDIER | SimpleBlade | SimpleBlade | SimpleBlade | blader | 10 |
| Lancer | Lancero | 1 | 3 | 1 | 1 | 1 | 2 | 1 | 3 | LANCER | Spear | knift | knift | shields | 11 |
| Archer | Arquero | 3 | 1 | 1 | 1 | 1 | 1 | 1 | 4 | ARCHER | SimpleBow | knift | NONE | NONE | 18 |
| Goliath | Goliath (Defensor) | 1 | 1 | 2 | 2 | 1 | 3 | 1 | 2 | GOLIATH | Axe | SimpleBlade | NONE | NONE | 15 |
| Magician | Mago | 1 | 1 | 1 | 1 | 1 | 1 | 4 | 3 | MAGICAN | knift | knift | NONE | fire_weapons | 20 |
| Asassain | Asesino | 2 | 1 | 2 | 1 | 3 | 1 | 1 | 4 | ASSASAIN | poisonedKnift | paralizedKnift | knift | NONE | 15 |
| Druid | Druid | 1 | 1 | 1 | 2 | 1 | 1 | 2 | 3 | SOLDIER (sic) | spell.cura | knift | NONE | NONE | 10 |
| (no indexado) | Curandero | 1 | 2 | 1 | 2 | 1 | 2 | 2 | 3 | MAGICAN | knift | spell.cura | knift | NONE | 10 |

Incoherencias:
- Blader, Soldier y SoldierX son tres alias del mismo fichero.
- El Druida sube de rango como un soldado.
- El Mago no tiene hechizos.
- El Curandero falla al cargar (`ClassCastException` en `core/industry/MiniFactory.java:80-88`).

Atributos de la ruta *legacy*, solo como referencia (orden ATQ, DEF, FUE, RES, VIT, INI, AM, MOV):

| Clase | Valores |
|---|---|
| SimpleSoldier | 2,2,1,1,2,2,1,3 |
| Lancer | 1,3,1,1,2,1,1,3 |
| Archer | 3,1,1,1,1,3,1,4 |
| Goliath | 1,4,1,3,4,1,1,2 |
| Magican | 4,1,1,1,1,3,3,3 |
| Assasain | 1,1,1,1,1,3,1,5 |

## 3. Armas

| Clave | Nombre | Alcance | Área | Estado | Fuerza | Preparación | Impacto / daño | Notas |
|---|---|---|---|---|---|---|---|---|
| SimpleBlade | Blade +0 | close_combat | — | — | 3 | no | simple / simple | |
| SimpleBow | Arco +0 | bow | — | — | 1 | no | simple / simple | |
| Spear | Spear +0 | spear | — | — | 2 | no | simple / simple | Alcance con bug ([[ANA-004]]) |
| knift | daga +0 | close_combat | — | — | 0 | no | simple / simple | |
| Axe | Axe +0 | close_combat | — | — | 4 | **8 UT** | simple / **high** | *Legacy*: fuerza 1, 10 UT |
| Cannon | Cannon +0 | close_combat | bow | — | 5 | **18 UT** | simple / fire_ball | **No carga** |
| poisonedKnift | Daga envenenadora | close_combat | — | poisoned | 3 | no | simple / simple | |
| paralizedKnift | Daga paralizante | close_combat | — | paralized | 3 | no | simple / simple | |

La clase Java resultante depende del área y del estado: sin área ni estado es `CombatActionMini`; con estado, `StateCombatActionMini`; con área, `MultiCombatActionMini`, y en ese caso **el estado se pierde**. Una arma se identifica por su `name` (`equals` por nombre).

Hechizos, apoyos y estados: ver [[ANA-005]] §1.3, §2.2 y §3.4.

## 4. Progresión por rango y clase de unidad

| Rango (`MiniLevel`) | Puntos de atributo | Multiplicador de coste |
|---|---|---|
| SIMPLE_SOLDIER | 3 | 1.0 |
| SARGENT | 5 | 1.2 |
| CENTURION | 7 | 1.6 |
| CAPTAIN | 9 | 1.8 |
| HERO | 13 | 2.0 |
| LEGENDARY_HERO | 17 | 2.5 |

Cada punto suma +1 a un atributo elegido al azar, con los pesos de la clase de unidad (`MiniType`, `model/minis/MiniFactory.java:33-57,342-565`):

| Clase de unidad | Primario | Secundario | 6 terciarios (peso de cada uno) | Suma |
|---|---|---|---|---|
| SOLDIER (también ASSASAIN) | ATQ 0.20 | DEF 0.15 | FUE, RES, VIT, INI, AM, MOV (0.1083) | 1.00 |
| LANCER | DEF 0.20 | ATQ 0.15 | MOV, INI, VIT, AM, FUE, RES (0.1083) | 1.00 |
| ARCHER | ATQ 0.20 | MOV 0.20 | INI, DEF, VIT, FUE, RES, AM (0.10) | 1.00 |
| GOLIATH | DEF 0.20 | VIT 0.20 | ATQ, INI, MOV, FUE, RES, AM (0.10) | 1.00 |
| MAGICAN | AM 0.25 | ATQ 0.15 | DEF, VIT, MOV, INI, RES, FUE (0.0917) | **0.95**: se pierde el 5 % de los puntos |

ASSASAIN no tiene tabla propia (`TODO: priest y asasain`). La clase de unidad es un **enum cerrado de 6 valores**: una progresión nueva exige Java. Dirección: clase de unidad definida en datos, con su tabla de pesos ([[REQ-021]], [[REQ-014]]).

## 5. Coste en puntos

```
coste_en_puntos = cost(.properties) × multiplicador(rango)
```

- Ejemplos: un Mago HERO cuesta 20 × 2.0 = 40; un Arquero CENTURION, 18 × 1.6 = 28.8.
- Con el presupuesto de ejército por defecto, 100 puntos, caben 10 soldados SIMPLE_SOLDIER.
- El coste **no depende de los atributos generados**, que son aleatorios.

Para las unidades creadas por usuarios hace falta un coste derivado de los atributos (*point-buy*) o un coste declarado y validado ([[REQ-024]]).

## 6. Formato `.properties`

Definición real del Soldado (`minis/simplesoldier.properties`, sin las líneas de comentario):

```properties
name = soldier
atack = 2
defense= 2
strength = 1
resistence = 1
iniciative = 1
vitality = 2
magic_afinity = 1
skill = 3
type = 1
primary_atack=SimpleBlade
secondary_atack = SimpleBlade
conter_atack= SimpleBlade
support = blader
cost=10
```

Semántica de las claves:
- `name`: nombre de plantilla; en partida se sustituye por uno aleatorio.
- `skill`: es el MOV.
- `magic_afinity`: PM = AM × 100.
- `type`: 1 SOLDIER, 2 LANCER, 3 ARCHER, 4 GOLIATH, 5 MAGICAN, 6 ASSASAIN; cualquier otro valor lanza una excepción.
- `primary_atack` / `secondary_atack`: clave de arma o `spell.<clave>`; `NONE` no está permitido.
- `conter_atack`: clave de arma o `NONE`; no admite hechizos.
- `support`: clave de apoyo o `NONE`.
- `cost`: coste base en puntos.

Para dar de alta la unidad hay que añadir `Clave = minis/fichero.properties` a `minis.properties` y **recompilar el JAR de datos**.

Claves de cada tipo de contenido:
- **Arma:** `name`, `combat_keep`, `affected_area`, `state`, `strength`, `need_preparation`, `preparation_time`, `hit_function`, `damage_function`.
- **Hechizo:** las claves de [[ANA-005]] §3.1.
- **Estado:** `name`, `type` (`passive` o `active`, que se instancia por la clase en `class`), `attribute` (0..7), `number`, `effect_time`.
- **Apoyo:** `description`, `orden`, `type`, `class`, `influence`, `propagable`, `modifier`, `number`.

Las plantillas `example_*` tienen **claves inválidas**. Los índices de funciones apuntan a clases Java por FQCN ([[ANA-001]] §4).

## 7. ¿Solo datos o hace falta código?

| Quiero añadir… | ¿Solo datos? | Qué hay que tocar en el original |
|---|---|---|
| Unidad con atributos, armas y apoyos existentes | **Sí** | `minis/x.properties` + índice, y recompilar el JAR |
| Arma con alcance, funciones y estado existentes | **Sí** | `weapons/x.properties` + índice |
| Estado pasivo (±atributo, duración) | **Sí** | `states/x.properties` + índice |
| Apoyo pasivo sobre ATQ, DEF o FUE | **Sí** | `supports/x.properties` + índice |
| Apoyo sobre RES, MOV, INI o VIT | No | Clase `Modifier` nueva |
| Hechizo con efectos existentes | En teoría sí, pero **no funciona** | Implementar antes `CastSpellsProcessor` |
| Alcance o área con otra forma | No | Clase `CombatKeep` nueva; los parámetros están en el constructor |
| Fórmula de impacto o de daño nueva | No | Clase `HitFunction`/`DamageFunction` nueva; las constantes están en Java |
| Estado periódico (DoT, regeneración) | No | Subclase de `ActiveState`; periodo y duración en Java |
| **Clase de unidad nueva**, con su progresión | **No** | Enum `MiniType` + 2 `switch` + un `generateX` con pesos |
| Rango nuevo | No | Enum `MiniLevel` + los `switch` de puntos y de multiplicador |
| Condición de victoria nueva | No | Subclase de `Mission` + enum en el DashBoard |
| Terreno nuevo | No | Enum `TypeField` + `getPassCost` + parser de mapas |

Objetivo de la nueva versión: **todas las filas en "Sí"**. Se consigue con primitivas parametrizables y un esquema de contenido ([[DEC-005]], [[REQ-020]]), un editor de unidades ([[REQ-022]]) y validación en el servidor ([[REQ-023]]).

## 8. Referencias cruzadas

```mermaid
graph LR
  U[Unidad] -->|primary/secondary/conter_atack| W[Arma]
  U -->|spell.x| S[Hechizo]
  U -->|support| AP[Apoyo]
  U -->|type| CU[Clase de unidad - enum]
  W -->|combat_keep, affected_area| K[Alcance - clase Java]
  W -->|hit/damage_function| F[Funciones - clase Java]
  W -->|state| E[Estado alterado]
  S -->|combat_keep, affected_area| K
  S -->|hit, effect, faileffect| F
  S -->|state| E
  AP -->|influence| K
  AP -->|modifier| MO[Modificador - clase Java]
  E -->|class si es periódico| J[Clase Java]
  Q[Misión] -->|type, level| U
```

Todas las referencias se resuelven por nombre lógico **sin validación al cargar**: un nombre erróneo produce una NPE al crear la unidad o un `System.exit(0)`. El catálogo de contenido nuevo debe validar las referencias cruzadas con errores claros ([[REQ-020]]).

## 9. Migración y fichas

- **Origen canónico:** la ruta data-driven de `PerfectDay_MinisDatabase`. Las copias en `PerfectDayGame/` son idénticas en las unidades ([[REQ-025]], [[DEC-007]]).
- **Corregir al migrar:** el Curandero (indexarlo y arreglar la ranura), el Cañón (área y funciones *distance*), las tablas de MAGICAN y ASSASAIN, los alias duplicados y la clase de unidad del Druida.
- **Fichas de enciclopedia:** `helper.db` contiene fichas en lenguaje natural de 5 unidades (Soldado, Lancero, Goliath, Arquero y Mago), con atributos en estrellas, ataques, apoyo y coste. Son la semilla de la ficha de enciclopedia autogenerada ([[REQ-026]], [[ANA-009]]).
