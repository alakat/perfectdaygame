---
id: PLAN-015A
type: doc
title: "Plan de implementación 015a: fichas cerradas, senda sin plazo ni vigilia y catálogo de reliquias"
status: vigente
tags: [plan, senda, eventos, reloj, plazo, vigilia, reliquias]
relations:
  traces_to: [ESP-015, DEC-137, DEC-139, DEC-140, DEC-141]
  refines: [ESP-015]
  implemented_by: [packages/senda/src, packages/content/src/senda.ts, packages/content/data/senda.json, apps/client/src/ui/senda, okf/plan/senda/eventos]
---
# Plan 015a — Fichas cerradas, senda sin plazo ni vigilia y catálogo de reliquias

> **Para agentes:** sub-skill obligatoria: superpowers:subagent-driven-development (recomendada) o
> superpowers:executing-plans. Los pasos usan casillas (`- [ ]`). Antes de tocar nada, lee
> `decisions/INDEX.md` y las DEC citadas; reporta cualquier decisión nueva para registrarla.

**Objetivo:** dejar las 55 fichas de eventos cerradas y exportables, quitar del juego el plazo y la
vigilia, y añadir al catálogo las reliquias nuevas cuyos efectos no dependen del motor de eventos ni del
mapa nuevo.

**Arquitectura:** cambios sobre el código actual. Las fases 2 a 5 de ESP-015 (motor de eventos, efectos
nuevos, mapa por pisos, interfaz y calibrado) van en los planes 015b, 015c y 015d, que se escriben al
terminar este.

**Tecnología:** TypeScript, pnpm, Zod (`packages/content`), Vitest, Playwright, Python 3.14
(`/opt/homebrew/bin/python3.14`) para las herramientas de `okf/`.

**Especificación:** `okf/plan/ESP-015-motor-de-eventos-y-senda-sin-plazo.md` (§2, §3 y §9).

## Restricciones globales

- Núcleo puro y determinista (DEC-054): ningún `Math.random`; todo sorteo, con `rngFor(seed, …)`.
- Todo en datos (DEC-005): reglas nuevas, en `senda.json` y su esquema Zod.
- La interfaz no calcula reglas (DEC-079).
- El código afectado lleva el comentario `// DEC-137`, `// DEC-141`, etc.
- Casos de test nuevos desde TC-1417, un `.md` por caso en `tests/cases/` (type: test, `traces_to`,
  `depends_on` a su dataset). Evidencias en `tests/evidence/<fecha>/<TC>/` con `evidence()` de
  `packages/senda/test/support.ts`.
- Nada de commits sin permiso de Miki: el paso «Commit» de cada tarea significa «dejar listo y pedir
  permiso», agrupando si Miki lo prefiere.
- Textos en español, sin cruces en arte ni lore (DEC-131).

## Foco de revisión

1. **Partidas guardadas** con el formato anterior (traen `ultimaAcampada`, `refuerzosPlazo`, sucesos de
   plazo y vigilia en la crónica): deben rechazarse limpiamente con el error de versión, sin excepción.
   Prueba en la tarea 4.
2. **Agotamiento** puesto por un evento o por los sorteos «al azar»: debe aplicarse y caducar como
   cualquier aflicción (2 batallas), y no duplicarse. Prueba en la tarea 3.
3. **Ascensiones**: con la 1 cambiada, ninguna ascensión debe apuntar a una ruta de configuración que ya
   no existe. Prueba en la tarea 2.
4. **Reliquias fuera de sorteo** (Metal especial y las de Tier A y S): nunca deben salir en el mercado ni
   en sorteos de reliquia «al azar». Prueba en la tarea 9.
5. **Sudario de Santa Irsa** con una unidad que cae en muerte permanente: no recibe cicatriz y la caída
   sigue su curso normal. Prueba en la tarea 10.

---

## Fase 0 — Fichas cerradas

### Task 1 — Tarea 1: Volcar la validación de Miki a las fichas

**Ficheros:**
- Modificar: `okf/plan/senda/eventos/encuentros.json`, `encuentros-2.json`, `encrucijadas-1.json`,
  `encrucijadas-2.json`, `encrucijadas-3.json`
- Crear: `okf/plan/senda/eventos/encrucijadas-4.json` (las 2 de Miki)
- Modificar: `okf/plan/senda/eventos/tools/eventos.py`

