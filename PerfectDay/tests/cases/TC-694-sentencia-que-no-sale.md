---
id: TC-694
type: test
title: "Sentencia que no sale"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-sentencia.test.ts]
  related: [DEC-068]
---

# TC-694 — Sentencia que no sale

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** configuraciones de prueba con probElite, probBatalla y maxJefeFinal a 0 (semillas 1 a 2 000) y con el hechizo a 1 000 PM (semillas 1 a 100).
- **Pasos:** generateRival de todas las paradas de combate.
- **Resultado esperado:** ninguna portadora y ningún aviso sentencia en ningún caso, tampoco en el jefe final.
- **Evidencia:** `tests/evidence/<fecha>/TC-694/` (nunca.json)
