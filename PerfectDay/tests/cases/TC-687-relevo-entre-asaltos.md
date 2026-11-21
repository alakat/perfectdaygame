---
id: TC-687
type: test
title: "Relevo entre asaltos y unidades bloqueadas"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-asaltos.test.ts]
  related: [DEC-068, DEC-080]
---

# TC-687 — Relevo entre asaltos y unidades bloqueadas

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** La Guardia con una cuarta unidad de prueba (u4 en la reserva con tres plazas), jefe del acto 1 de la semilla 4, en los dos modos.
- **Pasos:** desplegar u1, u2 y u3; ganar el primer asalto con u2 caída; desplegar con u2 y después con u1, u3 y u4; ganar la parada.
- **Resultado esperado:** u2 queda en bloqueadas, el máximo descuenta las bloqueadas y desplegarla da UNIDAD_BLOQUEADA; la reserva releva; con muerte permanente u2 muere al ganar la parada; en el modo clásico vuelve como caída.
- **Evidencia:** `tests/evidence/<fecha>/TC-687/` (relevo.json)
