---
id: TC-407
type: test
title: "Tutorial: lección desconocida en la URL"
status: vigente
tags: [test, error-path, nivel-e2e, ola-2, tutorial]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-aprender.spec.ts]
  related: [DEC-052]
---

# TC-407 — Tutorial: lección desconocida en la URL

- **Tipo:** camino alternativo / error
- **Nivel:** E2E (Playwright)
- **Especificación:** [[ESP-007]] (Ola 2, carril F)
- **Datos de prueba:** `?modo=tutorial&leccion=99`, `?modo=tutorial&leccion=abc` y `?modo=tutorial`.
- **Pasos:** abrir cada dirección; en la última pulsar «Volver a la portada».
- **Resultado esperado:** con una lección inexistente o mal escrita se muestra el menú de lecciones con el aviso y no empieza ninguna partida; sin lección, el menú sin aviso; volver lleva a la portada.
- **Evidencia:** `tests/evidence/<fecha>/TC-407/` (capturas).
