---
id: TC-1153
type: test
title: "Reglas v1: la vida de los rivales no sube con los días"
status: vigente
tags: [test, camino-alternativo, nivel-unitario, ola4, senda, enciclopedia, a-22, reglas-v1]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [apps/client/test/ola4-enciclopedia.test.ts]
  related: [DEC-117, DEC-096, DEC-097]
---

# TC-1153 — Reglas v1: la vida de los rivales no sube con los días

- **Tipo:** camino alternativo
- **Nivel:** unitario (Vitest, reglas v1)
- **Historia de usuario o requisito:** A-22; rollback a v1 ([[DEC-096]]).
- **Datos de prueba:** Configuración con `PD_REGLAS=v1` (sin `refuerzoDiario`).
- **Pasos:** Leer la entrada «refuerzo».
- **Resultado esperado:** Dice que con estas reglas la vida de los rivales no sube con los días.
- **Evidencia:** Salida de Vitest en `tests/results/unit.json`.
