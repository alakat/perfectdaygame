---
id: ESP-006
type: especificacion
title: Plan de F4 — creación de unidades (hito H4)
status: vigente
tags: [plan, f4, unidades, editor, point-buy, catalogo]
relations:
  refines: [ESP-003, ESP-004]
  traces_to: [REQ-010, REQ-022, REQ-023, REQ-024, HU-010, HU-016, HU-017, HU-018]
  related: [DEC-005, DEC-016, DEC-025, DEC-033, DEC-034, DEC-041]
---

# ESP-006 — Plan de F4: creación de unidades

Detalla las tareas T4.1-T4.5 de [[ESP-003]] sobre el esquema y el flujo del editor de [[ESP-004]]. Abierta por Miki el 2026-11-17 tras cerrar H3.

**Hito H4** ([[ESP-003]] §1): un jugador crea en el editor una unidad nueva (con un arma nueva), el servidor la valida y calcula su coste mínimo, queda publicada en el catálogo compartido y otro jugador la usa en una partida en línea ([[DEC-016]]); una unidad inválida se rechaza con su motivo. **Hecho de F4** = H4 con sus E2E y evidencias + Miki lo prueba.

## 1. Punto de partida (inventario del 2026-11-17)

- Hechizos: funcionan de extremo a extremo (rules-core, IA, cliente; TC-119, TC-120). Faltan el tiempo de lanzamiento por hechizo (`castUt` de [[ESP-004]] §1; hoy es el global `rules.costs.cast`) y contenido (ninguna unidad usa un hechizo de daño).
- Esquema de unidad, arma, apoyo y hechizo completo en `packages/content/src/schema.ts`, con presets `{ref, override}` y `loadCatalog` con hash ([[DEC-025]]).
- Coste: `unitCost = round(baseCost · costMult)` en `packages/protocol/src/army.ts`; **no existe fórmula point-buy**.
- Catálogo **estático** en servidor (`apps/server/src/content.ts`, cargado al arrancar) y cliente (embebido en `apps/client/src/game/setup.ts`). La partida guarda el hash; la repetición resuelve por hash.
- Persistencia: SQLite con migraciones DDL a mano (`apps/server/src/db/schema.ts`: users, identities, sessions, matches). `currentUser` es local a `auth/routes.ts`.
- `simulate()` en `packages/ai/src/simulate.ts` solo hace espejos; no hay ejército X contra Y ni tasas agregadas.
- Cliente sin router (estado en `App.tsx`), sin formularios desde esquema ni biblioteca de sprites (el tablero dibuja las unidades por código).

## 2. Decisiones propuestas (las registra el carril indicado; revisión de Miki al cerrar H4)

| ID | Propuesta | Carril |
|---|---|---|
| DEC-036 | **Catálogo dinámico**: catálogo base (`catalog.json`) + unidades publicadas en SQLite = catálogo vigente, recalculado al publicar (sin reiniciar). Cada preparación de partida fija una **instantánea de catálogo** (catálogo resuelto + hash) que se guarda en la tabla `catalog_snapshots` para la repetición. El cliente en línea descarga `GET /catalog`; los modos locales siguen con el embebido. | S |
| DEC-037 | **Publicación y versiones**: se publica un **paquete de unidad** (unidad + armas/apoyos/hechizos nuevos que use). Ids generados por el servidor con prefijo de tipo y sufijo del autor (`unit.p<idAutor>_<slug>`, `weapon.p<idAutor>_<slug>`…). Editar crea una versión nueva inmutable del mismo id; el catálogo vigente contiene la **última versión** de cada unidad y la partida fija la que había al empezar (instantánea de catálogo). No se borra: «retirar» queda para la iteración 2. | S |
| DEC-038 | **Point-buy y límites de balance en datos** (`rules.pointBuy` y `rules.balance` del catálogo): `costeMínimo = base + Σ peso_attr·attr + Σ valor(acción) + valor(apoyo)`; el valor de un arma depende de fuerza, tamaño del alcance y del área, impacto y preparación; el de un hechizo, de efecto, PM, alcance y área. `baseCost ≥ costeMínimo`. Coeficientes calibrados para que las 8 unidades originales queden a ±15 % de su coste actual, comprobado con simulaciones. Una sola implementación compartida por cliente y servidor. | S |
| DEC-039 | **Biblioteca de sprites procedural** mientras el pixel art siga aparcado: `spriteId`/`iconId` eligen entre variantes dibujadas por código por clase (`sprite.<clase>.<n>`, `icon.<clase>.<n>`); al llegar el pixel art, la biblioteca cambia de implementación sin tocar los datos. | C |

