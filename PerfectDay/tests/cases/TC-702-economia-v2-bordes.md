---
id: TC-702
type: test
title: "Bordes de la economía v2: sin otra afinidad, día no perfecto y menos de cuatro etapas"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-044, HU-042, ESP-012]
  implemented_by: [packages/senda/test/v2-economia.test.ts]
  related: [DEC-073]
---

# TC-702 — Bordes de la economía v2: sin otra afinidad, día no perfecto y menos de cuatro etapas

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-044]] y [[HU-042]]
- **Datos de prueba:** configuraciones de prueba con todas las afinidades diurnas, con diaPerfecto de 2 batallas y 1 baja, y con un acto de tres etapas y una parada por etapa.
- **Pasos:** marketPending; closeDay con distintas batallas y bajas; buildStops.
- **Resultado esperado:** sin otra afinidad el mercado ofrece reclutas sin fallar; el día solo es perfecto con al menos 2 batallas y como mucho 1 baja (y solo entonces da sus provisiones); con tres etapas la regla 6 no se aplica.
- **Evidencia:** `tests/evidence/<fecha>/TC-702/` (dia-perfecto.json)
