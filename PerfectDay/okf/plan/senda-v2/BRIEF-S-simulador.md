---
id: BRIEF-V2-S
type: doc
title: "La Senda v2: encargo del carril S (simulador y calibración)"
status: borrador
tags: [doc, plan, roguelite, agentes, encargo, la-senda, simulador, balance]
relations:
  refines: [ESP-012]
  related: [ESP-010, BRIEF-V2-COMUN, BRIEF-V2-N, DEC-064]
---

# BRIEF-V2-S — Carril S: simulador y calibración

Lee antes [BRIEF-COMUN](BRIEF-COMUN.md). Tu especificación es [[ESP-010]] §1 (cómo se midió), §5.6 (jugadores automáticos), §8 (indicadores) y [[ESP-012]] §9 (calibración).

## 1. Tu carril

Mantienes los jugadores automáticos y el simulador de La Senda, mides los 34 indicadores de ESP-010 §8.1 en los dos modos y **calibras los números** de `packages/content/data/senda.json`. Eres el único carril que cambia números de balance, y solo números.

### 1.1 Ficheros de tu carril

| Fichero | Qué hay hoy |
|---|---|
| `packages/senda/src/bots/politicas.ts` (601 líneas) | `Politica`, `POLITICAS` (`aleatorio`, `cauto`, `codicioso`), `valorDeLuz`, `lucesDe`, `descansoCauto`, `descansoLargo`, `malherida`, `pvCompania`, constantes `CAUTO` y `CODICIOSO` |
| `packages/senda/src/bots/runSenda.ts` | `runSenda(ctx, input, politica, opts)`, `MAX_ACCIONES`, `BatallaJugada`, `ResultadoSenda` |
| `packages/senda/src/bots/informe.ts` (1 165 líneas) | `resumirSenda`, `ResumenSenda`, `BatallaResumida`, `construirInforme`, `informeMarkdown`, `tablaFinalMarkdown`, `FilaIndicador` |
| `packages/senda/src/bots/duelo.ts`, `args.ts`, `index.ts` | `dueloDeLuz`, `parseSimArgs` (`sendas`, `semillaInicial`, `politica`, `ronda`, `fecha`) |
| `apps/sim/src/senda.ts` | Reparte grupos (política, compañía, ascensión) entre hilos y escribe `tests/results/senda-balance/` |
| `packages/senda/test/bots*.test.ts` | Tus tests de v1 (TC-474..481, 530..539, 572..577) |
| `packages/content/data/senda.json` | **Solo valores numéricos.** No añades ni quitas claves, ids ni elementos. Dos excepciones, las dos en R3: el contenido de la lista `rivales.ensenables` (tarea S3-04) y el valor de `experiencia.participaApoyo` (tarea S3-05) |

No tocas: el resto de `packages/senda/src`, los tests de N, `apps/client`, `packages/ai`.

### 1.2 Lectura obligatoria

ESP-010 §1, §4.6, §4.7, §4.8, §4.9, §5.6, §8 y §10.1; ESP-012 §4, §8.1 y §9; ESP-009 §6 y sus «Reglas cerradas» de S (siguen valiendo salvo lo que v2 cambia); `politicas.ts`, `runSenda.ts` e `informe.ts` enteros; DEC-062, DEC-063, DEC-064 y DEC-074.

## 2. Reglas cerradas de tu carril

