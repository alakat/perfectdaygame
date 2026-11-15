---
id: DS-004
type: dataset
title: "Plantillas REQ y DEC incompletas"
status: vigente
tags: [dataset, okf]
relations:
  related: [DEC-013]
---

# DS-004 — Plantillas REQ y DEC incompletas

- **Ubicación:** `tests/data/DS-004-okf-plantillas/`
- **Contenido:** Un requisito sin campo Criterios, un requisito cuyo ID de plantilla no coincide con el frontmatter y una decisión sin campo Razón.
- **Resultado esperado del validador:** 3 errores: E8×2, E9; exit 1.
