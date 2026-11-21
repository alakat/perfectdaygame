---
id: TC-657
type: test
title: "A 1440 px el tablero está centrado y enmarcado con el filete del acento"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-061, REQ-092, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077]
---

# TC-657 — A 1440 px el tablero está centrado y enmarcado con el filete del acento

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-061]], [[REQ-092]] (carril U, ESP-012 §7.1, tarea U1-01)
- **Datos de prueba:** hot-seat, semilla 7, `anim=0&ia=0`; ventana de 1440 × 900 y después de 1200 × 900.
- **Pasos:** abrir la partida; medir el centro del lienzo frente al centro de la ventana; mirar el marco, su filete y las cuatro esquinas; comprobar el orden de las tres columnas; reducir a 1200 px y volver a medir.
- **Resultado esperado:** el centro del tablero queda a menos de 8 px del centro de la ventana a 1440 y a 1200 px; el marco es visible, su filete es el acento (`#e8c547`, sin `frameColor`) y tiene cuatro esquinas doradas; panel de unidad a la izquierda, tablero en el centro y paneles a la derecha. El efecto de `frameColor` lo comprueba [[TC-673]] (ninguna pantalla de R1 lo pasa todavía).
- **Evidencia:** `tests/evidence/<fecha>/TC-657/`: capturas numeradas por paso (`NN-<paso>.png`).
