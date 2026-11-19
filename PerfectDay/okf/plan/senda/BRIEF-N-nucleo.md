---
id: BRIEF-N
type: doc
title: "La Senda: encargo del carril N (núcleo y datos)"
status: borrador
tags: [doc, plan, roguelite, agentes, encargo, carril-n]
relations:
  refines: [ESP-009]
  related: [ESP-008, BRIEF-COMUN, DEC-054, DEC-055, DEC-056, DEC-057, DEC-058, DEC-059, DEC-060, DEC-061]
---

# BRIEF-N — Carril N: núcleo y datos

Antes de este encargo lee `BRIEF-COMUN`. La sesión principal te dirá qué ronda te toca: haz **solo** esa ronda.

## 1. Tu objetivo

Construir `packages/senda`: la lógica pura y determinista de La Senda, y sus datos. Tu paquete no dibuja nada y no guarda nada: recibe un estado y una acción y devuelve el estado siguiente. Los carriles C (cliente) y S (simulador) se apoyan en lo que tú entregas, así que el **contrato de ESP-009 §3 es intocable**: mismos nombres, mismos tipos, mismas firmas. Si necesitas ampliarlo, añade; no cambies ni quites, y anótalo en «Desviaciones» de tu informe.

El requisito REQ-075 y las historias HU-041 a HU-048 ya están dadas de alta cuando empiezas (fase 0 de ESP-009 §5.1): no toques los generadores de `tools/`.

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
| `packages/rules-core/src/match.ts` | `initMatch()` (ids de partida `A1`, `B1`…; `maxPv = round(VIT × damageScale)`; `pm = round(AM × 100)`), `ArmyUnitInput.attrs` (opcional y válido para las unidades de **cualquier** bando: por ahí entra la afinidad de luz del rival), `advance()`, `step()` |
| `packages/rules-core/src/progression.ts` y `rng.ts` | `rollRankAttrs()`, `pickWeightedAttr()`, `createRng()` |
| `packages/protocol/src/army.ts` y `lobby.ts` | `unitCost()`, `armyCost()`, `validateArmy()`, `ArmyRules`, `autoDeploy()`, `deployableCells()`, `validateDeployment()`. `randomArmy()` **no** sirve para los rivales (sortea rangos de 1 a 4 fijos): léela solo como modelo |
| `apps/client/src/game/dailyChallenge.ts` | Patrón de generación determinista, `mulberry32` y `bestArmy()` (el más caro de varios candidatos). No lo importes: está en el cliente. Reimplementa lo que necesites |
| `packages/ai/src/index.ts`, `profiles.ts`, `simulate.ts`, `puzzle.ts` | `chooseIntent()`, `profileById()`, el bucle de `simulate()` como modelo de `playBattle()` (no la llames: no admite un estado preparado), y `applyPuzzlePv()` como modelo de `applyInitialPv()` |
| `packages/content/src/hash.ts` | `stableHash()` devuelve `"sha256:<hex>"`; `subSeed()` toma sus 8 primeros dígitos hexadecimales |
| `packages/content/src/types.ts`, `schema.ts` y `catalog.ts` (R3) | La forma del catálogo resuelto (`Weapon.strength`, `Weapon.reach`, `Spell.pmCost`, `Spell.effect`, `Support.modifiers`, `Unit.actions`, `Unit.supportId`), los límites del esquema de autoría y `loadCatalog()`, que valida un catálogo **de autoría**, no uno resuelto (ESP-009 §4.4) |
| `apps/client/src/game/battleReport.ts` | La regla de la unidad más valiosa que reimplementas en `mostValuable()` (ESP-009 §4.3). No lo muevas ni lo importes |
| `packages/content/data/catalog.json` | Unidades, costes, `ranks[].attrPoints`, `rules.damageScale`, `rules.balance`. Ojo: `unit.druid` y `unit.healer` comparten la clase `class.healer`; por eso la afinidad de luz se declara por unidad (`luz.porUnidad`) |

## 4. Reglas propias del carril

1. **Determinismo demostrado**: dos ejecuciones con la misma semilla, compañía y lista de acciones producen estados idénticos (`stableHash` igual). Hay un test para ello en cada ronda.
2. **Independencia entre paradas**: todo sorteo usa `subSeed(run.seed, etiqueta, …)` con las etiquetas de ESP-009 §4.2. Test: el botín de una parada y la duración de una marcha son los mismos con dos historias previas distintas.
3. **`legalActions` y `applyAction` coinciden** según ESP-009 §3.3 regla 3. Test: en sendas con acciones al azar, toda acción legal se acepta, y una muestra de acciones no legales se rechaza con `ok: false` sin lanzar. La comprobación de «no legal» excluye las variantes de `desplegar` (otro orden, o `casillas`). `abandonar` es legal en toda fase salvo `fin`: los tests de sendas al azar la excluyen de las acciones entre las que eligen (si no, casi ninguna senda llegaría al final) y la prueban aparte.
4. **Todos los números salen de `senda.json`**. En el código no hay constantes de balance ni horas escritas a mano: ni `360`, ni `1800` como plazo, ni franjas, ni probabilidades. Las únicas excepciones son `VALOR_BAJA = 100` de `mostValuable` (parte de DEC-044) y `1440` como minutos de un día y `60` como minutos de una hora, que son aritmética del reloj. Los valores iniciales son los de ESP-008 y, donde ESP-008 no da número, los de las tablas de §5.
5. **Los tests no fijan números de balance.** Un test calcula lo que espera a partir de `ctx.config` (por ejemplo, `config.economia.batalla` o `config.descansos.alto.minutos`), no escribe `14` ni `120`. Cuando un test necesita un caso concreto (una unidad malherida, una batalla de noche, la vigilia, el plazo vencido), construye el `RunState` o una configuración de prueba a medida, sin depender de los valores del `senda.json` real. El carril S cambiará esos valores y tus tests deben seguir en verde.
6. **Errores como valores**, con los códigos de ESP-009 §3.3.
7. **El estado se serializa a JSON sin pérdida**: nada de `Map`, `Set`, funciones ni `undefined` significativos dentro de `RunState`.
8. **Tests largos con `timeout` propio**: `pnpm test` corta a los 60 segundos. Los tests de sendas completas llevan su tercer argumento de `timeout` (los valores están en las tablas).
9. **La conversión de UT a minutos no es fija.** El reloj avanza tras una batalla lo que devuelve `battleMinutes()` (ESP-009 §4.6), que aplica `reloj.minutosPorUT` y los efectos `minutosPorUT` de las reliquias. Ningún otro punto del código convierte UT en minutos, y el test del avance por batalla (TC-448) se ejecuta con `minutosPorUT` 1 y con 5 sobre una copia de la configuración.
10. **El reloj de la senda no es el del sistema.** `RunState.reloj` es un número que solo cambian tus transiciones. La luz de una batalla se lee siempre de `pendiente.luz` (ESP-009 §3.3, regla 10).
11. **Términos del glosario** en nombres visibles, textos de `senda.json` y documentos: reloj de la senda, franja, luz, afinidad de luz, marcha, descanso, plazo, recargo del plazo, vigilia, provisiones, reliquia, pacto, maldición, aflicción, mal encuentro, día perfecto, senda perfecta.

