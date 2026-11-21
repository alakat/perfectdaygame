---
id: TC-441
type: test
title: "Entradas no válidas de createRun y de parseSendaConfig"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-041, ESP-009]
  implemented_by: [packages/senda/test/create.test.ts, packages/content/src/senda.test.ts]
---

# TC-441 — Entradas no válidas de createRun y de parseSendaConfig

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-041]]
- **Datos de prueba:** senda.json real y siete copias alteradas (campo que falta, id repetido, referencia inexistente, franjas que no son exactamente alba, dia, ocaso y noche en ese orden —desordenadas, una de menos y una de más—, ajuste de luz sobre VIT); semillas fuera de rango; compañía y día no válidos; configuración con una unidad de luz.porUnidad que no está en el catálogo.
- **Pasos:** llamar a parseSendaConfig con cada fichero y a createRun con cada entrada.
- **Resultado esperado:** el fichero real pasa; cada alterado falla con un mensaje que empieza por la ruta del campo (las franjas, con `reloj.franjas` y «alba, dia, ocaso y noche»); createRun devuelve SEMILLA_INVALIDA, COMPANIA_DESCONOCIDA, DIA_INVALIDO y CONFIG_INVALIDA sin lanzar.
- **Evidencia:** `tests/evidence/<fecha>/TC-441/parse-senda-config.json`, `tests/evidence/<fecha>/TC-441/create-run-errores.json`.
