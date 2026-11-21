---
id: TC-699
type: test
title: "Regla del generador: mercado o campamento antes de la cuarta etapa; etapas + 1 paradas por acto"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-042, ESP-012]
  implemented_by: [packages/senda/test/v2-economia.test.ts]
  related: [DEC-073]
---

# TC-699 — Regla del generador: mercado o campamento antes de la cuarta etapa; etapas + 1 paradas por acto

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-042]]
- **Datos de prueba:** senda.json real; semillas 1 a 1 000.
- **Pasos:** buildStops y enumeración de todos los recorridos de cada acto desde la etapa 1 hasta el jefe.
- **Resultado esperado:** todo recorrido visita acto.etapas + 1 paradas, una por etapa, y termina en el jefe; pasa por un mercado o un campamento en las tres primeras etapas; la etapa 1 es de batallas y no hay dos paradas seguidas sin combate.
- **Evidencia:** `tests/evidence/<fecha>/TC-699/` (recorridos.json)
