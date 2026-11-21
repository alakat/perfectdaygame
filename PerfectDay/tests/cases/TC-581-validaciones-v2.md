---
id: TC-581
type: test
title: "Validaciones nuevas del esquema v2"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/content/src/senda-v2.test.ts]
  related: [DEC-068]
---

# TC-581 — Validaciones nuevas del esquema v2

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** senda.json real alterado en memoria, una alteración por validación de ESP-012 §4.1.
- **Pasos:** Aplicar cada alteración (versión, franjas, números del reloj, preciosPlaza, unidadesMin/Max, asaltos, extra, guardia, núcleo, héroes, actos, mínimos de batalla y élite, familias de jefe, jefeFinal, unidadesExtra, rangoMin, jefeFinal.asaltosExtra, prefijos del catálogo de rivales, soloModo, rivalTipo, Sentencia, encuentros con experiencia gratis y rutas de ascensión de v1) y validar.
- **Resultado esperado:** Cada alteración se rechaza con un error cuya ruta nombra el campo; sin las validaciones de v2 fallan 11 de los 19 casos.
- **Evidencia:** `tests/evidence/<fecha>/TC-581/` (validaciones-v2.json)
