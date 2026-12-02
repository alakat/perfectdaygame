---
id: TC-870
type: test
title: "Portada con la escena, el logotipo y la compañía en el camino"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, exp-arte, portada]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-p.spec.ts]
  related: [DEC-089, DEC-090, DEC-087, DEC-086]
---

# TC-870 — Portada con la escena, el logotipo y la compañía en el camino

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]] (dirección «Cartucho isométrico» con los assets aprobados: [[DEC-089]], [[DEC-090]])
- **Datos de prueba:** `/` sin senda guardada y con una senda en curso inyectada (`marchar(nueva())`).
- **Pasos:** Abrir la portada; comprobar la escena `escena-portada`, el logotipo `logo-perfectday` y los sprites PNG azules sobre el camino; repetir con senda guardada.
- **Resultado esperado:** La escena cubre la pantalla, el menú queda sobre el follaje oscuro, la compañía sube por el camino con sus sprites en azul y «Continuar senda» aparece si hay senda; ninguna imagen de arte rota.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-870/` (portada.png, portada-continuar.png).