## 5. Tareas por ronda

Cada fila es una tarea con su criterio de «hecho» y el caso de test que la cubre. Haz un commit por tarea.

### Ronda 1 — Esqueleto jugable (casos TC-440..TC-457)

Valores de `senda.json` en R1. Los que ESP-008 no fija son provisionales; el carril S los calibrará:

| Campo | Valor inicial en R1 |
|---|---|
| `actos` | Solo `marca` («La Marca», 4 etapas, `rangoMaxRival` 2) |
| `reloj` | `inicio` 360; `franjas` de ESP-008 §7.2 (`alba` 360 `crepusculo`, `dia` 480 `dia`, `ocaso` 1080 `crepusculo`, `noche` 1200 `noche`); **`minutosPorUT` 1** (conversión de UT de batalla a minutos; es un número de calibración, no una constante: ESP-009 §3.1); `marchas` `[90, 120, 150]`; `marchaMin` 15; **`plazo` 1800** (el alba del día 2, ESP-008 §7.5: así acampar hasta el alba y la vigilia se pueden dar jugando un acto); `recargoPorHora` 0,10; `recargoMax` 0,50; `vigilia` 24 horas y `"agotamiento"`; `diaPerfecto` 2 batallas y 5 provisiones |
| `luz.reglas` | Las de ESP-008 §7.3: `diurna` `[dia propio +1, noche propio −1]`; `nocturna` `[noche propio +1, dia propio −1]`; `crepuscular` `[crepusculo propio +2, crepusculo INI +1]`; `neutra` `[]` |
| `luz.porUnidad` | `unit.soldier` diurna ATQ · `unit.lancer` diurna DEF · `unit.archer` diurna ATQ · `unit.healer` diurna AM · `unit.assassin` nocturna ATQ · `unit.mage` nocturna AM · `unit.druid` crepuscular AM · `unit.goliath` neutra `null` |
| `luz.porClase`, `luz.pesoNocturnoRival`, `luz.alcanceNoche` | `{}`, 2, y `desde` 3 con `delta` −1 (los dos últimos no actúan hasta R2 y R3) |
| `generador` | `paradasPorEtapa: [1, 1]`, peso 1 para `batalla` y 0 para lo demás, `probModificador: 0` |
| `rivales` | `presupuestoBase` 20, `presupuestoPorParada` 6, `multElite` 1,25, `candidatos` 8, `perfilBatalla` `equilibrada`, `nombreBatalla` «Patrulla enemiga»; `reglas`: `minUnits` 2, `maxUnits` 6, `maxPerClass` 2; `jefes`: `rangoExtra` 1, `mult` 1,25 |
| `rivales.jefeFinal` | Provisional para un acto: «La Estratega», perfil `equilibrada`, `mult` 1, núcleo de una sola unidad (`unit.soldier` a rango 3) |
| `economia` | 14, 22 y 32 provisiones; `rapidezUtReferencia` 60, `rapidezPaso` 10, `rapidezMax` 4 (ESP-008 §8.1) |
| `descansos` | `multPrecio` 1; `alto`: 120 minutos, cura 0,20, 1 por unidad; `acampar`: cura 0,50, 2 por unidad, `minimoMinutos` 360, `hastaAlba` 360, `hastaOcaso` 1080; `campamento`: `factorCoste` 0,5, `quitaAflicciones` 1, `entrenar` 120 minutos, 4 provisiones y 2 galones (ESP-008 §8.3) |
| `aflicciones` | `maxPorUnidad` 2; `lista` con una sola entrada, `agotamiento` (efecto `atributo` INI −1, `duracion` 2): es la que usa la vigilia |
| `botin` | `opciones` 3; tabla con `galon`, `vendas` (0,40) y `provisiones` (10), peso 1 cada una |
| `compania` | `max` 6, `despliegueMax` 5, `maxPorClase` 2, `maxHeroes` 1, `rangoHeroe` 5, `provisionesBase` 70 |
| `companias` | Las tres de ESP-008 §6.1: La Guardia (`unit.soldier`, `unit.lancer`, `unit.healer`), Los Cazadores (`unit.archer`, `unit.assassin`, `unit.druid`) y El Círculo (`unit.mage`, `unit.assassin`, `unit.goliath`), todas a rango 1 |
| `caidas`, `galones`, `puntuacion` | Los de ESP-008 §6.3, §6.4 y §10.1 (`horaDeMargen` 15, `horasDeMargenMax` 24, `maldicion` −75) |
| `nombres` | 24 nombres propios cortos en español, distintos |
| Bloques de R2 y R3 | Presentes con su valor neutro: listas vacías (`reliquias.lista`, `encuentros`, `malosEncuentros.lista`, `modificadores`, `ensenanzas.deLuz`, `ascensiones`, `desbloqueos`, `elites`), `mercado.multPrecio` 1 y el resto de números con el valor de ESP-008 |

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | Paquete `packages/senda` con **todo** el contrato de ESP-009 §3.2 exportado desde `src/index.ts`, tipos completos. Lo que es de R2 o R3 devuelve `NO_DISPONIBLE` (o el valor neutro que indica §3.2). Dependencias en `apps/client` y `apps/sim`, script `senda` y lockfile | `pnpm install` no deja cambios sin confirmar; `pnpm typecheck` y `pnpm lint` en verde; `packages/senda/package.json` tiene el script `typecheck` | — |
| 2 | Esquema `SendaConfig` (ESP-009 §3.1) con `parseSendaConfig` y sus 7 validaciones, y `senda.json` de R1 | El fichero real pasa `parseSendaConfig`; cinco ficheros alterados (un campo que falta, un id repetido, una referencia a un id inexistente, franjas desordenadas y un ajuste de luz sobre `VIT`) fallan con un mensaje que nombra el campo | TC-441 |
| 3 | `rng.ts`: `subSeed()` y mulberry32 | `subSeed` devuelve un entero entre 0 y 4 294 967 295, igual para las mismas etiquetas y distinto al cambiar una | TC-442 |
| 4 | `createRun()`: paradas de la senda **lineal de un acto** (ids `a1e1p0` a `a1e4p0` de tipo batalla y `a1e5p0` de tipo jefe), con la duración de sus 5 marchas (`entrada` de `a1e1p0` y `Camino.minutos` de las demás, subsemilla `("marcha", origen, destino)`); compañía con `key`, nombres, atributos (`rollRankAttrs` con la subsemilla `("atributos", key)`) y PV al máximo; provisiones; `reloj` y `ultimaAcampada` en `reloj.inicio`; `configHash`. Si llegan `dia` y `seed`, manda `dia` | Misma entrada, mismo `stableHash` del estado; provisiones = `provisionesBase` − coste de la compañía; `clockParts(run.reloj)` es el día 1 a las 06:00; toda marcha dura uno de los valores de `reloj.marchas` | TC-440 |
| 5 | Errores de `createRun` | `SEMILLA_INVALIDA` (negativa, decimal, mayor que 4 294 967 295), `COMPANIA_DESCONOCIDA`, `DIA_INVALIDO` y `CONFIG_INVALIDA` (incluida una unidad de `luz.porUnidad` que no está en el catálogo) devueltos sin lanzar | TC-441 |
| 6 | `legalActions` y `applyAction` para `elegirParada`, `desplegar` (sin `casillas`; con ellas, `NO_DISPONIBLE` hasta R2) y `abandonar` | Reglas 2 y 3 de §4; `abandonar` deja fase `fin` y resultado `abandono` | TC-442, TC-443 |
| 7 | Reloj y luz: `slotAt`, `lightAt`, `clockParts`, `deadline`, `deadlineSurcharge`, `awakeMinutes`, `inVigil`; la marcha de `elegirParada` (ESP-009 §4.6 «Marcha», sin malos encuentros) y `arrivals()` | Los límites de franja de ESP-009 §3.3 regla 9 (un minuto antes y el minuto exacto de cada cambio, y el paso de las 23:59 a las 00:00); marchar suma al reloj la duración del camino; `arrivals()` anuncia exactamente el reloj, la franja y la luz que resultan al aplicar `elegirParada` | TC-448 |
| 8 | Plazo y recargo del plazo (ESP-008 §7.5, ESP-009 §3.3 regla 9) | Con el reloj en el plazo exacto no hay recargo; un minuto después hay una hora empezada; sube `recargoPorHora` por hora empezada hasta `recargoMax`; la senda no termina por pasar el plazo; evento `plazoVencido` una sola vez | TC-449 |
| 9 | Rivales por presupuesto con el generador propio de ESP-009 §4.6 (batalla y jefe final con núcleo y relleno, sin peso nocturno), mapa con la etiqueta `("mapa-batalla", paradaId)`, perfil equilibrado en batallas, recargo del plazo en el presupuesto | El ejército generado pasa `validateArmy` con su presupuesto y respeta el tope de rango del acto, salvo el núcleo fijo de `jefeFinal`, que entra entero; `pendiente.rival.name` es `nombreBatalla` en una batalla y `jefeFinal.name` en el jefe; mismo resultado con la misma semilla | TC-444 |
| 10 | Luz de la batalla y afinidad de luz (ESP-008 §7.2 y §7.3, ESP-009 §4.3): `pendiente.reloj`, `pendiente.luz`, `pendiente.ajustes` y `pendiente.ajustesRival` al entrar en una parada de combate; `unitAffinity`; `unitAttrs` con `luz` | Con una configuración de prueba: una unidad diurna suma su ajuste de día y lo resta de noche; una crepuscular suma sus dos ajustes en el alba y en el ocaso; una neutra no cambia; los ajustes del rival siguen la misma tabla; `pendiente.ajustes` coincide con la diferencia entre `unitAttrs` con y sin luz cuando el suelo 1 no actúa | TC-452 |
| 11 | Bordes de la luz | La luz no cambia aunque la batalla cruce de franja (se resuelve con la de `pendiente`); el suelo 1 se aplica tras la afinidad; una unidad que no figura en `porUnidad` toma la afinidad de su clase y, si tampoco, la neutra; cambiar solo `pendiente.luz` cambia los `attrs` de `battleSetup` | TC-453 |
| 12 | `battleSetup()`, `applyInitialPv()`, `playBattle()` y `mostValuable()` | `playBattle` termina una batalla y devuelve `atascada: false`; con un `maxEvents` menor que los eventos de una batalla larga (el test busca la primera batalla de jefe de más de 50 eventos entre las semillas 1 a 40 y la corta en 50) devuelve `atascada: true` sin lanzar; los PV iniciales de la partida son los de `RunUnit.pv`; los `attrs` de las unidades de los dos bandos en `setup.armies` llevan la afinidad de `setup.luz` | TC-444, TC-452 |
| 13 | `resolveBattle()` en victoria: reloj, heridas, caídas, galones y provisiones con el extra de rapidez (ESP-009 §4.6, ESP-008 §6.3, §6.4, §7.1 y §8.1). Los pasos marcados R2 de esa lista no se hacen | Cada punto de la lista de §4.6 que es de R1 tiene su aserción, calculada desde `ctx.config`; el reloj avanza exactamente `Math.round(state.time)` | TC-444 |
| 14 | `resolveBattle()` en derrota, empate y batalla atascada; cicatriz al caer malherida, suelo 1, cicatriz sin efecto, muerte con la tercera; recorte de `pv` al máximo; `BATALLA_AJENA` | Los tres finales no ganados terminan la senda con `derrota`. Test con atributos extremos: una batalla con una compañía con todos los atributos a 1 (y de noche, con ajustes negativos) y otra con atributos por encima de `rules.balance.attrMax` terminan sin excepción | TC-445 |
| 15 | Descansos al raso: `restOptions()` y `descansar` (ESP-008 §8.3, ESP-009 §4.6 «Descanso», sin malos encuentros ni paradas de campamento) | Un alto suma sus minutos, cura su fracción y cobra por unidad; acampar hasta el alba y hasta el ocaso llevan el reloj a la primera hora de destino posterior, curan y cobran lo suyo; `restOptions()` anuncia exactamente el coste, la hora final y la cura que resultan; `riesgo` es 0; con la compañía en vigilia, acampar la termina y `unitAttrs` deja de aplicar el Agotamiento | TC-450 |
| 16 | Bordes de los descansos y vigilia (ESP-008 §7.6) | Segundo descanso en el mismo tramo: `DESCANSO_USADO`, y vuelve a estar disponible tras llegar a la parada siguiente; sin provisiones suficientes no cobra ni cura pero el reloj avanza (`pagado: false`); una acampada de menos de `minimoMinutos` vale como un alto (`comoAlto`); con más de `vigilia.horas` sin acampar, `inVigil` es true, `unitAttrs` y `battleSetup` aplican el efecto de `agotamiento` a toda la compañía, y acampar la termina; un alto no | TC-451 |
| 17 | Botín (galón, vendas, provisiones) y fase de ascenso con 2 atributos distintos por punto | La oferta es la misma con la misma semilla; puntos de ascenso = diferencia de `attrPoints` entre rangos; errores `OPCION_DESCONOCIDA`, `FALTA_UNIDAD`, `ATRIBUTO_NO_OFRECIDO` | TC-446, TC-447 |
| 18 | `runScore()` (sin días perfectos ni maldiciones, que valen 0 en R1), `serializeRun()` y `parseRun()` | Las horas de margen solo puntúan en una victoria antes del plazo, con su tope; ida y vuelta sin pérdida de un estado con el reloj avanzado, un descanso usado y una batalla pendiente con su luz; `FORMATO`, `VERSION` y `CONFIG_DISTINTA` (misma senda, configuración con un número cambiado) | TC-454, TC-455 |
| 19 | Test de integración: 200 sendas completas (semillas 1 a 200, compañías alternadas) con acciones legales al azar, descansos incluidos, y batallas con `playBattle()` | Ninguna excepción; todas terminan en `victoria` o `derrota`; el reloj nunca retrocede; `timeout` de 180 segundos | TC-456 |

