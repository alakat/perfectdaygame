---
id: TC-637
type: test
title: "Una derrota termina la senda; el botín Experiencia sin participantes elegibles no se puede dar"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-050, HU-068, ESP-012]
  implemented_by: [tests/e2e/v2-senda-tras.spec.ts]
  related: [DEC-066]
---

# TC-637 — Una derrota termina la senda; el botín Experiencia sin participantes elegibles no se puede dar

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-050]], [[HU-068]]
- **Datos de prueba:** batalla ya jugada y perdida (`batallaTerminada`); un botín de `enBotin()` con la opción «Experiencia» de la configuración y `participantes: []`.
- **Pasos:** continuar la derrota hasta el fin; en otro contexto, continuar el botín.
- **Resultado esperado:** «Tras la batalla» sale como derrota y sin Experiencia y «Continuar» lleva al fin con resultado «derrota»; en el botín, la opción «Experiencia» está desactivada y dice que solo la gana quien participa.
- **Evidencia:** `tests/evidence/<fecha>/TC-637/`: `NN-tras-la-derrota.png`, `NN-fin-por-derrota.png`, `NN-botin-experiencia-sin-participantes.png`.