**Interfaces:**
- Produce: fichas con `estado` (`aprobado` | `cambiar` | `descartado`) y efectos coherentes con el texto;
  `eventos.py validar` pasa con 55 fichas vivas.

- [ ] **Paso 1:** descargar las 56 fichas de la web (`db_query` sobre la colección `encuentros`, `v == 2`)
  a `okf/plan/senda/eventos/respaldo-web-2026-12-19.json`.
- [ ] **Paso 2:** fusionar en los JSON los campos que Miki editó (texto, nombre, opciones, resultados,
  probabilidades, tono, estado) y crear `encrucijadas-4.json` con `nuevo_mxu8t7ak` (id
  `mina_abandonada`) y `nuevo_mxu97e2f` (id `la_artesania_de_dunna`). `procesion_de_los_desenterrados`
  queda con `estado: "descartado"` y fuera del reparto.
- [ ] **Paso 3:** rehacer los efectos para que digan lo mismo que el texto, con estos valores:

  | Ficha | Efectos |
  |---|---|
  | `el_patio_de_brisa`, asalto | 60 % `experiencia 15 elegida`; 30 % `experiencia 10 elegida`; 10 % `nivel {a: azar}` (nuevo) |
  | `el_favor_de_dunna` | patio: `ensenanza tipo arma entre [axe, blade, spear]`; pared: `reliquia dar tier C`; leyenda: `marca {id: "leyenda_dunna"}` (nuevo) |
  | `mina_abandonada` | op1 coste `reloj 3`, tirada 75 % `provisiones 15` / 25 % nada; op2 sin efectos; op3 `condiciones [{marca: leyenda_dunna}]`, `oculta`, tirada 75 % `reliquia dar id metal_especial` / 25 % `reloj 5` |
  | `la_artesania_de_dunna` | `aparicion: "forzada"`, `condiciones [{tieneReliquia: metal_especial}]`; op1 `reliquia quitar id metal_especial` + `legendario arma elegida`; op2 igual con `armadura` |
  | `la_bendicion_de_ysolde` | op1 y op2 `condiciones` de cicatriz negativa o maldición; si no se cumplen, efecto alternativo `invitado {unidad: hermana_ysolde, batallas: 2}`; op3 `invitado` |
  | `lobos` | tercer resultado 15 % `reclutar {unidad: lobo_mitico, especial: true}`, sustituido por el primero si la compañía está llena |
  | `sacos_rajados` | 50 % −10; 45 % −15; 5 % `provisiones "todas"` |
  | `fiebres_del_pantano` | 45 % Fiebre a una; 55 % Fiebre a tres y `herir 0.1 base actual` a esas tres |
  | `ladrones`, perseguir | `coste: modificadorSiguiente emboscada`, sin tirada |
  | `tablas_del_molinero` | 55 % `ruta cambiarParada batalla`; 45 % `reloj 5` |
  | `la_recua_de_piedralba` | se quita la opción de ruta |

  Las probabilidades que Miki cambió en `la_calavera_que_mira`, `manos_frias_en_la_carga` y `lobos` se
  conservan tal cual.
- [ ] **Paso 4:** ampliar `eventos.py validar`: admite los kinds nuevos `nivel`, `marca`, `invitado`,
  `legendario`, `provisiones` con `"todas"`, `herir` con `base`; admite `condiciones`, `oculta` y
  `aparicion`; excluye las fichas descartadas del reparto por tono; comprueba que todo resultado suma
  100.
- [ ] **Paso 5:** ejecutar `cd okf/plan/senda/eventos && /opt/homebrew/bin/python3.14 tools/eventos.py validar`.
  Esperado: `55 fichas … VALIDACIÓN: OK`.
- [ ] **Paso 6:** pedir permiso para el commit del diseño de eventos (ESP-014, ESP-015, DEC-131..141,
  fichas, web, arte).

### Task 2 — Tarea 2 (en paralelo con la fase 1): Arte pendiente y web

**Ficheros:** `okf/arte/assets/inventario/eventos.json`, `okf/plan/senda/eventos/web/`

