---
id: TC-023
type: test
title: "Protocolo y servidor: validación de mensajes y /health"
status: vigente
tags: [test, f0, unitario, error-path]
relations:
  traces_to: [REQ-035, REQ-071, REQ-030, REQ-072]
---

# TC-023 — Protocolo y servidor: validación de mensajes y /health

- **Tipo:** camino feliz y error
- **Nivel:** Unitario (Vitest)
- **Data set:** Sobres de mensaje en el propio test: uno válido y cinco inválidos (JSON roto, versión distinta, seq negativo, campo `@class` desconocido, falta matchId).
- **Pasos:** `pnpm test`.
- **Resultado esperado:** El sobre válido se acepta y los cinco inválidos se rechazan sin excepción; /health cumple el esquema; ruta inexistente → 404. Resultado JSON como evidencia.
- **Ejecución:** `pnpm test` (resultados en `tests/results/unit.json`, copiados a `tests/evidence/<fecha>/TC-023/` por run_tests.py).
