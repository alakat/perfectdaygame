---
id: TC-801
type: test
title: "Las seis compañías, con todos los desbloqueos, en los dos modos"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-r3-humo.test.ts]
  related: [DEC-074]
---

# TC-801 — Las seis compañías, con todos los desbloqueos, en los dos modos

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, BRIEF-S §6 (S3-01))
- **Datos de prueba:** `senda.json` real con la configuración final; las seis compañías de `companias` (tres sendas de cada una, semillas 1 a 18) con todos los desbloqueos, con «cauto» y «codicioso», en los dos modos.
- **Pasos:** jugar cada senda con runSenda.
- **Resultado esperado:** hay seis compañías; ninguna senda termina con error ni abandona; cada una acaba en victoria o derrota con su compañía y su modo. No se comprueba ningún indicador.
- **Evidencia:** `tests/evidence/<fecha>/TC-801/seis-companias.json`.
