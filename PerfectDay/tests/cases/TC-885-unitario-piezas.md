---
id: TC-885
type: test
title: "Piezas React de los assets (unitario)"
status: vigente
tags: [test, error-path, nivel-unitario, senda, exp-arte, unitario]
relations:
  traces_to: [ESP-011]
  implemented_by: [apps/client/test/exp-arte-pantallas.test.ts]
  related: [DEC-089, DEC-090, DEC-087, DEC-086]
---

# TC-885 — Piezas React de los assets (unitario)

- **Tipo:** camino feliz y de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[ESP-011]] (dirección «Cartucho isométrico» con los assets aprobados: [[DEC-089]], [[DEC-090]])
- **Datos de prueba:** Componentes renderizados con `renderToStaticMarkup`.
- **Pasos:** Renderizar `SpriteUnidad`, `Retrato`, `Icono`, `Lapida` y `Objeto` con unidades con y sin asset, bandos, rangos y poses.
- **Resultado esperado:** Tela azul para la compañía y sin bando, roja para el rival (los rivales solo rojo); aro del rango 1–6 en lugar de la peana y ninguno fuera de rango; alturas proporcionales (Soldado 96, Goliat 132, sentado 70); sin asset, lienzo procedural; iconos PNG o SVG de respaldo; todos los iconos `ui.*` resueltos (alias de `ui.combate.mov`).
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-885/` (iconos-ui.json).
