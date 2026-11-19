---
id: TC-524
type: test
title: "LocalConnection con resume: estado, PV iniciales y registro"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda]
relations:
  traces_to: [HU-043, ESP-009]
  implemented_by: [apps/client/test/senda.test.ts]
  related: [DEC-054]
---

# TC-524 — LocalConnection con resume: estado, PV iniciales y registro

- **Tipo:** camino feliz
- **Nivel:** Integración (Vitest)
- **Historia de usuario:** [[HU-043]]
- **Datos de prueba:** batalla de una compañía herida a la mitad de sus PV (semilla 5150), con la IA en los dos bandos y planificador manual. Sin números de balance: la batalla sale de createRun, applyAction y battleSetup con el senda.json real.
- **Pasos:** avanzar una conexión unas intenciones; crear otra con `resume` y `prepare` desde su registro; avanzar las dos; crear una tercera desde el registro cortado en MatchStarted; comparar con una sin resume.
- **Resultado esperado:** la retomada tiene el mismo stableHash, el mismo registro y lo continúa igual que la original; la cortada en MatchStarted tiene los PV iniciales de battleSetup; sin resume la partida empieza como siempre.
- **Evidencia:** `tests/evidence/<fecha>/TC-524/`: `retomada.json`.
