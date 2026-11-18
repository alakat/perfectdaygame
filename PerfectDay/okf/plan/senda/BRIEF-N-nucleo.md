---
id: BRIEF-N
type: doc
title: "La Senda: encargo del carril N (núcleo y datos)"
status: borrador
tags: [doc, plan, roguelite, agentes, encargo, carril-n]
relations:
  refines: [ESP-009]
  related: [ESP-008, BRIEF-COMUN, DEC-054, DEC-055, DEC-056, DEC-057, DEC-058]
---

# BRIEF-N — Carril N: núcleo y datos

Antes de este encargo lee `BRIEF-COMUN`. La sesión principal te dirá qué ronda te toca: haz **solo** esa ronda.

## 1. Tu objetivo

Construir `packages/senda`: la lógica pura y determinista de La Senda, y sus datos. Tu paquete no dibuja nada y no guarda nada: recibe un estado y una acción y devuelve el estado siguiente. Los carriles C (cliente) y S (simulador) se apoyan en lo que tú entregas, así que el **contrato de ESP-009 §3 es intocable**: mismos nombres, mismos tipos, mismas firmas. Si necesitas ampliarlo, añade; no cambies ni quites, y anótalo en «Desviaciones» de tu informe.

El requisito REQ-075 y las historias HU-041 a HU-046 ya están dadas de alta cuando empiezas (fase 0 de ESP-009 §5.1): no toques los generadores de `tools/`.

## 2. Ficheros de tu carril

| Puedes crear o modificar | Para qué | Ronda |
|---|---|---|
| `packages/senda/**` salvo `src/bots/**` y `test/bots*.test.ts` (nuevo; copia la estructura de `packages/ai`: `package.json` con el script `typecheck`, `tsconfig.json`, `vitest.config.ts` con `name: "senda"`, `src/`, `test/`) | Núcleo | Todas |
| `packages/senda/src/bots/index.ts` | Solo crearlo vacío (`export {};`) en R1, para que `index.ts` pueda reexportarlo; después es del carril S | R1 |
| `packages/senda/test/support.ts` | Copia de `packages/ai/test/support.ts` (catálogo, mapas, `evidence`) más la carga de `senda.json` y de los tres mapas de `packages/content/data/maps/`; lo reutiliza el carril S | R1 |
| `packages/content/src/senda.ts` y `packages/content/src/senda.test.ts` (nuevos) | Esquema Zod y tipos de datos; sigue el patrón de `packages/content/src/puzzle.ts` | Todas |
| `packages/content/data/senda.json` (nuevo) | Datos: estructura y valores iniciales | Todas |
| `packages/content/src/index.ts` | Solo la línea que exporta `./senda` | R1 |
| `apps/client/package.json` y `apps/sim/package.json` | Solo añadir la dependencia `"@perfectday/senda": "workspace:*"` y, en `apps/sim`, el script `"senda": "tsx src/senda.ts"` | R1 |
| `pnpm-lock.yaml` | El cambio que produzca `pnpm install` tras lo anterior; confírmalo en el mismo commit | R1 |
| `tests/cases/TC-NNN-*.md` de tu rango | Definiciones de casos | Todas |

No toques nada más de `apps/`, ni `tools/`, ni `packages/senda/src/bots/` después de crearlo.

## 3. Código que debes leer antes

| Fichero | Qué te llevas |
|---|---|
| `packages/rules-core/src/match.ts` | `initMatch()` (ids de partida `A1`, `B1`…; `maxPv = round(VIT × damageScale)`), `ArmyUnitInput.attrs`, `advance()`, `step()` |
| `packages/rules-core/src/progression.ts` y `rng.ts` | `rollRankAttrs()`, `pickWeightedAttr()`, `createRng()` |
| `packages/protocol/src/army.ts` y `lobby.ts` | `unitCost()`, `armyCost()`, `validateArmy()`, `ArmyRules`, `autoDeploy()`, `deployableCells()`, `validateDeployment()`. `randomArmy()` **no** sirve para los rivales (sortea rangos de 1 a 4 fijos): léela solo como modelo |
| `apps/client/src/game/dailyChallenge.ts` | Patrón de generación determinista, `mulberry32` y `bestArmy()` (el más caro de varios candidatos). No lo importes: está en el cliente. Reimplementa lo que necesites |
| `packages/ai/src/index.ts`, `profiles.ts`, `simulate.ts`, `puzzle.ts` | `chooseIntent()`, `profileById()`, el bucle de `simulate()` como modelo de `playBattle()` (no la llames: no admite un estado preparado), y `applyPuzzlePv()` como modelo de `applyInitialPv()` |
| `packages/content/src/hash.ts` | `stableHash()` devuelve `"sha256:<hex>"`; `subSeed()` toma sus 8 primeros dígitos hexadecimales |
| `apps/client/src/game/battleReport.ts` | La regla de la unidad más valiosa que reimplementas en `mostValuable()` (ESP-009 §4.3). No lo muevas ni lo importes |
| `packages/content/data/catalog.json` | Unidades, costes, `ranks[].attrPoints`, `rules.damageScale`, `rules.balance` |