- [ ] **Paso 1:** reescribir el prompt de `cepos_para_lobos` (cepo armado, abierto, semioculto en la
  hojarasca, sin haber saltado) y crear prompt, estilo y checklist de `mina_abandonada` (mina vieja
  abandonada por no rentar, con un pequeño sol velado escondido pero visible) y `la_artesania_de_dunna`
  (Dunna forjando un metal mate en la fragua, sin brillo celestial).
- [ ] **Paso 2:** `eventos.py inventario` y lanzar el pipeline (`pipeline.py --n 4`, grupo `eventos`)
  con python 3.14, desligado con `nohup`.
- [ ] **Paso 3:** `eventos.py imagenes`, `eventos.py db` y republicar la web (`publish_files`, modo
  patch). Esperado: 57 imágenes, faltan 0.

---

## Fase 1 — Quitar el plazo y la vigilia (DEC-137)

### Task 3 — Tarea 3: Datos y esquema sin plazo ni vigilia

**Ficheros:**
- Modificar: `packages/content/src/senda.ts` (tipo `SendaConfig.reloj` l. 74-81, zod l. 764-766,
  validación l. 1170)
- Modificar: `packages/content/data/senda.json` (`reloj.plazo`, `reloj.recargo`, `reloj.vigilia`,
  `puntuacion.tramoDeMargen`, `puntuacion.tramosDeMargenMax`, ascensión 1)
- Modificar: `packages/senda/src/effects.ts:596-600`
- Test: `packages/content/src/senda.test.ts`, `packages/senda/test/afflictions.test.ts`

**Interfaces:**
- Produce: `SendaConfig.reloj` sin `plazo`, `recargo` ni `vigilia`; `Puntuacion` sin `tramoDeMargen` ni
  `tramosDeMargenMax`.

- [ ] **Paso 1: tests que fallan.**
  - `TC-1417 el esquema rechaza reloj.plazo, reloj.recargo y reloj.vigilia`: un `senda.json` con
    cualquiera de esas claves no valida (strictObject).
  - `TC-1417 ninguna ascensión apunta a una ruta inexistente`: para cada ajuste de cada ascensión, la
    ruta existe en la configuración.
  - `TC-1418 agotamiento entra en el sorteo de aflicción al azar`: con semillas de 0 a 199, el efecto
    `afliccion poner azar` pone `agotamiento` al menos una vez.
- [ ] **Paso 2:** ejecutar `pnpm vitest run packages/content packages/senda/test/afflictions.test.ts`.
  Esperado: fallan los tres.
- [ ] **Paso 3:** quitar las claves del tipo, del esquema y de los datos; quitar el filtro de la
  vigilia en `effects.ts`; ascensión 1 pasa a:
  `{"nivel": 1, "name": "Ascensión 1", "description": "Los rivales se refuerzan más deprisa cada día.", "ajustes": [{"ruta": "rivales.escaladoPorDia", "op": "sumar", "valor": 0.01}]}`
  (decisión mía, a confirmar con Miki; sustituye a la propuesta «noches más largas», que pedía cambiar
  el reloj antes del plan 015d).
- [ ] **Paso 4:** ejecutar los mismos tests. Esperado: pasan. `pnpm typecheck` falla en `packages/senda`
  y en el cliente: lo arreglan las tareas 4 a 6.

### Task 4 — Tarea 4: Motor sin plazo ni vigilia

**Ficheros:**
- Modificar: `packages/senda/src/clock.ts` (borrar `deadline`, `deadlineReinforcements`,
  `awakeStretches`, `inVigil`), `core.ts:26-45` (`advanceClock` sin `plazoVencido` ni
  `vigiliaIniciada`; se quita la opción `sinVigilia`), `attrs.ts:72-128` (`afflictionEffects` sin
  vigilia; `AjusteAtributo.causa` sin `"vigilia"`), `rival.ts:322-336` (sin refuerzos del plazo;
  `RivalPendiente.refuerzosPlazo` fuera), `stops.ts` (`Llegada.refuerzosPlazo`, `terminaVigilia`),
  `run.ts:539-570` (`completeRest` sin `ultimaAcampada` ni `vigiliaTerminada`), `prevision.ts:21-52`
  (sin `entraEnVigilia` ni `enVigilia`), `score.ts:30-70, 114-156` (sin `tramosDeMargen`; senda perfecta
  sin plazo; guardado sin `ultimaAcampada`; versión de guardado nueva), `fuentes.ts:35`, `types.ts`
  (l. 76, 99, 130, 293, 302-303, 508), `index.ts:69-72`
