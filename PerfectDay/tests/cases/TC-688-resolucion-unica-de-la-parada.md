---
id: TC-688
type: test
title: "Resolución única de una parada de varios asaltos"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-050, HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-asaltos.test.ts]
  related: [DEC-065, DEC-066]
---

# TC-688 — Resolución única de una parada de varios asaltos

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-050]] y [[HU-052]]
- **Datos de prueba:** La Guardia con una cuarta unidad de prueba; jefe del acto 1 de la semilla 4; primer asalto de 35 UT en el que solo participa u1 y segundo de 47 UT en el que solo participa u4.
- **Pasos:** ganar los dos asaltos con resultados fabricados.
- **Resultado esperado:** un solo batallaResuelta con 82 UT y participantes u1 y u4; el reloj avanza battleStretches(82) una vez; experiencia de batalla para u1 y u4 (aunque u1 no luchara en el segundo); provisiones de batalla una vez; botín con esas participantes.
- **Evidencia:** `tests/evidence/<fecha>/TC-688/` (resolucion.json)
