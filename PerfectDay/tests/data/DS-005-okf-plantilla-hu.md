---
id: DS-005
type: dataset
title: "Plantillas HU incompletas"
status: vigente
tags: [dataset, okf, hu]
relations:
  related: [DEC-013, HU-INDEX]
---

# DS-005 — Plantillas HU incompletas

- **Ubicación:** `tests/data/DS-005-okf-plantilla-hu/`
- **Contenido:** Tres historias de usuario (type: hu) con frontmatter válido: una sin el campo Errores, una cuyo ID de plantilla (X-HU-099) no coincide con el frontmatter (X-HU-011) y una con Beneficio antes de Acción.
- **Resultado esperado del validador:** 3 errores: E10×3; exit 1.
