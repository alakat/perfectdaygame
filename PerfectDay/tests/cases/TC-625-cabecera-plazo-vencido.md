---
id: TC-625
type: test
title: "Plazo vencido con sus refuerzos, sin reliquias y sin almacenamiento"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-065, HU-066, ESP-012]
  implemented_by: [tests/e2e/v2-senda-cabecera.spec.ts]
  related: [DEC-065]
---

# TC-625 — Plazo vencido con sus refuerzos, sin reliquias y sin almacenamiento

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-065]], [[HU-066]]
- **Datos de prueba:** `plazoVencido()` (un tramo después del plazo) sin reliquias; un contexto nuevo cuyo `localStorage.setItem` lanza.
- **Pasos:** continuar la senda vencida; en el otro contexto, empezar una senda nueva con «guardia».
- **Resultado esperado:** la bandera del plazo lleva `data-vencido=true`, la clase de vencido y «Plazo vencido: los rivales traen N refuerzos» con N = `deadlineReinforcements`; la zona de reliquias dice «Sin reliquias»; sin almacenamiento la senda se juega y la cabecera avisa de que no se guarda.
- **Evidencia:** `tests/evidence/<fecha>/TC-625/`: `NN-plazo-vencido-y-sin-reliquias.png`, `NN-sin-almacenamiento.png`, `NN-fin.png`.