1. **Solo números.** Un cambio de regla o de estructura que creas necesario para cumplir un indicador es una **propuesta** en tu informe, no un cambio. Tampoco cambias ids (por ejemplo, el de `rivales.rivalTipo`, que es siempre el soldado por decisión de Miki, o la composición de una compañía): se proponen.
2. **No tocas tests de N ni de C.** Si un cambio de número rompe uno, es un defecto de ese test (ESP-012 §8.1): va a «Peticiones a otros carriles». No devuelvas el número a su valor para ponerlo en verde.
3. **`abandonar` no se elige nunca.** Todas las políticas la excluyen (`sinAbandonar`).
4. **Una política es** `(ctx, run, legales) => RunAction` y devuelve siempre una de `legales`. En una fase o tipo de acción que no conoce, la primera legal que no sea `abandonar`.
5. **Las batallas se juegan con `playBattle`** de `packages/senda`. Una parada con varios asaltos se juega asalto a asalto: `runSenda` llama a `playBattle` y a `resolveBattle` y, si la fase vuelve a `despliegue`, pregunta a la política por el relevo.
6. **El modo es un argumento**, no una política: toda política juega los dos modos. El informe principal es el de muerte permanente.
7. **Determinismo**: dos ejecuciones con los mismos argumentos producen el mismo informe, byte a byte, sea cual sea el reparto entre hilos.
8. **Tamaños** (ESP-012 §9): 200 sendas por política, compañía y modo para iterar; 1 000 para la línea base y para confirmar; 300 por ascensión.
9. **Cada ajuste se anota**: parámetro, antes, después e indicador que corrige. La lista completa va en tu informe.
10. **Prioridad** cuando dos indicadores tiran en sentidos opuestos: el 1 (sendas ganadas por «cauto» con muerte permanente) manda sobre el 10, el 11 y el 12; el 15, el 16 y el 17 mandan sobre el 13.
11. **Si un paso no converge** tras 6 iteraciones de 200 sendas, paras ese paso, fijas la mejor configuración encontrada y entregas los datos de ESP-012 §9 («Si no converge»). No cambias una regla ni relajas un objetivo por tu cuenta.
12. **Indicadores en tests: nunca.** Tus tests comprueban la forma del informe, que las métricas se calculan bien sobre sendas construidas a mano y que las políticas eligen lo que deben; no comprueban que un indicador esté en su objetivo.
13. **Recibes tu código sin compilar** (solo R1; ESP-012 §6.3.1). R1 es secuencial y vas justo después del carril N, que ha cambiado el contrato y **no ha tocado tus ficheros**: `bots/`, `apps/sim/src/senda.ts` y tus tests usan API eliminada (`galones`, minutos, `recargoPlazo`, `rival.units`, `battleMinutes`…) y no compilan. Es el estado esperado, no un fallo de la rama. Tu primera tarea (S1-01) es adaptarlos con la **tabla de migración** de N, que viene en tus «Notas de esta ronda». No desactivas ningún test: al entregar no hay ningún `skip` que no estuviera en v1. El cliente (`apps/client`) sigue sin compilar cuando terminas: es del carril C, que va después de ti; no lo toques.
14. **Hilos** (ESP-012 §8.4, punto 6): el simulador admite `--hilos=N`. Si tus «Notas de esta ronda» dicen que hay carriles con E2E en paralelo (puede ocurrir en R2 y R3; en R1 no, porque es secuencial), lanza **siempre** con `--hilos=2`; si no, sin el argumento. El informe es el mismo en los dos casos (regla 7).
15. **Rojos heredados** (R2 y R3; ESP-012 §6.3.1, punto 5): si tus notas traen tests tuyos que fallan por un cambio de comportamiento del carril N, adaptarlos es tu primera tarea de la ronda.

## 3. Jugadores automáticos (ESP-010 §5.6)

| Política | Comportamiento en v2 |
|---|---|
| `aleatorio` | Sin cambios: acción legal al azar con su subsemilla. Incluye `comprarPlaza` y el relevo |
| `cauto` | Lo de v1 en tramos (descansa por debajo del 50 % de PV o en vigilia; no marcha de noche si puede acampar, salvo que acampar le haga pasar el plazo). Compra en mercado y campamento: una plaza si después le quedan provisiones para dos acampadas y tiene, o puede pagar, una unidad que la ocupe. Despliega las más sanas hasta llenar las plazas; una malherida solo si la plaza quedaría vacía. **Con muerte permanente**: no despliega a una unidad por debajo del 50 % de sus PV si tiene en la reserva otra más sana; recluta cuando tiene menos unidades vivas que plazas (primero en campamento, que es más barato de alcanzar) |
| `codicioso` | Plaza primero; después recluta, reliquia y enseñanza. Busca élites, acepta pactos, marcha de noche |
| `ancho` (R2) | Todo a plazas y reclutas; nunca entrena ni compra enseñanzas |
| `alto` (R2) | Nunca compra plazas; entrena, enseña y compra reliquias para sus tres primeras unidades. Con muerte permanente recluta solo para reponer una titular muerta |
| `nocturno` (R2) | Como `cauto`, pero elige ruta y descansos para luchar de noche o en el crepúsculo. Mide el hito de Los Noctámbulos |
| Todas | Despliegue con el valor de luz (`valorDeLuz`); entre asaltos relevan a las caídas y a quien baje del 30 % de sus PV si hay reserva más sana; en opciones que piden unidad: experiencia a la que menos le falta para ascender, curar a la más herida y herir a la más sana (reglas de v1) |

