---
id: TC-548
type: test
title: "Senda del día"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-041, ESP-009]
  implemented_by: [packages/senda/test/share.test.ts]
---

# TC-548 — Senda del día

- **Tipo:** camino feliz (con un `it` de camino de error, `[alternativo]`, para `DIA_INVALIDO`)
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-041]]
- **Datos de prueba:** senda.json real; La Guardia con el día 2026-11-19 y las semillas 1 y 987654; el día 2026-11-20; días no válidos 2026-02-29, 2026-13-01, 2026-11-31, 19-11-2026, 2026-1-9 y la cadena vacía; el día bisiesto 2028-02-29.
- **Pasos:** crear las sendas con `dia` y comparar su `stableHash`; crear sendas con los días no válidos.
- **Resultado esperado:** el mismo día da el mismo estado con cualquier semilla, con la semilla 20261119; otro día da otro estado; cada día no válido devuelve `DIA_INVALIDO` sin lanzar y el 29 de febrero de un año bisiesto vale.
- **Evidencia:** `tests/evidence/<fecha>/TC-548/senda-del-dia.json` y `dias-invalidos.json`.
