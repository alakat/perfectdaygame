---
id: TC-900
type: test
title: "Victoria: la Experiencia ganada por unidad se ve sin que el sprite la tape"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, exp-cartucho, victoria, experiencia]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-experiencia.spec.ts, apps/client/src/ui/senda/Fases.tsx, apps/client/src/ui/cartucho/SpriteUnidad.tsx]
  related: [DEC-066, DEC-079, DEC-086, DEC-087, DEC-090]
---

# TC-900 — Victoria: la Experiencia ganada por unidad se ve sin que el sprite la tape

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1600×900)
- **Historia de usuario o requisito:** [[ESP-011]] §5.8 (tras la batalla, Experiencia por unidad, [[DEC-066]]); fallo de Miki del 2026-12-03: «la experiencia que ganan los personajes después del combate no se ve».
- **Datos de prueba:** Batalla ya terminada con victoria y sin caídas (`batallaTerminada`, semilla base 20261119).
- **Pasos:** Retomar la batalla → «Continuar» en el fin de partida → pantalla de victoria y botín.
- **Resultado esperado:** El rótulo «Experiencia» se ve sobre el campo; cada unidad que participó enseña `+N` (el total de sus eventos `experienciaGanada`) y, bajo la barra, `acumulada/umbral` del rango siguiente (valores del núcleo); ningún rótulo flotante (`+N`, MVP) queda por debajo del borde superior de la PNG del sprite.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-900/victoria-experiencia.png`.
