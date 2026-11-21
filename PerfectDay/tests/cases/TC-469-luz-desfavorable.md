---
id: TC-469
type: test
title: "Aviso de luz desfavorable sin impedir el despliegue"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-047, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-batalla.spec.ts]
  related: [DEC-054]
---

# TC-469 — Aviso de luz desfavorable sin impedir el despliegue

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-047]]
- **Datos de prueba:** la batalla nocturna de TC-468; la unidad con ajuste de afinidad negativo sale de pendiente.ajustes. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun.
- **Pasos:** continuar; comprobar el aviso; desmarcar las demás unidades, marcar la desfavorecida si no estaba en la propuesta (hay menos plazas que unidades) y desplegarla sola.
- **Resultado esperado:** la unidad con la luz en contra muestra el aviso destacado («Puedes desplegarla igual») y las demás no; se despliega sola y la batalla empieza con ella en pendiente.desplegadas.
- **Evidencia:** `tests/evidence/<fecha>/TC-469/`: `01-aviso-de-luz-desfavorable.png`, `02-solo-la-unidad-desfavorecida.png`, `03-batalla-con-la-unidad-desfavorecida.png`.
