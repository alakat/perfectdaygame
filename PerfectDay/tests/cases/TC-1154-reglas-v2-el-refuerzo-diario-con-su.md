---
id: TC-1154
type: test
title: "Reglas v2: el refuerzo diario con su porcentaje y su tope"
status: vigente
tags: [test, happy-path, nivel-unitario, ola4, senda, enciclopedia, a-22, reglas-v2]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [apps/client/test-v2/ola4-enciclopedia.test.ts]
  related: [DEC-117, DEC-097]
---

# TC-1154 — Reglas v2: el refuerzo diario con su porcentaje y su tope

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest, reglas v2)
- **Historia de usuario o requisito:** A-22; refuerzo diario de [[DEC-097]].
- **Datos de prueba:** Configuración con `PD_REGLAS=v2`.
- **Pasos:** Leer la entrada «refuerzo» y revisar todas.
- **Resultado esperado:** Cita `porDia` en % y el tope `max`; ninguna entrada tiene undefined ni NaN.
- **Evidencia:** Salida de Vitest (proyecto client-v2).
