---
id: TC-833
type: test
title: "Al empezar un combate la vista se centra: línea de tiempo, botonera y tablero visibles y el tablero centrado"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, senda-v2, ajustes-miki]
relations:
  traces_to: [HU-061, REQ-092, ESP-011]
  implemented_by: [tests/e2e/senda2-ajustes.spec.ts]
  related: [DEC-084]
---

# TC-833 — Al empezar un combate la vista se centra: línea de tiempo, botonera y tablero visibles y el tablero centrado

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-061]], [[REQ-092]] (ajustes de Miki tras jugar La Senda v2, comentario 3 (cambio 3); [[DEC-084]])
- **Datos de prueba:** semilla de E2E `20261119` (compañía `guardia`, muerte permanente) inyectada con `serializeRun`; hot-seat semilla 7; `anim=0&ia=0`; 1440 × 900 salvo que se diga otra cosa.
- **Pasos:** Entrar en una batalla de La Senda y en hot-seat sin tocar nada.
- **Resultado esperado:** La página se ha desplazado (scrollY > 0); línea de tiempo, botonera y marco del tablero caben enteros en la ventana y el tablero queda centrado en horizontal (menos de 8 px).
- **Evidencia:** `tests/evidence/<fecha>/TC-833/` (capturas numeradas por paso (`NN-<paso>.png`)).