## 4. Reglas propias del carril

1. **Determinismo demostrado**: dos ejecuciones con la misma semilla, compañía y lista de acciones producen estados idénticos (`stableHash` igual). Hay un test para ello en cada ronda.
2. **Independencia entre paradas**: todo sorteo usa `subSeed(run.seed, etiqueta, …)` con las etiquetas de ESP-009 §4.2. Test: el botín de una parada es el mismo con dos historias previas distintas.
3. **`legalActions` y `applyAction` coinciden** según ESP-009 §3.3 regla 3. Test: en sendas con acciones al azar, toda acción legal se acepta, y una muestra de acciones no legales se rechaza con `ok: false` sin lanzar. La comprobación de «no legal» excluye las variantes de `desplegar` (otro orden, o `casillas`).
4. **Todos los números salen de `senda.json`**. En el código no hay constantes de balance (la única excepción es `VALOR_BAJA = 100` de `mostValuable`, que es parte de DEC-044). Los valores iniciales son los de ESP-008 y, donde ESP-008 no da número, los de las tablas de §5.
5. **Los tests no fijan números de balance.** Un test calcula lo que espera a partir de `ctx.config` (por ejemplo, `config.economia.batalla`), no escribe `12`. Cuando un test necesita un caso concreto (una unidad malherida, la noche caída), construye el `RunState` o una configuración de prueba a medida, sin depender de los valores del `senda.json` real. El carril S cambiará esos valores y tus tests deben seguir en verde.
6. **Errores como valores**, con los códigos de ESP-009 §3.3.
7. **El estado se serializa a JSON sin pérdida**: nada de `Map`, `Set`, funciones ni `undefined` significativos dentro de `RunState`.
8. **Tests largos con `timeout` propio**: `pnpm test` corta a los 60 segundos. Los tests de sendas completas llevan su tercer argumento de `timeout` (los valores están en las tablas).

## 5. Tareas por ronda

Cada fila es una tarea con su criterio de «hecho» y el caso de test que la cubre. Haz un commit por tarea.

### Ronda 1 — Esqueleto jugable (casos TC-440..TC-451)

Valores de `senda.json` que ESP-008 no fija (son provisionales; el carril S los calibrará):