Reparto de casos (un `describe` por TC):

| TC | HU | Camino | Qué prueba |
|---|---|---|---|
| TC-440 | HU-041 | Feliz | Crear una senda: compañía, atributos, provisiones, reloj inicial, marchas, determinismo por semilla |
| TC-441 | HU-041 | Error | Entradas no válidas de `createRun` y de `parseSendaConfig`. Excepción a «un `describe` por TC»: este caso tiene dos, uno en `packages/senda/test/` y otro en `packages/content/src/senda.test.ts` (que usa `evidence()` de `packages/content/test/support.ts`, ya existente) |
| TC-442 | HU-042 | Feliz | Recorrer la senda lineal; `legalActions` frente a `applyAction`; independencia entre paradas; `subSeed` |
| TC-443 | HU-042 | Error | `PARADA_NO_CONECTADA`, `FASE_INCORRECTA`, `SENDA_TERMINADA`, `DESPLIEGUE_INVALIDO`; ninguna acción ilegal lanza |
| TC-444 | HU-043 | Feliz | Rival, `battleSetup`, `playBattle` y `resolveBattle` en victoria |
| TC-445 | HU-043 | Error | Derrota, empate, atascada, cicatrices, muerte, suelo 1, atributos extremos |
| TC-446 | HU-044 | Feliz | Botín y ascenso |
| TC-447 | HU-044 | Error | Opciones, unidades y atributos no válidos en botín y ascenso |
| TC-448 | HU-045 | Feliz | Reloj de la senda: franjas, marchas, llegadas, avance por batalla |
| TC-449 | HU-045 | Error | Plazo vencido y recargo del plazo: hora empezada, tope, minuto exacto del plazo |
| TC-450 | HU-045 y HU-048 | Feliz | Descansos de pago al raso: alto, acampar hasta el alba y hasta el ocaso; acampar quita el Agotamiento de la vigilia |
| TC-451 | HU-045 y HU-048 | Error | Descanso repetido, sin provisiones, acampada corta; la vigilia penaliza con Agotamiento y un alto no la quita |
| TC-452 | HU-047 | Feliz | Luz de la batalla y afinidad de luz de los dos bandos |
| TC-453 | HU-047 | Error | Bordes de la luz: cruce de franja, suelo 1, unidad sin afinidad declarada |
| TC-454 | HU-046 | Feliz | Puntuación con horas de margen, serialización, abandono |
| TC-455 | HU-046 | Error | Guardado dañado, de otra versión y de otra configuración |
| TC-456 | HU-046 | Feliz | 200 sendas completas |
| TC-457 | — | — | Reserva |