## 4. Ronda 1 (TC-645..656)

R1 es secuencial: se te lanza solo, con A, U y N ya fusionados en la rama de ronda y antes que C (no hay nadie en paralelo: no hace falta `--hilos=2`). Los rivales son todavía los de v1. Estado de partida esperado (regla cerrada 13): pasa la verificación de núcleo del carril N, y **no** pasan `pnpm typecheck`, `pnpm test` ni `pnpm build` en `bots/`, tus tests, `apps/sim` y `apps/client`.

Tu verificación en R1 es la **verificación de núcleo y simulador** (ESP-012 §10.1), que debes dejar en verde:

```bash
pnpm format:check && pnpm lint
pnpm --filter @perfectday/content typecheck && pnpm --filter @perfectday/senda typecheck && pnpm --filter @perfectday/sim typecheck
pnpm exec vitest run packages apps/server          # todos los tests salvo los de apps/client
pnpm --filter @perfectday/sim senda 5 1 cauto 1 <fecha> --modo=ambos   # termina sin error
python3 tools/validate_okf.py
```

Lo único que puede seguir en rojo al entregar es `apps/client` (tipos, sus tests y su build) y los E2E. En R2 y R3 usas la verificación completa de BRIEF-COMUN §7.

| Tarea | Ficheros | Qué hacer | Hecho cuando | Casos |
|---|---|---|---|---|
| S1-01 Compilar y políticas en v2 | `bots/**`, `apps/sim/src/senda.ts`, `test/bots*.test.ts` | Regla cerrada 13: con la tabla de migración de N, pon a compilar `bots/**`, `apps/sim/src/senda.ts` y tus tests (unas 55 apariciones de nombres eliminados en `politicas.ts` e `informe.ts`, más los cambios de tipos como `rival.units`). Adapta `aleatorio`, `cauto` y `codicioso` al contrato v2 (tramos, `experiencia`, `comprarPlaza`, recluta de campamento, modo). Constantes de las políticas en tramos. Adapta tus tests de v1 conservando su TC | `pnpm --filter @perfectday/senda typecheck` y `pnpm --filter @perfectday/sim typecheck` en verde; cada política completa 50 sendas por modo sin acciones ilegales; ningún `skip` nuevo en tus ficheros; `grep -rniE "gal[oó]n\|minutos\|minutosPorUT\|recargoPlazo\|despliegueMax" packages/senda/src/bots apps/sim/src` vacío (salvo comentarios que citen v1) | TC-645 (`cauto` compra plaza y despliega según la regla), TC-646 (`cauto` con muerte permanente: reserva y reclutas), TC-647 [alternativo] (fase o acción desconocida: primera legal) |
| S1-02 `runSenda` y argumentos | `bots/runSenda.ts`, `bots/args.ts`, `apps/sim/src/senda.ts` | `runSenda` recibe `muertePermanente`. `parseSimArgs` admite, además de los cinco posicionales, `--modo=permanente\|clasico\|ambos` (por defecto `ambos`) cualquier número de `--set ruta=valor` (misma sintaxis de ruta que las ascensiones; valor numérico) y `--hilos=N` (entero de 1 en adelante; por defecto, los núcleos menos uno, como hoy). `apps/sim` aplica los `--set` sobre una copia de la configuración antes de validar con `parseSendaConfig`. `ronda` admite `1`, `2` y `3` (de v2). Salida: `tests/results/senda-balance/<fecha>-v2-r<ronda>-<modo>.json` y `.md` | `--set` con una ruta que no existe o un valor no numérico, o `--hilos` que no es un entero positivo: error claro y código de salida distinto de 0; el informe con `--hilos=1` y con `--hilos=2` es idéntico byte a byte | TC-648, TC-649 [alternativo] |
| S1-03 Informe v2 (parte 1) | `bots/informe.ts`, `test/bots-informe*.test.ts` | `ResumenSenda` y `BatallaResumida` con lo de ESP-010 §8.3 que ya es medible: por batalla, UT, tramos, luz, participación por unidad, bajas propias; por senda, modo, ascensos con su batalla, plazas compradas y su tramo, unidades reclutadas, muertes con su parada, provisiones ingresadas, gastadas por concepto y sobrantes, días. `FilaIndicador` con `numero`, `nombre`, `objetivo` (por modo), `valor` y `cumple`. Indicadores de esta ronda: 1 a 9, 13, 14, 18 a 26 y 28 a 31 (el 27 compara «ancho» y «alto», que llegan en R2). Los demás aparecen como «no medido en R1». Entre los datos «vigilados» (sin objetivo): paradas recorridas, batallas y UT de batalla totales por senda ganada, que es lo más cercano a la duración de una senda que puede dar el simulador | Sobre tres sendas construidas a mano (con `fakeOutcome`), cada métrica da el valor esperado; el informe en los dos modos tiene 34 filas | TC-650 (métricas por senda), TC-651 (métricas por batalla y participación), TC-652 (forma del informe y determinismo entre dos ejecuciones) |
| S1-04 Calibración parcial | `content/data/senda.json` | Pasos 1 y 1b de ESP-012 §9: experiencia (indicadores 21 a 24; incluye el coste y la experiencia de los dos encuentros de entrenamiento) y reloj (14 y 30). No intentes cumplir los indicadores de rivales en esta ronda: son los rivales de v1 | Tabla con línea base (1 000 sendas) y configuración final; los indicadores 21 a 24, 14 y 30 en objetivo o explicados | TC-653 (humo: 20 sendas por política y modo con la configuración final, sin errores) |

