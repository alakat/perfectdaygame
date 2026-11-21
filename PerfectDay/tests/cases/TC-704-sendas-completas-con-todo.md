---
id: TC-704
type: test
title: "Sendas completas con todo, en los dos modos"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, HU-053, ESP-012]
  implemented_by: [packages/senda/test/runs-r2.test.ts]
  related: [DEC-068, DEC-080]
---

# TC-704 — Sendas completas con todo, en los dos modos

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario o requisito:** [[HU-052]] y [[HU-053]]
- **Datos de prueba:** senda.json real; semillas 1 a 60 por modo, con todas las compañías, todos los desbloqueos y la ascensión semilla mod 8.
- **Pasos:** acciones legales al azar sin abandonar; cada asalto se gana con un resultado fabricado en el que cae al azar alguna desplegada (nunca la primera); serializeRun y parseRun al terminar.
- **Resultado esperado:** todas terminan sin errores ni excepciones en su modo; hay relevos entre asaltos, paradas de 1, 2 y 3 asaltos, Sentencia, despliegues fuera de zona y muertes (permanente) o caídas (clásico, y ninguna caída con muerte permanente); el guardado vuelve.
- **Evidencia:** `tests/evidence/<fecha>/TC-704/` (sendas-permanente.json, sendas-clasico.json)
