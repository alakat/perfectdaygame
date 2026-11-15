---
id: ESP-004
type: especificacion
title: Esquema de contenido y editor de unidades
status: borrador
tags: [plan, contenido, unidades, editor]
relations:
  refines: [ESP-002]
  traces_to: [REQ-065, REQ-005, REQ-009, REQ-014, REQ-020, REQ-021, REQ-022, REQ-023, REQ-024, REQ-025, REQ-050]
  related: [DEC-005, DEC-007, DEC-016, DEC-018, ANA-006]
---

# ESP-004 — Esquema de contenido y editor de unidades

Borrador del esquema de contenido que hace posible crear unidades sin código ([[DEC-005]]). Se fija con TDD en la fase 1 del plan ([[ESP-003]]).

## 1. Entidades del catálogo

```mermaid
classDiagram
  class UnitClass { id; name; growthWeights: Record~Attr, number~ }
  class Unit { id; version; name; classId; baseAttrs; actions: ActionRef[]; counterAction?; supportId?; baseCost; spriteId; iconId; description; authorId }
  class Weapon { id; name; strength; reach: Shape; area?: Shape; hit: HitFn; damage: DamageFn; preparationUt; onHitState? }
  class Spell { id; name; pmCost; castUt; failChance; reach: Shape; area?: Shape; hit: HitFn; effect: Effect; failEffect: Effect; onHitState? }
  class Support { id; name; order: offensive|defensive; influence: Shape; modifiers: Modifier[] }
  class StateDef { id; name; modifiers: Modifier[]; tick?: Tick; durationUt }
  class Terrain { id; name; moveCost; passable; tags }
  class VictoryCondition { id; kind; params }
  Unit --> UnitClass
  Unit --> Weapon
  Unit --> Spell
  Unit --> Support
  Weapon --> StateDef
  Spell --> StateDef
```

## 2. Primitivas parametrizables

| Primitiva | Parámetros | Reproduce del original |
|---|---|---|
| `Shape` | `{kind: "cross"\|"manhattan"\|"square", min, max, exclude?: [[dx,dy]]}` | close_combat = cross 1-1; spear = cross 1-2; bow = manhattan 2-3 excluyendo (±1,±1) |
| `HitFn` | `{base: 1, attrCoef: 0.1, attack: "ATQ", defense: "DEF", luck: 1, min: 0.1, distanceFalloff: 0}` | simple; distance (`distanceFalloff: 1`) |
| Escala | Daño y VIT enteros ×100 (VIT 2 = 200 PV); redondeo al aplicar ([[DEC-018]]) | La UI original mostraba el `double` ×100 |
| `DamageFn` | `{source: "FUE", sourceCoef: 1, defense: "RES", min: 1, critAt: 0.9, critMult: 2, weakAt: 0.1, weakMult: 0.5, distanceFalloff: 0}` | simple; high (`sourceCoef 2, critMult 4, weakMult 0.1`); fire_ball (`source AM, defense AM, distanceFalloff 1`) |
| `Modifier` | `{attr, add?, mult?}` | apoyos (+2 ATQ/DEF/FUE) y parálisis (MOV −3) |
| `Tick` | `{everyUt, effect: Effect}` | veneno: cada 10 UT, daño 10 % VIT |
| `Effect` | `{kind: "damage"\|"heal"\|"applyState"\|"none"\|"selfDamage"\|"death", params}` | efectos y efectos de fallo de los hechizos |

## 3. Ejemplo de unidad nueva (JSON del catálogo)

```json
{
  "id": "unit.ballestero",
  "name": "Ballestero",
  "classId": "class.archer",
  "baseAttrs": { "ATQ": 3, "DEF": 1, "FUE": 2, "RES": 1, "INI": 1, "VIT": 2, "AM": 1, "MOV": 3 },
  "actions": ["weapon.ballesta", "weapon.daga"],
  "counterAction": "weapon.daga",
  "supportId": null,
  "baseCost": 16,
  "description": "Tirador lento y contundente."
}
```

```json
{
  "id": "weapon.ballesta",
  "name": "Ballesta",
  "strength": 3,
  "reach": { "kind": "manhattan", "min": 2, "max": 4 },
  "hit": { "ref": "hit.simple" },
  "damage": { "ref": "damage.simple", "override": { "critMult": 2.5 } },
  "preparationUt": 6
}
```

## 4. Validación ([[REQ-023]])

1. **Esquema** (Zod): tipos, rangos (atributos 0-10, fuerza 0-10, UT ≥ 0, probabilidades en [0,1]); nombres y descripciones con longitud máxima y filtro básico de contenido.
2. **Referencias**: toda `ref`/`id` resuelve en el catálogo visible para el propietario.
3. **Coherencia**: pesos de progresión de una clase suman 1 ([[DEC-018]]: tablas propias para mago, asesino y la nueva clase sanador); un arma con `preparationUt > 0` es un ataque preparado.
4. **Balance**: `baseCost ≥ costeMinimo(unidad)` con una fórmula point-buy de datos (borrador: `Σ peso_attr · attr + Σ valor(acción) + valor(apoyo)`, con pesos calibrados de modo que las 8 unidades originales queden dentro de ±15 % de su coste actual). Calibrar con simulaciones headless (`apps/sim`).
5. **Versionado**: cada definición guardada lleva versión; una partida fija el hash del contenido usado.

## 5. Editor de unidades ([[REQ-022]])

| Pantalla | Funciones |
|---|---|
| Mis unidades | Listar, crear, duplicar (desde una unidad original o propia), borrar, estado de validación |
| Editar unidad | Formulario generado del esquema; selector de clase; atributos con indicador de coste mínimo en vivo; asignar acciones, contraataque y apoyo |
| Editar arma / apoyo | Combinar primitivas; previsualizar alcance y área sobre una rejilla 9×9; calculadora de daño esperado frente a una unidad de referencia |
| Ficha | Vista previa de la ficha de unidad igual que en partida ([[REQ-063]]) |

Flujo: borrador local → `POST /units` → el servidor valida → guarda una versión inmutable → se publica en el **catálogo compartido** y queda disponible en la creación de ejército de todos los jugadores ([[DEC-016]], [[REQ-033]]). Editar una unidad publicada crea una versión nueva; los ejércitos guardados conservan la suya. Sprite e icono se eligen de la biblioteca de arte ([[REQ-065]]).

## 6. Migración del contenido original ([[REQ-025]])

`tools/migrate-properties` lee `PerfectDay_MinisDatabase/src/main/data/**` y emite el catálogo JSON aplicando [[DEC-007]]: valores de la ruta data-driven, corrección de bugs, Curandero indexado y Cañón cargable. Genera un informe de diferencias.
