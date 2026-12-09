---
id: TC-1031
type: test
title: "La ficha de La Senda no dice «acierto 100 %» cuando no hay tirada (unitario)"
status: vigente
tags: [test, happy-path, nivel-unitario, ola31, flecos]
relations:
  traces_to: [ESP-011]
  implemented_by: [apps/client/test/ola31-flecos.test.ts, apps/client/src/game/senda/ficha.ts, apps/client/src/ui/senda/Compania.tsx]
  related: [DEC-079, DEC-096]
---

# TC-1031 — Ficha sin «acierto 100 %»

- **Tipo:** camino feliz y alternativo
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]]; fleco (b) de la ola 3.1.
- **Datos de prueba:** aciertos 1, 0,9995 y 0,85; texto de aguante con acierto 1 y 0,8.
- **Pasos:** `textoAcierto` y `textoAguante`.
- **Resultado esperado:** con acierto seguro no hay texto de acierto ni «acertaría… 100 %»; por debajo del 100 % (reglas v1 o hechizos) se sigue diciendo.
- **Evidencia:** `tests/evidence/<fecha>/TC-1031/textos.json`.
