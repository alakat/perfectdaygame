---
id: DS-002
type: dataset
title: "Relaciones y enlaces rotos"
status: vigente
tags: [dataset, okf]
relations:
  related: [DEC-013]
---

# DS-002 — Relaciones y enlaces rotos

- **Ubicación:** `tests/data/DS-002-okf-relacion-rota/`
- **Contenido:** Un requisito con `depends_on` hacia un ID inexistente, un enlace inline `[[X-NO-EXISTE]]`, un enlace dentro de código (que debe ignorarse) y un índice que enlaza una decisión ausente del data set.
- **Resultado esperado del validador:** 3 errores: 1×E6 y 2×E7; el enlace en código no cuenta; exit 1.
