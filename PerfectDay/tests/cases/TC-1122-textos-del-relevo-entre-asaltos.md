---
id: TC-1122
type: test
title: "Textos del relevo entre asaltos"
status: vigente
tags: [test, happy-path, nivel-unitario, ola4, senda, asaltos, a-19]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [apps/client/test/ola4-senda-avisos.test.ts, apps/client/src/game/senda/relevo.ts]
  related: [DEC-113, DEC-068]
---

# TC-1122 — Textos del relevo entre asaltos

- **Tipo:** camino feliz y alternativo (primer asalto)
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** A-19.
- **Datos de prueba:** Despliegue en el asalto 2 de 3 con una herida, una caída, rivales con vida arrastrada y participantes; asalto 3 de 3; asalto 1.
- **Pasos:** `textosRelevo(ctx, run, pendiente)`.
- **Resultado esperado:** «Asalto 2 de 3: la parada sigue», cuántos asaltos quedan, PV, caídas, rivales y participantes que se arrastran; en el último, que al ganarlo se cobra todo; en el primero, null.
- **Evidencia:** Salida de Vitest en `tests/results/unit.json`.
