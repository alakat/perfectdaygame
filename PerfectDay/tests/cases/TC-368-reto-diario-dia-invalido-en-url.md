---
id: TC-368
type: test
title: "Un día inválido en la URL juega el reto de hoy con aviso"
status: vigente
tags: [test, error-path, nivel-e2e, ola-1, reto-diario]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola1-reto.spec.ts]
  related: [DEC-043]
---

# TC-368 — Reto diario: día inválido en la URL

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright, partida local)
- **Especificación:** [[ESP-007]] (Ola 1, carril B)
- **Datos de prueba:** URL con `dia=2026-02-30`, `dia=ayer`, `dia=2026-11-17` (anterior al primer reto) y `dia=2026-11-19` (válido).
- **Pasos:** abrir la portada con el día imposible; abrir `?modo=reto` con cada día.
- **Resultado esperado:** con un día inválido la portada y la partida son las del día de hoy (UTC), la semilla es la de hoy y se muestra el aviso; con el día válido se juega ese día sin aviso.
- **Evidencia:** `tests/evidence/<fecha>/TC-368/` (capturas).
