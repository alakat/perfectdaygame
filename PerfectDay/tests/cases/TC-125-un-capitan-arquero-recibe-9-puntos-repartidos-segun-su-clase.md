---
id: TC-125
type: test
title: "Un capitán arquero recibe 9 puntos repartidos según su clase"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H1, pendiente-implementacion]
relations:
  traces_to: [HU-013, REQ-014, REQ-021]
---

# TC-125 — Un capitán arquero recibe 9 puntos repartidos según su clase

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-013]] — Progresar por rango según la clase de unidad
- **Requisitos:** [[REQ-014]], [[REQ-021]]
- **Hito:** H1 — Simulación determinista (se implementa en la fase F1)
- **Datos de prueba:** Clase arquero del catálogo migrado; rango capitán (9 puntos); semilla 7.
- **Pasos:** Crear la unidad con rango y repetir con la misma semilla.
- **Resultado esperado:** Suma de puntos añadidos = 9; reparto idéntico en ambas ejecuciones y coherente con los pesos.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-125/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
