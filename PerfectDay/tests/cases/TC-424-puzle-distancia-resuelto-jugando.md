---
id: TC-424
type: test
title: "Estrellas, «Puzle siguiente» y el puzle «distancia» resuelto jugando"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-2, puzles]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-puzles.spec.ts]
  related: [DEC-050]
---

# TC-424 — Estrellas, «Puzle siguiente» y el puzle «distancia» resuelto jugando

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, partida local)
- **Especificación:** [[ESP-007]] (Ola 2, O2-6, carril H)
- **Datos de prueba:** puzles `alcance` y `distancia`; navegador sin datos guardados.
- **Pasos:** abrir la lista; resolver `alcance` con los pasos de la IA; pulsar «Puzle siguiente»; en `distancia`, mover el Arquero a (4,6) y disparar con el arco; en la segunda activación, atacar con la daga; pulsar «Ver solución».
- **Resultado esperado:** la lista muestra 1 y 2 estrellas; tras resolver `alcance` aparece «Puzle siguiente» y abre `distancia`; se resuelve con «Resuelto en 2» y, por ser el último, sin «Puzle siguiente»; «Ver solución» muestra al momento los 3 pasos guardados y 77 soluciones.
- **Evidencia:** `tests/evidence/<fecha>/TC-424/` (capturas).
