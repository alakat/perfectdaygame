---
id: TC-771
type: test
title: "Supervivencia de la compañía solo en La Senda"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-053, REQ-082, ESP-012]
  implemented_by: [packages/senda/test/v2-r3-supervivencia.test.ts]
  related: [DEC-083]
---

# TC-771 — Supervivencia de la compañía solo en La Senda

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-053]], [[REQ-082]]
- **Datos de prueba:** configuración de prueba con `compania.supervivencia` a `{ vitMin: 3, vitFactor: 2 }` frente a la neutra (`{ 1, 1 }`); todas las compañías iniciales, semillas 1 a 20; semilla 7 para la batalla.
- **Pasos:** crear las sendas con las dos configuraciones, reclutar una unidad, preparar una batalla y generar los rivales de todas las paradas.
- **Resultado esperado:** la VIT de partida de cada unidad de la compañía (y de los reclutas) sube exactamente `companyVit(vitBase) − vitBase` y el resto de atributos no cambia; los PV de partida y los de la batalla salen de esa VIT; el ejército rival, sus atributos y el catálogo de rivales son idénticos; con valores neutros el catálogo de la compañía es el catálogo base.
- **Evidencia:** `tests/evidence/<fecha>/TC-771/` (vit-de-partida.json, batalla.json)
