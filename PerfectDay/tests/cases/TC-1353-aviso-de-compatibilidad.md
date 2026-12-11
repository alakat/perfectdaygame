---
id: TC-1353
type: test
title: "[error] Una senda guardada con actos de 4 etapas avisa, no se continúa y no se borra"
status: vigente
tags: [test, error-path, exp-ola7, senda-larga]
relations:
  traces_to: [MACRO-SENDA-LARGA, DEC-123]
  implemented_by: [apps/client/src/ui/senda/Inicio.tsx, apps/client/src/game/senda/storage.ts]
  depends_on: [DS-OLA7]
---

# TC-1353 — [error] Una senda guardada con actos de 4 etapas avisa, no se continúa y no se borra

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Requisito:** [[MACRO-SENDA-LARGA]] (actos tres veces más largos, con menos curación y más encuentros); decisiones [[DEC-123]].
- **Datos de prueba:** Guardado creado con actos de 4 etapas (semilla 20261210). Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`).
- **Pasos:** Inyectar el guardado y abrir La Senda.
- **Resultado esperado:** Aviso `ACTOS_DISTINTOS` («actos más cortos»), sin «Continuar» y con el guardado intacto. Captura `o7-aviso-compatibilidad`.
- **Evidencia:** `tests/evidence/<fecha>/TC-1353/`.
