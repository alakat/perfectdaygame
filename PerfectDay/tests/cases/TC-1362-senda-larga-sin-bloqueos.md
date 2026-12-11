---
id: TC-1362
type: test
title: "[error] Sendas largas completas sin bloqueos ni límite de acciones"
status: vigente
tags: [test, error-path, exp-ola7, senda-larga]
relations:
  traces_to: [MACRO-SENDA-LARGA, DEC-123]
  implemented_by: [packages/senda/src/bots/runSenda.ts]
  depends_on: [DS-OLA7]
---

# TC-1362 — [error] Sendas largas completas sin bloqueos ni límite de acciones

- **Tipo:** camino de error
- **Nivel:** simulación (apps/sim)
- **Requisito:** [[MACRO-SENDA-LARGA]] (actos tres veces más largos, con menos curación y más encuentros); decisiones [[DEC-123]].
- **Datos de prueba:** La misma ejecución de TC-1360 (todas las políticas, incluida «aleatorio»). Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`).
- **Pasos:** Revisar `conError`, `errores` y `atascadas` de cada grupo del informe JSON.
- **Resultado esperado:** Ninguna senda acaba con error (ni LIMITE_DE_ACCIONES) y las batallas atascadas son menos del 1 %.
- **Evidencia:** `tests/evidence/<fecha>/TC-1362/`.
