---
id: TC-111
type: test
title: "Un defensor vivo con alcance contraataca una vez"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-006, REQ-006]
---

# TC-111 — Un defensor vivo con alcance contraataca una vez

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-006]] — Contraatacar automáticamente
- **Requisitos:** [[REQ-006]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Dos soldados adyacentes con VIT suficiente; tiradas fijadas sin muerte.
- **Pasos:** Decidir Attack de A sobre B.
- **Resultado esperado:** Eventos AtaqueResuelto(A→B) y CounterAttackResolved(B→A) con tiradas propias; ningún tercer evento de combate.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-111/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
