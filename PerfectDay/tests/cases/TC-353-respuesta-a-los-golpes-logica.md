---
id: TC-353
type: test
title: "Cada evento de golpe da su número flotante, destello y sacudida"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, ola-1, tablero]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [apps/client/test/ola1-tablero.test.ts]
  related: [DEC-042]
---

# TC-353 — Cada evento de golpe da su número flotante, destello y sacudida

- **Tipo:** camino feliz y alternativo
- **Nivel:** Unitario (Vitest)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** eventos de dominio construidos a mano: ataque normal, roce, crítico, fallo (daño 0), hechizo de daño, curación y hechizo fallido.
- **Pasos:** pasar cada evento por `feedbackFor` y `shakes`.
- **Resultado esperado:** daño «-12» con destello; roce «-3 roce»; crítico «¡30!» con destello y sacudida; daño 0 «Fallo» sin destello; curación «+8» en verde; eventos sin golpe devuelven null; solo crítico y muerte sacuden.
- **Evidencia:** `tests/evidence/<fecha>/TC-353/` (`respuestas.json`).
