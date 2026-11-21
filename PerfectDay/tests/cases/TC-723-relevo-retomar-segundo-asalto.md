---
id: TC-723
type: test
title: "Recargar a mitad del segundo asalto lo retoma en el mismo punto"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [tests/e2e/v2-senda-relevo.spec.ts]
  related: [DEC-079]
---

# TC-723 — Recargar a mitad del segundo asalto lo retoma en el mismo punto

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-052]]
- **Datos de prueba:** `enRelevo()`: el relevo construido con el núcleo (primer asalto ganado con `playBattle` y `resolveBattle`, u1 en el suelo).
- **Pasos:** desplegar el asalto 2; terminar una activación propia; recargar y continuar.
- **Resultado esperado:** la cabecera de la batalla dice «asalto 2 de 2»; el registro guardado lleva `asalto: 2`; tras recargar la batalla se retoma (`data-retomada=true`) con el mismo reloj de la partida.
- **Evidencia:** `tests/evidence/<fecha>/TC-723/`: `NN-a-mitad-del-asalto-2.png`, `NN-asalto-2-retomado.png`.
