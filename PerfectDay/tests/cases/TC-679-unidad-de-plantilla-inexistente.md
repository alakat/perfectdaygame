---
id: TC-679
type: test
title: "Unidad de plantilla inexistente"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, REQ-078, ESP-012]
  implemented_by: [packages/senda/test/v2-rivales-catalogo.test.ts]
  related: [DEC-068]
---

# TC-679 — Unidad de plantilla inexistente

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]] y [[REQ-078]]
- **Datos de prueba:** copias de la configuración con unit.rival_fantasma en la cantera o en el núcleo de la primera plantilla.
- **Pasos:** createRun con cada configuración.
- **Resultado esperado:** CONFIG_INVALIDA, con el id de la unidad en el mensaje.
- **Evidencia:** `tests/evidence/<fecha>/TC-679/` (unidad-inexistente.json)
