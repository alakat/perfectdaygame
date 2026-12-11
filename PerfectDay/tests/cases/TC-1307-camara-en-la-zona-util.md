---
id: TC-1307
type: test
title: "La cámara encuadra la acción en la zona que no tapan las ventanas fijas (unitario)"
status: vigente
tags: [test, happy-path, error, nivel-unitario, ola5]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/test/ola5-combate.test.ts, apps/client/src/ui/combate/camara.ts, apps/client/src/ui/BoardView.tsx]
  related: [DEC-086, DEC-121]
---

# TC-1307 — La cámara encuadra la acción en la zona que no tapan las ventanas fijas (unitario)

- **Tipo:** camino feliz y alternativo
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 5 de [[PEND-EXP-CARTUCHO]] (pulido del combate).
- **Datos de prueba:** valores medidos a 1280×720 (práctica, semilla 11): escenario 1034×659, mundo 1280×998, zona útil desde (258, 42).
- **Pasos:** `encuadreEnZona` con la acción que cabe y con una que no cabe.
- **Resultado esperado:** si cabe, su centro va al de la zona útil y ninguna unidad sale del escenario (antes, x = −374: bajo el menú); si no, la activa al centro de la zona útil.
- **Evidencia:** `tests/evidence/<fecha>/TC-1307/encuadre.json`.
