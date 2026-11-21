---
id: TC-700
type: test
title: "Los Cazadores, compañías iniciales e hito de Los Noctámbulos"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-041, HU-051, ESP-012]
  implemented_by: [packages/senda/test/v2-economia.test.ts]
  related: [DEC-073]
---

# TC-700 — Los Cazadores, compañías iniciales e hito de Los Noctámbulos

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-041]] y [[HU-051]]
- **Datos de prueba:** senda.json real; Los Cazadores con semilla 11; una senda construida a mano con batallas de las luces del hito.
- **Pasos:** createRun de Los Cazadores y de las compañías iniciales; elegir la primera parada; runUnlocks con el mínimo de batallas con luz y con una menos.
- **Resultado esperado:** Los Cazadores son arquero, asesino, lancero y druida, en ese orden y de rango 1, con las plazas iniciales; en su primera batalla el máximo son las plazas y el druida queda fuera de las primeras; todas las compañías iniciales se crean; el hito de Los Noctámbulos se cumple con el mínimo de batallas con sus luces y no con una menos.
- **Evidencia:** `tests/evidence/<fecha>/TC-700/` (cazadores.json, noctambulos.json)
