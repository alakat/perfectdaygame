---
id: TC-402
type: test
title: "Enciclopedia: búsqueda sin resultados y servidor caído (catálogo embebido)"
status: vigente
tags: [test, error-path, nivel-e2e, ola-2, enciclopedia]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-aprender.spec.ts]
  related: [DEC-051]
---

# TC-402 — Enciclopedia: búsqueda sin resultados y servidor caído (catálogo embebido)

- **Tipo:** camino alternativo / error
- **Nivel:** E2E (Playwright, peticiones a /api abortadas)
- **Especificación:** [[ESP-007]] (Ola 2, carril F)
- **Datos de prueba:** sin servidor (todas las peticiones a `/api/` fallan); búsqueda «dragón de tres cabezas».
- **Pasos:** abrir `?modo=enciclopedia`; buscar un nombre que no existe; borrar la búsqueda.
- **Resultado esperado:** la enciclopedia se abre por URL con el catálogo embebido (8 unidades); la búsqueda sin resultados muestra el aviso, ninguna entrada y todas las pestañas a 0; al borrar vuelven las 8 unidades.
- **Evidencia:** `tests/evidence/<fecha>/TC-402/` (capturas).
