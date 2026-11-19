---
id: TC-442
type: test
title: "Recorrer la senda lineal: acciones legales, independencia entre paradas y subsemillas"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-042, ESP-009]
  implemented_by: [packages/senda/test/path.test.ts]
---

# TC-442 — Recorrer la senda lineal: acciones legales, independencia entre paradas y subsemillas

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-042]]
- **Datos de prueba:** senda.json real; semillas 1 a 6 y 21 con acciones al azar; semilla 11 con dos historias previas distintas.
- **Pasos:** recorrer la senda parada a parada; en cada estado aplicar todas las acciones legales y una muestra de no legales; comparar el botín y la marcha siguiente con dos historias; repetir una senda con las mismas acciones.
- **Resultado esperado:** toda acción legal se acepta y toda no legal se rechaza sin lanzar; botín y marcha iguales con historias distintas; subSeed en rango, estable y distinta al cambiar una etiqueta; mismo stableHash al repetir.
- **Evidencia:** `tests/evidence/<fecha>/TC-442/recorrido.json`, `tests/evidence/<fecha>/TC-442/independencia.json`, `tests/evidence/<fecha>/TC-442/legales-frente-a-aplicar.json`.
