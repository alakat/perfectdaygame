---
id: TC-024
type: test
title: "Cliente: LocalConnection, registro de combate, pila visible y proyección (unitarios)"
status: vigente
tags: [test, f2, unitario, happy-path, error-path]
relations:
  traces_to: [HU-032, HU-033, HU-037, REQ-060, REQ-061, REQ-064, REQ-030]
---

# TC-024 — Cliente: LocalConnection, registro de combate, pila visible y proyección (unitarios)

- **Tipo:** camino feliz y error
- **Nivel:** Unitario (Vitest, proyecto `client`)
- **Data set:** Catálogo migrado y mapa `original-10x10` de `packages/content/data`; ejércitos espejo (soldado, arquero, lancero, goliath, curandero) con semillas fijas 3, 5, 7 y 11; un golpe sintético de 121 PV con crítico y con roce.
- **Pasos:** `pnpm test` (fichero `apps/client/test/client.test.ts`).
- **Resultado esperado:** LocalConnection emite exactamente los eventos y el estado de `step()`; rechaza con el motivo del núcleo (`FUERA_DEL_CAMPO`, `NO_ES_SU_ACTIVACION`), con `NO_ES_TU_TURNO` en el turno de la IA y con `RECHAZO_DE_PRUEBA` cuando se configura, sin tocar el estado; una partida IA contra IA por LocalConnection termina con ganador y es determinista; resaltados = `reachableCells`/`attackTargets`; un clic fuera de lo resaltado no produce intención; el registro muestra «121 PV de daño ¡crítico!» y «(roce)», nunca 1,21; la pila lista 5 sucesos ordenados y distingue el ataque preparado; las proyecciones cenital e isométrica son reversibles; la cola de animaciones es serie y avisa al quedar ociosa.
- **Ejecución:** `pnpm test` (resultados en `tests/results/unit.json`; registros de ejemplo en `tests/evidence/<fecha>/TC-024/`).
