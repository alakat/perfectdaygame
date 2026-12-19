---
id: TC-505
type: test
title: "Guardado de la configuración de R1"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [packages/senda/test/deploy.test.ts]
---

# TC-505 — Guardado de la configuración de R1

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** configuración de R1 reconstruida sobre la real (un acto, sin listas de R2); otro número de la configuración (economia.batalla) para CONFIG_DISTINTA.
- **Pasos:** guardar una senda de esa configuración y cargarla con la real.
- **Resultado esperado:** parseRun devuelve CONFIG_DISTINTA sin lanzar; con su propia configuración carga.
- **Evidencia:** `tests/evidence/<fecha>/TC-505/config-distinta.json`.
- **Cambio (DEC-137):** se retiró la parte de plazo, recargo y vigilia; el resto del caso sigue vigente.
