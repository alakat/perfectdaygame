---
id: TC-807
type: test
title: "Indicador 35: golpes por baja propia (mediana) y bajas propias de un solo golpe"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-r3-informe.test.ts]
  related: [DEC-083, DEC-074]
---

# TC-807 — Indicador 35: golpes por baja propia (mediana) y bajas propias de un solo golpe

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, ESP-010 §8.1, nota de DEC-083; BRIEF-S §6, R3)
- **Datos de prueba:** eventos de dominio construidos a mano (dos bajas propias de 1 y 3 golpes y una rival) y resúmenes de «cauto» con métricas por asalto: bajas propias de 1, 3, 2 y 1 golpes (no cumple) y de 2, 3 y 2 golpes (cumple); una senda sin bajas propias.
- **Pasos:** calcular las métricas de combate; construir el informe de R3 en los dos modos y su Markdown.
- **Resultado esperado:** `golpesBajasPropias` = [1, 3] (solo las propias, en orden); la tabla tiene 35 filas; la fila 35 tiene el objetivo «2 o más; 35 % como máximo» en los dos modos, da 1,5; 50 % (no cumple) y 2; 0 % (cumple); sin bajas propias, «sin datos». No se comprueba ningún indicador de una simulación (ESP-012 §8.1).
- **Evidencia:** `tests/evidence/<fecha>/TC-807/metricas.json` y `fila-35.json`.
