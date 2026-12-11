---
id: TC-967
type: test
title: "Lógica de la previsión sobre la barra de vida: tramos seguro y posible, marca letal y vida verde solo completa"
status: vigente
tags: [test, happy-path, camino-alternativo, caso-limite, nivel-unitario, exp-ola1, combate, d-6]
relations:
  traces_to: [ESP-011, ESP-007]
  implemented_by: [apps/client/test/exp-ola1-combate.test.ts, apps/client/src/game/prevision.ts, apps/client/src/game/forecast.ts]
  related: [DEC-095, DEC-079, DEC-048]
---

# TC-967 — Lógica de la previsión sobre la barra de vida: tramos seguro y posible, marca letal y vida verde solo completa

- **Tipo:** camino feliz, alternativos y casos límite
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-007]]; mejora D-6 de la ola 1 de feedback al jugador.
- **Datos de prueba:** golpes previstos fabricados (mínimo, máximo, banda típica, PV) y duelos con el catálogo real (Soldado contra Lancero, Goliath con hacha).
- **Pasos:** calcular `tramosBarra` de un golpe con banda, sin banda (`min == max`), letal seguro, letal posible, que puede no ocurrir (fallo o contraataque condicionado), de una cura y de un ataque preparado; recorrer `tonoVida`; pedir `barrasPrevistas` de una espada con contraataque y de un hacha.
- **Resultado esperado:** el tramo sólido es el daño seguro (`min`) y el rayado llega a lo normal (`p90`), sin pasar de la vida que queda; sin banda solo hay tramo sólido y un número; la marca es «seguro» si muere hasta con el mínimo y «posible» si solo con alguna tirada; si el golpe puede no ocurrir, nada es seguro; la vida es «completa» solo con todos los PV; el contraataque da barra sobre la unidad propia y el preparado lleva su UT de impacto.
- **Evidencia:** salida de Vitest en `tests/results/unit.json` y ficheros en `tests/evidence/<fecha>/TC-967/`.
