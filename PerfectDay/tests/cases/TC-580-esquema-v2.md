---
id: TC-580
type: test
title: "Esquema v2 de senda.json"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/content/src/senda-v2.test.ts]
  related: [DEC-065, DEC-066, DEC-068]
---

# TC-580 — Esquema v2 de senda.json

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** senda.json real (versión 2).
- **Pasos:** Validar con parseSendaConfig; recorrer plantillas, efectos de reloj y opciones con experiencia.
- **Resultado esperado:** parseSendaConfig da ok; version 2; las cuatro franjas en orden; preciosPlaza con plazasMax − plazasIniciales precios; cada rival de v1 es una plantilla v1_* de un asalto en zona, con los actos y luces que tocan y una jefe por élite con su familia; los efectos de reloj son tramos enteros; ninguna opción da experiencia sin coste.
- **Evidencia:** `tests/evidence/<fecha>/TC-580/` (resumen-v2.json)
