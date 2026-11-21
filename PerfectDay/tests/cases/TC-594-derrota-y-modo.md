---
id: TC-594
type: test
title: "Derrota en los dos modos y modo inmutable"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, HU-053, ESP-012]
  implemented_by: [packages/senda/test/v2-muerte.test.ts]
  related: [DEC-056, DEC-080]
---

# TC-594 — Derrota en los dos modos y modo inmutable

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]], [[HU-053]]
- **Datos de prueba:** Senda lineal en los dos modos; configuración de prueba con porDefecto clasico.
- **Pasos:** Resolver derrota, empate y atascada con una caída; crear sendas con y sin modo; jugar sendas al azar en cada modo.
- **Resultado esperado:** Las tres terminan la senda con resultado derrota sin avanzar el reloj ni resolver caídas o muertes; el modo por defecto es modos.porDefecto, sendaIniciada lo lleva y no cambia durante la senda.
- **Evidencia:** `tests/evidence/<fecha>/TC-594/` (derrotas.json)
