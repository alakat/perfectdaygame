---
id: TC-595
type: test
title: "Recluta de campamento, soloModo, Último aliento, puntuación y compartir"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-053, ESP-012]
  implemented_by: [packages/senda/test/v2-muerte.test.ts]
  related: [DEC-080]
---

# TC-595 — Recluta de campamento, soloModo, Último aliento, puntuación y compartir

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-053]]
- **Datos de prueba:** Senda lineal y senda.json real; campamento del acto 2; mercado con 0 ofertas de recluta de prueba.
- **Pasos:** Comprar el recluta del campamento; abrir el mercado; consultar availableRelics en los dos modos; resolver una victoria con Último aliento y dos caídas; puntuar y compartir el mismo recorrido en los dos modos.
- **Resultado esperado:** El campamento ofrece recluta.campamento de rango igual al acto y se compra con comprar sin cerrar el campamento (con reclutaEnCampamento 0, ninguno); el mercado ofrece reclutasMinMercado reclutas; las reliquias de pvRetorno solo en el clásico y Último aliento solo con muerte permanente; Último aliento salva con 1 PV a la primera caída; la puntuación es multPuntuacion veces mayor; shareText nombra el modo; runUnlocks no depende del modo.
- **Evidencia:** `tests/evidence/<fecha>/TC-595/` (recluta-campamento.json y puntuacion-y-compartir.json)
