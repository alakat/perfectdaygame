---
id: TC-680
type: test
title: "Sorteo de la plantilla por tipo, acto y luz"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-plantillas.test.ts]
  related: [DEC-068]
---

# TC-680 — Sorteo de la plantilla por tipo, acto y luz

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** senda.json real; semillas 1 a 1 000; cada parada de combate con un reloj de cada luz del día 1.
- **Pasos:** generateRival de cada parada con cada luz.
- **Resultado esperado:** la plantilla es del tipo de la parada, vale en su acto y en esa luz y pesa más que 0; en un jefe de acto es de la familia que toca a ese acto (bossFamily); nombre y perfil son los de la plantilla; todas las plantillas de los datos salen alguna vez.
- **Evidencia:** `tests/evidence/<fecha>/TC-680/` (plantillas-vistas.json)
