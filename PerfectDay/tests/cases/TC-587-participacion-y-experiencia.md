---
id: TC-587
type: test
title: "Experiencia por participación, botín y encuentro de pago"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-050, ESP-012]
  implemented_by: [packages/senda/test/v2-experiencia.test.ts]
  related: [DEC-066]
---

# TC-587 — Experiencia por participación, botín y encuentro de pago

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-050]]
- **Datos de prueba:** Senda lineal con umbrales inalcanzables y botín solo de «Experiencia»; encrucijada con «Entrenamiento al alba».
- **Pasos:** participants con eventos fabricados; resolver victorias con participantes concretos, con la más valiosa y como élite y jefe; elegir el botín; entrenar en el encuentro desde la reserva.
- **Resultado esperado:** Participan quien ataca, contraataca, lanza o es objetivo del bando B; porBatalla solo a participantes, masValiosa a la más valiosa que participó, más elite o jefe; el botín solo se ofrece a participantes; el encuentro cobra su coste y da la experiencia a la elegida aunque sea de la reserva; solo entrenar y escuchar dan experiencia y cuestan provisiones.
- **Evidencia:** `tests/evidence/<fecha>/TC-587/` (reparto.json)