| Campo | Valor inicial en R1 |
|---|---|
| `actos` | Solo `alba` (4 etapas, `rangoMaxRival` 2) |
| `luz.porActo` | 240 (con un acto, la senda de R1 empieza con 240 minutos) |
| `generador` | `paradasPorEtapa: [1, 1]`, peso 1 para `batalla` y 0 para lo demás, `probModificador: 0` |
| `rivales.reglas` | `minUnits` 2, `maxUnits` 6, `maxPerClass` 2 |
| `rivales.perfilBatalla` | `equilibrada` |
| `rivales.jefes` | `rangoExtra` 1, `mult` 1,25 |
| `rivales.jefeFinal` | Provisional para un acto: «La Estratega», perfil `equilibrada`, `mult` 1, núcleo de una sola unidad (`unit.soldier` a rango 3) |
| `economia.rapidezPaso` | 10 |
| `botin` | `opciones` 3; tabla con `galon`, `vendas` y `provisiones`, peso 1 cada una |
| `compania` | `max` 6, `despliegueMax` 5, `maxPorClase` 2, `maxHeroes` 1, `rangoHeroe` 5, `provisionesBase` 60 |
| `nombres` | 24 nombres propios cortos en español, distintos |
| Bloques de R2 y R3 | Presentes con su valor neutro: listas vacías (`reliquias`, `encuentros`, `modificadores`, `ascensiones`, `desbloqueos`, `elites`), `mercado.multPrecio` 1 y el resto de números con el valor de ESP-008 |

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | Paquete `packages/senda` con **todo** el contrato de ESP-009 §3.2 exportado desde `src/index.ts`, tipos completos. Lo que es de R2 o R3 devuelve `NO_DISPONIBLE` (o el valor neutro que indica §3.2). Dependencias en `apps/client` y `apps/sim`, script `senda` y lockfile | `pnpm install` no deja cambios sin confirmar; `pnpm typecheck` y `pnpm lint` en verde; `packages/senda/package.json` tiene el script `typecheck` | — |
| 2 | Esquema `SendaConfig` (ESP-009 §3.1) con `parseSendaConfig` y `senda.json` de R1 | El fichero real pasa `parseSendaConfig`; tres ficheros alterados (un campo que falta, un id repetido, una referencia a un id inexistente) fallan con un mensaje que nombra el campo | TC-441 |
| 3 | `rng.ts`: `subSeed()` y mulberry32 | `subSeed` devuelve un entero entre 0 y 4 294 967 295, igual para las mismas etiquetas y distinto al cambiar una | TC-442 |
| 4 | `createRun()`: paradas de la senda **lineal de un acto** (ids `a1e1p0` a `a1e4p0` de tipo batalla y `a1e5p0` de tipo jefe), compañía con `key`, nombres, atributos (`rollRankAttrs` con la subsemilla `("atributos", key)`) y PV al máximo, provisiones y luz iniciales, `configHash`. Si llegan `dia` y `seed`, manda `dia` | Misma entrada, mismo `stableHash` del estado; provisiones = `provisionesBase` − coste de la compañía; luz = `porActo × actos.length` | TC-440 |
| 5 | Errores de `createRun` | `SEMILLA_INVALIDA` (negativa, decimal, mayor que 4 294 967 295), `COMPANIA_DESCONOCIDA`, `DIA_INVALIDO` y `CONFIG_INVALIDA` devueltos sin lanzar | TC-441 |
| 6 | `legalActions` y `applyAction` para `elegirParada`, `desplegar` (sin `casillas`; con ellas, `NO_DISPONIBLE` hasta R2) y `abandonar` | Reglas 2 y 3 de §4; `abandonar` deja fase `fin` y resultado `abandono` | TC-442, TC-443 |
| 7 | Rivales por presupuesto con el generador propio de ESP-009 §4.6 (batalla y jefe final con núcleo y relleno), mapa con la etiqueta `("mapa-batalla", paradaId)`, perfil equilibrado en batallas | El ejército generado pasa `validateArmy` con su presupuesto y respeta el tope de rango del acto; mismo resultado con la misma semilla | TC-444 |
| 8 | `battleSetup()`, `applyInitialPv()`, `playBattle()` y `mostValuable()` | `playBattle` termina una batalla y devuelve `atascada: false`; con `maxEvents: 50` devuelve `atascada: true` sin lanzar; los PV iniciales de la partida son los de `RunUnit.pv` | TC-444 |
| 9 | `resolveBattle()` en victoria: heridas, caídas, galones, luz, provisiones con el extra de rapidez (ESP-009 §4.6, ESP-008 §6.3, §6.4, §7 y §8.1) | Cada punto de la lista de §4.6 tiene su aserción, calculada desde `ctx.config` | TC-444 |
| 10 | `resolveBattle()` en derrota, empate y batalla atascada; cicatriz al caer malherida, suelo 1, cicatriz sin efecto, muerte con la tercera; recorte de `pv` al máximo; `BATALLA_AJENA` | Los tres finales no ganados terminan la senda con `derrota`. Test con atributos extremos: una batalla con una compañía con todos los atributos a 1 y otra con atributos por encima de `rules.balance.attrMax` terminan sin excepción | TC-445 |
| 11 | Luz del día: noche y recargo del presupuesto rival (ESP-008 §7, ESP-009 §4.6) | Con luz negativa el presupuesto sube `recargoPorHora` por hora empezada, hasta `recargoMax`; con luz 0 no hay recargo; la senda no termina por falta de luz | TC-448, TC-449 |
| 12 | Botín (galón, vendas, provisiones) y fase de ascenso con 2 atributos distintos por punto | La oferta es la misma con la misma semilla; puntos de ascenso = diferencia de `attrPoints` entre rangos; errores `OPCION_DESCONOCIDA`, `FALTA_UNIDAD`, `ATRIBUTO_NO_OFRECIDO` | TC-446, TC-447 |
| 13 | `runScore()`, `serializeRun()` y `parseRun()` | Ida y vuelta sin pérdida; `FORMATO`, `VERSION` y `CONFIG_DISTINTA` (misma senda, configuración con un número cambiado) | TC-450, TC-451 |
| 14 | Test de integración: 200 sendas completas (semillas 1 a 200, compañías alternadas) con acciones legales al azar y batallas con `playBattle()` | Ninguna excepción; todas terminan en `victoria` o `derrota`; `timeout` de 180 segundos | TC-450 |