TC-450 y TC-451 trazan a dos historias (`traces_to: [HU-045, HU-048, ESP-009]`): el Agotamiento de la vigilia es la primera penalización de HU-048 que existe, y así esa historia tiene desde R1 su caso de camino feliz y su caso de error (lo exige TC-008).

**Hecho cuando**: las 19 tareas están en verde, la verificación de BRIEF-COMUN §7 pasa, el contrato está exportado completo y `git diff --stat` contra tu rama base solo muestra ficheros de la tabla de §2.

### Ronda 2 — Senda completa (casos TC-482..TC-505)

Valores que ESP-008 no fija (provisionales):

| Campo | Valor inicial en R2 |
|---|---|
| `actos` | `marca`, `paso`, `ciudadela` («La Marca», «El Paso», «La Ciudadela»; 4 etapas; `rangoMaxRival` 2, 3 y 4) |
| `reloj.plazo` | 4320 (la medianoche que cierra el día 3) |
| Números calibrados por S en R1 | Vuelven a los de ESP-008, salvo que las «Notas de esta ronda» traigan la propuesta del carril S aprobada por Miki |
| `generador` | `paradasPorEtapa: [2, 3]`, pesos de ESP-008 §5.2, `probModificador: 0.2` |
| `rivales.elites[].units` (canteras) | La Furia: `unit.goliath`, `unit.assassin`, `unit.soldier` · La Guardiana: `unit.lancer`, `unit.healer`, `unit.druid` · La Cazadora: `unit.archer`, `unit.assassin` · La Hechicera: `unit.mage`, `unit.goliath` |
| `rivales.jefeFinal.units` | Núcleo de La Estratega: `unit.soldier` a rango 5, `unit.lancer` a rango 3 y `unit.mage` a rango 3 (entre los tres llevan los tres apoyos del catálogo) |
| `recompensaElite`, `recompensaJefe` | 2 reliquias y 1 pacto a elegir; en el jefe, además `cura` 0,30 y `quitaMaldiciones` 1 |
| `mercado.reclutas` | 3 ofertas; rangos `[1]` en `marca` y `[1, 2]` en `paso` y `ciudadela` |
| `mercado.reliquias` | 2 ofertas; precio sorteado entre 25 y 40 |
| `mercado.ensenanzas.ofertas` | 0 (llegan en R3) |
| `modificadores[].peso` | 1 cada uno |
| `reliquias.maxMaldiciones`, `malosEncuentros` | 2; `probMarchaNocturna` 0,20, `probAlRaso` 0,25, `maxPorActo` 2 |

