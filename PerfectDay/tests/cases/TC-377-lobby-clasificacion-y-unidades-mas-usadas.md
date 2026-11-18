---
id: TC-377
type: test
title: "El lobby muestra la clasificación con la fila propia resaltada y las unidades más usadas"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-1, lobby]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola1-competir.spec.ts]
  related: [DEC-046, DEC-047, DEC-041, TC-378]
---

# TC-377 — El lobby muestra la clasificación con la fila propia resaltada y las unidades más usadas

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, servidor falso; contra el servidor real lo comprueba [[TC-378]])
- **Historia de usuario:** pendiente (hoja de ruta [[ESP-007]])
- **Datos de prueba:** servidor falso con `?falso=1&clasificado=1`: clasificación de ejemplo (Carla, Dani, Eva, Bruno) más la cuenta propia (Ana, 1016 puntos, última partida +16) y la unidad de ejemplo de Carla con 3 partidas y 2 jugadores.
- **Pasos:** Entrar al lobby como Ana.
- **Resultado esperado:** panel «Clasificación» con 5 filas ordenadas por puntuación, Ana segunda y resaltada (una sola fila propia, sin repetirla debajo) y el aviso «Victoria, +16 puntos». Panel «Unidades más usadas» junto al historial de publicaciones con «Guardia de Carla» de Carla, 3 partidas y 2 jugadores distintos. «Actualizar» recarga la clasificación.
- **Evidencia:** `tests/evidence/<fecha>/TC-377/` (capturas).