Reparto de casos (un `describe` por TC):

| TC | HU | Camino | Qué prueba |
|---|---|---|---|
| TC-440 | HU-041 | Feliz | Crear una senda: compañía, atributos, provisiones, luz, determinismo por semilla |
| TC-441 | HU-041 | Error | Entradas no válidas de `createRun` y de `parseSendaConfig`. Excepción a «un `describe` por TC»: este caso tiene dos, uno en `packages/senda/test/` y otro en `packages/content/src/senda.test.ts` (que usa `evidence()` de `packages/content/test/support.ts`, ya existente) |
| TC-442 | HU-042 | Feliz | Recorrer la senda lineal; `legalActions` frente a `applyAction`; independencia entre paradas; `subSeed` |
| TC-443 | HU-042 | Error | `PARADA_NO_CONECTADA`, `FASE_INCORRECTA`, `SENDA_TERMINADA`, `DESPLIEGUE_INVALIDO`; ninguna acción ilegal lanza |
| TC-444 | HU-043 | Feliz | Rival, `battleSetup`, `playBattle` y `resolveBattle` en victoria |
| TC-445 | HU-043 | Error | Derrota, empate, atascada, cicatrices, muerte, suelo 1, atributos extremos |
| TC-446 | HU-044 | Feliz | Botín y ascenso |
| TC-447 | HU-044 | Error | Opciones, unidades y atributos no válidos en botín y ascenso |
| TC-448 | HU-045 | Feliz | La luz baja el reloj de partida final; cae la noche |
| TC-449 | HU-045 | Error | Recargo de la noche: por hora empezada, tope, luz 0 |
| TC-450 | HU-046 | Feliz | Puntuación, día perfecto, serialización, abandono, 200 sendas completas |
| TC-451 | HU-046 | Error | Guardado dañado, de otra versión y de otra configuración |

**Hecho cuando**: las 14 tareas están en verde, la verificación de BRIEF-COMUN §7 pasa, el contrato está exportado completo y `git diff --stat` contra tu rama base solo muestra ficheros de la tabla de §2.

### Ronda 2 — Senda completa (casos TC-470..TC-485)

Valores que ESP-008 no fija (provisionales):

