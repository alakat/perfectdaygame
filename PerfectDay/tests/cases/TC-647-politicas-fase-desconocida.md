---
id: TC-647
type: test
title: "Fase o acción desconocida: primera acción legal"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-politicas.test.ts]
---

# TC-647 — Fase o acción desconocida: primera acción legal

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, BRIEF-S §2, regla cerrada 4)
- **Datos de prueba:** una senda nueva de La Guardia puesta en una fase que no existe; acciones legales inventadas (`accionNueva`, `otraNueva`) más `abandonar`; la misma senda en el despliegue sin ninguna acción `desplegar`.
- **Pasos:** pedir la acción a las tres políticas con esas acciones y con solo `abandonar`.
- **Resultado esperado:** «cauto» y «codicioso» eligen la primera legal que no es `abandonar`; «aleatorio» elige una que no es `abandonar`; con solo `abandonar`, las tres la devuelven (es la única legal); en el despliegue sin `desplegar`, la primera legal.
- **Evidencia:** `tests/evidence/<fecha>/TC-647/primera-legal.json`.
