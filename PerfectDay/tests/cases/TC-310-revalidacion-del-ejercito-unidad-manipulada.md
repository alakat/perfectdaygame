---
id: TC-310
type: test
title: "El servidor revalida los ejércitos contra la instantánea: una unidad manipulada se rechaza"
status: vigente
tags: [test, f4, happy-path, error-path, nivel-integracion, hito-H4]
relations:
  traces_to: [HU-017, HU-027, REQ-023, REQ-033]
  depends_on: [DS-006]
  related: [DEC-036]
---

# TC-310 — El servidor revalida los ejércitos contra la instantánea: una unidad manipulada se rechaza

- **Tipo:** camino feliz y camino de error
- **Nivel:** integración (Vitest: apps/server/test/units.test.ts y apps/server/test/prep-snapshot.test.ts)
- **Trazabilidad:** [[HU-017]], [[HU-027]], [[REQ-023]], [[REQ-033]] · [[DEC-036]] · [[ESP-006]]
- **Datos de prueba:** Versión 2 de una unidad insertada directamente en SQLite con coste base 1; PrepSession sin red cuya instantánea se corrompe entre EJERCITOS y LISTOS. Data sets: [[DS-006]].
- **Pasos:** Bruno envía un ejército con la unidad manipulada y después uno de originales; en la PrepSession, ambos se declaran listos.
- **Resultado esperado (camino feliz):** El ejército de originales se acepta en la misma sala.
- **Resultado esperado (camino de error):** Rechazo `UNIDAD_MANIPULADA` (motivo COSTE_INSUFICIENTE) al enviar; al empezar, la revalidación cancela la preparación y devuelve a ambos al lobby con el motivo (REQ-023).
- **Evidencia:** `tests/evidence/<fecha>/TC-310/` (`http.log`, `ana.log`, `bruno.log`, `rechazo.json`, `revalidacion-al-empezar.json`); además `vitest.log` al ejecutar `tests/run_tests.py`.
- **Estado:** implementado en F4 (carril S, 2026-11-17).