Reliquias, pactos y maldiciones de ESP-008 §6.6 con el vocabulario de ESP-009 §3.1 (`todas` es el filtro `{ kind: "todas" }`):

| Id | Clase | Familia | `efectos` |
|---|---|---|---|
| `piedra_de_afilar` | reliquia | atributos | `atributo` ATQ +1, filtro `clases` `class.soldier`, `class.lancer`, `class.goliath` |
| `botas_de_marcha` | reliquia | atributos | `atributo` MOV +1, filtro `atributoMax` MOV 2 |
| `reloj_de_arena` | reliquia | atributos | `atributo` INI +1, `todas` |
| `estandarte` | reliquia | atributos | `atributo` DEF +1, filtro `rangoMin` 3 |
| `amuleto_del_novato` | reliquia | atributos | `atributo` VIT +1, filtro `rangoMax` 1 |
| `grimorio` | reliquia | atributos | `atributo` AM +1, filtro `conHechizo` |
| `cantimplora` | reliquia | curacion | `curaTrasBatalla` 0,15 |
| `vendajes_de_campana` | reliquia | curacion | `pvRetorno` 0,50 |
| `bolsa_del_intendente` | reliquia | economia | `provisionesPorBatalla` 4 |
| `olla_de_campana` | reliquia | economia | `costeDescanso` 0,5 |
| `cuerno_de_guerra` | reliquia | galones | `galonesMasValiosa` 2 |
| `farol` | reliquia | luz | `sinPenaDeLuz` `diurna` |
| `capa_de_medianoche` | reliquia | luz | `sinPenaDeLuz` `nocturna` |
| `gallo_de_la_compania` | reliquia | luz | `atributo` INI +1, `todas`, `luz` `crepusculo` |
| `reloj_de_sol` | reliquia | reloj | `marcha` con `minutos` −30 y `factor` 1 |
| `brasero` | reliquia | reloj | `sinRiesgoAlRaso` |
| `corona_del_eclipse` | pacto | luz | `atributo` ATQ +1, `todas`, `luz` `noche` · `atributo` ATQ −1, `todas`, `luz` `dia` |
| `tambor_de_marcha_forzada` | pacto | reloj | `marcha` con `minutos` 0 y `factor` 0,5 · `herirPorMarcha` 0,05 |
| `caliz_del_usurero` | pacto | economia | `provisionesPorBatalla` 8 · `costeCurar` 2 |
| `bolsa_agujereada` | maldicion | economia | `provisionesPorBatalla` −3 |
| `estandarte_roto` | maldicion | atributos | `atributo` INI −1, `todas` |
| `reloj_maldito` | maldicion | reloj | `marcha` con `minutos` 30 y `factor` 1 |
| `raciones_podridas` | maldicion | curacion | `curaDescanso` 0,5 |
| `luna_de_sangre` | maldicion | luz | `atributo` ATQ +1, `todas`, `bando` `rival`, `luz` `noche` |
| `mal_de_ojo` | maldicion | curacion | `pvRetorno` 0,10 |

Aflicciones de ESP-008 §6.7:

| Id | `duracion` | `efecto` |
|---|---|---|
| `fiebre` | 2 | `pvInicial` 0,75 |
| `torcedura` | 2 | `atributo` MOV −1 |
| `miedo_a_la_oscuridad` | 3 | `atributo` ATQ −2, `luz` `noche` |
| `deslumbrada` | 3 | `atributo` ATQ −2, `luz` `dia` |
| `agotamiento` | 2 | `atributo` INI −1 (ya existe desde R1) |
| `desanimo` | 2 | `sinGalones` |

Malos encuentros de ESP-008 §8.5 (dos opciones cada uno; «pagar» va como `coste`, no como efecto):

