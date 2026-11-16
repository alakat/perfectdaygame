---
id: TC-112
type: test
title: "No hay contraataque sin alcance, con el defensor muerto ni encadenado"
status: borrador
tags: [test, hu, error-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-006, REQ-006]
---

# TC-112 — No hay contraataque sin alcance, con el defensor muerto ni encadenado

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-006]] — Contraatacar automáticamente
- **Requisitos:** [[REQ-006]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Arquero a distancia 3 de un soldado con daga; otro caso con tiradas que matan al defensor.
- **Pasos:** Decidir los dos ataques.
- **Resultado esperado:** En ambos casos solo AtaqueResuelto (y UnidadMuerta en el segundo); 0 eventos de contraataque.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-112/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
