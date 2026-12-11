---
id: TC-965
type: test
title: "Contrato del núcleo de la ola 1: modificador en la llegada, recompensa de batalla, azar resuelto y previsión de experiencia"
status: vigente
tags: [test, happy-path, camino-alternativo, camino-error, nivel-unitario, exp-ola1, senda, a-03, a-04, a-06, a-07, a-10, p-04]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [packages/senda/test/exp-ola1.test.ts, packages/senda/src/stops.ts, packages/senda/src/battle.ts, packages/senda/src/effects.ts, packages/senda/src/run.ts, packages/senda/src/core.ts, packages/senda/src/types.ts]
  related: [DEC-079, DEC-066, DEC-071, DEC-080]
---

# TC-965 — Contrato del núcleo de la ola 1: modificador en la llegada, recompensa de batalla, azar resuelto y previsión de experiencia

- **Tipo:** camino feliz, alternativos y de error
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; mejoras A-03, A-04, A-06, A-07, A-10 y P-04 de la ola 1 de feedback al jugador.
- **Datos de prueba:** contexto lineal de prueba y senda.json real; batallas fabricadas con `fakeOutcome`; encuentro de prueba con un `azar` al 50 %; campamento con la primera unidad a 0 o a `umbral − entrenar`.
- **Pasos:** comparar `arrivals(...).modificador` con el modificador que fija `elegirParada` en 120 semillas; resolver batallas rápidas, lentas, nocturnas, con reliquia de provisiones, perdidas y empatadas; elegir la opción con azar en 40 semillas; previsualizar entrenar con y sin ascenso y con una acción inválida.
- **Resultado esperado:** `Llegada.modificador` coincide con el del despliegue (null fuera de combate); `recompensaBatalla` cumple base + rapidez + reliquias + nocturno = total = provisiones añadidas, y no se emite al perder (el empate es derrota con motivo «empate»); `azarResuelto` dice la rama aplicada y es determinista; `previewExperience` da antes, ganada, después, umbral, faltan y ascenso iguales al resultado real, sin modificar la senda.
- **Evidencia:** salida de Vitest en `tests/results/unit.json`.
