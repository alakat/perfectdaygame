---
id: TC-366
type: test
title: "Una derrota en el reto diario rompe la racha"
status: vigente
tags: [test, error-path, nivel-e2e, ola-1, reto-diario]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola1-reto.spec.ts]
  related: [DEC-043]
---

# TC-366 — Reto diario: la derrota rompe la racha

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, partida local)
- **Especificación:** [[ESP-007]] (Ola 1, carril B)
- **Datos de prueba:** localStorage sembrado con racha 3 ganada hasta el 2026-11-18; reto n.º 2 (`?dia=2026-11-19`), que pierde el jugador con «IA juega por mí».
- **Pasos:** abrir la portada; jugar el reto hasta el fin; volver al inicio.
- **Resultado esperado:** la portada muestra racha 3 antes de jugar; al terminar hay derrota, menos de 1000 puntos, racha 0 y el texto «… Derrota en N UT · 0/b en pie · racha 0»; la portada queda en «Sin superar», racha 0 y «mejor racha: 3 días».
- **Evidencia:** `tests/evidence/<fecha>/TC-366/` (capturas).