| Campo | Valor inicial en R2 |
|---|---|
| `actos` | `alba`, `mediodia`, `ocaso` (4 etapas; `rangoMaxRival` 2, 3 y 4) |
| Números calibrados por S en R1 | `luz.porActo` vuelve a 240 y `rivales.presupuesto*` a los de ESP-008 §5.3, salvo que las «Notas de esta ronda» traigan la propuesta del carril S aprobada por Miki |
| `generador` | `paradasPorEtapa: [2, 3]`, pesos de ESP-008 §5.2, `probModificador: 0.2` |
| `rivales.elites[].units` (canteras) | La Furia: `unit.goliath`, `unit.assassin`, `unit.soldier` · La Guardiana: `unit.lancer`, `unit.healer`, `unit.druid` · La Cazadora: `unit.archer`, `unit.assassin` · La Hechicera: `unit.mage`, `unit.goliath` |
| `rivales.jefeFinal.units` | Núcleo de La Estratega: `unit.soldier` a rango 5, `unit.lancer` a rango 3 y `unit.mage` a rango 3 (entre los tres llevan los tres apoyos del catálogo) |
| `recompensaElite`, `recompensaJefe` | 3 reliquias a elegir; `cura` 0,30 |
| `mercado.reclutas` | 3 ofertas; rangos `[1]` en Alba y `[1, 2]` en Mediodía y Ocaso |
| `mercado.reliquias` | 2 ofertas; precio sorteado entre 25 y 40 |
| `mercado.ensenanzas.ofertas` | 0 (llegan en R3) |
| `modificadores[].peso` | 1 cada uno |

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | Generador de mapa ramificado de tres actos con las 5 reglas de ESP-008 §5.2; caminos solo entre paradas contiguas; luz inicial de 720 minutos | Test de propiedades con 1 000 semillas: una aserción por regla, y además toda parada es alcanzable y toda parada llega al jefe de su acto. Si una combinación de pesos no permite cumplir las reglas, el generador las impone (las reglas mandan sobre los pesos) | TC-470, TC-471 |
| 2 | Paso de acto: tras el jefe de Alba o Mediodía, botín de reliquias y elegibles de la etapa 1 del acto siguiente | Una senda con acciones al azar recorre los tres actos | TC-470 |
| 3 | Campamento: descansar, entrenar y seguir (ESP-008 §8.3) | Costes y efectos calculados desde `ctx.config`; `entrenar` sin `unidad` da `FALTA_UNIDAD` | TC-472, TC-473 |
| 4 | Mercado: reclutas (precio = `unitCost` × `multPrecio`), reliquias, curar y quitar cicatriz; `salirDelMercado` | Errores `PROVISIONES_INSUFICIENTES`, `COMPANIA_LLENA`, `LIMITE_DE_CLASE`, `ARTICULO_VENDIDO`, `OBJETIVO_INVALIDO` | TC-474, TC-475 |
| 5 | Encrucijadas con **9 encuentros** de ESP-008 §8.4 en datos (todos menos «La ofrenda del túmulo», que es de R3), con `coste` y lista de efectos | Cada encuentro del `senda.json` real se puede resolver por todas sus opciones sin error | TC-476 |
| 6 | Vocabulario `Efecto`: un `it` por cada `kind` **salvo `ensenanza`** (que devuelve `NO_DISPONIBLE` hasta R3), con configuraciones de prueba | 9 `kind` probados, incluidos los objetivos `todas`, `elegida` y `azar`, y la regla «todas las elegidas son la misma unidad» | TC-476, TC-477 |
| 7 | Las 12 reliquias de ESP-008 §6.6 en datos (el Farol usa el efecto `luz`); `unitAttrs` y `unitMaxPv` con reliquias | Un `it` por cada `kind` de `EfectoReliquia` y por cada `kind` de `FiltroUnidad`; el recorte de `pv` al perder un filtro (por ejemplo, al ascender con «Amuleto del novato») | TC-478 |
| 8 | Las 4 élites (cantera y perfil), los jefes de Alba y Mediodía sorteados sin repetir con rango y presupuesto ampliados, La Estratega como jefe final, recompensas de élite y de jefe | El ejército de una élite solo usa unidades de su cantera; el del jefe de acto respeta `rangoMaxRival + rangoExtra`; tras un jefe la compañía recupera `recompensaJefe.cura` | TC-479, TC-480 |
| 9 | Los 5 modificadores de batalla de ESP-008 §5.4, sorteados y fijados por encuentro (`modificadorSiguiente`) | Un `it` por cada `kind` de `EfectoModificador`; «Barro» no deja el movimiento por debajo de 1; «Refuerzos» añade la unidad más barata del catálogo a rango 1 | TC-481 |
| 10 | Despliegue manual: `desplegar` con `casillas` validadas con `validateDeployment()` contra la zona del bando A; sin `casillas`, `autoDeploy` | Casillas fuera de zona, repetidas o en número distinto dan `DESPLIEGUE_INVALIDO` | TC-482, TC-483 |
| 11 | Límites de compañía: 6 unidades, 5 desplegadas, 2 por clase de unidad al reclutar, un héroe | Una unidad con galones de sobra no asciende a héroe si ya hay uno | TC-475 |
| 12 | Determinismo y sendas completas: 60 sendas (semillas 1 a 60) con acciones al azar | Ninguna excepción; `timeout` de 240 segundos; el test de 200 sendas de R1 se sustituye por este | TC-484 |
| 13 | Compatibilidad de guardado: un `RunState` de la configuración de R1 | `parseRun` devuelve `CONFIG_DISTINTA`, sin lanzar | TC-485 |

Reparto de casos: TC-470 (HU-042 feliz, mapa de tres actos), TC-471 (HU-042 error, reglas del generador bajo pesos extremos), TC-472 y TC-473 (HU-045 feliz y error, campamento), TC-474 y TC-475 (HU-044 feliz y error, mercado y límites), TC-476 y TC-477 (HU-044 feliz y error, encuentros y efectos), TC-478 (HU-044 feliz, reliquias), TC-479 y TC-480 (HU-043 feliz y error, élites y jefes), TC-481 (HU-043 feliz, modificadores), TC-482 y TC-483 (HU-043 feliz y error, despliegue manual), TC-484 (HU-046 feliz, sendas completas), TC-485 (HU-046 error, guardado de otra configuración).