TC-654 a TC-656: reserva.

## 5. Ronda 2 (TC-750..764)

Se te lanza con N y U de R2 fusionados en la rama de ronda, en paralelo con la parte 1 de C (usa `--hilos=2`). Si tus notas traen rojos heredados (regla cerrada 15), empieza por ellos.

| Tarea | Ficheros | Qué hacer | Hecho cuando | Casos |
|---|---|---|---|---|
| S2-01 Políticas | `bots/politicas.ts` | Relevo entre asaltos; elección de parada con `Llegada.rival` (`cauto` evita una parada con `avisos` que incluya `superioridad` si tiene unidades por debajo del 50 %); luz v2; políticas `ancho`, `alto` y `nocturno` | Cada política nueva hace lo que dice §3 en una senda construida para ello | TC-750 (`ancho`), TC-751 (`alto`), TC-752 (`nocturno`), TC-753 (relevo) |
| S2-02 Métricas de batalla | `bots/informe.ts`, `bots/runSenda.ts` | Por batalla, con los eventos de dominio: unidades y coste de cada bando (`armyCost` sobre `rivalCatalog`), plantilla, asaltos, golpes por baja, bajas de un solo golpe, bando de la primera baja; Sentencia: batallas con portador, muertes por Sentencia, derrotas en las que causó la primera baja | Sobre una batalla construida a mano, cada métrica da el valor esperado | TC-754, TC-755 (Sentencia) |
| S2-03 Duelo de luz | `bots/duelo.ts`, `apps/sim/src/senda.ts` | El duelo se lanza en élites y jefes (no en la primera batalla de cada acto), día frente a noche; ventaja de las compañías crepusculares: crepúsculo frente a la media de día y noche. Se da en puntos de victorias y como cociente de derrotas | — | TC-756 |
| S2-04 Informe completo | `bots/informe.ts` | Los 34 indicadores con el objetivo de cada modo (columna «Modo clásico, si difiere» de ESP-010 §8.1), más los vigilados (malos encuentros, reparto de botín, batallas atascadas, días perfectos, reparto de plantillas y los tres topes de Sentencia) | 34 filas numeradas en cada modo | TC-757, TC-758 [alternativo] (grupo sin sendas ganadas: los indicadores «por senda ganada» salen como «sin datos», no como 0) |
| S2-05 Calibración | `content/data/senda.json` | Pasos 2 a 5 de ESP-012 §9, en ese orden y con sus barridos de partida. Para el paso 2 (duelos), usa `--set` y la primera batalla con un rival de plantilla fija | Tabla por paso: línea base, iteraciones y configuración final; lista de ajustes | TC-759 (humo con la configuración final) |