- Test: `packages/senda/test/v2-reloj.test.ts`, `clock.test.ts`, `rest.test.ts`, `save.test.ts`,
  `v2-guardado.test.ts`, `rivals.test.ts`, `ola4-prevision.test.ts` y los demás de la lista de ESP-015 §3

**Interfaces:**
- Consume: la configuración de la tarea 3.
- Produce: `advanceClock(ctx, run, tramos, causa, ev, opts?: { sinCierre?: boolean }): RunState`;
  `Puntuacion` sin `tramosDeMargen`; `RunState` sin `ultimaAcampada`; `RunEvent` sin `plazoVencido`,
  `vigiliaIniciada` ni `vigiliaTerminada`; clave de guardado `perfectday.senda.run.v3`.

- [ ] **Paso 1: tests que fallan.**
  - `TC-1419 avanzar el reloj 400 tramos no emite plazoVencido ni vigiliaIniciada`: los sucesos de
    `advanceClock` solo son `relojAvanzado` y los de cierre de día.
  - `TC-1419 ninguna llegada lleva refuerzos por retraso`: con `reloj = 1000`, el rival de una batalla
    tiene las mismas unidades que con `reloj = 0` y la misma semilla, salvo las del escalado por día.
  - `TC-1420 la puntuación no tiene línea tramoDeMargen y la senda perfecta no mira el reloj`.
  - `TC-1421 un guardado v2 con ultimaAcampada se rechaza con VERSION_DISTINTA` (o el código de error
    que ya use `parseRun` para versión; si no existe, se añade `VERSION_DISTINTA`).
- [ ] **Paso 2:** `pnpm vitest run packages/senda`. Esperado: fallan los nuevos y los antiguos de plazo
  y vigilia.
- [ ] **Paso 3:** borrar el código de la lista. Los tests antiguos que solo prueban plazo o vigilia se
  borran; los que lo mezclan con otra regla se reescriben sin esa parte. Su `.md` en `tests/cases/`
  pasa a `status: obsoleto` con la línea «Retirado por DEC-137».
- [ ] **Paso 4:** `pnpm vitest run packages/senda && pnpm --filter @perfectday/senda typecheck`.
  Esperado: todo en verde.

### Task 5 — Tarea 5: Bots e informes sin plazo ni vigilia

**Ficheros:** `packages/senda/src/bots/politicas.ts` (l. 237-241, 627, 644, 894, 1077-1085),
`bots/informe.ts` (las líneas de plazo y tramos en vigilia), `bots/index.ts`, `apps/sim/src/*`
- Test: `bots-informe.test.ts`, `bots-cauto.test.ts`, `bots-politicas-senda.test.ts`

- [ ] **Paso 1:** test `TC-1422 el informe de bots no tiene columnas de plazo ni de vigilia y 20 sendas
  del bot cauto terminan sin error`.
- [ ] **Paso 2:** ejecutarlo. Esperado: falla.
- [ ] **Paso 3:** quitar de las políticas las decisiones por plazo y vigilia (el bot cauto descansa por
  vida, no por vigilia) y del informe las columnas.
- [ ] **Paso 4:** `pnpm vitest run packages/senda/test/bots-*`. Esperado: verde.

### Task 6 — Tarea 6: Interfaz sin plazo ni vigilia

**Ficheros:** `apps/client/src/ui/senda/Cabecera.tsx` (l. 35-36, 65-101, 149-215, 371-372),
`Mapa.tsx` (l. 866-873, 1043-1180, 1422-1435, 1463), `AvisosMarcha.tsx:34-49`, `Compania.tsx:247-254,
425-454`, `Batalla.tsx:617-625, 1660`, `comun.tsx:303-304`, `Fases.tsx:927, 1067, 1108-1402`,
`ElegirCompania.tsx:101, 335-336`, `EnciclopediaSenda.tsx`, `Parte.tsx`, `SendaScreen.tsx`;
`apps/client/src/game/senda/{parte,recursos,reglasSenda,avisosMarcha,cronicaTextos,format,tras}.ts`,
`game/ayuda.ts:133`, `art/ui.ts` (iconos `ui.tiempo.plazo`, `ui.tiempo.vigilia`),
`game/senda/storage.ts:18`
- Test: `apps/client/test/ola4-senda-avisos.test.ts`, `ola4-enciclopedia.test.ts`,
  `exp-cartucho-pendientes-senda.test.ts`, `senda.test.ts`; E2E `tests/e2e/v2-senda-cabecera.spec.ts`,
  `ola3-senda-mapa.spec.ts`, `senda2-ajustes.spec.ts`, `exp-cartucho-pendientes-senda.spec.ts`,
  `exp-ola1-senda.spec.ts`, `v2-senda-mercado.spec.ts`, `ola4-senda-avisos.spec.ts`,
  `ola3-senda-noche.spec.ts`, `v2-senda-previa.spec.ts`, `ola3-senda-cronica.spec.ts`,
  `ola3-senda-paradas.spec.ts`

