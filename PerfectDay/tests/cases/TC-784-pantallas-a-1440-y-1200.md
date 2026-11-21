---
id: TC-784
type: test
title: "A 1 440 y a 1 200 px ninguna pantalla se desborda y la cabecera cabe sin solaparse"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-065, REQ-099, ESP-012]
  implemented_by: [tests/e2e/v2-senda-ancho.spec.ts]
  related: [DEC-078, DEC-079]
---

# TC-784 — A 1 440 y a 1 200 px ninguna pantalla se desborda y la cabecera cabe sin solaparse

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-065]]
- **Datos de prueba:** crónica con todos los desbloqueos; guardados `nueva()`, `victoriaSegura()`, `enBotin()`, `enAscenso()`, `enParada("mercado")`, `enParada("campamento")`, `enParada("encrucijada")` y `enMalEncuentro("marcha")`.
- **Pasos:** con la ventana a 1 440 × 900 y después a 1 200 × 900: inicio, elección de compañía, mapa, previa, botín, ascenso, mercado, campamento, encrucijada, mal encuentro, descanso, ficha, inventario, combate, fin (abandonando) y crónica.
- **Resultado esperado:** en ninguna pantalla hay desplazamiento horizontal ni la cabecera o la pantalla en curso se salen de su caja; los bloques de la cabecera no se cortan entre sí; a 1 200 px el mapa y el mercado conservan su panel lateral (pasan debajo solo por debajo de 1 200, ESP-011 §5).
- **Evidencia:** `tests/evidence/<fecha>/TC-784/`: una captura por pantalla y ancho (`NN-<pantalla>-1440.png`, `NN-<pantalla>-1200.png`).