**Hecho cuando**: las 13 tareas están en verde y la verificación de BRIEF-COMUN §7 pasa.

### Ronda 3 — Construcción y rejugabilidad (casos TC-510..TC-519)

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | **Primero, prueba de concepto de `runCatalog()`** (ESP-009 §4.4): una variante `unit.senda_u1` con un arma más, cargada con `loadCatalog` y usada en una batalla con `playBattle` | La batalla termina y la unidad usa el arma nueva al menos una vez en 20 semillas. **Si no lo consigues, detente: confirma lo que tengas y entrega un informe parcial explicando qué falla. No diseñes una alternativa: decide Miki** | TC-510 |
| 2 | Efecto `ensenanza` (arma, hechizo y apoyo) con sus límites (ESP-008 §6.5): máximo `ensenanzas.accionesMax` acciones, un apoyo por unidad (el nuevo sustituye al anterior) | `ACCIONES_MAXIMAS` al enseñar una quinta acción; los ids `"azar"` aparecen resueltos en `Pendiente` | TC-511, TC-512 |
| 3 | Enseñanza como opción de botín (peso bajo), artículos de enseñanza en el mercado y el décimo encuentro, «La ofrenda del túmulo» | El `senda.json` real tiene 10 encuentros y los 10 se resuelven sin error | TC-511 |
| 4 | Desbloqueos y `runUnlocks()`; compañías «Los Errantes» (3 unidades `"azar"` de rango 1) y «La Vieja Guardia» (2 unidades de rango 2). `createRun` recibe los desbloqueos; el núcleo no los guarda | `COMPANIA_BLOQUEADA` y `ASCENSION_BLOQUEADA` sin el desbloqueo; `runUnlocks` devuelve los ids de ESP-008 §10.2 para una senda que termina Alba y para una victoria | TC-513, TC-514 |
| 5 | Las 5 ascensiones de ESP-008 §10.2 como `ajustes` acumulativos sobre la configuración efectiva: 1) `luz.porActo` sumar −20 (60 minutos menos en tres actos); 2) `rivales.multElite` multiplicar por 1,15; 3) `caidas.pvRetorno` fijar en 0,10; 4) `mercado.multPrecio` multiplicar por 1,25; 5) `rivales.jefeFinal.mult` multiplicar por 1,20 | Con ascensión 3 se aplican los ajustes de los niveles 1, 2 y 3; `run.configHash` sigue siendo el de la configuración base | TC-515 |
| 6 | Senda del día: `dia` fija la semilla (el entero `AAAAMMDD`, como `daySeed` del reto diario) | Dos `createRun` con el mismo `dia` y semillas distintas dan el mismo estado | TC-516 |
| 7 | `shareText(ctx, run)` con el formato de ESP-008 §10.1 | Texto exacto comprobado para una victoria con día perfecto, una victoria sin él y una derrota | TC-517 |
| 8 | Catálogo derivado en el guardado: `RunUnit.unitId` sigue siendo el id base; `BattleSetup` lleva el derivado | Ida y vuelta de `serializeRun` con enseñanzas; `battleSetup().catalog` pasa `loadCatalog`; dos llamadas a `runCatalog` con el mismo `run` dan el mismo `stableHash` | TC-518 |
| 9 | 60 sendas completas al azar con enseñanzas, y 20 con ascensión 5 | Ninguna excepción; `timeout` de 300 segundos | TC-519 |

Reparto de casos: TC-510 (HU-044 feliz, catálogo derivado), TC-511 y TC-512 (HU-044 feliz y error, enseñanzas), TC-513 y TC-514 (HU-046 feliz y error, desbloqueos), TC-515 (HU-046 feliz, ascensiones), TC-516 (HU-041 feliz, senda del día; su error `DIA_INVALIDO` va en el mismo `describe` con un `it` más), TC-517 (HU-046 feliz, compartir), TC-518 (HU-046 feliz, guardado con enseñanzas), TC-519 (HU-043 feliz, sendas completas).

**Hecho cuando**: las 9 tareas están en verde y un test demuestra que una unidad con un arma enseñada la usa en una batalla.

## 6. Si la sesión principal te relanza con una petición

Tras los carriles C y S puedes recibir un encargo corto con peticiones suyas (un dato que falta en `Pendiente`, un test tuyo que fija un número). Trabajas entonces sobre la rama que te indiquen, haces solo lo pedido, con su test, y entregas el mismo informe de BRIEF-COMUN §8.