**Interfaces:** consume la tarea 4. La cabecera enseña el dial de franja y el número de día; nada más del
reloj.

- [ ] **Paso 1:** E2E `TC-1423 la cabecera de la senda no enseña plazo ni vela`: en una senda nueva no
  existen `[data-testid=senda-plazo]`, `senda-despierto` ni `senda-vigilia`, y sí el dial de franja.
  Captura de pantalla como evidencia.
- [ ] **Paso 2:** test de cliente `TC-1424 reglas, ayuda y enciclopedia no nombran el plazo ni la
  vigilia`: ningún texto generado por `reglasSenda.ts`, `ayuda.ts` y la enciclopedia contiene «plazo»
  ni «vigilia» (los textos del borrador en línea, `DraftConnection` y `lobby.ts`, no son de la senda y
  no se tocan).
- [ ] **Paso 3:** ejecutar ambos. Esperado: fallan.
- [ ] **Paso 4:** quitar los elementos de la lista; el descanso deja de preguntar «¿aunque venza el
  plazo?»; el cierre de senda deja «Plazo cumplido» y el margen; la clave de guardado pasa a
  `perfectday.senda.run.v3`. Los iconos se quedan en el atlas pero salen de `ui.ts`.
- [ ] **Paso 5:** `pnpm typecheck && pnpm vitest run apps/client && pnpm e2e -g "senda"`. Esperado:
  verde. Los E2E antiguos que solo probaban plazo o vigilia se borran y su `.md` pasa a obsoleto.

### Task 7 — Tarea 7: Documentación de la retirada

**Ficheros:** `GLOSARIO.md`, `decisions/DEC-065-*.md`, `DEC-125-*.md`, `DEC-112-*.md`, `INDEX.md`,
`okf/plan/ESP-008`, `ESP-010`, `ESP-011`, `ESP-012`, `ESP-014`

- [ ] **Paso 1:** DEC-112 pasa a `sustituida` por DEC-137; DEC-065 y DEC-125 siguen vigentes con una
  nota «plazo, recargo y vigilia retirados por DEC-137»; en el glosario, Plazo, Vigilia, Recargo del
  plazo pasan a «retirado»; Senda perfecta pierde la condición del plazo; Agotamiento, aflicción
  corriente.
- [ ] **Paso 2:** en las ESP citadas, una línea al principio de cada sección afectada: «Retirado por
  DEC-137».
- [ ] **Paso 3:** `/opt/homebrew/bin/python3.14 tools/validate_okf.py`. Esperado: `RESULTADO: OK`.
- [ ] **Paso 4:** `pnpm check` completo. Esperado: verde. Actualizar `tests/results/report.html`.
- [ ] **Paso 5:** pedir permiso de commit de la fase 1.

---

## Fase 1b — Catálogo de reliquias (DEC-141)

Alcance: las 19 piezas cuyos efectos se pueden aplicar ya. Quedan para planes posteriores las que
dependen del motor de eventos o del mapa nuevo: `candil_de_sebo`, `cascabel_roto`, `dados_de_hueso`,
`sombra_pegajosa` y `llave_del_carcelero` (plan 015b), `catalejo_del_ultimo_vigia` y el cambio del
Brasero (plan 015d), y las dos piezas legendarias (plan 015c, porque tocan el núcleo del daño).

### Task 8 — Tarea 8: Tier y efectos de reliquia nuevos en el esquema

