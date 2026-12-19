---
id: TC-1418
type: test
title: "Agotamiento entra en el sorteo de aflicción al azar"
status: vigente
tags: [test, happy-path, nivel-unitario, senda, plan-015a]
relations:
  traces_to: [DEC-137, ESP-015]
  implemented_by: [packages/senda/test/afflictions.test.ts]
  depends_on: [DS-OLA7]
---

# TC-1418 — Agotamiento entra en el sorteo de aflicción al azar

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Requisito:** [[DEC-137]] y [[ESP-015]] §3 (La Senda sin plazo ni vigilia).
- **Datos de prueba:** senda.json real (contexto lineal); encrucijada a medida con el efecto `afliccion poner azar` a todas; semillas 0 a 199. Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`, senda.json real).
- **Pasos:** Entrar en la encrucijada y elegir la opción con cada semilla; contar la aflicción que recibe la primera unidad.
- **Resultado esperado:** Agotamiento sale al menos una vez: es una aflicción corriente y ya no se excluye del sorteo.
- **Evidencia:** `tests/evidence/<fecha>/TC-1418/` (sorteo-aflicciones.json).
