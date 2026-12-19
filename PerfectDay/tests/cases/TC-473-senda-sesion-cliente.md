---
id: TC-473
type: test
title: "La Senda en el cliente: adaptador, sesión, guardado, unidad más valiosa y reloj"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-043, ESP-009, ESP-012]
  implemented_by: [apps/client/test/senda.test.ts]
  related: [DEC-054, DEC-065, DEC-044, DEC-137]
---

# TC-473 — La Senda en el cliente: adaptador, sesión, guardado, unidad más valiosa y reloj

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario:** [[HU-043]]
- **Datos de prueba:** contexto real del cliente (`sendaContext()`: catálogo, mapas empaquetados y senda.json); sendas con semillas 4242, 7, 99 y 1000 a 1019 repartidas entre las compañías sin desbloqueo (las bloqueadas las rechaza `createRun`); almacenamiento en memoria, nulo, uno que lanza al escribir y otro que lanza al leer.
- **Pasos:** crear la LocalConnection con `sendaConnectionOptions(battleSetup)` y una unidad herida; aplicar acciones sin almacenamiento y con cuota agotada; resolver dos veces la misma batalla; jugar 20 batallas con playBattle; dar formato al reloj en tramos (`formatMomento`) en cada cambio de franja y de día, con los tramos por franja leídos de la configuración.
- **Resultado esperado:** los PV iniciales de la partida son los de la compañía y los atributos de los dos bandos son los de battleSetup; sin almacenamiento o con cuota agotada la senda avanza y se informa de que no guarda; los guardados rotos o de otra configuración no se cargan; la segunda resolución no cambia nada; mostValuable coincide con battleReport().mvp.A en las 20 batallas; «Día N · Franja · tramo K» coincide con cada franja y cambio de día (v2: el reloj va en tramos, sin horas), y la semilla solo admite enteros de 0 a 4 294 967 295.
- **Evidencia:** `tests/evidence/<fecha>/TC-473/`: `adaptador.json`, `sesion-sin-guardado.json`, `resolver-dos-veces.json`, `unidad-mas-valiosa.json`, `formato-reloj-tramos.json`.
- **Cambio (DEC-137):** la senda se guarda en `perfectday.senda.run.v3`; una guardada en `perfectday.senda.run.v2` (con plazo y vigilia) se descarta al abrir La Senda, con su batalla en curso y el aviso de senda descartada (evidencia `descarte-run-v2.json`).
