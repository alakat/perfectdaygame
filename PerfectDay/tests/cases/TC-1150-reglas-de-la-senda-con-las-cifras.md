---
id: TC-1150
type: test
title: "Reglas de La Senda con las cifras de la configuración"
status: vigente
tags: [test, happy-path, nivel-unitario, ola4, senda, enciclopedia, a-22]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [apps/client/test/ola4-enciclopedia.test.ts, apps/client/src/game/senda/reglasSenda.ts]
  related: [DEC-117, DEC-079, DEC-051, DEC-137]
---

# TC-1150 — Reglas de La Senda con las cifras de la configuración

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest, reglas v1)
- **Historia de usuario o requisito:** A-22 de `okf/plan/ANALISIS-feedback-y-dano.md` (popup de explicación único con textos generados de la configuración).
- **Datos de prueba:** `senda.json` empaquetado; la última ascensión para la configuración efectiva.
- **Pasos:** `reglasSenda(config)` y `reglasSenda(effectiveConfig(ctx, asc))`.
- **Resultado esperado:** 16 entradas en el orden de `IDS_REGLAS_SENDA`, con título, icono y párrafos sin huecos; citan tramos por día, plazo, vigilia, día perfecto, curas, umbrales de experiencia y puntuación tal como están en la configuración; con ascensión, el plazo efectivo.
- **Evidencia:** `tests/evidence/<fecha>/TC-1150/reglas-senda-v1.json`.
- **Cambio (DEC-137):** ya no hay entradas de plazo ni de vigilia; la ascensión se comprueba con el escalado por día de la ascensión 1.
