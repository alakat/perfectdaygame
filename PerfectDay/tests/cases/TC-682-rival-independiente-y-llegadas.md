---
id: TC-682
type: test
title: "Rival independiente de la compañía e igual en arrivals y al entrar"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-plantillas.test.ts]
  related: [DEC-068]
---

# TC-682 — Rival independiente de la compañía e igual en arrivals y al entrar

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** senda.json real; semillas 1 a 200 con dos compañías distintas (una recortada a una unidad, con plazas y provisiones cambiadas) y semillas 1 a 1 000 para las llegadas.
- **Pasos:** generateRival con las dos sendas; arrivals y elegirParada de cada parada alcanzable.
- **Resultado esperado:** plantilla, presupuesto, asaltos y unidades no cambian con la compañía (solo los avisos pueden hacerlo); el rival de Llegada.rival es el mismo que pendiente.rival al entrar; las paradas que no son de combate traen rival null.
- **Evidencia:** `tests/evidence/<fecha>/TC-682/` (llegadas.json)
