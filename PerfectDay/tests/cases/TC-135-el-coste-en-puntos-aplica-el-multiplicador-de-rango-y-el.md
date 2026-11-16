---
id: TC-135
type: test
title: "El coste en puntos aplica el multiplicador de rango y el point-buy calibrado"
status: borrador
tags: [test, hu, happy-path, nivel-unitario, hito-H4, pendiente-implementacion]
relations:
  traces_to: [HU-018, REQ-024]
---

# TC-135 — El coste en puntos aplica el multiplicador de rango y el point-buy calibrado

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest sobre el paquete afectado, sin red ni UI)
- **Historia de usuario:** [[HU-018]] — Calcular el coste en puntos con point-buy
- **Requisitos:** [[REQ-024]]
- **Hito:** H4 — Creación de unidades (se implementa en la fase F4)
- **Datos de prueba:** Las 8 unidades originales migradas; tabla de rangos por defecto.
- **Pasos:** Calcular coste mínimo point-buy y coste final por rango de cada una.
- **Resultado esperado:** Todas dentro de ±15 % de su coste original; coste final = base × multiplicador para los 6 rangos.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-135/` (log y JSON de Vitest con las aserciones del caso).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
