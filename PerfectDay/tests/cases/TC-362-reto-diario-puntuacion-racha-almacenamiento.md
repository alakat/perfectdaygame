---
id: TC-362
type: test
title: "Puntuación, mejor marca, racha y almacenamiento del reto diario"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, ola-1, reto-diario]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola1-reto.test.ts]
  related: [DEC-043]
---

# TC-362 — Puntuación, racha y almacenamiento

- **Tipo:** camino feliz y de error
- **Nivel:** unitario (Vitest, cliente)
- **Especificación:** [[ESP-007]] (Ola 1, carril B)
- **Datos de prueba:** resultados sintéticos de los días 2026-11-18 a 2026-11-22; almacenamiento en memoria, nulo, que lanza y con datos corruptos.
- **Pasos:** puntuar victorias y derrotas; apuntar una secuencia de resultados (victorias seguidas, repetición, derrota tras victoria el mismo día, derrota, hueco de un día); generar los textos para compartir; guardar y leer con cada almacenamiento.
- **Resultado esperado:** victoria = 1000 + 150 por superviviente + 5 por UT bajo 100; derrota = 50 por baja causada; la racha sube con días consecutivos, no cambia al repetir, se rompe con una derrota en un día sin ganar y con un hueco; la mejor marca solo sube; el texto es «PerfectDay — Reto #123 · Victoria en 87 UT · 3/4 en pie · racha 5»; sin almacenamiento o con datos corruptos se obtiene el registro vacío sin lanzar.
- **Evidencia:** `tests/evidence/<fecha>/TC-362/` (JSON de la racha paso a paso y textos).
