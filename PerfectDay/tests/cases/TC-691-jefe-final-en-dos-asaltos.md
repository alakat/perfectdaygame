---
id: TC-691
type: test
title: "Jefe final en dos asaltos"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-jefes.test.ts]
  related: [DEC-068]
---

# TC-691 — Jefe final en dos asaltos

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** senda.json real; semillas 1 a 50; llegada de noche.
- **Pasos:** generateRival del jefe del último acto.
- **Resultado esperado:** plantilla jefeFinal con sus dos asaltos sin extra; el segundo empieza por el núcleo de La Estratega; un héroe exactamente (la Estratega).
- **Evidencia:** `tests/evidence/<fecha>/TC-691/` (jefe-final.json)
