---
id: TC-665
type: test
title: "Movimiento y alcance se distinguen en escala de grises dentro de una misma captura"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-061, REQ-092, REQ-099, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077]
---

# TC-665 — Movimiento y alcance se distinguen en escala de grises dentro de una misma captura

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-061]], [[REQ-092]], [[REQ-099]] (carril U, ESP-012 §7.1, tarea U1-04)
- **Datos de prueba:** hot-seat, semilla 7, `anim=0&ia=0`, 1440 × 900; capas pintadas a la vez con el gancho de E2E `__pdTablero.resaltar`: movimiento en (4,1) y (5,1), alcance en (4,3) y (5,3), hierba sin capa en (6,1).
- **Pasos:** pintar las dos capas; leer el lienzo una sola vez y pasar el 60 % central de cada casilla a luminancia; guardar el tablero en escala de grises.
- **Resultado esperado:** la luminancia media del movimiento y la del alcance difieren al menos un 10 %; cada casilla con capa tiene trama (desviación de luminancia mayor que 15 y que 1,5 veces la de la hierba); la opacidad del relleno del alcance es 0,36 (≥ 0,35); la leyenda enseña las cuatro capas.
- **Evidencia:** `tests/evidence/<fecha>/TC-665/`: capturas numeradas por paso (`NN-<paso>.png`), `02-tablero-en-grises.png` y `03-medidas.json`.