TC-760 a TC-764: reserva.

## 6. Ronda 3 (TC-800..811)

Dos partes (BRIEF-ORQUESTACION §2.3). La parte 1 se fusiona en la rama de ronda antes de lanzar al carril N; la parte 2 se lanza con N de R3 fusionado, en una rama nueva (la crea la sesión orquestadora con el siguiente sufijo libre), y su orden es S3-04, S3-05 y S3-03.

| Tarea | Parte | Ficheros | Qué hacer | Hecho cuando | Casos |
|---|---|---|---|---|---|
| S3-01 Calibración completa | 1 | `content/data/senda.json` | Pasos 6 y 7 de ESP-012 §9 y vuelta a los anteriores si algún indicador ha salido de rango. Confirmación con 1 000 sendas por política, compañía y modo | Los 34 indicadores en objetivo en el modo permanente, o el protocolo de «si no converge» | TC-800 (humo), TC-801 (las seis compañías con todos los desbloqueos) |
| S3-02 Ascensiones | 1 | `apps/sim/src/senda.ts`, `bots/informe.ts` | Ascensiones 0 a 7 con 300 sendas: efecto de cada una (indicador 33) | Cada ascensión baja las sendas ganadas entre 2 y 8 puntos, o se propone el cambio | TC-802 |
| S3-04 Enseñanzas de rival | 2 | `bots/politicas.ts`, `bots/informe.ts`, `content/data/senda.json` (`rivales.ensenables`) | Paso 8 de ESP-012 §9. (a) Duelos: cada pieza candidata de ESP-010 §4.9 enseñada a una unidad de La Guardia frente a la enseñanza base de su tipo; entra en la lista final la que quede entre la más floja y la más fuerte de su tipo, con su `recargo`. (b) Las políticas valoran una enseñanza de rival como una enseñanza de su tipo. (c) Métrica: veces ofrecida y elegida por pieza; sendas ganadas con y sin alguna | Uso de cada pieza entre el 5 y el 35 %; ventaja de 8 puntos como máximo; los indicadores 1 a 4 siguen en objetivo | TC-804, TC-805 |
| S3-05 Recalibración de cierre | 2 | `content/data/senda.json` | Paso 9 de ESP-012 §9. El carril N ha cambiado reglas **después** de tu calibración de la parte 1: los apoyos que cubren ya participan (`experiencia.participaApoyo: true`, N3-02) y hay enseñanzas de rival (N3-03 y S3-04). Mide los 34 indicadores y los dos de enseñanzas de rival con 1 000 sendas por política, compañía y modo. Si sale de objetivo alguno de 21 a 25, vuelve al paso 1; si alguno de 1 a 4, al paso 7; si alguno de 26 a 29, al paso 5; como mucho dos vueltas. Si tras una vuelta al paso 1 los indicadores 21 a 25 siguen fuera, pon `experiencia.participaApoyo` a `false`, anótalo como ajuste y vuelve a medir | Tabla «antes de N3 / después de N3 / final» de los 34 indicadores en los dos modos; todos en objetivo, o el protocolo de «si no converge» | TC-806 (humo con la configuración final y `participaApoyo` en su valor final) |
| S3-03 Informe final | 2 | — | Después de S3-05. Informe con 1 000 sendas en los dos modos; texto propuesto para la versión final de DEC-074 (qué números quedan y qué indicadores no cumplen); tres semillas representativas para que Miki las juegue, con el resumen de lo que hizo «cauto» en cada una | Tabla final en tu anexo | TC-803 (determinismo del informe final) |

TC-807 a TC-811: reserva.

## 7. Anexos de tu informe

- La tabla final de indicadores en los dos modos (objetivo, valor, cumple).
- La lista de ajustes (parámetro, antes, después, indicador).
- Orden exacta con la que se generó el informe y **ruta de cada fichero de informe** (`tests/results/senda-balance/<fecha>-v2-r<ronda>-<modo>.json` y `.md`). Esa carpeta no está en git: no la borres ni la limpies al terminar; la sesión orquestadora la copia a `senda-base` antes de retirar tu worktree (BRIEF-ORQUESTACION §2, paso 7).
- En R3: las tres semillas para Miki y el texto propuesto para DEC-074.
