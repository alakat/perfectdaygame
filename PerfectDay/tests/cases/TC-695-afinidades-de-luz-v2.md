---
id: TC-695
type: test
title: "Afinidades de luz v2, también de los arquetipos de rival"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-047, ESP-012]
  implemented_by: [packages/senda/test/v2-luz.test.ts]
  related: [DEC-071]
---

# TC-695 — Afinidades de luz v2, también de los arquetipos de rival

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-047]]
- **Datos de prueba:** senda.json real (luz.reglas, porUnidad y porClase) y el catálogo de rivales; senda de semilla 1.
- **Pasos:** affinityAdjust de cada unidad del catálogo de rivales con cada luz; rivalAttrs del tirador con cada luz.
- **Resultado esperado:** el ajuste de cada unidad con cada luz es el de luz.reglas de su afinidad; diurna y nocturna ganan en su luz, pierden en la contraria y no cambian en el crepúsculo; la crepuscular gana en el crepúsculo y pierde de día y de noche; neutra sin ajustes; ninguna regla ni afinidad toca VIT; en la batalla los arquetipos reciben su ajuste (suelo 1).
- **Evidencia:** `tests/evidence/<fecha>/TC-695/` (ajustes.json)
