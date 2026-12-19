---
id: TC-1121
type: test
title: "Textos de los avisos de la marcha y explicación del día perfecto"
status: vigente
tags: [test, happy-path, nivel-unitario, ola4, senda, prevision, a-17, a-18]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [apps/client/test/ola4-senda-avisos.test.ts, apps/client/src/game/senda/avisosMarcha.ts, apps/client/src/game/senda/recursos.ts]
  related: [DEC-112, DEC-137]
---

# TC-1121 — Textos de los avisos de la marcha y explicación del día perfecto

- **Tipo:** camino feliz y alternativo
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** A-17 y A-18.
- **Datos de prueba:** Previsiones con cierre perfecto, cierre no perfecto, vigilia y marcha corta.
- **Pasos:** `textosAvisosMarcha(config, previewMarch(...))`; `explicacionesCabecera(config).diaPerfecto`.
- **Resultado esperado:** Las cifras (provisiones, batallas, tramos de vigilia, nombre de la aflicción) salen de la configuración; una marcha sin novedad no avisa.
- **Evidencia:** Salida de Vitest en `tests/results/unit.json`.
- **Cambio (DEC-137):** se borró el aviso de que empieza la vigilia; `textosAvisosMarcha` solo devuelve los cierres de día.