## 3. Contrato entre carriles (paso 0, antes de lanzar S y C)

Se commitea en la rama antes de crear los worktrees. Tipos y firmas; la implementación real la hace cada carril.

### 3.1 `packages/content`

- `SpellSchema.castUt?: int 1..30` (por defecto `rules.costs.cast`).
- `rules.pointBuy` y `rules.balance` en el esquema del catálogo (opcionales en el esquema; el carril S los rellena en `catalog.json`):
  - `balance`: `attrMax` (por atributo), `attrSumMax`, `weaponStrengthMax`, `actionsMax`, `nameMax` (40), `descriptionMax` (500), `areaCellsMax`, `reachCellsMax`.
- `src/pointBuy.ts`: `minUnitCost(unit: ResolvedUnit, catalog: ResolvedCatalog): number` (entero) y `costBreakdown(...)` con el desglose por partida (atributos, cada acción, apoyo) para el indicador en vivo del editor. En el contrato devuelven un valor provisional (`unit.baseCost`) marcado `// TODO carril S`.
- `src/unitBundle.ts`:
  - `UnitBundleSchema` (Zod): `{ unit: UnitDraft, weapons?: WeaponDraft[], supports?: SupportDraft[], spells?: SpellDraft[] }`; los borradores usan ids locales `draft.<slug>` que el servidor sustituye por los definitivos.
  - `validateUnitBundle(bundle, catalog): { ok: true, resolved, minCost } | { ok: false, errors: FieldError[] }` con `FieldError = { path: string; code: string; message: string }` (path tipo `unit.baseAttrs.ATQ`, `weapons[0].strength`). En el contrato, solo validación de esquema; el carril S añade referencias, límites, point-buy y filtro de nombres.

### 3.2 `packages/protocol` (API HTTP, esquemas Zod de petición y respuesta)

| Método y ruta | Auth | Petición | Respuesta |
|---|---|---|---|
| `GET /catalog` | no | — | `{ hash, catalog }` (catálogo resuelto vigente; cabecera `ETag` = hash) |
| `POST /units/validate` | sí | `UnitBundle` | `{ ok, minCost, breakdown?, errors[] }` (no guarda) |
| `POST /units` | sí | `UnitBundle` | `201 { unitId, version, minCost, catalogHash }` o `422 { errors[] }` |
| `PUT /units/:unitId` | sí, autor | `UnitBundle` | igual que `POST`: crea la versión siguiente |
| `GET /units/mine` | sí | — | `[{ unitId, name, classId, version, minCost, baseCost, createdAt }]` |
| `GET /units/:unitId/versions` | no | — | lista de versiones con autor (alias) y fecha |
| `GET /units/history?limit=N` | no | — | historial de publicaciones (lo más reciente primero): autor, fecha, unidad y armas/hechizos/apoyos nuevos con descripción. Añadida el 2026-11-18 ([[DEC-041]]) |

- Las unidades del catálogo resuelto llevan `authorId` y `authorAlias` (autoría visible); las originales, `authorAlias: "PerfectDay"`.
- Preparación: el estado de la sala incluye `catalogHash` de la instantánea de catálogo; si el del cliente difiere, el cliente vuelve a pedir `GET /catalog` antes de componer el ejército.

### 3.3 Cliente falso

`FakeOnline` (servidor falso del cliente, `?falso=1`) implementa la misma API de unidades en memoria, para que el carril C pruebe el editor sin servidor.

## 4. Carriles

### Carril S (servidor y reglas) — T4.1, T4.2, T4.4, T4.5