| Id | `cuando` | Opción 1 | Opción 2 |
|---|---|---|---|
| `ladrones` | marcha, acampada | `coste` 10, sin efectos | `modificadorSiguiente` emboscada |
| `fiebres_del_pantano` | marcha, acampada | `afliccion` poner `fiebre` a `azar` | `coste` 6, sin efectos |
| `lobos` | marcha | `herir` 0,25 a `azar` | `reloj` 90 |
| `niebla_cerrada` | marcha | `reloj` 120 | `afliccion` poner `torcedura` a `azar` |
| `idolo_del_camino` | marcha | `maldicion` poner `"azar"` · `provisiones` 15 | `afliccion` poner `desanimo` a `azar` |
| `raciones_echadas_a_perder` | acampada | `coste` 8, sin efectos | `afliccion` poner `fiebre` a `azar` |
| `pesadillas` | acampada | `descansoSinCura` | `afliccion` poner `miedo_a_la_oscuridad` a `azar` |

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | Generador de mapa ramificado de tres actos con las 5 reglas de ESP-008 §5.2; caminos solo entre paradas contiguas, cada uno con su duración; `entrada` en las paradas de la etapa 1 de cada acto; `reloj.plazo` de 4320 | Test de propiedades con 1 000 semillas: una aserción por regla (en la regla 5 una élite cuenta como batalla), y además toda parada es alcanzable, toda parada llega al jefe de su acto y toda marcha dura uno de los valores de `reloj.marchas`. Si una combinación de pesos no permite cumplir las reglas, el generador las impone (las reglas mandan sobre los pesos) | TC-482, TC-483 |
| 2 | Paso de acto: tras el jefe de La Marca o de El Paso, botín de reliquias y pacto, y elegibles de la etapa 1 del acto siguiente con su marcha de entrada | Una senda con acciones al azar recorre los tres actos y su reloj pasa del día 1 | TC-482 |
| 3 | Varios días: cierre de día al cruzar un alba, día perfecto con sus provisiones (ESP-008 §7.8, ESP-009 §3.4), vigilia a lo largo de varios días | Con estados a medida: un día con las batallas ganadas que pide `diaPerfecto.batallas` y sin caídas es perfecto y da sus provisiones al cruzar el alba; con una caída o con menos batallas, no; una batalla que empieza antes del alba y termina después cuenta para el día en que empezó | TC-484 |
| 4 | Campamento (ESP-008 §8.3, ESP-009 §4.6 «Descanso»): los tres descansos a `factorCoste` del precio, sin riesgo, y acampar quita aflicciones; entrenar; seguir | Costes y efectos calculados desde `ctx.config`; tras el campamento, el descanso al raso del tramo siguiente sigue disponible | TC-484 |
| 5 | Errores del campamento | `entrenar` sin `unidad` da `FALTA_UNIDAD`; sin provisiones para entrenar, `PROVISIONES_INSUFICIENTES`; una segunda acción de campamento da `FASE_INCORRECTA`; una acampada corta en campamento no quita aflicciones | TC-485 |
| 6 | Mercado: reclutas (precio = `ceil(unitCost × multPrecio)`; todo precio del mercado redondea hacia arriba), reliquias de clase `reliquia`, curar (con `costeCurar`), quitar aflicción y maldición (con `objetivo`) y quitar cicatriz (la más antigua de la unidad); `salirDelMercado` | Errores `PROVISIONES_INSUFICIENTES`, `COMPANIA_LLENA`, `LIMITE_DE_CLASE`, `ARTICULO_VENDIDO`, `OBJETIVO_INVALIDO` | TC-486, TC-487 |
| 7 | Encrucijadas con **11 encuentros** de ESP-008 §8.4 en datos (todos menos «La ofrenda del túmulo», que es de R3), con `coste` y lista de efectos. «El cofre sellado» usa `azar` (ESP-009 §3.1, regla 9); «El atajo del desfiladero», `marchaSiguiente` 0,5 y `modificadorSiguiente`; «La ermita», `reloj` 120 con `maldicion` quitar, y `coste` 5 con `afliccion` quitar a `elegida`; la infusión de «La curandera del camino», `curar` 0,30 a `todas` y `afliccion` quitar a `azar` | Cada encuentro del `senda.json` real se puede resolver por todas sus opciones disponibles sin error | TC-488 |
| 8 | Vocabulario `Efecto`: un `it` por cada `kind` **salvo `ensenanza`** (que devuelve `NO_DISPONIBLE` hasta R3), con configuraciones de prueba | Todos los `kind` probados, incluidos los objetivos `todas`, `elegida` y `azar`, la regla «todas las elegidas son la misma unidad», `azar` con `prob` 0 y 1, y `marchaSiguiente` gastándose en la marcha siguiente | TC-488, TC-489 |
| 9 | Reglas 5 a 7 de los efectos (ESP-009 §3.1) | Opción de solo «quitar» sin nada que quitar: no disponible con `OBJETIVO_INVALIDO`; encuentro sin ninguna opción disponible: aparece `seguir`; en `Pendiente`, un `"azar"` directo aparece resuelto y uno dentro de `azar` no | TC-489 |
| 10 | Las 17 reliquias de la tabla (16 + Clepsidra, añadida en la integración de R2); `unitAttrs` y `unitMaxPv` con reliquias | Un `it` por cada `kind` de `EfectoReliquia` y por cada `kind` de `FiltroUnidad`; el recorte de `pv` al perder un filtro (por ejemplo, al ascender con «Amuleto del novato»); `marcha` respeta `reloj.marchaMin`; con dos `pvRetorno` vale el menor | TC-490 |
| 11 | Los 4 pactos (3 + Reloj del coloso): se ofrecen tras élite y jefe junto a las reliquias (2 reliquias y 1 pacto), se aceptan con `elegirBotin`, no se pueden quitar | La oferta lleva siempre alguna opción que no es un pacto; sin reliquias por conseguir se completa con `botin.tabla`; un pacto aplica su ventaja y su contrapartida; no aparece como `objetivo` válido de `quitarMaldicion` | TC-491 |
| 12 | Las 6 aflicciones: recibirlas, sus efectos, su duración en batallas ganadas y quitarlas (mercado, campamento, encuentro) | Un `it` por cada `kind` de `EfectoAfliccion`; `restantes` baja en cada batalla ganada aunque la unidad no se despliegue; Fiebre reduce los PV iniciales y la pérdida se conserva; Desánimo bloquea los galones de batalla y de botín | TC-492 |
| 13 | Límites de las aflicciones | Con `maxPorUnidad`, una más no hace nada; una repetida, tampoco; ninguna deja un atributo por debajo de 1; la vigilia no gasta hueco y no duplica `agotamiento` | TC-493 |
| 14 | Las 7 maldiciones (6 + Arena espesa): recibirlas (encuentro, mal encuentro) y quitarlas (mercado, jefe, «La ermita») | Vencer a un jefe quita `quitaMaldiciones`; `runScore` resta por cada maldición que queda | TC-494 |
| 15 | Límites de las maldiciones | Con `maxMaldiciones`, una más sustituye a la más antigua (`reliquiaPerdida` con causa `sustituida`); quitar sin tener ninguna: `OBJETIVO_INVALIDO` | TC-495 |
| 16 | Malos encuentros (ESP-008 §7.7 y §8.5, ESP-009 §4.6): al marchar de noche y al acampar al raso, con los 7 de la tabla; fase `malEncuentro`; la marcha o el descanso se completan al elegir | Con configuraciones de prueba de probabilidad 0 y 1: de día no sale nunca; de noche con probabilidad 1 sale, y tras elegir se llega a la parada con el reloj de la marcha más el de la opción; al raso con probabilidad 1 sale, y tras elegir el descanso se completa; `arrivals()` y `restOptions()` anuncian el riesgo real; cada mal encuentro del `senda.json` real se resuelve por sus dos opciones | TC-496 |
| 17 | Límites de los malos encuentros | No más de `maxPorActo` por acto y el contador vuelve a 0 tras el jefe; «Brasero» anula el riesgo al raso; en un campamento no hay riesgo; una opción impagable no está disponible y queda otra; `herir` no baja de 1 PV; `descansoSinCura` deja el descanso sin cura; un guardado en fase `malEncuentro` se recupera sin repetir el sorteo | TC-497 |
| 18 | Las 4 élites (cantera y perfil), los jefes de La Marca y El Paso sorteados sin repetir con rango y presupuesto ampliados, La Estratega como jefe final, recompensas de élite y de jefe | El ejército de una élite solo usa unidades de su cantera; el del jefe de acto respeta `rangoMaxRival + rangoExtra`; tras un jefe la compañía recupera `recompensaJefe.cura` | TC-498, TC-499 |
| 19 | Los 5 modificadores de batalla de ESP-008 §5.4, sorteados y fijados por encuentro (`modificadorSiguiente`) | Un `it` por cada `kind` de `EfectoModificador`; «Barro» no deja el movimiento por debajo de 1; «Refuerzos» añade la unidad más barata del catálogo a rango 1; el modificador se suma a la afinidad de luz | TC-500 |
| 20 | Despliegue manual: `desplegar` con `casillas` validadas con `validateDeployment()` contra la zona del bando A; sin `casillas`, `autoDeploy` | Casillas fuera de zona, repetidas o en número distinto dan `DESPLIEGUE_INVALIDO` | TC-501, TC-502 |
| 21 | Luz en la senda completa: peso nocturno de los rivales (ESP-008 §5.3, ESP-009 §4.6) y reliquias de luz | Con una configuración de prueba de peso muy alto, el rival de una batalla nocturna solo lleva unidades nocturnas si la cantera las tiene, y el de una diurna no cambia respecto a peso 1; «Farol» anula el ajuste negativo de una diurna de noche y no el positivo de día; «Luna de sangre» sube el ataque rival solo de noche | TC-503 |
| 22 | Límites de compañía: 6 unidades, 5 desplegadas, 2 por clase de unidad al reclutar, un héroe | Una unidad con galones de sobra no asciende a héroe si ya hay uno | TC-487 |
| 23 | Puntuación completa, senda perfecta, determinismo y sendas completas: 60 sendas (semillas 1 a 60) con acciones al azar | `runScore` con días perfectos y maldiciones; `sendaPerfecta` verdadera y falsa en estados a medida (una por cada condición que falla); ninguna excepción en las 60; `timeout` de 240 segundos; el test de 200 sendas de R1 se sustituye por este | TC-504 |
| 24 | Compatibilidad de guardado: un `RunState` de la configuración de R1 | `parseRun` devuelve `CONFIG_DISTINTA`, sin lanzar | TC-505 |

