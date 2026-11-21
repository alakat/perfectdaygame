---
id: TC-649
type: test
title: "Argumentos no válidos del simulador: error claro y salida distinta de 0"
status: vigente
tags: [test, error-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-args.test.ts]
---

# TC-649 — Argumentos no válidos del simulador: error claro y salida distinta de 0

- **Tipo:** camino de error
- **Nivel:** integración (vitest; lanza `apps/sim` como proceso)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, BRIEF-S §4, S1-02)
- **Datos de prueba:** `--set` sin `=`, sin ruta, sin valor o con valor no numérico; `--hilos` 0, 1.5 o texto; `--modo=mixto`; una opción desconocida; rutas de `--set` que no existen o que no llevan a un número (`reloj`, `reloj.recargo.unidad`, `reloj.marchas.9`); un `--set` que deja la configuración inválida (`reloj.tramosPorFranja=0`).
- **Pasos:** `parseSimArgs` y `aplicarSets` con cada caso; lanzar el simulador con una ruta inexistente, un valor no numérico, `--hilos=0` y la configuración inválida.
- **Resultado esperado:** `ok: false` con `ARGUMENTO_INVALIDO` y un mensaje que nombra la opción; el simulador escribe «Argumento no válido» en la salida de error, sale con código distinto de 0 y no deja ningún informe.
- **Evidencia:** `tests/evidence/<fecha>/TC-649/` (argumentos.json, simulador.json).
