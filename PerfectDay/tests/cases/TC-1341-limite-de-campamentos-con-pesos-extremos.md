---
id: TC-1341
type: test
title: "[error] El límite de campamentos se cumple con pesos extremos, otros límites y configuraciones inválidas"
status: vigente
tags: [test, error-path, exp-ola7, senda-larga]
relations:
  traces_to: [MACRO-SENDA-LARGA, DEC-124]
  implemented_by: [packages/senda/src/map.ts, packages/content/src/senda.ts]
  depends_on: [DS-OLA7]
---

# TC-1341 — [error] El límite de campamentos se cumple con pesos extremos, otros límites y configuraciones inválidas

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest)
- **Requisito:** [[MACRO-SENDA-LARGA]] (actos tres veces más largos, con menos curación y más encuentros); decisiones [[DEC-124]].
- **Datos de prueba:** Pesos soloCampamento, sinCombate, sinCampamento y todoCero; límites [0,0], [1,1], [1,2] y [2,2]; 25 semillas por combinación. Configuraciones inválidas: campamentosPorCamino [2,3] con maxPorActo 2; `botin.no_existe` en `cuentan`. Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`).
- **Pasos:** Generar las sendas con cada combinación y validar las configuraciones inválidas con parseSendaConfig.
- **Resultado esperado:** Ningún camino se sale del límite ni rompe la regla 4; las dos configuraciones inválidas no validan.
- **Evidencia:** `tests/evidence/<fecha>/TC-1341/`.
