---
id: TC-583
type: test
title: "Día, franja, tramo y luz del reloj por tramos"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-049, ESP-012]
  implemented_by: [packages/senda/test/v2-reloj.test.ts]
  related: [DEC-065]
---

# TC-583 — Día, franja, tramo y luz del reloj por tramos

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-049]]
- **Datos de prueba:** Configuración de prueba con 10 tramos por franja (withConfig); senda.json real para los invariantes.
- **Pasos:** clockParts, slotAt, lightAt y nextSlotStart en relojes de 0 a 199.
- **Resultado esperado:** Valores exactos de día, franja y tramo (0 → día 1, alba, 1; 40 → día 2, alba, 1; 135 → día 4, día, 6); alba y ocaso dan crepúsculo; nextSlotStart da el primer inicio posterior; con el fichero el día es floor(reloj / 4T) + 1 y el tramo va de 1 a T.
- **Evidencia:** `tests/evidence/<fecha>/TC-583/` (dia-franja-tramo.json)
