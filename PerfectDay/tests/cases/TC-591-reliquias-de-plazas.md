---
id: TC-591
type: test
title: "Reliquias de plazas"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-051, HU-066, ESP-012]
  implemented_by: [packages/senda/test/v2-plazas.test.ts]
  related: [DEC-069]
---

# TC-591 — Reliquias de plazas

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-051]], [[HU-066]]
- **Datos de prueba:** Cuerno de llamada, Leva forzosa y Filas rotas del senda.json real.
- **Pasos:** deploySlots por tipo de plantilla con cada reliquia; provisiones de una victoria con y sin Leva forzosa; despliegue con Filas rotas.
- **Resultado esperado:** Cuerno de llamada suma solo en jefe y jefeFinal; Leva forzosa suma su plaza y multiplica las provisiones por batalla por su factor; Filas rotas resta una plaza y el despliegue ofrece una menos; son reliquia, pacto y maldición de la familia plazas.
- **Evidencia:** `tests/evidence/<fecha>/TC-591/` (reliquias-de-plazas.json)
