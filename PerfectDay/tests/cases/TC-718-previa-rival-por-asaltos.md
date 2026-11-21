---
id: TC-718
type: test
title: "Rival por asaltos con retratos, lo que está en juego, mini tablero, plazas y compañía"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, HU-067, ESP-012]
  implemented_by: [tests/e2e/v2-senda-previa.spec.ts]
  related: [DEC-069, DEC-079]
---

# TC-718 — Rival por asaltos con retratos, lo que está en juego, mini tablero, plazas y compañía

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-052]], [[HU-067]]
- **Datos de prueba:** `marchar(anteAsaltos())`: la primera parada convertida en jefe del acto 1 (dos asaltos), semilla 20261119, muerte permanente; `slotOffer()` y `rivalCatalog()` calculados en el test.
- **Pasos:** continuar la senda en la pantalla previa; leer rival, aviso, tablero, plazas y compañía; pulsar el primer retrato rival.
- **Resultado esperado:** una fila por asalto con su número de unidades y un retrato por unidad con su arquetipo, la del asalto en curso resaltada; «Si pierdes, la senda termina… y quien caiga no vuelve» con el sello del modo; casillas de las zonas A y B; las plazas compradas sin precio y las demás con el de `slotOffer().precios`; la propuesta de la regla cerrada 21 en batalla y el resto en reserva; el retrato abre la ficha rival.
- **Evidencia:** `tests/evidence/<fecha>/TC-718/`: `NN-pantalla-previa.png`, `NN-ficha-del-rival.png`.
