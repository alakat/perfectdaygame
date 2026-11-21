---
id: TC-722
type: test
title: "Ganar el primer asalto lleva al relevo con las caídas bloqueadas"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [tests/e2e/v2-senda-relevo.spec.ts]
  related: [DEC-079]
---

# TC-722 — Ganar el primer asalto lleva al relevo con las caídas bloqueadas

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-052]]
- **Datos de prueba:** `primerAsaltoGanado()`: jefe del acto 1 de dos asaltos con un rival débil por asalto, jugado con `playBattle` hasta una victoria con alguna caída propia; senda en fase «batalla» y su registro (con el asalto).
- **Pasos:** continuar: el cliente retoma el registro terminado y lo resuelve; pulsar «Continuar» en el fin de la partida.
- **Resultado esperado:** no sale «Tras la batalla»: sale la pantalla de despliegue con `data-asalto=2` en modo relevo y el aviso «Asalto 1 ganado»; `pendiente.bloqueadas` son las caídas y sus tarjetas están bloqueadas, sin poder marcarse, con «no vuelve»; el asalto 2 aparece resaltado en el rival.
- **Evidencia:** `tests/evidence/<fecha>/TC-722/`: `NN-primer-asalto-ganado.png`, `NN-relevo.png`.
