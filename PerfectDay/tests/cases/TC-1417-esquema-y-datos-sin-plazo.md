---
id: TC-1417
type: test
title: "Esquema y datos de La Senda sin plazo, recargo ni vigilia"
status: vigente
tags: [test, error-path, nivel-unitario, senda, plan-015a]
relations:
  traces_to: [DEC-137, ESP-015]
  implemented_by: [packages/content/src/senda.test.ts]
  depends_on: [DS-OLA7]
---

# TC-1417 — Esquema y datos de La Senda sin plazo, recargo ni vigilia

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest)
- **Requisito:** [[DEC-137]] y [[ESP-015]] §3 (La Senda sin plazo ni vigilia).
- **Datos de prueba:** senda.json real; copias con `reloj.plazo`, `reloj.recargo` o `reloj.vigilia` añadidos. Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`, senda.json real).
- **Pasos:** Validar con `parseSendaConfig` cada copia; recorrer las rutas de todas las ascensiones sobre la configuración real.
- **Resultado esperado:** Cada copia con una de esas claves se rechaza (strictObject); el senda.json real no las tiene, ni `tramoDeMargen`/`tramosDeMargenMax`; toda ruta de ascensión lleva a un número; la ascensión 1 suma 0,01 a `rivales.escaladoPorDia` («Los rivales se refuerzan más deprisa cada día.»).
- **Evidencia:** `tests/evidence/<fecha>/TC-1417/` (esquema-sin-plazo.json, rutas-de-ascension.json).
