---
id: TC-1429
type: test
title: "sinCicatrices: la caída no deja cicatriz"
status: vigente
tags: [test, happy-path, nivel-unitario, senda, plan-015a, reliquias]
relations:
  traces_to: [DEC-141, DEC-148, ESP-015]
  implemented_by: [packages/senda/test/relics.test.ts]
  depends_on: [DS-OLA7]
---

# TC-1429 — sinCicatrices: la caída no deja cicatriz

- **Tipo:** camino feliz y de error
- **Nivel:** unitario (Vitest)
- **Requisito:** [[DEC-141]], [[DEC-148]] y [[ESP-015]] §9.
- **Datos de prueba:** Senda clásica con una unidad malherida que cae en batalla, con y sin la reliquia. Dataset: [[DS-OLA7]].
- **Pasos:** Llamar a addScar y resolver una batalla con una caída malherida.
- **Resultado esperado:** Con sinCicatrices no hay cicatriz ni cambio de atributos, pero la unidad vuelve con los mismos PV y cuenta la caída; sin la reliquia, recibe una cicatriz.
- **Evidencia:** `tests/evidence/<fecha>/TC-1429/` (sin-cicatrices.json).