Reparto de casos:

| TC | HU | Camino | Qué prueba |
|---|---|---|---|
| TC-482, TC-483 | HU-042 | Feliz y error | Mapa de tres actos con marchas; reglas del generador bajo pesos extremos |
| TC-484, TC-485 | HU-045 | Feliz y error | Varios días, día perfecto y campamento; errores del campamento |
| TC-486, TC-487 | HU-044 | Feliz y error | Mercado; errores del mercado y límites de compañía |
| TC-488, TC-489 | HU-044 | Feliz y error | Encuentros y efectos; opciones no disponibles, `seguir`, sorteos visibles y ocultos |
| TC-490, TC-491 | HU-044 | Feliz | Reliquias; pactos |
| TC-492, TC-493 | HU-048 | Feliz y error | Aflicciones y sus límites |
| TC-494, TC-495 | HU-048 | Feliz y error | Maldiciones y sus límites |
| TC-496, TC-497 | HU-048 | Feliz y error | Malos encuentros y sus límites |
| TC-498, TC-499 | HU-043 | Feliz y error | Élites y jefes |
| TC-500 | HU-043 | Feliz | Modificadores |
| TC-501, TC-502 | HU-043 | Feliz y error | Despliegue manual |
| TC-503 | HU-047 | Feliz | Peso nocturno de los rivales y reliquias de luz |
| TC-504 | HU-046 | Feliz | Puntuación completa, senda perfecta y sendas completas |
| TC-505 | HU-046 | Error | Guardado de otra configuración |

**Hecho cuando**: las 24 tareas están en verde y la verificación de BRIEF-COMUN §7 pasa, o los únicos fallos son tests `bots*` o E2E rotos por el alcance nuevo, anotados como petición al carril S o al C. Es la ronda más grande: si no puedes terminarla, entrega un informe parcial (BRIEF-COMUN §6) con las tareas hechas confirmadas; el orden de la tabla es el orden de trabajo.

### Ronda 3 — Construcción y rejugabilidad (casos TC-540..TC-553)

Enseñanzas de luz de ESP-008 §7.4. ESP-008 no dice de qué arma, hechizo o apoyo del catálogo es versión cada una: los `baseId` son provisionales y los confirma Miki.

| Id | Tipo | `baseId` (provisional) | `porLuz` |
|---|---|---|---|
| `luz.hoja_del_alba` | arma | `weapon.blade` | `dia`: `fuerza` +2 · `noche`: `fuerza` −1 |
| `luz.daga_de_sombra` | arma | `weapon.knife` | `noche`: `fuerza` +2 · `dia`: `fuerza` −1 (con fuerza base 0 el recorte del esquema la deja en 0) |
| `luz.arco_del_ocaso` | arma | `weapon.bow` | `crepusculo`: `alcance` +1 |
| `luz.fuego_solar` | hechizo | `spell.magic_missile` | `dia`: `pmFactor` 0,5 · `noche`: `pmFactor` 2 |
| `luz.luz_de_luna` | hechizo | `spell.heal` | `noche`: `efectoFactor` 1,5 · `dia`: `pmFactor` 2 |
| `luz.velo_del_crepusculo` | apoyo | `support.shields` | `crepusculo`: `modificadoresFactor` 2 |

