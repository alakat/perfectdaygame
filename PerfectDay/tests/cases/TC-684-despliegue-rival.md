---
id: TC-684
type: test
title: "Despliegue rival: zona, flancos, dos bordes y adelantado; ajustes de asalto"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-despliegue-rival.test.ts]
  related: [DEC-068]
---

# TC-684 — Despliegue rival: zona, flancos, dos bordes y adelantado; ajustes de asalto

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** los tres mapas de La Senda con 3 a 8 unidades; una senda en fase de batalla (semilla 3) con el despliegue y la plantilla del primer asalto cambiados.
- **Pasos:** rivalDeployment con cada modo, dos veces; battleSetup con cada despliegue y con las plantillas «Patrulla» y «Atrincherados».
- **Resultado esperado:** casillas transitables, fuera de la zona del jugador, distintas y deterministas; «zona» igual a autoDeploy; «flancos» en las filas extremas; «dosBordes» con la mitad (redondeada hacia arriba) en su zona; «adelantado» más cerca del centro que la zona; battleSetup usa esas casillas y los atrincherados tienen +2 DEF y −1 MOV (suelo 1).
- **Evidencia:** `tests/evidence/<fecha>/TC-684/` (casillas.json, battle-setup.json)