**Ficheros:**
- Modificar: `packages/content/src/senda.ts` (tipo `ClaseReliquia` l. 27; `efectoReliquia` l. 651-673;
  lista de reliquias l. 980-996)
- Modificar: `packages/content/data/senda.json` (`tier: "B"` en las 32 actuales)
- Test: `packages/content/src/senda-v2.test.ts`

**Interfaces:**
- Produce:
  - campo obligatorio `tier: "C" | "B" | "A" | "S"` y opcional `encargo: true` en cada reliquia;
  - familia nueva `"mercado"`;
  - efectos `{kind: "precioMercado", factor}`, `{kind: "quitaAfliccionTrasBatalla", cantidad}`,
    `{kind: "afliccionAlEmpezar", afliccion, luz?}` y `{kind: "sinCicatrices"}`.

- [ ] **Paso 1:** test `TC-1425 las reliquias traen tier y el esquema admite los efectos nuevos`:
  las 32 actuales son `tier: "B"`; una reliquia sin `tier` no valida; una con `encargo: true` y `efectos: []`
  valida solo si `encargo` es verdadero (el resto exige `min(1)`); `afliccionAlEmpezar` exige una
  aflicción existente.
- [ ] **Paso 2:** ejecutarlo. Esperado: falla.
- [ ] **Paso 3:** ampliar tipo y esquema; añadir `tier` a los datos; añadir `"precioMercado"` a la
  unión de `relicFactor` (`clock.ts:105-114`).
- [ ] **Paso 4:** ejecutarlo. Esperado: pasa.

### Task 9 — Tarea 9: Sorteos y mercado por Tier

**Ficheros:** `packages/senda/src/market.ts` (oferta de reliquias, l. 190-210; precios l. 157 y 253),
`effects.ts` (`gainRelic` y `resolveVisible`, sorteos `reliquia azar` y `pacto azar`)
- Test: `packages/senda/test/market.test.ts`, `relics.test.ts`

**Interfaces:**
- Produce: `relicPool(ctx, run, filtro: { clase: ClaseReliquia; tiers: readonly Tier[] }): string[]`
  en `market.ts`, que excluye las de `encargo`, las que la compañía ya tiene y las de otra clase.

- [ ] **Paso 1: tests.**
  - `TC-1426 el mercado solo ofrece reliquias de Tier C y B y nunca de encargo`: 200 semillas, ninguna
    oferta de Tier A o S ni `metal_especial`.
  - `TC-1426 un sorteo de reliquia al azar nunca da Tier A, S ni de encargo`.
  - `TC-1427 con el Sello del barón y el Arca de la capataz, los precios del mercado bajan un 10 % y un
    15 % (producto 0,765), redondeando hacia arriba`.
- [ ] **Paso 2:** ejecutarlos. Esperado: fallan.
- [ ] **Paso 3:** implementar `relicPool`; usarlo en el mercado (`tiers: ["C", "B"]`) y en los sorteos
  «azar» de `effects.ts`; multiplicar todos los precios del mercado por `relicFactor(…, "precioMercado")`.
- [ ] **Paso 4:** ejecutarlos. Esperado: pasan.

### Task 10 — Tarea 10: Efectos de reliquia nuevos en batalla y cicatrices

**Ficheros:** `packages/senda/src/battle.ts` (tras la cura de l. 702; inicio de batalla),
`effects.ts` y `core.ts` (`addScar`)
- Test: `packages/senda/test/relics.test.ts`

**Interfaces:** consume el esquema de la tarea 8.

- [ ] **Paso 1: tests.**
  - `TC-1428 quitaAfliccionTrasBatalla quita una aflicción a una unidad al azar que la tenga al ganar`;
    sin unidades afligidas no hace nada; al perder no actúa.
  - `TC-1428 afliccionAlEmpezar con luz noche pone Deslumbrada a una unidad al azar al empezar una
    batalla de noche y a ninguna de día`; el sorteo usa `rngFor(seed, "reliquia", paradaId, relicId)`.
  - `TC-1429 con sinCicatrices, addScar no añade cicatriz` (muerte permanente: la unidad caída no
    recibe cicatriz y el resto de la caída se aplica igual).
- [ ] **Paso 2:** ejecutarlos. Esperado: fallan.
- [ ] **Paso 3:** implementar los tres efectos.
- [ ] **Paso 4:** ejecutarlos. Esperado: pasan.

