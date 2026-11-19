---
id: TC-503
type: test
title: "Peso nocturno de los rivales y reliquias de luz"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-047, ESP-009]
  implemented_by: [packages/senda/test/rivals.test.ts]
---

# TC-503 — Peso nocturno de los rivales y reliquias de luz

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-047]]
- **Datos de prueba:** senda.json real con pesoNocturnoRival muy alto o 1 (presupuesto base amplio); Farol y Luna de sangre reales; batallas de día y de noche.
- **Pasos:** entrar en batallas de noche y de día; calcular atributos con Farol; comparar ajustes del rival con Luna de sangre.
- **Resultado esperado:** de noche el rival solo lleva unidades nocturnas y de día el rival no cambia respecto a peso 1; Farol anula el negativo de noche y no el positivo de día; Luna de sangre sube el ataque rival solo de noche.
- **Evidencia:** `tests/evidence/<fecha>/TC-503/peso-nocturno.json`.
