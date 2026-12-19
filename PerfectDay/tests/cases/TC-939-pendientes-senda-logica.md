---
id: TC-939
type: test
title: "Lógica de los pendientes P-05, P-07 y P-10: texto de aguante, explicaciones de la cabecera y colocación de popups"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, exp-cartucho, senda, p-05, p-07, p-10]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [apps/client/test/exp-cartucho-pendientes-senda.test.ts, apps/client/src/game/senda/ficha.ts, apps/client/src/game/senda/recursos.ts, apps/client/src/ui/senda/flotante.ts]
  related: [DEC-079, DEC-018, DEC-006, DEC-065, DEC-086, DEC-137]
---

# TC-939 — Lógica de los pendientes P-05, P-07 y P-10

- **Tipo:** camino feliz y alternativos
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; pendientes P-05, P-07 y P-10.
- **Datos de prueba:** contexto empaquetado de La Senda (`sendaContext`), senda «guardia» con semilla 20261119; configuración modificada (vigilia 33 tramos, 9 plazas); cajas de ancla y ventanas de 1280×720 y 1366×768.
- **Pasos:** comparar `serAcertada` con `unitMaxPv` y `hitsToKill`; componer `textoAguante` con varios golpes, un golpe y sin daño; recorrer `explicacionesCabecera`; colocar popups con `colocarJunto` en el lado preferido, junto al borde, con el ancla fuera de la vista y más anchos que la ventana.
- **Resultado esperado:** los PV y el daño están en la misma escala (VIT × 100), K = ⌈PV máximos / daño medio⌉ y el acierto de un arma es el 100 % (el impacto multiplica el daño con suelo, DEC-006); el texto dice quién, con qué, cuánto y cuántos golpes; cada recurso tiene título y tres apartados, con las cifras de la configuración; el popup se queda en el lado que cabe y siempre dentro de la ventana con 8 px de margen.
- **Evidencia:** salida de Vitest en `tests/results/unit.json`.
- **Cambio (DEC-137):** las explicaciones de la cabecera ya no tienen plazo, «sin acampar» ni vigilia; la cifra de prueba es la de tramos por día.
