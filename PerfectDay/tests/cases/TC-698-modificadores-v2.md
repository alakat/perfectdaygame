---
id: TC-698
type: test
title: "Modificadores v2: probabilidad, Enemigo exhausto y Refuerzos"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, HU-043, ESP-012]
  implemented_by: [packages/senda/test/v2-llegadas.test.ts]
  related: [DEC-068]
---

# TC-698 — Modificadores v2: probabilidad, Enemigo exhausto y Refuerzos

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]] y [[HU-043]]
- **Datos de prueba:** senda.json real y configuraciones de prueba con probModificador 1 y 0; semillas 1 a 300.
- **Pasos:** stopRival de cada parada de combate.
- **Resultado esperado:** «Enemigo exhausto» tiene peso 0 y no sale nunca en el sorteo; con probabilidad 1 toda batalla y élite lleva un modificador con peso y los jefes ninguno; «Refuerzos» añade al final del primer asalto la unidad del recargo a su rango; con probabilidad 0 ninguno; con la de los datos hay batallas con y sin modificador.
- **Evidencia:** `tests/evidence/<fecha>/TC-698/` (modificadores.json, probabilidad.json)