| # | Tarea | Hecho cuando | TC |
|---|---|---|---|
| 1 | **Primero, prueba de concepto de `runCatalog()`** (ESP-009 §4.4): una variante `unit.senda_u1` con un arma más, validada por una de las dos vías de §4.4 y usada en una batalla con `playBattle` | El derivado se valida sin tocar `packages/content/src` fuera de `senda.ts`; la batalla termina y la unidad usa el arma nueva al menos una vez en 20 semillas. **Si no lo consigues, detente: confirma lo que tengas y entrega un informe parcial explicando qué falla. No diseñes una alternativa: decide Miki** | TC-540 |
| 2 | Efecto `ensenanza` (arma, hechizo y apoyo) con sus límites (ESP-008 §6.5): máximo `ensenanzas.accionesMax` acciones, un apoyo por unidad (el nuevo sustituye al anterior) | `ACCIONES_MAXIMAS` al enseñar una quinta acción; los ids `"azar"` aparecen resueltos en `Pendiente` | TC-541, TC-542 |
| 3 | Enseñanza como opción de botín (peso bajo), artículos de enseñanza en el mercado (las de luz, con `recargoLuz`) y el duodécimo encuentro, «La ofrenda del túmulo» | El `senda.json` real tiene 12 encuentros y los 12 se resuelven sin error | TC-541 |
| 4 | Las 6 enseñanzas de luz de la tabla en `ensenanzas.deLuz` y en el catálogo derivado de cada batalla (ESP-009 §4.4, paso 1) | Para cada una: `runCatalog` con sus tres luces da los números de la tabla aplicados sobre su base y, sin entrada para una luz, los de la base; una unidad con «Hoja del alba» lleva en `battleSetup().catalog` la fuerza de la luz de `pendiente.luz`; el catálogo base no cambia | TC-543 |
| 5 | «De noche se ve peor» (ESP-008 §7.4, ESP-009 §4.4, paso 3) y recortes | De noche, `weapon.bow` y toda arma con `reach.max >= alcanceNoche.desde` pierden alcance en el catálogo de la batalla, para los dos bandos; de día y en el crepúsculo no; los hechizos no cambian; `reach.max` no baja de `reach.min`; `strength`, `pmCost` y `add` se recortan a los límites del esquema; una batalla nocturna sin ninguna enseñanza también usa el derivado | TC-544 |
| 6 | Desbloqueos y `runUnlocks()`; compañías «Los Errantes» (3 unidades `"azar"` de rango 1), «La Vieja Guardia» (2 unidades de rango 2) y «Los Noctámbulos» (`unit.assassin`, `unit.mage`, `unit.druid`; hito `victoria` con `sinLuz: "dia"`). `createRun` recibe los desbloqueos; el núcleo no los guarda | `COMPANIA_BLOQUEADA` y `ASCENSION_BLOQUEADA` sin el desbloqueo; `runUnlocks` devuelve los ids de ESP-008 §10.2 para una senda que termina La Marca, para una victoria y para una victoria sin batallas de día (según la `luz` de sus eventos `batallaResuelta`) | TC-545, TC-546 |
| 7 | Las 5 ascensiones de ESP-008 §10.2 como `ajustes` acumulativos sobre la configuración efectiva: 1) `reloj.plazo` sumar −360; 2) `rivales.multElite` multiplicar por 1,15; 3) `caidas.pvRetorno` fijar en 0,10; 4) `mercado.multPrecio` y `descansos.multPrecio` multiplicar por 1,25; 5) `rivales.jefeFinal.mult` multiplicar por 1,20 | Con ascensión 3 se aplican los ajustes de los niveles 1, 2 y 3; `deadline()` refleja la ascensión 1; `run.configHash` sigue siendo el de la configuración base | TC-547 |
| 8 | Senda del día: `dia` fija la semilla (el entero `AAAAMMDD`, como `daySeed` del reto diario) | Dos `createRun` con el mismo `dia` y semillas distintas dan el mismo estado | TC-548 |
| 9 | `shareText(ctx, run)` con el formato de ESP-009 §4.6 | Texto exacto comprobado para una victoria con días perfectos, una senda perfecta, una victoria con un solo día perfecto, una derrota, un abandono y una senda del día | TC-549 |
| 10 | Catálogo derivado en el guardado: `RunUnit.unitId` sigue siendo el id base; `BattleSetup` lleva el derivado | Ida y vuelta de `serializeRun` con enseñanzas; `battleSetup().catalog` pasa la validación de la tarea 1; dos llamadas a `runCatalog` con el mismo `run` y la misma luz dan el mismo `stableHash`, y con luces distintas, distinto cuando hay algo que dependa de la luz | TC-550 |
| 11 | 60 sendas completas al azar con enseñanzas, y 20 con ascensión 5 | Ninguna excepción; `timeout` de 300 segundos | TC-551 |

Reparto de casos: TC-540 (HU-044 feliz, catálogo derivado), TC-541 y TC-542 (HU-044 feliz y error, enseñanzas), TC-543 y TC-544 (HU-047 feliz y error, enseñanzas de luz y alcance nocturno con sus recortes), TC-545 y TC-546 (HU-046 feliz y error, desbloqueos), TC-547 (HU-046 feliz, ascensiones), TC-548 (HU-041 feliz, senda del día; su error `DIA_INVALIDO` va en el mismo `describe` con un `it` más), TC-549 (HU-046 feliz, compartir), TC-550 (HU-046 feliz, guardado con enseñanzas), TC-551 (HU-043 feliz, sendas completas). TC-552 y TC-553 quedan de reserva.

**Hecho cuando**: las 11 tareas están en verde, un test demuestra que una unidad con un arma enseñada la usa en una batalla y otro que una enseñanza de luz cambia de números con la luz, y la verificación de BRIEF-COMUN §7 pasa, o los únicos fallos son tests `bots*` o E2E rotos por el alcance nuevo, anotados como petición al carril S o al C.

## 6. Si la sesión principal te relanza con una petición

Tras los carriles C y S puedes recibir un encargo corto con peticiones suyas (un dato que falta en `Pendiente`, un test tuyo que fija un número). Trabajas entonces sobre la rama que te indiquen, haces solo lo pedido, con su test, y entregas el mismo informe de BRIEF-COMUN §8.
