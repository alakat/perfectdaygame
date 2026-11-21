---
id: TC-588
type: test
title: "Quién no gana experiencia"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-050, ESP-012]
  implemented_by: [packages/senda/test/v2-experiencia.test.ts]
  related: [DEC-066]
---

# TC-588 — Quién no gana experiencia

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-050]]
- **Datos de prueba:** Senda lineal; aflicción de prueba sinExperiencia; botín solo de «Experiencia».
- **Pasos:** Resolver una victoria con una desplegada sin eventos, una de la reserva y una afligida; elegir el botín para no participantes; elegir el encuentro sin provisiones.
- **Resultado esperado:** Las tres reciben 0; el botín a una no participante da OBJETIVO_INVALIDO y no está en legalActions; sin provisiones el encuentro no está disponible (PROVISIONES_INSUFICIENTES).
- **Evidencia:** `tests/evidence/<fecha>/TC-588/` (botin-no-participante.json)
