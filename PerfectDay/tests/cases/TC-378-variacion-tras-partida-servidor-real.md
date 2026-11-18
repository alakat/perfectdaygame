---
id: TC-378
type: test
title: "Tras una partida en línea cada jugador ve su variación en el lobby y la unidad publicada usada aparece entre las más usadas"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-1, lobby]
relations:
  traces_to: [ESP-007]
  depends_on: [DS-006]
  implemented_by: [tests/e2e/ola1-competir.spec.ts]
  related: [DEC-046, DEC-047, DEC-017]
---

# TC-378 — Tras una partida en línea cada jugador ve su variación en el lobby y la unidad publicada usada aparece entre las más usadas

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, dos navegadores contra el servidor real con el proveedor de identidad falso)
- **Historia de usuario:** pendiente (hoja de ruta [[ESP-007]])
- **Datos de prueba:** dos cuentas nuevas por ejecución (Gina y Hugo con sufijo); Hugo publica [[DS-006]] por la API con su sesión y lo lleva en su ejército junto a un arquero original.
- **Pasos:** Gina crea una partida privada, Hugo entra por código; componen ejércitos, despliegan y la juegan hasta el final (la IA juega por ambos); cada uno pulsa volver al lobby.
- **Resultado esperado:** antes de jugar, Gina ve su fila sin partidas. Al volver al lobby cada uno ve el aviso con su variación (+16 quien gana y −16 quien pierde: suma cero) y su fila propia resaltada con 1016 o 984 puntos. En «Unidades más usadas» aparece la unidad de Hugo con su autor, 1 partida y 1 jugador distinto; el arquero original no aparece.
- **Evidencia:** `tests/evidence/<fecha>/TC-378/` (capturas y `api.json` con `/ranking`, `/units/popular` y `/me`).
