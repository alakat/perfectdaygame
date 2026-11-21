---
id: TC-620
type: test
title: "Formatos de La Senda v2: tramos, momento del reloj y efectos nuevos"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-065, ESP-012]
  implemented_by: [apps/client/test/senda.test.ts]
  related: [DEC-065, DEC-079]
---

# TC-620 — Formatos de La Senda v2: tramos, momento del reloj y efectos nuevos

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-065]]
- **Datos de prueba:** contexto real del cliente (`sendaContext()`) y una copia de su configuración con `reloj.tramosPorFranja` fijado a 10 en el propio test; una lista de efectos (`reloj`, `experiencia`) y de efectos de reliquia nuevos de v2 (`experienciaMasValiosa`, `marcha` en tramos, `utPorTramo`, `tramosBatalla`, `plazas`, `provisionesBatallaFactor`, `ultimoAliento`).
- **Pasos:** dar formato a 0, 1 y 3 tramos; a los relojes 0, 9, 10, 62 y 79 con `formatMomento` y a 62 y 80 con `formatFranja`; describir cada efecto y cada efecto de reliquia, y el coste de tres opciones; describir todos los efectos de las reliquias de `senda.json`.
- **Resultado esperado:** «1 tramo», «3 tramos»; «Día 1 · Alba · tramo 1», «Día 2 · Ocaso · tramo 3»…; «Día 2 · Ocaso»; una frase por efecto, en tramos y con «Experiencia»; ningún texto habla de galones, horas ni minutos; ninguna reliquia de la configuración se queda sin descripción.
- **Evidencia:** `tests/evidence/<fecha>/TC-620/`: `formatos.json`, `efectos.json`.
