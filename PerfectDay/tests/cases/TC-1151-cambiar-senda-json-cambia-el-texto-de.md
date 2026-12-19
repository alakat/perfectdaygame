---
id: TC-1151
type: test
title: "Cambiar senda.json cambia el texto de las reglas"
status: vigente
tags: [test, camino-alternativo, nivel-unitario, ola4, senda, enciclopedia, a-22]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [apps/client/test/ola4-enciclopedia.test.ts, apps/client/src/game/senda/reglasSenda.ts]
  related: [DEC-117, DEC-137]
---

# TC-1151 — Cambiar senda.json cambia el texto de las reglas

- **Tipo:** camino alternativo
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** A-22.
- **Datos de prueba:** Copia de `senda.json` con vigilia 77, día perfecto 123, multiplicador 3,5 y precios de plaza 999.
- **Pasos:** `buildSendaContext(copia)` → `reglasSenda`.
- **Resultado esperado:** Los textos de vigilia, día perfecto, modos y plazas citan los valores nuevos.
- **Evidencia:** Salida de Vitest en `tests/results/unit.json`.
- **Cambio (DEC-137):** la cifra que se cambia es `reloj.tramosPorFranja` (antes, la de la vigilia).
