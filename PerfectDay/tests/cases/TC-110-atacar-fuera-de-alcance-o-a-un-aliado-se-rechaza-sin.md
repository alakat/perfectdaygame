---
id: TC-110
type: test
title: "Atacar fuera de alcance o a un aliado se rechaza sin consumir UT"
status: borrador
tags: [test, hu, error-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-005, REQ-004, REQ-005]
---

# TC-110 — Atacar fuera de alcance o a un aliado se rechaza sin consumir UT

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-005]] — Atacar a una unidad enemiga
- **Requisitos:** [[REQ-004]], [[REQ-005]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Arquero (Manhattan 2–3) con un enemigo a distancia 1 y un aliado a distancia 2.
- **Pasos:** Decidir Attack contra cada uno.
- **Resultado esperado:** Dos RuleError (FUERA_DE_ALCANCE, OBJETIVO_INVALIDO); sin eventos ni cambio de UT.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-110/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
