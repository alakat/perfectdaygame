---
id: DS-001
type: dataset
title: "Grafo OKF mínimo válido"
status: vigente
tags: [dataset, okf]
relations:
  related: [DEC-013]
---

# DS-001 — Grafo OKF mínimo válido

- **Ubicación:** `tests/data/DS-001-okf-valido/`
- **Contenido:** 4 documentos (índice, requisito, decisión e historia de usuario) con relaciones e inline links que resuelven, plantillas REQ, DEC y HU completas y una relación `implemented_by` a una ruta inexistente (que el validador no debe comprobar).
- **Resultado esperado del validador:** 0 errores; exit 0.
