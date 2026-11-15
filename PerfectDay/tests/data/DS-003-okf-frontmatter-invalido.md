---
id: DS-003
type: dataset
title: "Frontmatter inválido"
status: vigente
tags: [dataset, okf]
relations:
  related: [DEC-013]
---

# DS-003 — Frontmatter inválido

- **Ubicación:** `tests/data/DS-003-okf-frontmatter-invalido/`
- **Contenido:** Cinco ficheros: sin frontmatter, sin claves obligatorias, con type/status/relación no permitidos, con id duplicado y con YAML roto (título con dos puntos sin comillas, el fallo real que el validador detectó en DEC-002).
- **Resultado esperado del validador:** 7 errores: E1×2, E2, E3×2, E4, E5; exit 1.