### Task 11 — Tarea 11: Las 19 piezas en los datos, con iconos

**Ficheros:** `packages/content/data/senda.json` (reliquias), `okf/arte/assets/inventario/iconos.json`,
`apps/client/src/art/` (registro de iconos)
- Test: `packages/content/src/senda-v2.test.ts`, `packages/senda/test/relics.test.ts`

Datos (ESP-015 §9; `soloModo` y `familia` a criterio del implementador, coherentes con las existentes):

| Id | Tier | Clase | Efectos |
|---|---|---|---|
| `hebilla_de_laton` | C | reliquia | `atributo DEF +1 rangoMax 1` |
| `silbato_de_trampero` | C | reliquia | `atributo INI +1 clases [class.archer, class.assassin]` |
| `saquito_de_sal` | C | reliquia | `atributo RES +1 todas luz noche` |
| `odre_remendado` | C | reliquia | `curaTrasBatalla 0.05` |
| `zurron_de_buhonero` | C | reliquia | `provisionesPorBatalla 2` |
| `yesca_seca` | C | reliquia | `curaDescanso 1.25` |
| `sello_del_baron` | C | reliquia | `precioMercado 0.9` |
| `moneda_falsa` | C | maldicion | `provisionesPorBatalla -1` |
| `frio_en_los_huesos` | C | maldicion | `atributo RES -1 todas luz noche` |
| `diente_de_huargo` | B | pacto | `atributo ATQ +1 todas`, `atributo DEF -1 todas` |
| `vasija_sellada` | B | pacto | `atributo AM +1 todas`, `afliccionAlEmpezar deslumbrada luz noche` |
| `yelmo_del_vigia` | A | reliquia | `atributo DEF +1 todas` |
| `hoja_de_torrenegra` | A | reliquia | `atributo ATQ +1 rangoMin 2` |
| `lampara_de_santa_irsa` | A | reliquia | `sinPenaDeLuz diurna`, `sinPenaDeLuz nocturna` |
| `relicario_de_sal` | A | reliquia | `curaTrasBatalla 0.1`, `quitaAfliccionTrasBatalla 1` |
| `arca_de_la_capataz` | A | reliquia | `provisionesPorBatalla 6`, `precioMercado 0.85` |
| `metal_especial` | A | reliquia | ninguno; `encargo: true` |
| `corona_del_vigia` | S | reliquia | `plazas +1`, `atributo INI +1 todas` |
| `sudario_de_santa_irsa` | S | reliquia | `sinCicatrices` |

Los ids de clase (`class.archer`, `class.assassin`) se comprueban en el catálogo antes de escribirlos.

- [ ] **Paso 1:** test `TC-1430 el catálogo tiene 51 piezas (32 + 19) con los Tier de ESP-015 §9 y cada
  pieza nueva aplica su efecto`: un `it` por pieza que compruebe su efecto con la utilidad de la pieza
  existente equivalente (atributo, cura, provisiones, precio, aflicción, cicatriz, plazas).
- [ ] **Paso 2:** ejecutarlo. Esperado: falla.
- [ ] **Paso 3:** añadir las piezas; añadir los 19 iconos al inventario (`iconos.json`, celda por pieza,
  prompt con el estilo de los existentes) y generarlos con el pipeline; registrar los ids en el
  cliente.
- [ ] **Paso 4:** `pnpm check`. Esperado: verde. Casos TC-1417..TC-1430 con evidencia y
  `report.html` actualizado.
- [ ] **Paso 5:** actualizar la web «Estado de PerfectDay» con lo hecho y lo pendiente, y pedir
  permiso de commit.

---

## Planes siguientes

| Plan | Contenido (ESP-015) |
|---|---|
| 015b | Fase 2: motor de eventos (esquema, exportación `eventos.json`, tirada, objetivos, condiciones, cadenas) con los efectos existentes; las 5 reliquias de tirada y encuentro |
| 015c | Fase 3: efectos nuevos por familias, unidades Lobo mítico y Hermana Ysolde, piezas legendarias |
| 015d | Fases 4 y 5: mapa por pisos y caminos, reloj de luz, noche al raso, disparo de encuentros, Catalejo y Brasero, interfaz y calibrado con el simulador |
