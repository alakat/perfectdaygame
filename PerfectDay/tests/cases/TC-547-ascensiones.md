---
id: TC-547
type: test
title: "Ascensiones"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [packages/senda/test/ascension.test.ts]
---

# TC-547 — Ascensiones

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** senda.json real (sus ascensiones); La Guardia, semilla 3, con todos los desbloqueos y las ascensiones 0 a 5; una batalla ganada con ascensión 3, en el modo clásico (`muertePermanente: false`), en la que cae u1 sin estar malherida.
- **Pasos:** calcular `effectiveConfig` con cada ascensión y leer las rutas de los ajustes; crear sendas con ascensión 0, 1, 3 y 5; leer `deadline()`; resolver la batalla.
- **Resultado esperado:** niveles consecutivos desde 1 y rutas distintas que llevan a números de la configuración (las de plantillas, a plantillas que existen); con la ascensión n se aplican los ajustes de los niveles 1 a n (sumar, multiplicar, fijar) y ninguno más; con 0, la configuración base; `deadline()` refleja la ascensión 1; `configHash` es siempre el de la configuración base; la caída vuelve con el `pvRetorno` de la ascensión 3.
- **Evidencia:** `tests/evidence/<fecha>/TC-547/rutas.json`, `tests/evidence/<fecha>/TC-547/configuracion-efectiva.json`.
