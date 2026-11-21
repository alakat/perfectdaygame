---
id: TC-503
type: test
title: "Reliquias de luz"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-047, ESP-009]
  implemented_by: [packages/senda/test/rivals.test.ts]
---

# TC-503 — Reliquias de luz

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-047]]
- **Datos de prueba:** senda.json real; Farol y Luna de sangre reales; batallas a mitad de la franja de día y de la de noche del día 2 (tramos leídos de la configuración). El peso nocturno de los rivales de v1 ya no existe en v2 y su comprobación se ha quitado.
- **Pasos:** calcular atributos con Farol; entrar en batallas de noche y de día y comparar los ajustes del rival con Luna de sangre.
- **Resultado esperado:** Farol anula el negativo de noche y no el positivo de día; Luna de sangre sube el ataque rival solo de noche.
- **Evidencia:** `tests/evidence/<fecha>/TC-503/luna-de-sangre.json`.
