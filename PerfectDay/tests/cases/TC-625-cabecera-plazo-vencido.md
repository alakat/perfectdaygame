---
id: TC-625
type: test
title: "Sin reliquias y sin almacenamiento"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-065, HU-066, ESP-012]
  implemented_by: [tests/e2e/v2-senda-cabecera.spec.ts]
  related: [DEC-065, DEC-137]
---

# TC-625 — Sin reliquias y sin almacenamiento

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-065]], [[HU-066]]
- **Datos de prueba:** `nueva()` sin reliquias; un contexto nuevo cuyo `localStorage.setItem` lanza.
- **Pasos:** continuar la senda; en el otro contexto, empezar una senda nueva con «guardia».
- **Resultado esperado:** la zona de reliquias dice «Sin reliquias»; sin almacenamiento la senda se juega y la cabecera avisa de que no se guarda.
- **Evidencia:** `tests/evidence/<fecha>/TC-625/`: `NN-sin-reliquias.png`, `NN-sin-almacenamiento.png`, `NN-fin.png`.
- **Cambio (DEC-137):** se retiró la parte de plazo vencido con sus refuerzos; los datos son `nueva()`.