1. **T4.4 hechizos**: `castUt` por hechizo en `decideCast`; contenido: el mago usa `spell.magic_missile`; un hechizo de estado de ejemplo. Tests TC-119/TC-120 siguen en verde + caso de `castUt`.
2. **T4.2 point-buy**: `minUnitCost` y `costBreakdown` reales; `simulate` asimétrico (`duel(catalog, map, armyA, armyB, seeds)` → tasas de victoria) y script de calibración que escribe `tests/results/pointbuy-calibration.json`; las 8 originales a ±15 % (TC-135, TC-136).
3. **T4.1 API de unidades**: tablas `unit_versions` y `catalog_snapshots` (migración nueva); `currentUser` exportado como `preHandler` reutilizable; rutas de §3.2; validación completa (`validateUnitBundle`): referencias, límites de `rules.balance`, `baseCost ≥ minCost`, filtro de nombres y descripciones (lista en datos), límite de tamaño del cuerpo.
4. **T4.5 catálogo compartido**: `CatalogService` (base + publicadas, recálculo al publicar, hash), `PrepSession` toma la instantánea de catálogo al empezar y la guarda; revalidación del ejército contra la instantánea de catálogo al empezar (REQ-023); repetición por hash desde `catalog_snapshots`.
5. Registrar DEC-036, DEC-037, DEC-038.

### Carril C (cliente) — T4.3

1. Catálogo en línea desde `GET /catalog` (proveedor de catálogo con recarga por hash); `ArmyBuilder` muestra autor y versión.
2. **Editor** (pantallas de [[ESP-004]] §5): Mis unidades (listar, crear, duplicar desde original o propia); Editar unidad (formulario generado desde el esquema Zod con mensajes por campo, selector de clase, atributos, acciones, contraataque, apoyo, coste mínimo en vivo con `costBreakdown`); Editar arma, apoyo y hechizo (combinar primitivas, previsualizar alcance y área en rejilla 9×9, calculadora de daño esperado frente a una unidad de referencia); Ficha (la misma de la partida); errores del servidor por campo; publicar.
3. Biblioteca de sprites procedural por clase y selector (DEC-039); el tablero usa `spriteId` si existe.
4. `FakeOnline` con la API de unidades (§3.3).
5. Registrar DEC-039.

### Integración (tras S y C)

- E2E **H4 contra el servidor real** (dos navegadores, proveedor OAuth falso): A crea una unidad con un arma nueva → se publica → B la ve en su creación de ejército y juega con ella una partida contra A. Y el camino de error: unidad inválida (coste declarado por debajo del mínimo, atributo fuera de rango) rechazada con motivos por campo; unidad manipulada enviada directamente a la API rechazada.
- Batería completa (`pnpm check`), informe `tests/results/report.html`, recuento de TC con evidencia.

## 5. Casos de test

| TC | Qué cubre | Nivel |
|---|---|---|
| TC-119, TC-120 | Hechizos (existentes) + `castUt` | unitario |
| TC-131, TC-132 | Editor: crear unidad válida con arma nueva / inválida no se guarda | E2E (falso y real) |
| TC-133, TC-134 | Publicación validada / unidad manipulada rechazada, versiones inmutables, autoría | integración + E2E |
| TC-135, TC-136 | Point-buy: mínimo calculado igual en cliente y servidor / originales a ±15 % | unitario + calibración |
| TC-302 en adelante | Nuevos que añadan los carriles (catálogo dinámico, instantánea de catálogo, repetición por hash) | — |
| TC-343..TC-346 | Historial de publicaciones en el lobby y «Volver al lobby» desde «Editar unidad» ([[DEC-041]], tras la prueba de Miki) | integración + E2E |

## 6. Forma de trabajo

Igual que F3 ([[ESP-003]] §3): contrato commiteado en la rama `perfectday/okf-iteracion0`; carriles S y C con subagentes en worktrees, TDD, evidencias en `tests/evidence/<fecha>/<TC>/`; cada carril consulta `decisions/` y registra sus decisiones; integración y E2E por el orquestador.
